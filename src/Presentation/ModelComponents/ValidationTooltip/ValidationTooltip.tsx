import { ExclamationCircleOutlined } from "@ant-design/icons";
import { Tooltip, theme } from "antd";
import "./ValidationTooltip.css";

export interface ValidationTooltipProps
{
    readonly message: string;
    /** Distance from the parent control's top to the anchor. */
    readonly borderTop: number;
}

export function ValidationTooltip({ message, borderTop }: ValidationTooltipProps): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <Tooltip
            classNames={{ container: "validation-tooltip" }}
            color={token.colorErrorBg}
            open
            placement="topRight"
            styles={{
                root: { maxWidth: "min(280px, calc(100vw - 24px))" },
                container: { color: token.colorText, overflowWrap: "anywhere" },
            }}
            title={message}
            trigger={[]}
        >
            <span aria-hidden="true" className="validation-tooltip__anchor" style={{ top: borderTop }} />
        </Tooltip>
    );
}

export function ValidationMessage({ message }: { readonly message: string }): React.JSX.Element
{
    return (
        <p className="validation-tooltip validation-tooltip--inline" role="alert">
            <ExclamationCircleOutlined aria-hidden="true" />
            <span>{message}</span>
        </p>
    );
}
