import { theme } from "antd";
import { useMemo } from "react";
import type { HighlighterProps } from "./HighlighterProps.ts";

interface HighlightSegment
{
    readonly highlighted: boolean;

    readonly start: number;

    readonly text: string;
}

function escapeRegularExpression(value: string): string
{
    return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function createPattern(tokens: readonly string[]): RegExp | null
{
    const alternatives = tokens
        .filter((token) => token.length > 0)
        .toSorted((left, right) => right.length - left.length)
        .map(escapeRegularExpression);

    return alternatives.length === 0 ? null : new RegExp(alternatives.join("|"), "giu");
}
function createSegments(text: string, pattern: RegExp | null): readonly HighlightSegment[]
{
    if (text.length === 0 || pattern === null)
    {
        return [ { highlighted: false, start: 0, text } ];
    }

    pattern.lastIndex = 0;
    const segments: HighlightSegment[] = [];
    let start = 0;
    for (const match of text.matchAll(pattern))
    {
        const matchStart = match.index;
        if (matchStart > start)
        {
            segments.push({ highlighted: false, start, text: text.slice(start, matchStart) });
        }

        const matchedText = match[0];
        segments.push({ highlighted: true, start: matchStart, text: matchedText });
        start = matchStart + matchedText.length;
    }
    if (start < text.length)
    {
        segments.push({ highlighted: false, start, text: text.slice(start) });
    }

    return segments;
}

/** Highlights every visible token match using the active Ant Design theme. */
export function Highlighter({ text, tokens }: HighlighterProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const pattern = useMemo(() => createPattern(tokens), [ tokens ]);
    const segments = useMemo(() => createSegments(text, pattern), [ pattern, text ]);

    return (
        <>
            {segments.map((segment): React.ReactNode => segment.highlighted
                ? <strong key={segment.start} style={{ color: token.colorPrimary, fontWeight: token.fontWeightStrong }}>{segment.text}</strong>
                : segment.text)}
        </>
    );
}
