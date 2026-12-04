import { useMemo, useState } from "react";
import { IconRegistry } from "@/Presentation/ModelComponents/DatabaseIcon/IconRegistry";
import "./IconReferencePage.css";

/** Shows supported API icon names with their Ant Design glyphs. */
export function IconReferencePage(): React.JSX.Element
{
    const [ filter, setFilter ] = useState("");
    const [ copied, setCopied ] = useState<string | null>(null);
    const names = useMemo(() => Object.keys(IconRegistry).sort(), []);
    const shown = names.filter((name) => name.toLowerCase().includes(filter.trim().toLowerCase()));

    const copy = async (name: string): Promise<void> =>
    {
        try
        {
            await navigator.clipboard.writeText(name);
            setCopied(name);
        }
        catch
        {
            setCopied(null);
        }
    };

    return <section className="icon-reference">
        <header>
            <h1>Database icon reference</h1>
            <p>Choose an icon, then store the exact name (for example <code>SaveIcon</code>) in the corresponding database field.</p>
            <p><strong>Menus:</strong> UTCLSDMAPI field <code>Menu_Icon</code>. <strong>Actions:</strong> UTCLSDMAPI field <code>Action_Icon</code>. Missing or unsupported values render no icon.</p>
            <p>Null or blank shows no icon. Non-empty names must match the options below; invalid names show no icon.</p>
            <a href="https://ant.design/components/icon/" target="_blank" rel="noreferrer">Ant Design icon gallery ↗</a>
        </header>
        <label className="icon-reference__search">Search supported icons
            <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search icon name" />
        </label>
        <p>{shown.length} of {names.length} supported icons</p>
        <div className="icon-reference__grid">
            {shown.map((name) =>
            {
                const Icon = IconRegistry[name as keyof typeof IconRegistry];
                return <button type="button" className="icon-reference__item" key={name} onClick={(): void => { void copy(name); }} title={`Copy ${name}`}>
                    <Icon style={{ fontSize: 26 }} />
                    <code>{name}</code>
                    <span>{copied === name ? "Copied" : "Copy name"}</span>
                </button>;
            })}
        </div>
    </section>;
}
