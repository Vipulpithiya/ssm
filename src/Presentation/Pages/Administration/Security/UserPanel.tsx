import type { ReactNode } from "react";
import { SectionHeading } from "@/Presentation/ModelComponents/SectionHeading/SectionHeading";

/** A bordered card with the same icon and title header as the Roles and account pages. */
export function UserPanel({ title, label, icon, tone, info, error, extra, children }: {
    readonly title: string;
    readonly label: string;
    readonly icon: ReactNode;
    readonly tone: "details" | "roles" | "access";
    readonly info?: string;
    readonly error?: string;
    readonly extra?: ReactNode;
    readonly children: ReactNode;
}): React.JSX.Element
{
    return <section className={`user-panel user-panel--${tone}`} aria-label={label}>
        <header className="user-panel__header">
            <span className="user-panel__icon" aria-hidden="true">{icon}</span>
            <SectionHeading title={title} info={info} error={error} />
            {extra}
        </header>
        {children}
    </section>;
}
