import type { MarkdownImageDescriptionProps } from "./MarkdownImageDescriptionProps.ts";

/** Keeps image labels visible without requesting an external resource. */
export function MarkdownImageDescription(props: MarkdownImageDescriptionProps): React.JSX.Element
{
    return <span>{props.alt}</span>;
}
