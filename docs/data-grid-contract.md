# Generic DataGrid — SQL-configured TESTAPI contract

The existing TESTAPI exposes separate Initialize and Execute endpoints. The October 26 correction uses exact configuration IDs only. Grid configuration stays in `APISSM` `citlsys.DataGrid1`, `DataGrid2` and `DataGrid3`.

## Menu action resolution

Both endpoints look up the supplied `ActionQString` **exactly** in the configuration tables. There is no ID translation, numeric action restriction or legacy fallback. React also requires the returned configuration ID to equal the requested ID. An authorized route without a matching DataGrid1 row returns error `51115`.

| Menu action | Required config | Legacy config before alignment | Use |
| --- | --- | --- | --- |
| 010901-02 | 010901-02 | none | General Ledger Edit |
| 010901-03 | 010901-03 | none | General Ledger Delete list |
| 010901-04 | 010901-04 | none | General Ledger View |
| 710301-02 | 710301-02 | none (aligned) | Role Edit |
| 710301-03 | 710301-03 | none (aligned) | Role Delete list |
| 710301-04 | 710301-04 | none (aligned) | Role View |
| 710303-02 | 710303-02 | 710303-12 | User Edit |
| 710303-03 | 710303-03 | 710303-13 | User Delete list |
| 710303-04 | 710303-04 | 710303-14 | User View |
| 710325-01 | 710325-01 | 710325-12 | Password Reset list |

Grid configuration IDs must match their menu action IDs. The frontend and API do not repair or reinterpret IDs at runtime.

## Two TESTAPI requests

1. `POST /api/System/DataGrid/Initialize` — API code **130106**, procedure `citlsp.DataGrid_Initialize`.
   - JSON body: `{"ActionQString":"010901-04","DropDown_Value":-1,"Button_Click":-1}`.
   - `-1` selects the configured default dropdown and page-load button.
   - Response: `tables.DataGrid_Initialize[0]` with **seven** fields:
     `DataGrid_QString`, `DataGrid_Settings_JSON`, `DataGrid_DropDowns_JSON`,
     `DataGrid_Selected_DropDown_Value`, `DataGrid_Selected_Button_Click`,
     `DataGrid_Frozen_Cols` and `DataGrid_Columns_JSON`.
   - Describes the selected SQL's columns (`Ordinal`, `Field`, `SqlType`) **without executing it**. This preserves columns when there are zero rows. Does not return configured SQL text.

2. `POST /api/System/DataGrid/Execute` — existing API code **130105**, procedure `citlsp.DataGrid_Execute`.
   - Body: same `ActionQString`, with the `DropDown_Value` and `Button_Click` returned from Initialize (for example, both `0`).
   - Response: `tables.DataGrid_Execute[0]` with `DataGrid_QString`, `DataGrid_Rows_JSON` and `DataGrid_Row_Count` used by the new frontend.
   - Its **nine-field response remains unchanged** in SQL for backward compatibility with previously opened browser sessions. It currently also includes the same settings and column JSON as before. The React frontend ignores those duplicate fields.
   - All Grid refreshes request Execute only; configuration is cached briefly in React Query.

`DataGrid_Rows_JSON`, `DataGrid_Settings_JSON`, `DataGrid_DropDowns_JSON` and `DataGrid_Columns_JSON` are JSON **strings**, not already-parsed objects. The frontend parses and validates them. No `Session_*` claim values or SQL text are sent by React.

## Authorization and scope

- Both APIs require the authenticated JWT. TESTAPI derives `Session_Login_ID`, `Session_Branch_Code` and `Session_Tenant_Code` on the server.
- Backend authorization must enforce the active login's menu, tenant and branch scope independently of frontend visibility.
- Column metadata is returned even when there are no rows. Backend failures must return a safe message instead of internal database details.
- Row Delete and Password Reset buttons remain non-mutating until dedicated authorized APIs are implemented.

## Rendering and paging

SQL aliases control the generic DataGrid: `ED_` edit; `DL_` delete; `RP_` reset password; `PR_` print; `LA_` text; `CA_` boolean; `DT_`/`DD_`/`DM_`/`DE_` dates; `N0`/`N2`/`N3` numbers; `T*` totals; `IV_` image; `CB_` checkbox; `HC_` hidden; `LINK_` hyperlink.

`DD_`, `DT_` and `DE_` display timestamps as `dd-MMM-yyyy HH:mm:ss` using the time supplied by the API. Date-only values show `00:00:00`. `DM_` displays the month and year.

An `ED_` command uses only Initialize's `DataGrid_Edit_Route`, replacing query values equal to `Key` with the encoded record key. The owning authorized menu selects the compiled React screen; the database never supplies a module import path. A missing editor route produces a warning. A compiled placeholder screen remains a placeholder until its business form is implemented.

Execute currently returns **all** selected rows; search, sorting, page size, CSV export and filters operate client-side. Grid body scrolls independently of the application page at desktop and mobile viewport sizes.
