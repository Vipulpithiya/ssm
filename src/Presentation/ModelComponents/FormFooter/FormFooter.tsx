import { theme } from "antd";
import { FormActions, type FormActionsProps } from "../FormActions/FormActions";
import "./FormFooter.css";

export type FormStatus = "Unchanged" | "Modified" | "Saved";

type FormFooterProps = Omit<FormActionsProps, "className"> & {
    readonly status: FormStatus;
};

/** Standard form action order: Save/Update, Reset, then the draft status. */
export function FormFooter({ status, ...actions }: FormFooterProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const modified = status === "Modified";
    const color = status === "Saved" ? token.colorSuccess : token.colorTextQuaternary;

    return <footer className="form-footer">
        <FormActions {...actions} className="form-footer__buttons" />
        <span role="status" className={modified ? "form-footer__status form-footer__status--unsaved" : "form-footer__status"} style={{ "--form-status": color } as React.CSSProperties}>{modified ? "Unsaved changes" : status}</span>
    </footer>;
}
