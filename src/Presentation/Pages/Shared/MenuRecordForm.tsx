import type { FormEvent, ReactNode } from "react";
import type { MenuNode } from "@/Domain/Navigation/Index";
import { renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import { FormFooter, type FormStatus } from "@/Presentation/ModelComponents/FormFooter/FormFooter";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";
import { ScreenHeading } from "@/Presentation/ModelComponents/ScreenHeading/ScreenHeading";
import { ScreenPage } from "./ScreenPage";
import "./MenuRecordForm.css";

interface MenuRecordFormProps
{
    readonly menu: MenuNode;
    readonly activeActionCode: string | null;
    readonly title: string;
    readonly children: ReactNode;
    readonly wide?: boolean;
    readonly loading: boolean;
    readonly loadError?: string;
    readonly isNew: boolean;
    readonly changed: boolean;
    readonly saving: boolean;
    readonly status: FormStatus;
    readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    readonly onReset: () => void;
}

export function MenuRecordForm({ menu, activeActionCode, title, children, wide, loading, loadError,
    isNew, changed, saving, status, onSubmit, onReset }: MenuRecordFormProps): React.JSX.Element
{
    const action = menu.actions.find((item) => item.code === activeActionCode);
    const icon = renderDatabaseIcon(menu.icon, action?.icon);

    return <ScreenPage menu={menu} activeActionCode={activeActionCode} heading={<ScreenHeading title={title} icon={icon} />}>
        {loading ? <PageLoader label="Loading record details…" />
            : loadError ? <div className="menu-record-form__fields"><Message severity="error">{loadError}</Message></div>
                : <form aria-label={title} noValidate onSubmit={onSubmit}>
                    <div className={wide ? "menu-record-form__fields menu-record-form__fields--wide" : "menu-record-form__fields"}>
                        {children}
                    </div>
                    <FormFooter status={status} saveLabel={isNew ? "Save" : "Update"}
                        saveDisabled={saving || !changed} resetDisabled={saving || !changed} onReset={onReset} />
                </form>}
    </ScreenPage>;
}
