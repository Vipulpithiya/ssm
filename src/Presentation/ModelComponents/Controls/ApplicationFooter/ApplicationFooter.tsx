import { Grid, theme, Typography } from "antd";
import { AppBar } from "#platform/controls/AppBar/AppBar.tsx";
import { HoverPopover } from "#platform/controls/HoverPopover/HoverPopover.tsx";
import { ApplicationFooterDetails } from "./ApplicationFooterDetails.tsx";
import type { ApplicationFooterProps } from "./ApplicationFooterProps.ts";
import styles from "./ApplicationFooter.module.css";

/** Renders the common publisher bar and backend-only release details for either profile. */
export function ApplicationFooter(props: ApplicationFooterProps): React.JSX.Element
{
    const screens = Grid.useBreakpoint();
    const compact = screens.md !== true;
    const { token } = theme.useToken();
    const applicationVersion = props.information?.version.trim();
    const versionLabel = applicationVersion === undefined || applicationVersion.length === 0 || applicationVersion.toLowerCase() === "unknown" ? "Version" : `v${applicationVersion}`;
    const publisherName = compact ? props.publisherShortName ?? props.publisherName ?? props.applicationName : props.publisherName ?? props.applicationName;
    const versionContent = <ApplicationFooterDetails {...props} versionLabel={versionLabel} />;
    const publisher = <Typography.Text ellipsis type="secondary">{"Designed with ❤️ by "}{publisherName}</Typography.Text>;
    const version = <HoverPopover content={versionContent} onOpenChange={(open): void =>
    {
        if (open)
        {
            props.onOpenDetails();
        }
    }} placement="topRight" styles={{ container: { borderRadius: token.borderRadiusLG, overflow: "hidden", padding: 0 } }}>
        <button aria-label={`${versionLabel}. Show application details.`} className={styles.trigger} style={{ borderBottom: `${token.lineWidth}px dotted ${token.colorTextTertiary}`, color: token.colorTextSecondary }} type="button">{versionLabel}</button>
    </HoverPopover>;

    return <AppBar compact={compact} leading={publisher} placement="bottom" trailing={version} />;
}
