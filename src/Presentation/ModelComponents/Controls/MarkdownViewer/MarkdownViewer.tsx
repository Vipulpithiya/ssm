import { theme } from "antd";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { MarkdownViewerProps } from "./MarkdownViewerProps.ts";
import { MarkdownImageDescription } from "./MarkdownImageDescription.tsx";
import { MarkdownLink } from "./MarkdownLink.tsx";
import styles from "./MarkdownViewer.module.css";

const MarkdownPlugins = [ remarkGfm ];

const MarkdownComponents = { a: MarkdownLink, img: MarkdownImageDescription };

/** Renders Markdown without raw HTML, unsafe URLs or automatic image requests. */
export function MarkdownViewer(props: MarkdownViewerProps): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <div className={[ styles["viewer"], props.className ].filter(Boolean).join(" ")} style={{ color: token.colorText, fontFamily: token.fontFamily, fontSize: token.fontSize, lineHeight: token.lineHeight }}>
            <ReactMarkdown skipHtml remarkPlugins={MarkdownPlugins} components={MarkdownComponents}>{props.content}</ReactMarkdown>
        </div>
    );
}
