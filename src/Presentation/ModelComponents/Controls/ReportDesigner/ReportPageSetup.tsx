import { useState } from "react";
import { Alert, Form } from "antd";
import { Modal } from "#platform/controls/Modal/Modal.tsx";
import { NumericTextBox } from "#platform/controls/NumericTextBox/NumericTextBox.tsx";
import type { ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportPageSetupProps } from "./ReportPageSetupProps.ts";
import styles from "./ReportDesigner.module.css";

const MarginFields = [
    { name: "top", label: "Top (mm)", max: 297 },
    { name: "right", label: "Right (mm)", max: 210 },
    { name: "bottom", label: "Bottom (mm)", max: 297 },
    { name: "left", label: "Left (mm)", max: 210 },
] as const;

/** Edits the four printable margins of the A4 report. */
export function ReportPageSetup({ margins, onApply, onClose }: ReportPageSetupProps): React.JSX.Element
{
    const [ form ] = Form.useForm<ReportMarginsMm>();
    const [ error, setError ] = useState("");

    function apply(values: ReportMarginsMm): void
    {
        try
        {
            onApply(values);
        }
        catch (failure)
        {
            setError(failure instanceof Error ? failure.message : "The margins could not be applied.");
        }
    }

    return (
        <Modal open title="Page setup" width={380} okText="Apply" onOk={form.submit} onClose={onClose}>
            <Form form={form} layout="vertical" initialValues={margins} onFinish={apply}>
                <div className={styles.marginFields}>
                    {MarginFields.map(({ name, label, max }) => (
                        <NumericTextBox key={name} name={name} label={label} requiredMessage="Enter a margin."
                            min={0} max={max} precision={2} step={0.5} allowClear={false} />
                    ))}
                </div>
                {error === "" ? null : <Alert type="error" title={error} showIcon />}
            </Form>
        </Modal>
    );
}
