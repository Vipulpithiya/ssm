# Database icon values — SSM React

## Where icons come from

The sidebar and screen-action toolbar are populated from `GET /api/Login/Branch/Menu` (authenticated TESTAPI).

| Screen element | Result set | API field | Database source in saved schema |
| --- | --- | --- | --- |
| Sidebar menu | `Login_Branch_Menus` | `Menu_Icon` | `citl.Menu_Master.Menu_Icon` (`varchar(40)`) |
| New/Edit/Delete/View toolbar button | `Login_Branch_Menus_Actions` | `Action_Icon` | Returned in live TESTAPI Swagger as of 2026-10-12; saved schema snapshot is older |
| Home favorite/recent shortcut | `Home_Page_Favorite_Menus` / `Home_Recent_Menus` | `Menu_Icon` | Returned in live TESTAPI Swagger as of 2026-10-12 |

**Verification (2026-10-29):** `Login/Branch/Menu` is currently hidden from public Swagger. Its live database definition returns `Action_Icon` in `Login_Branch_Menus_Actions`. The frontend reads only that field. The checked-in schema and Swagger snapshots are older. This work makes no changes to database procedures or backend APIs.

## Exactly what to store

Use an allowlisted API identifier such as `SaveIcon`. Each name maps to an Ant Design icon component.

- `Menu_Icon = 'HomeIcon'` → the Home SVG icon for that menu.
- `Menu_Icon = 'FolderOpenIcon'` → the open-folder SVG icon.
- `Menu_Icon = NULL` or blank → the application's default menu appearance (folder or compact-menu letter).
- `Action_Icon = 'SaveIcon'` → the Save SVG icon for that action (live API field).
- `Action_Icon = NULL` or blank → no icon. Action names never supply fallback icons.
- `Menu_Icon = 'SaveIcon'` in a Home shortcut row → the Save icon on that shortcut; the frontend no longer guesses icons from menu names.
- Unknown non-empty identifiers render **no icon**, not a misleading default. Choose only names from the supported list below.

The app bundles 42 supported icon identifiers for menus and toolbar actions.

| Menus / navigation | Actions / other |
| --- | --- |
| `HomeIcon` | `CircleAddIcon` |
| `FolderIcon` | `PlusIcon` |
| `FolderOpenIcon` | `SaveIcon` |
| `SettingsIcon` | `SaveAsIcon` |
| `UserIcon` | `EditIcon` |
| `PeopleIcon` | `TrashIcon` |
| `MenuIcon` | `EyeIcon` |
| `TableIcon` | `SearchIcon` |
| `TableGridIcon` | `FilterIcon` |
| `FileDocumentIcon` | `PrintIcon` |
| `ImageIcon` | `DownloadIcon` |
| `ChartIcon` | `UploadIcon` |
| `BoxIcon` | `ExportIcon` |
| `LocationIcon` | `ImportIcon` |
| `ClockIcon` | `RefreshIcon` |
| `LockIcon` | `CopyIcon` |
| `UnlockIcon` | `PasteIcon` |
| `LinkIcon` | `CutIcon` |
| `ArrowLeftIcon` | `CheckIcon` |
| `ArrowRightIcon` | `CloseIcon` |
| `ChevronDownIcon` | `WarningIcon` |

## Official browser documentation

- **SSM's exact supported icon gallery** (searchable, with Copy name): `/ssm/icon-reference` in production or `/icon-reference` locally after signing in.
- [Ant Design icons](https://ant.design/components/icon/)

Register additional identifiers in `src/Presentation/ModelComponents/DatabaseIcon/IconRegistry.ts` before configuring them in the API.

Existing database values like `e-icons e-plus`, `e-icons e-edit`, `e-icons e-eye`, and `e-icons e-trash` are also recognized as legacy icon identifiers. The frontend derives the *same-named* Pure React component (PlusIcon, EditIcon, EyeIcon, TrashIcon) only if it is in the approved icon registry. Unknown nonempty database icons are not replaced by guessed icons.

## Example (read and review before using)

```sql
-- Example menu choice; use a real Menu_Code and obtain approval before UPDATE:
-- UPDATE citl.Menu_Master SET Menu_Icon = 'HomeIcon' WHERE Menu_Code = '<actual menu code>';

-- The live Login/Branch/Menu result already returns Action_Icon.
-- Check your *current* database schema to identify the corresponding storage column before writing any UPDATE.
```

After changing server-backed menu icon data, refresh the authorized menu query (sign out/in or reload the page). No authentication or permission checks are bypassed by icon rendering.
