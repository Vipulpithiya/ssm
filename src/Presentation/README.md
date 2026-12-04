# Presentation

Visible React UI.

- `ModelComponents/` contains reusable controls wrapping Ant Design.
- `Forms/` contains reusable form composition behavior.
- `Layout/` contains Login shell and authenticated Header/Sidebar/Footer shell.
- `Pages/` contains route-level feature pages.
- `Routes/` owns route declarations and guarded screen resolution.
- Feature pages should consume custom components rather than importing Ant Design primitives directly whenever a wrapper exists.
- Reusable component names stay generic: `TextBox`, `PasswordBox`, `Button`, `CheckBox`, `DropDown`, `Dialog`, `DataGrid`, `NavigationMenu`, and similar names. Do not prefix them with application-specific names.
