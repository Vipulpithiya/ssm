import { SearchOutlined } from "@ant-design/icons";
import { AutoComplete, theme, type AutoCompleteProps } from "antd";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Modal } from "#platform/controls/Modal/Modal.tsx";
import { Highlighter } from "#platform/controls/Highlighter/Highlighter.tsx";
import { createSearchText, createSearchTokens, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import type { SearchDialogItem, SearchDialogKey, SearchDialogProps } from "./SearchDialogProps.ts";

interface SearchDialogOption<TKey extends SearchDialogKey>
{
    readonly "aria-label": string;

    readonly item: SearchDialogItem<TKey>;

    readonly label: string;

    readonly value: string;
}

interface SearchDialogRequest
{
    readonly query: string;
}

/** Uses the common search/highlighting rules and Ant Design's accessible keyboard selection. */
export function SearchDialog<TKey extends SearchDialogKey = SearchDialogKey>(props: SearchDialogProps<TKey>): React.JSX.Element
{
    if (props.searchMode === "remote" && props.onSearch === undefined)
    {
        throw new Error("Remote search dialogs require an onSearch callback.");
    }
    const { token } = theme.useToken();
    const { onSearch, open } = props;
    const placement = props.compact === true ? { centered: false, style: { top: "12dvh" } } : { centered: true };
    const [ query, setQuery ] = useState("");
    const input = useRef<ComponentRef<typeof AutoComplete>>(null);
    const [ queuedSearch, setQueuedSearch ] = useState<SearchDialogRequest | null>(null);
    const cancelledSearch = useRef<SearchDialogRequest | null>(null);
    useEffect(() =>
    {
        if (!open)
        {
            cancelledSearch.current = queuedSearch;

            return undefined;
        }
        if (onSearch === undefined || queuedSearch === null || queuedSearch === cancelledSearch.current)
        {
            return undefined;
        }
        const timeout = setTimeout((): void =>
        {
            setQueuedSearch(null);
            onSearch(queuedSearch.query);
        }, Math.max(0, props.searchDelayMilliseconds ?? 200));

        return (): void =>
        {
            clearTimeout(timeout);
        };
    }, [ onSearch, open, props.searchDelayMilliseconds, queuedSearch ]);
    const changeQuery = (value: string): void =>
    {
        setQuery(value);
        setQueuedSearch(open && onSearch !== undefined ? { query: value.trim() } : null);
    };
    const index = useMemo(() => open ? props.items.map((item) => ({ item, text: createSearchText([ item.title, item.description, ...item.searchValues ?? [] ]) })) : [], [ open, props.items ]);
    const deferredQuery = useDeferredValue(query);
    const filterQuery = props.searchMode === "remote" ? query : deferredQuery;
    const tokens = useMemo(() => createSearchTokens(filterQuery), [ filterQuery ]);
    const matches = useMemo(() => tokens.length === 0 && props.showResultsOnEmpty === false ? [] : props.searchMode === "remote" ? index : index.filter((entry): boolean => matchesSearchText(entry.text, tokens)), [ index, props.searchMode, props.showResultsOnEmpty, tokens ]);
    const options = useMemo<SearchDialogOption<TKey>[]>(() => matches.map(({ item }, itemIndex) => ({
        "aria-label": item.description === undefined ? item.title : `${item.title} ${item.description}`,
        item,
        label: item.title,
        value: String(itemIndex),
    })), [ matches ]);
    const optionRender = useCallback<NonNullable<AutoCompleteProps<string, SearchDialogOption<TKey>>["optionRender"]>>(({ data }) => (
        <div style={{ paddingBlock: token.paddingXXS, whiteSpace: "normal" }}>
            <div><Highlighter text={data.item.title} tokens={tokens} /></div>
            {data.item.description === undefined ? null : <small style={{ color: token.colorTextSecondary }}><Highlighter text={data.item.description} tokens={tokens} /></small>}
        </div>
    ), [ token.colorTextSecondary, token.paddingXXS, tokens ]);
    const close = (): void =>
    {
        if (props.busy === true)
        {
            return;
        }
        setQueuedSearch(null);
        setQuery("");
        props.onClose();
    };

    return (
        <Modal {...placement} open={props.open} onClose={close} title={props.title} busy={props.busy === true} closable={props.compact !== true} footer={null} width={640}
            styles={{ header: props.compact === true ? { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" } : {} }}
            afterOpenChange={(opened): void =>
            {
                if (opened)
                {
                    input.current?.focus();
                }
                else
                {
                    setQueuedSearch(null);
                    setQuery("");
                }
            }}>
            <AutoComplete<string, SearchDialogOption<TKey>>
                ref={input}
                aria-label={props.searchLabel}
                aria-busy={props.searchMode !== "remote" && query !== deferredQuery}
                allowClear
                backfill={false}
                defaultActiveFirstOption
                disabled={props.busy === true}
                showSearch={{ filterOption: false, onSearch: changeQuery }}
                options={options}
                optionRender={optionRender}
                virtual
                placeholder={props.searchLabel}
                prefix={<SearchOutlined aria-hidden="true" />}
                size="large"
                open={props.open && matches.length > 0}
                value={query}
                styles={{ root: { width: "100%" } }}
                onChange={(value): void =>
                {
                    if (value.length === 0)
                    {
                        changeQuery("");
                    }
                }}
                onSelect={(key): void =>
                {
                    const selected = matches[Number(key)];
                    if (props.busy !== true && selected !== undefined && (props.searchMode === "remote" || query === deferredQuery))
                    {
                        setQueuedSearch(null);
                        props.onSelect(selected.item);
                    }
                }}
                onInputKeyDown={(event): void =>
                {
                    if (event.key === "Escape")
                    {
                        event.preventDefault();
                        event.stopPropagation();
                        close();
                    }
                }} />
            {matches.length === 0 && (tokens.length > 0 || props.showResultsOnEmpty !== false) ? <output style={{ display: "block", color: token.colorTextSecondary, marginTop: token.marginSM }}>{props.emptyDescription}</output> : null}
        </Modal>
    );
}
