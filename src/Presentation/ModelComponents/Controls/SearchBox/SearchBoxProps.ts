import type { InputProps } from "antd";

/** Configures a controlled search input with optional debounced notification. */
export interface SearchBoxProps extends Omit<InputProps, "onChange" | "prefix" | "value">
{
    readonly ariaLabel: string;

    /** Receives the raw input, including spaces the user is still typing. */
    readonly onChange: (value: string) => void;

    /** Receives the trimmed committed query; callers must not replace the raw draft with this value. */
    readonly onSearch?: (query: string) => void;

    readonly searchDelayMilliseconds?: number;

    readonly value: string;
}
