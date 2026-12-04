import { SyncOutlined } from "@ant-design/icons";
import { Button, Divider, Flex, Select, Tag, Typography, type SelectProps } from "antd";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Highlighter } from "#platform/controls/Highlighter/Highlighter.tsx";
import { createSearchText, createSearchTokens, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import { useDebouncedValue } from "#platform/shared/Search/UseDebouncedValue.ts";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";
import type { SearchableSelectProps } from "./SearchableSelectProps.ts";

const CountSeparator = " / ";
const LabelSeparator = " ";
const DefaultSearchDelayMilliseconds = 200;
const ValueCodePrefix = " [";
const ValueCodeSuffix = "]";

interface SelectSearchRequest
{
    readonly query: string;
}

interface IndexedSelectOption<TValue extends SelectValue>
{
    readonly disabled: boolean;

    readonly image?: React.ReactNode;

    readonly label: string;

    readonly searchText: string;

    readonly value: TValue;
}

function createAntSelectProps<TValue extends SelectValue, TSelectedValue>(props: SearchableSelectProps<TValue, TSelectedValue>, visibleOptions: IndexedSelectOption<TValue>[], optionRender: NonNullable<SelectProps<TSelectedValue, IndexedSelectOption<TValue>>["optionRender"]>, popupRender: NonNullable<SelectProps<TSelectedValue, IndexedSelectOption<TValue>>["popupRender"]>): SelectProps<TSelectedValue, IndexedSelectOption<TValue>>
{
    const tagRender: NonNullable<SelectProps<TSelectedValue, IndexedSelectOption<TValue>>["tagRender"]> = ({ value, label, closable, onClose }) => <Tag closable={props.disabled !== true && (closable || props.options.some((option) => option.Value === value && option.removable === true))} onClose={onClose} onMouseDown={(event): void =>
    {
        event.preventDefault();
        event.stopPropagation();
    }}>{label}</Tag>;

    return {
        allowClear: props.allowClear ?? true,
        disabled: props.disabled ?? false,
        loading: props.loading ?? false,
        optionRender,
        options: visibleOptions,
        popupRender,
        virtual: true,
        ...(props.onChange === undefined ? {} : { onChange: props.onChange }),
        ...(props.ariaLabel === undefined ? {} : { "aria-label": props.ariaLabel }),
        ...(props.id === undefined ? {} : { id: props.id }),
        ...(props.maxCount === undefined ? {} : { maxCount: props.maxCount }),
        ...(props.maxTagCount === undefined ? {} : { maxTagCount: props.maxTagCount }),
        ...(props.mode === undefined ? {} : { mode: props.mode }),
        ...(props.placeholder === undefined ? {} : { placeholder: props.placeholder }),
        ...(props.size === undefined ? {} : { size: props.size }),
        ...(props.status === undefined ? {} : { status: props.status }),
        ...(props.mode !== "multiple" || !props.options.some((option) => option.removable === true) ? {} : { tagRender }),
        ...(props.name !== undefined || props.value === undefined ? {} : { value: props.value }),
    };
}

/** Renders indexed local search or application-owned remote search with virtualized Ant Design options. */
export function SearchableSelect<TValue extends SelectValue, TSelectedValue>(props: SearchableSelectProps<TValue, TSelectedValue>): React.JSX.Element
{
    const { onSearch, searchMode } = props;
    if (searchMode === "remote" && onSearch === undefined)
    {
        throw new Error("Remote select search requires an onSearch callback.");
    }

    const [ searchQuery, setSearchQuery ] = useState("");
    const searchDelayMilliseconds = Math.max(0, props.searchDelayMilliseconds ?? DefaultSearchDelayMilliseconds);
    const debouncedQuery = useDebouncedValue(searchQuery, searchDelayMilliseconds);
    const deferredQuery = useDeferredValue(debouncedQuery);
    const normalizedQuery = (searchMode === "remote" ? searchQuery : deferredQuery).trim();
    const tokens = useMemo(() => props.showSearch === false ? [] : createSearchTokens(normalizedQuery), [ normalizedQuery, props.showSearch ]);
    const indexedOptions = useMemo<IndexedSelectOption<TValue>[]>(() => props.options.map((option): IndexedSelectOption<TValue> => ({
        disabled: option.disabled ?? false,
        image: option.image,
        label: option.Text,
        searchText: createSearchText([ option.Text, option.Value, ...(option.searchValues ?? []) ]),
        value: option.Value,
    })), [ props.options ]);
    const minimumSearchLength = Math.max(0, props.minimumSearchLength ?? 1);
    const isRemoteQueryTooShort = searchMode === "remote"
        && normalizedQuery.length > 0
        && normalizedQuery.length < minimumSearchLength;
    const visibleOptions = useMemo(() =>
    {
        if (isRemoteQueryTooShort)
        {
            return [];
        }
        if (searchMode === "remote" || tokens.length === 0)
        {
            return indexedOptions;
        }

        return indexedOptions.filter((option): boolean => matchesSearchText(option.searchText, tokens));
    }, [ indexedOptions, isRemoteQueryTooShort, searchMode, tokens ]);
    const [ remoteQuery, setRemoteQuery ] = useState<SelectSearchRequest | null>(null);
    const popupOpen = useRef(false);
    useEffect(() =>
    {
        if (remoteQuery === null || searchMode !== "remote" || onSearch === undefined || remoteQuery.query !== searchQuery.trim() || remoteQuery.query.length > 0 && remoteQuery.query.length < minimumSearchLength)
        {
            return undefined;
        }
        const timeout = setTimeout((): void =>
        {
            setRemoteQuery(null);
            if (popupOpen.current)
            {
                onSearch(remoteQuery.query);
            }
        }, searchDelayMilliseconds);

        return (): void =>
        {
            clearTimeout(timeout);
        };
    }, [ minimumSearchLength, onSearch, remoteQuery, searchDelayMilliseconds, searchMode, searchQuery ]);
    const handleSearch = useCallback((query: string): void =>
    {
        setSearchQuery(query);
        if (searchMode !== "remote" || onSearch === undefined)
        {
            return;
        }

        const normalizedRemoteQuery = query.trim();
        if (normalizedRemoteQuery.length === 0 && !popupOpen.current)
        {
            return;
        }
        setRemoteQuery(normalizedRemoteQuery.length === 0 || normalizedRemoteQuery.length >= minimumSearchLength ? { query: normalizedRemoteQuery } : null);
    }, [ minimumSearchLength, onSearch, searchMode ]);
    const optionRender = useCallback<NonNullable<SelectProps<TSelectedValue, IndexedSelectOption<TValue>>["optionRender"]>>((option) => (
        <Flex align="center" gap="small">
            {option.data.image}
            <span>
                <Highlighter text={option.data.label} tokens={tokens} />
                {props.showValueCode === true
                    ? (
                        <Typography.Text type="secondary">
                            {ValueCodePrefix}<Highlighter text={option.data.value.toString()} tokens={tokens} />{ValueCodeSuffix}
                        </Typography.Text>
                    )
                    : null}
            </span>
        </Flex>
    ), [ props.showValueCode, tokens ]);
    const handleOpenChange = useCallback((open: boolean): void =>
    {
        popupOpen.current = open;
        if (!open)
        {
            setRemoteQuery(null);
            setSearchQuery("");
        }
    }, []);
    const popupRender = useCallback<NonNullable<SelectProps<TSelectedValue, IndexedSelectOption<TValue>>["popupRender"]>>((originNode) =>
    {
        if (props.countLabel === undefined && props.onRefresh === undefined)
        {
            return originNode;
        }

        return (
            <>
                {originNode}
                <Divider />
                <Flex align="center" justify="space-between">
                    {props.countLabel === undefined
                        ? <span />
                        : (
                            <Typography.Text aria-live="polite" type="secondary">
                                {props.countLabel}{LabelSeparator}{visibleOptions.length}{CountSeparator}{props.options.length}
                            </Typography.Text>
                        )}
                    {props.onRefresh === undefined || props.refreshLabel === undefined
                        ? null
                        : (
                            <Tooltip title={props.refreshLabel}>
                                <Button
                                    aria-label={props.refreshLabel}
                                    disabled={props.disabled === true || props.loading === true}
                                    icon={<SyncOutlined spin={props.loading === true} />}
                                    onClick={props.onRefresh}
                                    type="text"
                                />
                            </Tooltip>
                        )}
                </Flex>
            </>
        );
    }, [ props.countLabel, props.disabled, props.loading, props.onRefresh, props.options.length, props.refreshLabel, visibleOptions.length ]);
    const selectProps = createAntSelectProps(props, visibleOptions, optionRender, popupRender);
    const control = <Select<TSelectedValue, IndexedSelectOption<TValue>> {...selectProps} onOpenChange={handleOpenChange} showSearch={props.showSearch === false ? false : { filterOption: false, onSearch: handleSearch }} />;

    return (
        <FormField description={props.description} htmlFor={props.id} label={props.label} name={props.name} requiredMessage={props.requiredMessage} rules={props.rules}>
            {control}
        </FormField>
    );
}
