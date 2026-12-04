import { Form } from "antd";
import type { ReactNode } from "react";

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
    const errorMessage = error === undefined ? undefined : <span id={messageId} role="alert">{error}</span>;
    const helper = error === undefined && helperText !== undefined ? <div id={messageId}>{helperText}</div> : null;
    const information = info ? <div id={messageId === undefined ? undefined : `${messageId}-info`}>{info}</div> : null;

    return (
        <Form.Item
            className="form-field"
            extra={helper || information ? <>{helper}{information}</> : undefined}
            help={errorMessage}
            htmlFor={controlId}
            label={label}
            layout="vertical"
            required={required}
            validateStatus={error === undefined ? undefined : "error"}
        >
            {children}
        </Form.Item>
    );
}
