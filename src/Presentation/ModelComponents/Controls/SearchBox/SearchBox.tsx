import { SearchOutlined } from "@ant-design/icons";
import { Input } from "antd";
import { useCallback, useEffect, useRef } from "react";
import type { SearchBoxProps } from "./SearchBoxProps.ts";

const DefaultSearchDelayMilliseconds = 200;

/** Renders an accessible search input with cancellable debounced callbacks. */
export function SearchBox(props: SearchBoxProps): React.JSX.Element
{
    const { ariaLabel, onChange, onKeyDown, onPressEnter, onSearch, searchDelayMilliseconds = DefaultSearchDelayMilliseconds, value, ...inputProps } = props;
    const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const clearPendingSearch = useCallback((): void =>
    {
        if (timeout.current !== null)
        {
            clearTimeout(timeout.current);
            timeout.current = null;
        }
    }, []);
    useEffect((): (() => void) => clearPendingSearch, [ clearPendingSearch ]);
    const notifySearch = useCallback((query: string, immediate: boolean): void =>
    {
        clearPendingSearch();
        if (onSearch === undefined)
        {
            return;
        }
        if (immediate)
        {
            onSearch(query.trim());

            return;
        }

        timeout.current = setTimeout((): void =>
        {
            onSearch(query.trim());
        }, Math.max(0, searchDelayMilliseconds));
    }, [ clearPendingSearch, onSearch, searchDelayMilliseconds ]);

    return (
        <Input
            {...inputProps}
            allowClear={props.allowClear ?? true}
            aria-label={ariaLabel}
            autoComplete={props.autoComplete ?? "off"}
            prefix={<SearchOutlined aria-hidden="true" />}
            value={value}
            onChange={(event): void =>
            {
                const nextValue = event.target.value;
                onChange(nextValue);
                notifySearch(nextValue, false);
            }}
            onKeyDown={(event): void =>
            {
                onKeyDown?.(event);
                if (event.key === "Escape" && !event.defaultPrevented)
                {
                    onChange("");
                    notifySearch("", true);
                }
            }}
            onPressEnter={(event): void =>
            {
                onPressEnter?.(event);
                if (!event.defaultPrevented)
                {
                    notifySearch(event.currentTarget.value, true);
                }
            }}
        />
    );
}
