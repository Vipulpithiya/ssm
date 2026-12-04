# TESTAPI contract snapshot

Source: `https://www.citl.co.in/TESTAPI/swagger/v1/swagger.json`

- Title: Dynamic API Service
- Version: v1
- Authentication scheme: Bearer
- Operations discovered: 27 (checked against live Swagger on 2026-10-08)
- Component schemas: none; request models are defined inline by the operations.

## Authentication and shell

| Method | Path |
| --- | --- |
| GET | `/api/Login/Page/Settings` |
| GET | `/api/Login/Brand/Settings` |
| POST | `/api/Login/Authentication` |
| POST | `/api/Login/Change-Password/First-Login` |
| GET | `/api/Login/Session/Initialize` |
| POST | `/api/Login/Branch/Switch` |
| GET | `/api/Login/Branch/Menu` |
| GET | `/api/Home/Initialize` |
| GET | `/api/Home/Activity` |

The selected branch comes from `Login/Session/Initialize` after login. Both initial login and branch switching load authorized menus through `GET Login/Branch/Menu`; `POST Login/Branch/Switch` returns a candidate branch token and branch identifiers, **not** menu rows.

`POST Login/Change-Password/First-Login` requires `Login_Current_Password` and `Login_New_Password` (maximum 64 characters each). When Login returns `ReturnVal=2` or the initialized session has no password-change timestamp, the application gates access until this succeeds. The response is `tables.Login_Change_Password` with `ReturnVal`/`ReturnMessage`, or output `ResultVal`/`ResultMessage`.

`POST Profile/Recent-Menus/Update` requires `Menu_Code` (varchar(8)); its result table is `Login_Menu_Recent_Update`. Call it on authorized leaf-menu navigation, then invalidate Home activity. Neither of these operations is required to fetch the authorized menu tree.

### Login request requirements

`POST /api/Login/Authentication` requires all seven request fields:

| Field | Contract |
| --- | --- |
| `Login_User` | Required, 2-256 characters |
| `Login_Password` | Required, 8-64 characters |
| `Login_Latitude` | Required, `decimal(8,6)` |
| `Login_Longitude` | Required, `decimal(9,6)` |
| `Login_Accuracy` | Required, `decimal(9,6)` |
| `Login_IP` | Required, max 64 characters |
| `Login_Device` | Required, max 256 characters |

The browser obtains the public client IP from ipify before submitting Login. If both configured IP lookups fail, Login is blocked with a client-facing connectivity message rather than sending an empty required `Login_IP`.

The live API can return two distinct error shapes: dynamic execution results under `tables`/`outputParameters`, and request-validation failures shaped as `{ success, message, errors }`. Frontend error mapping must handle both shapes without exposing internal SQL/database messages.

Successful `POST /api/Login/Authentication` responses use an authentication wrapper rather than returning the dynamic API envelope at the root:

```text
success: true
token: <JWT>
tokenType: Bearer
expiresInMinutes: 20
data:
  tables.Login_Check[0]
  outputParameters
```

The initial JWT must be read from the response-body `token` property. `X-Renewed-Token` is reserved for renewal on subsequent authenticated requests and is not the source of the initial Login token.

After Login succeeds, `GET /api/Login/Session/Initialize` must be called with `Authorization: Bearer <token>`. A successful initialized session is the frontend's proof that authentication is complete; HTTP 200 from Login by itself is not sufficient.

### Branch switch session consistency (live diagnosis, 2026-10-08)

Observed with the authenticated SSM browser: `POST /api/Login/Branch/Switch` with `Branch_Code=7` returned HTTP 200, `Session_Branch_Code=7`, and a replacement JWT containing **both** `Session_Login_ID` and `Session_Branch_Code=7`. However, `GET /api/Login/Session/Initialize` with that replacement token returned HTTP 200 with `Login_Session_Details[0].Login_Branch_Code=1`. The frontend correctly rejects this inconsistency and keeps the existing branch/token.

Backend fix: `Session/Initialize` must return the **current authorized branch identified by the JWT** rather than reverting to the user's default/home branch. Verify the token claims and query/procedure that populates `Login_Session_Details.Login_Branch_Code`, and confirm `Login/Branch/Menu` uses the same selected branch. The Branch/Switch handshake uses a non-mutating authenticated API client so neither `X-Renewed-Token` nor a candidate-request 401 can overwrite/clear the current stored token before validation succeeds.

Read-only SQL inspection of live `APISSM` confirmed that API `110109` selects `lmd.Login_Branch_Code` from `Login_Master_Details` (the stored default branch) and registers only `Session_Login_ID` as an input. API `110113` (`Login/Branch/Menu`) already registers `Session_Branch_Code` from the JWT. The proposed versioned change is in [`sql/20261008_110109_session_branch.sql`](sql/20261008_110109_session_branch.sql). It requires an authorized database deployment before branch switching can succeed.

Current TESTAPI behavior to keep in mind: a credential miss can reach `citlsp.Login_Check` with null output session IDs and produce an internal `Login_Logs.Login_ID` error instead of the intended invalid-credentials result. This is a backend issue; the frontend sanitizes the message but does not attempt to reproduce or repair backend logic.

## Profile

| Method | Path |
| --- | --- |
| GET | `/api/Profile/Details` |
| POST | `/api/Profile/Update` |
| POST | `/api/Profile/Change-Password` |
| GET | `/api/Profile/Login-Activity` |
| POST | `/api/Profile/Recent-Menus/Update` |
| GET | `/api/Profile/Favorite-Menus` |
| POST | `/api/Profile/Favorite-Menus/Update` |

## Administration: organization

| Method | Path |
| --- | --- |
| GET | `/api/Administration/Organization/Tenant/Details` |
| POST | `/api/Administration/Organization/Tenant/Update` |
| GET | `/api/Administration/Organization/Branch/Details` |
| POST | `/api/Administration/Organization/Branch/Save` |
| GET | `/api/Administration/LoginPage/Settings/Details` |
| POST | `/api/Administration/LoginPage/Settings/Save` |

## Administration: security

| Method | Path |
| --- | --- |
| GET | `/api/Administration/Security/Role/Details` |
| POST | `/api/Administration/Security/Role/Save` |
| GET | `/api/Administration/Security/Users/Details` |
| POST | `/api/Administration/Security/Users/Save` |
| POST | `/api/API/Validation/Test` |

The OpenAPI definitions include SQL-oriented descriptions such as `varchar`, `decimal`, `bit`, `varbinary(MAX)`, and TVP row structures. Use `docs/testapi-swagger.json` for exact required fields, length limits, patterns, and request bodies.
