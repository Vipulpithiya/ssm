import { CheckOutlined, PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { Flex, Radio, Typography } from "antd";
import { Button } from "#platform/controls/Button/Button.tsx";
import type { ReportDesignerField } from "./PdfmeReportLayout.ts";
import { ReportBandInput } from "./ReportBandInput.tsx";
import type { ReportStationeryPanelProps } from "./ReportStationeryPanelProps.ts";
import styles from "./ReportDesigner.module.css";

/** Shows the host's tags and the print space settings beside the design. */
export function ReportStationeryPanel({ layout, fields, editable, artworkPlacement, onArtworkPlacement, onUpload, onRemoveArtwork, onPreviewPreprinted, previewing, onInsert, onResize }: ReportStationeryPanelProps): React.JSX.Element
{
    const buckets = new Map<string, ReportDesignerField[]>();
    for (const field of fields)
    {
        if (field.Group !== undefined)
        {
            const group = buckets.get(field.Group) ?? [];
            group.push(field);
            buckets.set(field.Group, group);
        }
    }
    const placedText = [ layout.pageHeader, layout.reportHeader, layout.reportFooter, layout.pageFooter ]
        .flatMap((band) => band?.elements.map((element) => element.text) ?? []);

    return <aside className={styles.stationeryPanel} aria-label="Letterhead setup">
        <Flex vertical gap="middle">
            {onUpload === undefined ? null : <Flex vertical gap={7}>
                <Typography.Text strong>{"Own artwork"}</Typography.Text>
                <Radio.Group size="small" value={artworkPlacement} disabled={!editable} aria-label="Artwork placement"
                    onChange={(event): void =>
                    {
                        onArtworkPlacement(event.target.value === "header" ? "header" : "page");
                    }}
                    options={[ { label: "Full A4", value: "page" }, { label: "Header strip", value: "header" } ]} />
                <Flex gap={4} wrap>
                    <Button size="small" disabled={!editable} icon={<UploadOutlined />} onClick={onUpload}>{"Upload letterhead"}</Button>
                    {(layout.backgroundFileId ?? "") !== "" ? <Button size="small" variant="text" disabled={!editable}
                        onClick={onRemoveArtwork}>{"Remove"}</Button> : null}
                </Flex>
            </Flex>}
            <Flex vertical gap={7}>
                <Typography.Text strong>{"Print space"}</Typography.Text>
                <div className={styles.marginFields}>
                    <ReportBandInput label="Header (mm)" definition={layout} band="pageHeader" disabled={!editable} resize={onResize} />
                    <ReportBandInput label="Footer (mm)" definition={layout} band="pageFooter" disabled={!editable} resize={onResize} />
                </div>
                {onPreviewPreprinted === undefined ? null : <Button size="small" variant="text" disabled={previewing}
                    onClick={onPreviewPreprinted}>{"Preview preprinted stationery"}</Button>}
            </Flex>
            {buckets.size === 0 ? null : <Flex vertical gap={9}>
                <Typography.Text strong>{"Available fields"}</Typography.Text>
                {Array.from(buckets, ([ group, choices ]) => <Flex key={group} vertical gap={4}>
                    <Typography.Text type="secondary">{group}</Typography.Text>
                    <Flex gap={4} wrap>
                        {choices.map((field) =>
                        {
                            const placed = placedText.some((text) => text.includes(`{${field.Value}}`));

                            return <Button key={field.Value} size="small" variant={placed ? "default" : "text"}
                                disabled={!editable} title={placed ? "Select placed field" : "Insert field"}
                                icon={placed ? <CheckOutlined aria-hidden /> : <PlusOutlined aria-hidden />}
                                onClick={(): void =>
                                {
                                    onInsert(field.Value);
                                }}>{field.Text}</Button>;
                        })}
                    </Flex>
                </Flex>)}
            </Flex>}
        </Flex>
    </aside>;
}
