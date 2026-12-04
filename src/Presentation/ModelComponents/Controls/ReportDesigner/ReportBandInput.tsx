import { useId, useState } from "react";
import { Flex } from "antd";
import { NumericTextBox } from "#platform/controls/NumericTextBox/NumericTextBox.tsx";
import { reportBandHeightRange } from "./ReportPrintSpace.ts";
import type { ReportBandInputProps } from "./ReportBandInputProps.ts";

/** Renders the validated height input for an individual report band. */
export function ReportBandInput({ label, definition, band, disabled, resize }: ReportBandInputProps): React.JSX.Element
{
    const id = useId();
    const value = definition[band]?.heightMm ?? 0;
    const [ pending, setPending ] = useState<number | null>(null);
    const { minimum, maximum } = reportBandHeightRange(definition, band);

    return <Flex vertical gap={4}>
        <label htmlFor={id}>{label}</label>
        <NumericTextBox id={id} value={pending ?? value} min={minimum} max={Math.max(minimum, maximum)}
            precision={3} step={0.5} allowClear={false} disabled={disabled || minimum > maximum}
            onChange={setPending} onPressEnter={(event): void =>
            {
                event.currentTarget.blur();
            }} onBlur={(): void =>
            {
                if (pending !== null && pending !== value)
                {
                    resize(band, pending);
                }
                setPending(null);
            }} />
    </Flex>;
}
