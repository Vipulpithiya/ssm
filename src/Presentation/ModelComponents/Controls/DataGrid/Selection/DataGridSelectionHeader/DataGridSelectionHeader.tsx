import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Checkbox } from "antd";
import { Subscribe } from "@tanstack/react-table";
import { useContext, useMemo } from "react";
import { DataGridSelectionScope } from "#platform/controls/DataGrid/Selection/DataGridSelectionScope.ts";
import type { DataGridSelectionHeaderProps } from "./DataGridSelectionHeaderProps.ts";

/** Selects filtered loaded leaf rows, including local pages but never unloaded server rows. */
export function DataGridSelectionHeader<TRow extends DataGridRow = DataGridRow>(props: DataGridSelectionHeaderProps<TRow>): React.JSX.Element
{
    const model = props.table.getPrePaginatedRowModel();
    const canSelect = props.table.options.enableRowSelection;
    const scope = useContext(DataGridSelectionScope);
    const eligibleIds = useMemo(() =>
    {
        if (scope !== null)
        {
            return scope;
        }
        const ids = new Set<string>();
        for (const row of model.flatRows)
        {
            if (row.subRows.length === 0 && (typeof canSelect === "function" ? canSelect(row) : canSelect !== false))
            {
                ids.add(row.id);
            }
        }

        return ids;
    }, [ model, canSelect, scope ]);

    return (
        <Subscribe source={props.table.atoms.rowSelection}>
            {(selection) =>
            {
                const selectedCount = Object.keys(selection).reduce((count, id) => count + (selection[id] === true && eligibleIds.has(id) ? 1 : 0), 0);
                const allSelected = eligibleIds.size > 0 && selectedCount === eligibleIds.size;
                const someSelected = selectedCount > 0;

                return <Checkbox
                    aria-label={props.label}
                    checked={allSelected}
                    disabled={eligibleIds.size === 0}
                    indeterminate={someSelected && !allSelected}
                    styles={{ root: props.touchTarget === true ? { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 44 } : {} }}
                    onChange={(): void =>
                    {
                        props.table.setRowSelection((current) =>
                        {
                            const next = Object.fromEntries(Object.entries(current).filter(([ id ]) => !allSelected || !eligibleIds.has(id)));
                            for (const id of eligibleIds)
                            {
                                if (!allSelected)
                                {
                                    next[id] = true;
                                }
                            }

                            return next;
                        });
                    }}
                />;
            }}
        </Subscribe>
    );
}
