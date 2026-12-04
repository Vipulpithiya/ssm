/** Configures a controlled, themed HTML editor. */
export interface RichTextEditorProps
{
    readonly value: string;

    readonly onChange: (html: string) => void;

    readonly label: string;

    readonly disabled?: boolean;
}
