import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { theme } from "antd";
import { EmptyState } from "#platform/controls/EmptyState/EmptyState.tsx";
import { ErrorState } from "#platform/controls/ErrorState/ErrorState.tsx";
import type { DataGridStatusOverlayProps } from "./DataGridStatusOverlayProps.ts";

/** Keeps accessible grid feedback fixed in the visible body area while headers scroll. */
export function DataGridStatusOverlay<TRow extends DataGridRow = DataGridRow>(props: DataGridStatusOverlayProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const error = props.errorTitle !== undefined;

    return (
        <div style={{ alignItems: "center", display: "flex", insetBlockEnd: props.footerHeight ?? 0, insetBlockStart: props.headerHeight, insetInline: 0, justifyContent: "center", overflow: error ? "auto" : "hidden", padding: error ? token.padding : token.paddingSM, pointerEvents: error ? "auto" : "none", position: "absolute" }}>
            {error
                ? <ErrorState title={props.errorTitle} {...(props.errorActions === undefined ? {} : { actions: props.errorActions })} {...(props.errorDescription === undefined ? {} : { description: props.errorDescription })} />
                : props.loading ? <span aria-live="polite">{props.loadingDescription}</span> : <div style={{ pointerEvents: "auto" }}><EmptyState description={props.emptyDescription} /></div>}
        </div>
    );
}
