import { Form } from "antd";
import type { ReactNode } from "react";
import "./FormField.css";

export interface FormFieldProps
{
    readonly children: ReactNode;
    readonly error?: string;
    readonly helperText?: string;
    readonly info?: string;
    readonly label?: string;
    readonly messageId?: string;
    readonly controlId?: string;
    readonly required?: boolean;
}

export function FormField({ children, controlId, error, helperText, info, label, messageId, required }: FormFieldProps): React.JSX.Element
{
    const errorMessage = error === undefined ? undefined : <span className="form-field__error" id={messageId} role="alert" title={error}>{error}</span>;
    const helper = error === undefined && helperText !== undefined ? <div id={messageId}>{helperText}</div> : null;
    const information = info ? <div id={messageId === undefined ? undefined : `${messageId}-info`}>{info}</div> : null;
    const extra = helper || information ? <>{helper}{information}</> : undefined;

    // Fields with helper/info text keep the message in flow, where it takes the helper line's place.
    const hasSupportingText = helperText !== undefined || Boolean(info);

    return (
        <Form.Item
            className={hasSupportingText ? "form-field form-field--with-extra" : "form-field"}
            extra={extra}
            htmlFor={controlId}
            label={label}
            layout="vertical"
            required={required}
            validateStatus={error === undefined ? undefined : "error"}
        >
            {children}
            {errorMessage}
        </Form.Item>
    );
}
