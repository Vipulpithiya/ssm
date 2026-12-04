import { Flex, Typography, theme } from "antd";
import { DialogIcon } from "./DialogIcon.tsx";
import type { DialogProps } from "./DialogProps.ts";
import { useReducedMotion } from "#platform/shared/Accessibility/UseReducedMotion.ts";

/** Renders the shared operation result dialog body using live Ant Design theme tokens. */
export function Dialog(props: DialogProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const reducedMotion = useReducedMotion();
    const color = props.kind === "success"
        ? token.colorSuccess
        : props.kind === "error"
            ? token.colorError
            : props.kind === "warning"
                ? token.colorWarning
                : token.colorInfo;

    return (
        <Flex align="center" data-platform-feedback-kind={props.kind} gap="middle" vertical>
            <DialogIcon color={color} kind={props.kind} reducedMotion={reducedMotion} />
            {props.title === undefined ? null : <Typography.Title level={3}>{props.title}</Typography.Title>}
            {props.message === undefined ? null : <Typography.Text type="secondary"><span style={{ whiteSpace: "pre-line" }}>{props.message}</span></Typography.Text>}
            {props.resultData === undefined ? null : <Typography.Text><strong>{props.resultData}</strong></Typography.Text>}
            {props.children}
        </Flex>
    );
}
