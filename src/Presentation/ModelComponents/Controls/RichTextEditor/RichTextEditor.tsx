import { AlignLeftOutlined, BoldOutlined, FontSizeOutlined, ItalicOutlined, OrderedListOutlined, RedoOutlined, TableOutlined, UnderlineOutlined, UndoOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Dropdown, theme, type MenuProps } from "antd";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { TextAlign } from "@tiptap/extension-text-align";
import { Button } from "#platform/controls/Button/Button.tsx";
import type { RichTextEditorProps } from "./RichTextEditorProps.ts";
import { sanitizeRichTextHtml } from "./SanitizeRichTextHtml.ts";

const Extensions = [
    StarterKit.configure({ link: false }),
    TableKit,
    TextStyleKit,
    TextAlign.configure({ types: [ "heading", "paragraph" ] }),
];

const ContentStyles = `
    .citl-rich-text-surface .tiptap { min-height: 12rem; outline: none; overflow-wrap: anywhere; }
    .citl-rich-text-surface .tiptap:focus-visible { outline: 1px solid var(--rich-text-focus); outline-offset: 2px; }
    .citl-rich-text-surface .tiptap table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .citl-rich-text-surface .tiptap :is(th, td) { border: 1px solid var(--rich-text-border); padding: .4em .6em; vertical-align: top; }
    .citl-rich-text-surface .tiptap :is(th, .selectedCell) { background: var(--rich-text-fill); }
`;

