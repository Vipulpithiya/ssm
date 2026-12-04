import { ExclamationCircleOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { theme } from "antd";
import { Tooltip } from "../Controls/Tooltip/Tooltip";
import "./InfoTooltip.css";

export interface InfoTooltipProps
{
    readonly text: string;
    readonly label?: string;
    readonly tone?: "info" | "error";
    readonly fit?: boolean;
}

export function InfoTooltip({ text, label = "More information", tone = "info", fit = false }: InfoTooltipProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const isError = tone === "error";
    const Icon = isError ? ExclamationCircleOutlined : InfoCircleOutlined;

    return (
        <Tooltip
            autoAdjustOverflow
            color={isError ? token.colorErrorBg : undefined}
            getPopupContainer={fit ? (target) => target.ownerDocument.body : undefined}
            styles={{
                root: { maxWidth: "min(280px, calc(100vw - 24px))" },
                container: { color: isError ? token.colorText : undefined, overflowWrap: "anywhere" },
            }}
            title={text}
        >
            <button
                aria-description={text}
                aria-label={label}
                className={isError ? "info-tooltip__icon info-tooltip__icon--error" : "info-tooltip__icon"}
                type="button"
            >
                <Icon aria-hidden="true" />
            </button>
        </Tooltip>
    );
}
