import type { ReactNode } from "react";
import type { MenuAction } from "@/Domain/Navigation/Index";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { Toolbar } from "@/Presentation/ModelComponents/Toolbar/Toolbar";
import "./ScreenPage.css";

export interface ScreenPageFrameProps
{
    readonly actions: readonly MenuAction[];
    readonly activeActionCode?: string | null;
    readonly children: ReactNode;
    readonly className?: string;
    /** Optional screen title rendered in the toolbar's left space. */
    readonly heading?: ReactNode;
    readonly onAction: (action: MenuAction) => void;
    readonly onBack?: () => void;
}

/** One full-width menu toolbar band and content frame for every leaf-menu page. */
export function ScreenPageFrame({ actions, activeActionCode = null, children, className, heading, onAction, onBack }: ScreenPageFrameProps): React.JSX.Element
{
    return <section className={[ "screen-page screen-page--card", className ].filter(Boolean).join(" ")}>
        {actions.length > 0
            ? <Toolbar actions={actions} activeActionCode={activeActionCode} heading={heading} onAction={onAction} onBack={onBack} />
            : <Message severity="warning">No actions are authorized for this screen.</Message>}
        <div className="screen-page__body">{children}</div>
    </section>;
}