/** Renders editable rich text with the shared formatter and toolbar. */
export function RichTextEditor({ value, onChange, label, disabled = false }: RichTextEditorProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const [ initialHtml ] = useState(() => sanitizeRichTextHtml(value));
    const synchronizedValue = useRef(value);
    const editor = useEditor({
        extensions: Extensions,
        editable: !disabled,
        content: initialHtml,
        shouldRerenderOnTransaction: false,
        editorProps: {
            attributes: { "aria-label": label, role: "textbox", "aria-multiline": "true" },
            transformPastedHTML: sanitizeRichTextHtml,
        },
        onUpdate: ({ editor: current }): void =>
        {
            const html = current.isEmpty ? "" : current.getHTML();
            synchronizedValue.current = html;
            onChange(html);
        },
    });

    useEffect((): void =>
    {
        editor.setEditable(!disabled, false);
    }, [ disabled, editor ]);

    useEffect((): void =>
    {
        if (synchronizedValue.current === value)
        {
            return;
        }
        synchronizedValue.current = value;
        const selection = editor.state.selection;
        editor.commands.setContent(sanitizeRichTextHtml(value), { emitUpdate: false });
        editor.commands.setTextSelection(Math.min(selection.from, editor.state.doc.content.size));
    }, [ editor, value ]);

    const state = useEditorState({
        editor,
        selector: ({ editor: current }) => ({
            bold: current.isActive("bold"),
            italic: current.isActive("italic"),
            underline: current.isActive("underline"),
            bulletList: current.isActive("bulletList"),
            orderedList: current.isActive("orderedList"),
            table: current.isActive("table"),
            heading: current.isActive("heading"),
            undo: current.can().undo(),
            redo: current.can().redo(),
        }),
    });
    const formatting = [
        {
            label: "Bold",
            icon: <BoldOutlined />,
            active: state.bold,
            run: (): void =>
            {
                editor.chain().focus().toggleBold().run();
            },
        },
        {
            label: "Italic",
            icon: <ItalicOutlined />,
            active: state.italic,
            run: (): void =>
            {
                editor.chain().focus().toggleItalic().run();
            },
        },
        {
            label: "Underline",
            icon: <UnderlineOutlined />,
            active: state.underline,
            run: (): void =>
            {
                editor.chain().focus().toggleUnderline().run();
            },
        },
        {
            label: "Bulleted list",
            icon: <UnorderedListOutlined />,
            active: state.bulletList,
            run: (): void =>
            {
                editor.chain().focus().toggleBulletList().run();
            },
        },
        {
            label: "Numbered list",
            icon: <OrderedListOutlined />,
            active: state.orderedList,
            run: (): void =>
            {
                editor.chain().focus().toggleOrderedList().run();
            },
        },
    ];
    const headings: MenuProps["items"] = [
        {
            key: "heading",
            label: "Heading",
            onClick: (): void =>
            {
                editor.chain().focus().toggleHeading({ level: 2 }).run();
            },
        },
        {
            key: "subheading",
            label: "Subheading",
            onClick: (): void =>
            {
                editor.chain().focus().toggleHeading({ level: 3 }).run();
            },
        },
    ];
    const table: MenuProps["items"] = [
        {
            key: "insert",
            label: "Insert table",
            onClick: (): void =>
            {
                editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
            },
        },
        {
            key: "row",
            label: "Add row",
            disabled: !state.table,
            onClick: (): void =>
            {
                editor.chain().focus().addRowAfter().run();
            },
        },
        {
            key: "column",
            label: "Add column",
            disabled: !state.table,
            onClick: (): void =>
            {
                editor.chain().focus().addColumnAfter().run();
            },
        },
        {
            key: "removeRow",
            label: "Remove row",
            disabled: !state.table,
            onClick: (): void =>
            {
                editor.chain().focus().deleteRow().run();
            },
        },
        {
            key: "removeColumn",
            label: "Remove column",
            disabled: !state.table,
            onClick: (): void =>
            {
                editor.chain().focus().deleteColumn().run();
            },
        },
        {
            key: "mergeSplit",
            label: "Merge or split cells",
            disabled: !state.table,
            onClick: (): void =>
            {
                editor.chain().focus().mergeOrSplit().run();
            },
        },
        {
            key: "delete",
            label: "Delete table",
            danger: true,
            disabled: !state.table,
            onClick: (): void =>
            {
                editor.chain().focus().deleteTable().run();
            },
        },
    ];
    const surface: CSSProperties & Record<`--${string}`, string> = {
        maxHeight: "28rem",
        overflow: "auto",
        padding: token.paddingSM,
        "--rich-text-border": token.colorBorderSecondary,
        "--rich-text-fill": token.colorFillTertiary,
        "--rich-text-focus": token.colorPrimary,
    };

    return <div style={{
        display: "flex",
        flexDirection: "column",
        gap: token.paddingXS,
        color: token.colorText,
        background: token.colorBgContainer,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: token.borderRadius,
    }}>
        <style>{ContentStyles}</style>
        {!disabled && <div role="toolbar" aria-label={`${label} formatting`}
            style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: token.paddingXXS,
                padding: token.paddingXS,
                borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}>
            {formatting.map(({ label: action, icon, active, run }) =>
                <Button key={action} size="small" variant={active ? "primary" : "text"} icon={icon}
                    aria-label={action} aria-pressed={active} title={action} onClick={run} />)}
            <Dropdown trigger={[ "click" ]} menu={{ items: headings }}><Button size="small" variant={state.heading ? "primary" : "text"} icon={<FontSizeOutlined />}
                aria-label="Headings" title="Headings" /></Dropdown>
            <Dropdown trigger={[ "click" ]} menu={{
                items: [ { key: "left", label: "Left" }, { key: "center", label: "Center" }, { key: "right", label: "Right" } ],
                onClick: ({ key }): void =>
                {
                    editor.chain().focus().setTextAlign(key).run();
                },
            }}><Button size="small" variant="text" icon={<AlignLeftOutlined />} aria-label="Alignment" title="Alignment" /></Dropdown>
            <Dropdown trigger={[ "click" ]} menu={{ items: table }}><Button size="small" variant="text" icon={<TableOutlined />} aria-label="Table" title="Table" /></Dropdown>
            <Button size="small" variant="text" icon={<UndoOutlined />} aria-label="Undo" title="Undo"
                disabled={!state.undo} onClick={(): void =>
                {
                    editor.chain().focus().undo().run();
                }} />
            <Button size="small" variant="text" icon={<RedoOutlined />} aria-label="Redo" title="Redo"
                disabled={!state.redo} onClick={(): void =>
                {
                    editor.chain().focus().redo().run();
                }} />
        </div>}
        <div className="citl-rich-text-surface" style={surface}>
            <EditorContent editor={editor} />
        </div>
    </div>;
}
