import { theme } from "antd";
import { FormActions, type FormActionsProps } from "../FormActions/FormActions";
import "./FormFooter.css";

export type FormStatus = "Unchanged" | "Modified" | "Saved";

type FormFooterProps = Omit<FormActionsProps, "className"> & {
    readonly status: FormStatus;
};

export function FormFooter({ status, ...actions }: FormFooterProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const color = status === "Saved" ? token.colorSuccess : status === "Modified" ? token.colorPrimary : token.colorTextQuaternary;

    return <footer className="form-footer">
        <FormActions {...actions} className="form-footer__buttons" />
        <span role="status" className="form-footer__status" style={{ "--form-status": color } as React.CSSProperties}>{status}</span>
    </footer>;
}
