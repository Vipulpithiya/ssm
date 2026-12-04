import type { ReactNode } from "react";
import { useLoadingTransition } from "@/Application/Navigation/UseLoadingTransition";
import type { MenuAction } from "@/Domain/Navigation/Index";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import "./Toolbar.css";

export interface ToolbarProps
{
    readonly actions: readonly MenuAction[];
    readonly activeActionCode?: string | null;
    readonly disabled?: boolean;
    readonly heading?: ReactNode;
    readonly onAction: (action: MenuAction) => void;
}

/** Common permission-aware toolbar used by every leaf-menu screen. */
export function Toolbar({ actions, activeActionCode = null, disabled = false, heading, onAction }: ToolbarProps): React.JSX.Element
{
    const startAction = useLoadingTransition();
    const selectedActionCode = actions.find((action) => action.code === activeActionCode)?.code
        ?? actions[0]?.code;

    return (
        <div className="common-toolbar" role="toolbar" aria-label="Screen actions">
            {heading ? <div className="common-toolbar__heading">{heading}</div> : null}
            <div className="common-toolbar__actions">
                {actions.map((action) => {
                    const icon = renderDatabaseIcon(action.icon);
                    return <Button
                        key={action.code}
                        ariaLabel={action.name}
                        ariaPressed={selectedActionCode === action.code}
                        className={icon ? "common-toolbar__action common-toolbar__action--icon" : "common-toolbar__action"}
                        disabled={disabled}
                        icon={icon ?? undefined}
                        title={action.name}
                        variant={selectedActionCode === action.code ? "filled" : "text"}
                        onClick={() => startAction(() => onAction(action))}
                    >
                        <span className="common-toolbar__label">{action.name}</span>
                    </Button>;
                })}
            </div>
        </div>
    );
}
