import { Alert } from "antd";
import type { ReactNode } from "react";

export type MessageSeverity = "info" | "success" | "warning" | "error";

export interface MessageProps
{
    readonly children: ReactNode;
    readonly severity?: MessageSeverity;
}

export function Message({ children, severity = "info" }: MessageProps): React.JSX.Element
{
    return <Alert role={severity === "error" ? "alert" : "status"} showIcon title={children} type={severity} variant="outlined" />;
}
