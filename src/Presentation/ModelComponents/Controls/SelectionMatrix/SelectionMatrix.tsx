import { theme } from "antd";
import { Fragment, useCallback, useDeferredValue, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { defaultRangeExtractor, type Range } from "@tanstack/react-virtual";
import { VirtualViewportStore, type VirtualViewportOptions } from "#platform/shared/Virtualization/VirtualViewportStore.ts";
import { Checkbox } from "#platform/controls/Checkbox/Checkbox.tsx";
import { Highlighter } from "#platform/controls/Highlighter/Highlighter.tsx";
import { ScrollBar } from "#platform/controls/ScrollBar/ScrollBar.tsx";
import { createSearchText, createSearchTokens, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import type { SelectionMatrixProps, SelectionMatrixRow } from "./SelectionMatrixProps.ts";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";

/** Renders available selections without creating checkbox controls for unavailable combinations. */
export function SelectionMatrix(props: SelectionMatrixProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const search = useDeferredValue(props.search);
    const tokens = useMemo(() => createSearchTokens(search), [ search ]);
    const hasSearch = tokens.length > 0;
    const indexedRows = useMemo(() => hasSearch ? props.rows.map((row) =>
    {
        const values = [ row.label, ...row.searchValues ?? [] ];
        for (const column of props.columns)
        {
            if (row.availableColumns.has(column.key))
            {
                values.push(column.label);
            }
        }

        return { row, searchText: createSearchText(values) };
    }) : [], [ hasSearch, props.columns, props.rows ]);
    const rows = useMemo(() =>
    {
        if (tokens.length === 0)
        {
            return props.rows;
        }
        const matches: SelectionMatrixRow[] = [];
        for (const entry of indexedRows)
        {
            if (matchesSearchText(entry.searchText, tokens))
            {
                matches.push(entry.row);
            }
        }

        return matches;
    }, [ indexedRows, props.rows, tokens ]);
    const scrollElement = useRef<HTMLDivElement>(null);
    const header = useRef<HTMLTableSectionElement>(null);
    const [ headerHeight, setHeaderHeight ] = useState(0);
    const [ focusedKey, setFocusedKey ] = useState<string | null>(null);
    const focusedIndex = useMemo(() => focusedKey === null ? -1 : rows.findIndex((row) => row.key === focusedKey), [ focusedKey, rows ]);
    const rangeExtractor = useCallback((range: Range): number[] =>
    {
        const indexes = defaultRangeExtractor(range);
        if (focusedIndex >= 0)
        {
            for (const index of [ focusedIndex - 1, focusedIndex, focusedIndex + 1 ])
            {
                if (index >= 0 && index < range.count && !indexes.includes(index))
                {
                    indexes.push(index);
                }
            }
            indexes.sort((left, right) => left - right);
        }

        return indexes;
    }, [ focusedIndex ]);
    const virtual = rows.length > 50;
    const options = useMemo<VirtualViewportOptions>(() => ({
        count: rows.length,
        enabled: virtual,
        estimateSize: (): number => 48,
        getItemKey: (index): string | number => rows[index]?.key ?? index,
        scrollElementRef: scrollElement,
        initialRect: { height: 480, width: 0 },
        overscan: 5,
        rangeExtractor,
        scrollMargin: headerHeight,
        useAnimationFrameWithResizeObserver: true,
    }), [ rows, virtual, rangeExtractor, headerHeight, scrollElement ]);
    const [ store ] = useState(() => new VirtualViewportStore(options));
    const { items, totalSize } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
    useLayoutEffect((): void =>
    {
        store.setOptions(options);
    }, [ options, store ]);
    useLayoutEffect(() =>
    {
        if (header.current === null || !virtual)
        {
            return undefined;
        }
        const measure = (): void =>
        {
            setHeaderHeight(header.current?.clientHeight ?? 0);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(header.current);

        return (): void =>
        {
            observer.disconnect();
        };
    }, [ virtual ]);
    const mountedRows = virtual ? items.flatMap((item) =>
    {
        const row = rows[item.index];

        return row === undefined ? [] : [ { row, index: item.index } ];
    }) : rows.map((row, index) => ({ row, index }));
    const tail = virtual ? Math.max(0, totalSize - ((items.at(-1)?.end ?? headerHeight) - headerHeight)) : 0;
    const border = `1px solid ${token.colorBorderSecondary}`;

    return (
        <ScrollBar ref={scrollElement} ariaLabel={props.ariaLabel} horizontal maxHeight="100%">
            <table aria-busy={search !== props.search} aria-label={props.ariaLabel} aria-rowcount={rows.length + 1} style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%", tableLayout: "fixed", width: 220 + props.columns.length * 120 }}>
                <colgroup><col style={{ width: 220 }} />{props.columns.map((column) => <col key={column.key} style={{ width: 120 }} />)}</colgroup>
                <thead ref={header}>
                    <tr>
                        <th scope="col" style={{ background: token.colorBgElevated, borderBottom: border, borderRight: border, insetInlineStart: 0, padding: token.paddingSM, position: "sticky", textAlign: "start", top: 0, zIndex: 3 }}>{props.rowLabel}</th>
                        {props.columns.map((column) => <th key={column.key} scope="col" style={{ background: token.colorBgElevated, borderBottom: border, borderRight: border, padding: token.paddingSM, position: "sticky", top: 0, zIndex: 2 }}>
                            <Highlighter text={column.label} tokens={tokens} />
                        </th>)}
                    </tr>
                </thead>
                <tbody>
                    {mountedRows.map(({ row, index }, mountedIndex) =>
                    {
                        const before = mountedIndex === 0 ? headerHeight : items[mountedIndex - 1]?.end ?? headerHeight;
                        const gap = virtual ? Math.max(0, (items[mountedIndex]?.start ?? before) - before) : 0;

                        return <Fragment key={row.key}>
                            {gap > 0 ? <tr aria-hidden="true"><td aria-label="Unrendered rows" colSpan={props.columns.length + 1} style={{ height: gap, padding: 0 }} /></tr> : null}
                            <tr aria-rowindex={index + 2} data-index={index} ref={virtual ? store.measureElement : undefined} onFocusCapture={(): void =>
                            {
                                setFocusedKey(row.key);
                            }}>
                                <th scope="row" style={{ background: token.colorBgContainer, borderBottom: border, borderRight: border, fontWeight: token.fontWeightStrong, insetInlineStart: 0, overflowWrap: "anywhere", padding: token.paddingSM, position: "sticky", textAlign: "start", zIndex: 1 }}>
                                    <Highlighter text={row.label} tokens={tokens} />
                                </th>
                                {props.columns.map((column) => <td key={column.key} style={{ borderBottom: border, borderRight: border, padding: token.paddingSM, textAlign: "center" }}>
                                    {row.availableColumns.has(column.key)
                                        ? <Checkbox aria-label={`${row.label}: ${column.label}`} checked={props.isChecked(row.key, column.key)} disabled={props.disabled === true || row.disabledColumns?.has(column.key) === true && !props.isChecked(row.key, column.key)} onChange={(event): void =>
                                        {
                                            props.onChange(row.key, column.key, event.target.checked);
                                        }} />
                                        : <Tooltip title="Unavailable"><span aria-label={`${column.label} unavailable for ${row.label}`} style={{ color: token.colorTextTertiary }}>{"—"}</span></Tooltip>}
                                </td>)}
                            </tr></Fragment>;
                    })}
                    {tail > 0 ? <tr aria-hidden="true"><td aria-label="Unrendered rows" colSpan={props.columns.length + 1} style={{ height: tail, padding: 0 }} /></tr> : null}
                </tbody>
            </table>
            {rows.length === 0 ? <output style={{ display: "block", padding: token.paddingLG, textAlign: "center" }}>{tokens.length > 0 ? props.noMatchesText : props.emptyText}</output> : null}
        </ScrollBar>
    );
}
