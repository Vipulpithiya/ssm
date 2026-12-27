import { ArrowLeftOutlined } from "@ant-design/icons";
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
    /** Shows Back after the menu actions, for a record opened from its grid. */
    readonly onBack?: () => void;
}

/** Icons for the standard actions when the database row has none, because phones show only the icon. */
const standardActionIcons: ReadonlyMap<string, string> = new Map([
    [ "new", "PlusIcon" ], [ "edit", "EditIcon" ], [ "delete", "TrashIcon" ], [ "view", "EyeIcon" ],
]);

/** Common permission-aware toolbar used by every leaf-menu screen. */
export function Toolbar({ actions, activeActionCode = null, disabled = false, heading, onAction, onBack }: ToolbarProps): React.JSX.Element
{
    const startAction = useLoadingTransition();
    const selectedActionCode = actions.find((action) => action.code === activeActionCode)?.code
        ?? actions[0]?.code;

    return (
        <div className="common-toolbar" role="toolbar" aria-label="Screen actions">
            {heading ? <div className="common-toolbar__heading">{heading}</div> : null}
            <div className="common-toolbar__actions">
                {actions.map((action) => {
                    const icon = renderDatabaseIcon(action.icon, standardActionIcons.get(action.name.trim().toLowerCase()));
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
            {onBack ? <Button className="common-toolbar__back" ariaLabel="Back" title="Back" color="secondary" variant="outlined" disabled={disabled}
                icon={<ArrowLeftOutlined aria-hidden="true" />} onClick={() => startAction(onBack)}>
                <span className="common-toolbar__label">Back</span>
            </Button> : null}
        </div>
    );
}
