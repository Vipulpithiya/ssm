import { SaveOutlined, UndoOutlined } from "@ant-design/icons";
import { Button } from "#platform/controls/Button/Button.tsx";

export interface FormActionsProps
{
    readonly className?: string;
    readonly saveLabel: string;
    readonly resetLabel?: string;
    readonly saveDisabled: boolean;
    readonly resetDisabled: boolean;
    readonly saving?: boolean;
    /** Omit to submit the enclosing form. */
    readonly onSave?: () => void;
    readonly onReset: () => void;
}

export function FormActions({ className, saveLabel, resetLabel = "Reset", saveDisabled, resetDisabled, saving = false, onSave, onReset }: FormActionsProps): React.JSX.Element
{
    return <div className={className}>
        <Button variant="primary" htmlType={onSave ? "button" : "submit"} icon={<SaveOutlined aria-hidden="true" />}
            disabled={saveDisabled} isLoading={saving} onClick={onSave}>{saveLabel}</Button>
        <Button icon={<UndoOutlined aria-hidden="true" />} disabled={resetDisabled} onClick={onReset}>{resetLabel}</Button>
    </div>;
}
