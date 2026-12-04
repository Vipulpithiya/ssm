import { Checkbox } from "antd";
import { InfoTooltip } from "../InfoTooltip/InfoTooltip";
import "./CheckBox.css";

export interface CheckBoxProps
{
    readonly ariaLabel?: string;
    readonly checked?: boolean;
    readonly defaultChecked?: boolean;
    readonly indeterminate?: boolean;
    readonly info?: string;
    readonly disabled?: boolean;
    readonly id?: string;
    readonly label?: string;
    readonly name?: string;
    readonly required?: boolean;
    readonly tabIndex?: number;
    readonly onChange?: (checked: boolean) => void;
}

export function CheckBox({ ariaLabel, info, label, onChange, ...props }: CheckBoxProps): React.JSX.Element
{
    const box = (
        <Checkbox {...props} aria-label={ariaLabel} onChange={(event): void => onChange?.(event.target.checked)}>
            {label}
        </Checkbox>
    );

    return info ? (
        <span className="check-box-field">
            {box}
            <InfoTooltip label={`About ${label ?? ariaLabel ?? "option"}`} text={info} fit />
        </span>
    ) : box;
}
