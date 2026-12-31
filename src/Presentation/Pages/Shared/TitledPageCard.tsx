import type { ReactNode } from "react";
import { ScreenHeading } from "@/Presentation/ModelComponents/ScreenHeading/ScreenHeading";
import "@/Presentation/ModelComponents/Toolbar/Toolbar.css";
import "./ScreenPage.css";

export interface TitledPageCardProps
{
    readonly children: ReactNode;
    readonly icon?: ReactNode;
    readonly title: string;
}

/** The leaf-menu page card for screens that have a title but no menu actions. */
export function TitledPageCard({ children, icon, title }: TitledPageCardProps): React.JSX.Element
{
    return <section className="screen-page screen-page--card screen-page--contained">
        <div className="common-toolbar">
            <div className="common-toolbar__heading"><ScreenHeading title={title} icon={icon} /></div>
        </div>
        <div className="screen-page__body">{children}</div>
    </section>;
}
