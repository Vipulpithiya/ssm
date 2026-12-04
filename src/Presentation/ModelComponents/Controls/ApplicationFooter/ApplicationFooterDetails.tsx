import { Tag, theme, Typography } from "antd";
import { Button } from "#platform/controls/Button/Button.tsx";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import { formatMasterCalendar } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { ApplicationFooterDetailsProps } from "./ApplicationFooterDetailsProps.ts";
import styles from "./ApplicationFooter.module.css";

const NotAvailable = "Not available";

const EnvironmentColors: ReadonlyMap<string, string> = new Map([
    [ "Development", "gold" ],
    [ "Staging", "blue" ],
    [ "Production", "green" ],
]);

function displayValue(value: string | undefined): string
{
    const normalized = value?.trim();

    return normalized === undefined || normalized.length === 0 || normalized.toLowerCase() === "unknown" ? NotAvailable : normalized;
}

function formatTimestamp(value: string | undefined): string
{
    if (value === undefined)
    {
        return NotAvailable;
    }

    const timestamp = new Date(value);
    if (Number.isNaN(timestamp.getTime()))
    {
        return NotAvailable;
    }

    const date = formatMasterCalendar(value, "DATE", { fallback: NotAvailable });
    const offset = /(Z|[+-]\d{2}:\d{2})$/u.exec(value)?.[1];
    if (date === NotAvailable || offset === undefined)
    {
        return NotAvailable;
    }

    const zone = offset === "Z" || offset === "+00:00" || offset === "-00:00" ? "UTC" : `UTC${offset}`;

    return `${date} ${value.slice(11, 19)} ${zone}`;
}

/** Presents the approved release details without substituting frontend build metadata. */
export function ApplicationFooterDetails({ errorMessage, information, isConfigured, isError, isLoading, onRetry, versionLabel }: ApplicationFooterDetailsProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const commitId = displayValue(information?.commitId);
    const environment = displayValue(information?.environment);
    const environmentColor = EnvironmentColors.get(environment);

    return (
        <section aria-busy={isLoading} aria-label="Application details" className={styles.panel}>
            <header className={styles.heading} style={{ background: token.colorFillAlter, borderBottom: `${token.lineWidth}px solid ${token.colorBorderSecondary}` }}>
                <span className={styles.eyebrow} style={{ color: token.colorTextSecondary }}>{"Application details"}</span>
                <h3 className={styles.version}>{versionLabel === "Version" ? "Version unavailable" : versionLabel}</h3>
            </header>
            <div className={styles.content}>
                <div className={styles.commit} style={{ background: token.colorFillTertiary, border: `${token.lineWidth}px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadius }}>
                    <span className={styles.eyebrow} style={{ color: token.colorTextSecondary }}>{"Commit ID"}</span>
                    <div className={styles.commitValue}><Typography.Text copyable={commitId === NotAvailable ? false : { tooltips: [ "Copy commit ID", "Commit ID copied" ] }}>{commitId}</Typography.Text></div>
                </div>
                <dl className={styles.details}>
                    <dt>{".NET version"}</dt><dd>{displayValue(information?.runtime)}</dd>
                    <dt>{"Environment"}</dt><dd><Tag {...(environmentColor === undefined ? {} : { color: environmentColor })}>{environment}</Tag></dd>
                    <dt>{"Built"}</dt><dd>{formatTimestamp(information?.builtAt)}</dd>
                    <dt>{"Committed"}</dt><dd>{formatTimestamp(information?.committedAt)}</dd>
                </dl>
                {isLoading ? <div aria-live="polite" className={styles.status}><Spinner inline size="small" />{information === undefined ? "Loading application details…" : "Refreshing application details…"}</div> : null}
                {isError ? (
                    <div className={styles.error}>
                        <div>
                            <Typography.Text type="danger">{errorMessage ?? "Application details are unavailable."}</Typography.Text>
                            {information === undefined ? null : <p className={styles.status}>{"Last loaded details are shown."}</p>}
                        </div>
                        <Button isLoading={isLoading} onClick={onRetry} size="small">{"Retry"}</Button>
                    </div>
                ) : null}
                {isConfigured ? null : <Typography.Text type="secondary">{"Backend information is not configured."}</Typography.Text>}
            </div>
        </section>
    );
}
