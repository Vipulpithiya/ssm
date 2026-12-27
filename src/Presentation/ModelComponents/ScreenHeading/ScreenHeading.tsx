import type { ReactNode } from "react";
import "./ScreenHeading.css";

export interface ScreenHeadingProps
{
    readonly title: string;
    readonly subtitle?: string | null;
    readonly icon?: ReactNode;
}

export function ScreenHeading({ title, subtitle, icon }: ScreenHeadingProps): React.JSX.Element
{
    return (
        <div className="screen-heading">
            {icon ? <span className="screen-heading__icon" aria-hidden="true">{icon}</span> : null}
            <div className="screen-heading__text">
                <h2 className="screen-heading__title" title={title}>{title}</h2>
                {subtitle ? <p className="screen-heading__subtitle" title={subtitle}>{subtitle}</p> : null}
            </div>
        </div>
    );
}
