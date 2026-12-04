# SSM UI Standards

## Ant Design

Use Aditya Birla Group crimson and neutral surfaces. Use the shared Ant Design and `--app-*` tokens for readable actions and interaction states in both themes.

## Input labels

Use ordinary visible labels with the stock Ant Design input appearance. Link labels and validation messages to the input.

## Custom controls first

Login uses the shared Platform authentication shell, its existing SVG artwork, and stock Ant Design fields. Rejected sign-ins use the compact top-center Ant Design Message. Feature screens use `Presentation/ModelComponents` wrappers where they provide shared behavior.

Custom component names are generic and product-neutral. Examples: `TextBox`, `PasswordBox`, `Button`, `CheckBox`, `DropDown`, `Dialog`, `DataGrid`, and `NavigationMenu`. Do not add `SSM` or `Ssm` prefixes.

The custom component layer owns:

- Ant Design defaults and visible labels
- Required/optional indication
- Error and helper text presentation
- Disabled/read-only behavior
- Accessibility defaults
- Consistent event/value contracts

## Form density

SSM is an operational business application. Forms should be compact enough for regular data entry while retaining consistent spacing and accessible touch/focus targets.

## Responsive behavior

- Desktop: permanent/collapsible sidebar.
- Tablet: compact/collapsible navigation.
- Mobile: overlay navigation and single-column forms where necessary.
- Header and footer remain stable and must not overlap content.

## Theming

SSM supports exactly two appearance modes: `Light` and `Dark`.

- Default mode is `Light`.
- There is no `System` mode.
- The selected mode is persisted in browser localStorage.
- Use the default and dark Ant Design algorithms.
- Shared application surfaces use `--app-*` tokens that map cleanly to the active Ant Design mode. Feature screens must not introduce hard-coded light-only colors.
- The Login page and authenticated Header both expose the same reusable `ThemeToggle` control.
- The theme toggle reveals the next appearance from the activation point in browsers that support view transitions. A reduced-motion preference switches the theme immediately.

Reference: [Ant Design theme configuration](https://ant.design/docs/react/customize-theme)
