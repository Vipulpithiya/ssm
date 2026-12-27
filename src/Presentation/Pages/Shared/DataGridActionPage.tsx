import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { DataGridCommand, DataGridConfiguration } from "@/Domain/DataGrid/DataGridModel";
import { dataGridRecordTarget } from "@/Application/Navigation/DataGridRecordRoute";
import { useLoadingTransition } from "@/Application/Navigation/UseLoadingTransition";
import type { MenuAction, MenuNode } from "@/Domain/Navigation/Index";
import { DataGrid } from "@/Presentation/ModelComponents/DataGrid/DataGrid";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { ScreenPage } from "./ScreenPage";

export interface DataGridActionPageProps {
    readonly menu: MenuNode;
    readonly action: MenuAction;
    readonly queryString: string;
}

/** Shared host for *all* authorized DataGrid?QString= menu actions, even future menus without a React page. */
export function DataGridActionPage({ menu, action, queryString }: DataGridActionPageProps): React.JSX.Element
{
    const navigate = useNavigate();
    const startNavigation = useLoadingTransition();
    const [ notice, setNotice ] = useState<string | null>(null);
    const onCommand = (command: DataGridCommand, configuration: DataGridConfiguration): void =>
    {
        setNotice(null);
        if (command.kind === "edit")
        {
            const target = dataGridRecordTarget(configuration.editRoute, command.key);
            if (target !== null)
            {
                const gridRecord = { menuCode: menu.code, actionCode: action.code, key: command.key };
                startNavigation(() => { void navigate(target, { state: { gridRecord } }); });
                return;
            }
        }
        // Do not perform destructive mutations or credential resets until a dedicated
        // authenticated and permission-checked UTCLSDMAPI endpoint is implemented.
        setNotice(command.kind === "delete" ? "Delete requires a dedicated authorized UTCLSDMAPI endpoint. No record was changed."
            : command.kind === "reset-password" ? "Password reset requires a dedicated authorized UTCLSDMAPI endpoint. No password was changed."
                : command.kind === "print" ? "Printing is not configured for this Grid."
                    : "There is no authorized editor route for this record.");
    };
    return <ScreenPage menu={menu} className="screen-page--data-grid" activeActionCode={action.code}>
        {notice ? <Message severity="warning">{notice}</Message> : null}
        <DataGrid queryString={queryString} onCommand={onCommand} />
    </ScreenPage>;
}
