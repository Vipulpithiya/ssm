import { theme } from "antd";
import { useId, useState } from "react";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import { MarkdownViewer } from "#platform/controls/MarkdownViewer/MarkdownViewer.tsx";
import { SegmentedControl } from "#platform/controls/SegmentedControl/SegmentedControl.tsx";
import { TextArea } from "#platform/controls/TextArea/TextArea.tsx";
import type { MarkdownEditorProps } from "./MarkdownEditorProps.ts";

/** Composes the shared text field and safe Markdown preview without owning submission. */
export function MarkdownEditor(props: MarkdownEditorProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const generatedId = useId();
    const id = props.id ?? generatedId;
    const [ mode, setMode ] = useState<"write" | "preview">("write");

    return (
        <FormField label={props.label} description={props.description} htmlFor={id}>
            <div style={{ border: `${token.lineWidth}px solid ${token.colorBorder}`, borderRadius: token.borderRadiusLG, background: token.colorBgContainer, overflow: "hidden" }}>
                <fieldset aria-label="Markdown editor mode" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: token.marginSM, margin: 0, border: 0, padding: token.paddingSM, borderBottom: `${token.lineWidth}px solid ${token.colorBorderSecondary}` }}>
                    <SegmentedControl<"write" | "preview"> options={[ { label: "Write", value: "write" }, { label: "Preview", value: "preview" } ]} value={mode} onChange={setMode} disabled={props.disabled ?? false} size="small" />
                    {props.maxLength === undefined ? null : <span style={{ color: token.colorTextSecondary, fontSize: token.fontSizeSM }}>{`${props.value.length.toLocaleString()} / ${props.maxLength.toLocaleString()}`}</span>}
                </fieldset>
                {mode === "write" ? (
                    <TextArea id={id} value={props.value} onChange={(event): void =>
                    {
                        props.onChange(event.target.value);
                    }} disabled={props.disabled ?? false} autoSize={{ minRows: 4, maxRows: 10 }} variant="borderless" allowClear={false} {...(props.maxLength === undefined ? {} : { maxLength: props.maxLength })} {...(props.placeholder === undefined ? {} : { placeholder: props.placeholder })} />
                ) : (
                    <section aria-label="Markdown preview" style={{ minHeight: 112, padding: token.padding }}>
                        {props.value.trim().length === 0 ? <span style={{ color: token.colorTextSecondary }}>{"Nothing to preview yet."}</span> : <MarkdownViewer content={props.value} />}
                    </section>
                )}
            </div>
        </FormField>
    );
}
