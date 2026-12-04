import { ApplicationEnvironmentContext } from "./ApplicationEnvironmentContext.ts";
import { ApplicationEnvironmentBanner } from "./ApplicationEnvironmentBanner.tsx";
import type { ApplicationFrameProps } from "./ApplicationFrameProps.ts";
import styles from "./ApplicationFrame.module.css";

/** Keeps every route and full-height shell below the shared non-production strip. */
export function ApplicationFrame({ children, environment }: ApplicationFrameProps): React.JSX.Element
{
    const nonProduction = environment === "Development" || environment === "Staging";

    return <ApplicationEnvironmentContext value={environment}><div className={`${styles.frame}${nonProduction ? ` ${styles.nonProduction}` : ""}`}><ApplicationEnvironmentBanner /><div className={styles.page}>{children}</div></div></ApplicationEnvironmentContext>;
}
