import { useApplicationEnvironment } from "./ApplicationEnvironmentContext.ts";
import type { ApplicationEnvironmentBannerProps } from "./ApplicationEnvironmentBannerProps.ts";
import styles from "./ApplicationFrame.module.css";

/** Repeats the same environment strip inside mobile navigation when requested. */
export function ApplicationEnvironmentBanner({ navigation = false }: ApplicationEnvironmentBannerProps): React.JSX.Element | null
{
    const environment = useApplicationEnvironment();
    if (environment !== "Development" && environment !== "Staging")
    {
        return null;
    }

    const label = environment === "Staging" ? "Staging mode" : navigation ? "Dev mode" : "Development mode";

    return <aside aria-label={navigation ? "Navigation environment" : "Application environment"} className={navigation ? `${styles.banner} ${styles.navigationBanner}` : styles.banner}><span>{label}</span></aside>;
}
