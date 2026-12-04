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
    const style = status === "Saved"
        ? { color: token.colorSuccessText, background: token.colorSuccessBg, borderColor: token.colorSuccessBorder }
        : status === "Modified"
            ? { color: token.colorPrimaryText, background: token.colorPrimaryBg, borderColor: token.colorPrimaryBorder }
            : { color: token.colorTextSecondary, background: token.colorFillAlter, borderColor: token.colorBorder };

    return <footer className="form-footer">
        <FormActions {...actions} className="form-footer__buttons" />
        <span role="status" className="form-footer__status" style={style}>{status}</span>
    </footer>;
}
