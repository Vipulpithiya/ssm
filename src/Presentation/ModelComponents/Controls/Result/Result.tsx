import { Result as AntResult } from "antd";
import type { ResultProps } from "./ResultProps.ts";

/** Renders an accessible platform result through Ant Design. */
export function Result({ live = "polite", ...props }: ResultProps): React.JSX.Element
{
    const isError = props.status === "error" || props.status === "403" || props.status === "404" || props.status === "500";

    return (
        <section aria-live={live} role={isError ? "alert" : "status"}>
            <AntResult {...props} />
        </section>
    );
}
