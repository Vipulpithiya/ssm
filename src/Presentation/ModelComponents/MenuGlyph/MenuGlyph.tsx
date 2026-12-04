import { DatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";

/** Renders the icon supplied by Login/Branch/Menu. */
export function MenuGlyph({ name, className }: { readonly name: string | null; readonly className?: string }): React.JSX.Element | null
{
    const iconName = name?.trim();
    if (!iconName) return null;
    return (
        <span aria-hidden="true" className={className ? `menu-glyph ${className}` : "menu-glyph"} title={iconName}>
            <DatabaseIcon name={iconName} />
        </span>
    );
}
