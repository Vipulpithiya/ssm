import { Tag, theme } from "antd";
import { HealthCheckStatusPresentation } from "./HealthCheckValues.ts";
import type { HealthCheckStatusTagProps } from "./HealthCheckStatusTagProps.ts";

/** Shows a text status as well as its semantic color. */
export function HealthCheckStatusTag({ status }: HealthCheckStatusTagProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const presentation = HealthCheckStatusPresentation[status];

    return <Tag color={presentation.color} styles={{ root: { color: token.colorText, marginInlineEnd: 0 } }}>{presentation.label}</Tag>;
}
