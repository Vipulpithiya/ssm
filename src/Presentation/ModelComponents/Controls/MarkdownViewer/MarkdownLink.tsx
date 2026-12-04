import type { MarkdownLinkProps } from "./MarkdownLinkProps.ts";

/** Preserves the sanitized URL without leaking the opener context. */
export function MarkdownLink(props: MarkdownLinkProps): React.JSX.Element
{
    return <a href={props.href} target="_blank" rel="noopener noreferrer">{props.children}</a>;
}
