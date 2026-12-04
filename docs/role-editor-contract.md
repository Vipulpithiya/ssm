# Role Master — First action and separate action screens

Opening Roles automatically navigates to the first authorized action in API response order. When New is first, its blank form opens immediately beneath the shared toolbar. There is no Roles-only landing exception or role-selection dropdown. New and Edit remain separate screens/routes.

**Standard page layout:** All Role routes use the same `ScreenPage` as other leaf-menu screens. The shared toolbar stays at the top while the active Role list/form/message renders **inside `.screen-page__body` beneath it**. This is the same content container where unimplemented screens currently show the compact 404. `ScreenPage` accepts optional children for implemented screens and an optional active action code for record URLs; screens without children retain the existing 404/placeholder behavior. Do not create a second Role-only toolbar or an additional nested page border.

**Default toolbar selection:** When no action is active, the first authorized toolbar button at **index 0** in API response order is visibly selected. Navigating to another action highlights that action. The frontend preserves returned action labels and uses only `Action_Icon`, without substitute labels or icons.

- **New:** The configured New action opens `/Administration/Security/Roles?QString1=0` (actual path from `Menu_Action_Route`). This is a blank creation form with Role Name, Description, Active, menu/action checkboxes, and Save/Reset.
- **Edit:** The configured Edit action opens `DataGrid?QString=710301-02`. The shared DataGrid binds its returned rows. Clicking an `ED_` command substitutes the record key into `DataGrid_Edit_Route`; the current live template is `Admin/Role/RoleMaster?QString1=Key`. This works for users granted Edit without New. No editor route is inferred from another toolbar action.
- **View:** The configured View action opens its shared DataGrid. A grid without an `ED_` command cannot open an editable record through history state. Existing canonical read-only Role URLs remain supported for authorized users.
- **Delete:** The configured Delete action opens its shared DataGrid. TESTAPI has no Delete endpoint; clicking a row's Delete command shows a warning and performs **no deletion**.

The record form still obeys the **`QString1` query string**:

- `QString1=0` → **New Role**. No Role/Details request is made. Role Name and Role Description start empty, Active defaults to true, and all menu/action permissions start unchecked.
- `QString1=27` (or any positive integer) → **Edit Role 27**. `Role/Details?QString1=27` loads Role Name, Description, Active status, and all saved permission mappings into editable fields.
- Bare `/menu/710301` and Back to Roles → open the first returned action. Invalid record URLs show a warning without selecting a different record.

Toolbar action names, icons and routes are taken from `Login/Branch/Menu`. The separate New/Edit record forms use the same reusable `TextBox` fields and permission matrix, with initial values determined by record mode. The matrix is generated exclusively from returned menu/action rows, not hardcoded action names.

## Live API contracts

| Call | Data |
| --- | --- |
| `POST /api/System/DataGrid/Initialize` and `Execute` | Shared Edit/Delete/View configuration and rows, using the exact authorized action QString |
| `GET /api/Administration/Security/Role/Details?QString1={positive code}` | `Role_Details` (name, description, branch, active) and checked pairs from `Role_Menu_Action_Mapping`; **never called for 0** |
| `GET /api/Login/Branch/Menu` | Current user's authorized menu hierarchy and available action codes/names/icons |
| `POST /api/Administration/Security/Role/Save` | **Create or update** (`Role_Code=0` inserts and positive code updates) role details and all submitted `Role_Menu_Action_Mapping` rows in one transaction |

Role selection uses the grid.

In either mode, **every action returned by the current menu catalog** gets a checkbox. For Edit, existing `(Menu_Code, Action_Code)` mappings are checked; other actions are unchecked. For New, all start unchecked. Parent checkboxes can toggle descendants. Search and expansion do not change which grants are saved. Reset restores the original values (blank on New, database response on Edit). Save sends all checked action pairs, including unchanged checked permissions; it does not send only the differences. `Role_Name` is required and limited to 25 characters; `Role_Description` is optional and limited to 60, as defined by TESTAPI.

### Save payload (illustrative, not a real database record)

```json
{
  "Role_Code": 0,
  "Role_Name": "Example role",
  "Role_Description": "Existing description",
  "Role_Is_Active": true,
  "Role_Menu_Action_Mapping": [
    { "Role_Menu_Action_Menu_Code": "010101", "Role_Menu_Action_Action_Code": "01" }
  ]
}
```

Role name, description and active flag are sent from the **current text boxes and checkbox**. A nullable database description is represented as an empty edit string; the stored procedure normalizes that back to NULL. `ReturnVal` controls success/failure; actual database `ReturnMessage`/`ResultMessage` is presented using the shared Ant Design modal (`text|value` displays as two lines with the second bold). Because the current stored procedure does not return a newly generated Role Code, the UI prevents accidental duplicate Create submissions after success and offers **Create another**; it refreshes the active role list but does not guess the new ID. No live role writes are performed during tests.

Record navigation stores the owning menu/action/key in browser history. On reload the route host checks the current menu grant, Initialize's `ED_` column and editor template, and the complete URL before rendering the compiled screen. Copying a legacy editor URL into a new tab without that history context is not supported; open the record through its authorized grid.

Session caches are cleared when the token's user/tenant/branch identity changes. Renewals for the same identity retain the session. Late renewal, 401, branch-switch and Role Save responses cannot replace the newer user's token or update its Role editor.

## Important catalog limitation

`Login/Branch/Menu` only exposes the current login's authorized actions; it is **not a complete administrator assignment catalog**. If the selected role already holds any permission not in the available API menu rows, Save is disabled with a warning to prevent the Role_Master stored procedure from silently deleting unseen grants. Assigning any action **outside the signed-in user's authorization list** requires a separately secured administrator menu/action catalog endpoint. Never invent unavailable menu/action names or grant codes.

## Server authorization

The Role_Master procedure validates branch membership and performs a transaction, but does not itself verify administrator/manage-role rights or constrain granted actions. Authoritative Role/Save access checks are a backend responsibility before this feature is used as unrestricted staff administration. The UI must not be treated as a security boundary.
