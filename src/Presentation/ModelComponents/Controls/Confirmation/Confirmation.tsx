import { Popconfirm } from "antd";
import type { ConfirmationProps } from "./ConfirmationProps.ts";

/** Renders a compact Ant Design confirmation popover with Yes/No defaults. */
export function Confirmation(props: ConfirmationProps): React.JSX.Element
{
    const { cancelText = "No", okText = "Yes", ...popconfirmProps } = props;

    return <Popconfirm {...popconfirmProps} cancelText={cancelText} okText={okText} />;
}
