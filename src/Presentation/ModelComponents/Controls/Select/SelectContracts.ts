import type { SelectProps } from "antd";
import type { ReactNode } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Represents a value supported by Ant Design selection controls. */
export type SelectValue = string | number;

/** Represents one plain, indexable selection option. */
export interface SelectOption<TValue extends SelectValue = SelectValue>
{
    readonly disabled?: boolean;

    readonly image?: ReactNode;

    /** Allows removing a saved value while its disabled option prevents a new selection. */
    readonly removable?: boolean;

    readonly Text: string;

    readonly searchValues?: readonly unknown[];

    readonly Value: TValue;
}

/** Describes an authorized saved reference without broadening the active option list. */
export interface SavedSelectReference<TValue extends SelectValue = SelectValue>
{
    /** Identifier returned by the authorized edit read. */
    readonly Value: TValue;

    /** Readable name returned within the caller's authorized scope. */
    readonly Text: string;

    /** Known active state; null means unknown rather than inactive. */
    readonly isActive: boolean | null;

    /** Known approval state for references that require approval. */
    readonly isApproved?: boolean | null;
}

/** Configures shared local or application-owned remote search behavior. */
export interface SelectSearchProps
{
    readonly minimumSearchLength?: number;

    readonly onSearch?: (query: string) => void;

    readonly searchDelayMilliseconds?: number;

    readonly searchMode?: "local" | "remote";

    readonly showSearch?: boolean;
}

/** Configures behavior shared by single and multiple selection fields. */
export interface SelectBaseProps<TValue extends SelectValue> extends FormBindingProps, SelectSearchProps
{
    readonly allowClear?: boolean;

    readonly ariaLabel?: string;

    readonly countLabel?: ReactNode;

    readonly disabled?: boolean;

    readonly id?: string;

    readonly loading?: boolean;

    readonly onRefresh?: () => void;

    readonly options: readonly SelectOption<TValue>[];

    readonly placeholder?: ReactNode;

    readonly refreshLabel?: string;

    readonly showValueCode?: boolean;

    readonly size?: SelectProps<TValue>["size"];

    readonly status?: SelectProps<TValue>["status"];
}
