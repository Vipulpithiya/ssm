import { Result } from "#platform/controls/Result/Result.tsx";
import type { CSSProperties } from "react";
import type { ErrorStateProps } from "./ErrorStateProps.ts";

const FillStyle: CSSProperties = {
    alignItems: "center",
    display: "flex",
    justifyContent: "center",
    minHeight: "100%",
    width: "100%",
};

/** Renders an error state with optional application recovery actions. */
export function ErrorState({ actions, description, fill = false, title }: ErrorStateProps): React.JSX.Element
{
    const result = <Result extra={actions} live="assertive" status="error" subTitle={description} title={title} />;

    return fill ? <div style={FillStyle}>{result}</div> : result;
}
