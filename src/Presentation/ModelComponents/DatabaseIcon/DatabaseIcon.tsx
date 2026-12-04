import { IconRegistry } from "./IconRegistry";
import { resolveDatabaseIconName } from "./IconName";

interface IconProps
{
    readonly name: string;
}

export function DatabaseIcon({ name }: IconProps): React.JSX.Element | null
{
    return renderDatabaseIcon(name);
}

/** Returns the first supported icon so callers can omit empty icon containers. */
export function renderDatabaseIcon(...names: readonly (string | null | undefined)[]): React.JSX.Element | null
{
    for (const name of names)
    {
        if (!name) continue;
        const componentName = resolveDatabaseIconName(name);
        if (componentName === null) continue;
        const Icon = IconRegistry[componentName as keyof typeof IconRegistry];
        if (Icon !== undefined) return <Icon data-icon-name={name} aria-hidden="true" />;
    }
    return null;
}
