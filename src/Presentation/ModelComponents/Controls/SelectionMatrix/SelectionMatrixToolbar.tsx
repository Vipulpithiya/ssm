import { Flex, Typography, theme } from "antd";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import type { SelectionMatrixToolbarProps } from "./SelectionMatrixToolbarProps.ts";

/** Renders the common selection actions, search and live status without owning feature state. */
export function SelectionMatrixToolbar({ actions, search, status, isRefreshing }: SelectionMatrixToolbarProps): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <div style={{ borderBottom: `1px solid ${token.colorBorderSecondary}`, padding: token.paddingSM, flexShrink: 0 }}>
            <Flex align="center" gap="small" justify="space-between" wrap>
                <Flex gap="small" wrap>{actions}</Flex>
                {search}
            </Flex>
            <div style={{ alignItems: "center", display: "flex", gap: token.marginXS, marginTop: token.marginSM }}>
                {isRefreshing ? <Spinner inline size="small" /> : null}
                <Typography.Text aria-live="polite" type="secondary">{status}</Typography.Text>
            </div>
        </div>
    );
}
