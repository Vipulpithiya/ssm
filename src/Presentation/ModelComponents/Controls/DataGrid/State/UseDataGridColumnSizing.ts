import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import type { ColumnSizingState, Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Updates only grid geometry during native resizing and commits preferences after release. */
export function useDataGridColumnSizing<TRow extends DataGridRow = DataGridRow>(renderTable: Table<DataGridFeatures<TRow>, TRow>, preferences: DataGridPreferences, setPreferences: (next: DataGridPreferences) => void, containerRef: RefObject<HTMLDivElement | null>): (sizes: ColumnSizingState) => void
{
    const table = renderTable.getAllLeafColumns()[0]?.table ?? renderTable;
    const headerGroups = table.getHeaderGroups();
    const appliedSizes = useRef(preferences.columnSizes);
    const committedSizes = useRef<ColumnSizingState | null>(null);
    const automatic = useRef(false);
    const applyAutomaticSizes = useCallback((sizes: ColumnSizingState): void =>
    {
        const current = table.atoms.columnSizing.get();
        if (Object.keys(sizes).every((key) => sizes[key] === current[key]))
        {
            return;
        }
        automatic.current = true;
        try
        {
            table.setColumnSizing({ ...current, ...sizes });
            committedSizes.current = table.atoms.columnSizing.get();
        }
        catch (error)
        {
            automatic.current = false;
            throw error;
        }
        automatic.current = false;
    }, [ table ]);
    useLayoutEffect(() =>
    {
        const container = containerRef.current;
        if (container === null)
        {
            return undefined;
        }
        committedSizes.current = committedSizes.current ?? table.atoms.columnSizing.get();
        if (appliedSizes.current !== preferences.columnSizes)
        {
            appliedSizes.current = preferences.columnSizes;
            applyAutomaticSizes({ ...preferences.columnSizes });
            committedSizes.current = table.atoms.columnSizing.get();
        }
        const variables = new Set<string>();
        const setSize = (name: string, value: number): void =>
        {
            variables.add(name);
            container.style.setProperty(name, `${value}px`);
        };
        const applyGeometry = (): void =>
        {
            setSize("--grid-width", headerGroups[0]?.headers.reduce((width, header) => width + header.getSize(), 0) ?? table.getTotalSize());
            for (const column of table.getAllLeafColumns())
            {
                const index = column.columnDef.meta?.layoutIndex;
                if (index !== undefined)
                {
                    const pinned = column.getIsPinned();
                    setSize(`--grid-c${index}-width`, column.getSize());
                    setSize(`--grid-c${index}-start`, pinned === "start" ? column.getStart("start") : 0);
                    setSize(`--grid-c${index}-end`, pinned === "end" ? column.getAfter("end") : 0);
                }
            }
        };
        const commit = (): void =>
        {
            const sizes = table.atoms.columnSizing.get();
            if (!automatic.current && table.atoms.columnResizing.get().isResizingColumn === false && sizes !== committedSizes.current)
            {
                const changed = Object.fromEntries(Object.entries(sizes).filter(([ key, width ]) => width !== committedSizes.current?.[key]));
                committedSizes.current = sizes;
                if (Object.keys(changed).length > 0)
                {
                    setPreferences({ ...preferences, columnSizes: { ...preferences.columnSizes, ...changed } });
                }
            }
        };
        const sizingSubscription = table.atoms.columnSizing.subscribe((): void =>
        {
            applyGeometry();
            commit();
        });
        const resizingSubscription = table.atoms.columnResizing.subscribe(commit);
        applyGeometry();

        return (): void =>
        {
            sizingSubscription.unsubscribe();
            resizingSubscription.unsubscribe();
            for (const variable of variables)
            {
                container.style.removeProperty(variable);
            }
        };
    }, [ applyAutomaticSizes, containerRef, headerGroups, preferences, setPreferences, table ]);

    return applyAutomaticSizes;
}
