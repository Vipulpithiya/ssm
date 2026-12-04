import type { ReactNode } from "react";

/** Configures a controlled Markdown source editor with a safe preview. */
export interface MarkdownEditorProps
{
    readonly value: string;

    readonly onChange: (value: string) => void;

    readonly id?: string;

    readonly label?: ReactNode;

    readonly description?: ReactNode;

    readonly disabled?: boolean;

    readonly maxLength?: number;

    readonly placeholder?: string;
}
