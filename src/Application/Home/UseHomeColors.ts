import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

export interface CardColorDefinition
{
    readonly background: string;
    readonly foreground: string;
    /** Shorthand alias for background */
    readonly bg: string;
    /** Shorthand alias for foreground */
    readonly color: string;
}

export type IconColorDefinition = CardColorDefinition;

interface RawColorEntry
{
    readonly background?: string;
    readonly foreground?: string;
    readonly bg?: string;
    readonly color?: string;
}

interface HomeColorsData
{
    readonly cardColors?: readonly RawColorEntry[];
    readonly iconColors?: readonly RawColorEntry[];
}

const FallbackColors: readonly CardColorDefinition[] = [
    { background: "#E3F2FD", foreground: "#1E3A5F", bg: "#E3F2FD", color: "#1E3A5F" },
    { background: "#E8EAF6", foreground: "#283593", bg: "#E8EAF6", color: "#283593" },
    { background: "#EDE7F6", foreground: "#4527A0", bg: "#EDE7F6", color: "#4527A0" },
    { background: "#F3E5F5", foreground: "#6A1B9A", bg: "#F3E5F5", color: "#6A1B9A" },
    { background: "#FCE4EC", foreground: "#880E4F", bg: "#FCE4EC", color: "#880E4F" },
    { background: "#FFEBEE", foreground: "#B71C1C", bg: "#FFEBEE", color: "#B71C1C" },
    { background: "#FBE9E7", foreground: "#BF360C", bg: "#FBE9E7", color: "#BF360C" },
    { background: "#FFF3E0", foreground: "#E65100", bg: "#FFF3E0", color: "#E65100" },
    { background: "#FFF8E1", foreground: "#795548", bg: "#FFF8E1", color: "#795548" },
    { background: "#FFFDE7", foreground: "#5D4037", bg: "#FFFDE7", color: "#5D4037" },
];

function normalizeColors(entries?: readonly RawColorEntry[]): readonly CardColorDefinition[]
{
    if (!entries || entries.length === 0)
    {
        return FallbackColors;
    }
    return entries.map((item) =>
    {
        const bg = item.background ?? item.bg ?? "#E3F2FD";
        const fg = item.foreground ?? item.color ?? "#1E3A5F";
        return {
            background: bg,
            foreground: fg,
            bg,
            color: fg,
        };
    });
}

function shuffleList<T>(items: readonly T[]): readonly T[]
{
    const copy = [ ...items ];
    for (let i = copy.length - 1; i > 0; i--)
    {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = copy[i]!;
        copy[i] = copy[j]!;
        copy[j] = temp;
    }
    return copy;
}

/**
 * Loads customizable color palette from public/colors.json (cardColors)
 * and generates a newly randomized shuffled order on every page refresh/visit.
 */
export function useHomeColors(): { readonly getColor: (index: number) => CardColorDefinition }
{
    const { data } = useQuery<HomeColorsData>({
        queryKey: [ "home", "colors" ],
        queryFn: async ({ signal }) =>
        {
            const response = await fetch(`${import.meta.env.BASE_URL}colors.json?t=${Date.now()}`, { signal });
            if (!response.ok)
            {
                return {};
            }
            return (await response.json()) as HomeColorsData;
        },
        staleTime: Infinity,
        refetchOnWindowFocus: false,
    });

    const basePalette = useMemo(() => normalizeColors(data?.cardColors ?? data?.iconColors), [ data ]);

    // Generates a brand new random shuffle every time the component loads or data updates
    const shuffled = useMemo(() => shuffleList(basePalette), [ basePalette ]);

    const getColor = useCallback((index: number): CardColorDefinition =>
    {
        if (shuffled.length === 0)
        {
            return FallbackColors[0]!;
        }
        const colorIndex = Math.abs(index) % shuffled.length;
        return shuffled[colorIndex] ?? FallbackColors[0]!;
    }, [ shuffled ]);

    return { getColor };
}
