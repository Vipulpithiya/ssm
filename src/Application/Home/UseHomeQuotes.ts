import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

interface HomeQuotesData
{
    readonly greeting?: readonly string[];
}

const DefaultGreetingSubtitle = "Wishing you a productive and successful day!";

function pickRandom(items?: readonly string[], fallback = ""): string
{
    if (!items || items.length === 0)
    {
        return fallback;
    }
    const index = Math.floor(Math.random() * items.length);
    return items[index] ?? fallback;
}

/** Fetches editable greetings from public/quotes.json and returns a random one per page visit. */
export function useHomeQuotes(): { readonly greetingSubtitle: string }
{
    const { data } = useQuery<HomeQuotesData>({
        queryKey: [ "home", "quotes" ],
        queryFn: async ({ signal }) =>
        {
            const response = await fetch(`${import.meta.env.BASE_URL}quotes.json`, { signal });
            if (!response.ok)
            {
                return {};
            }
            return (await response.json()) as HomeQuotesData;
        },
        staleTime: Infinity,
        refetchOnWindowFocus: false,
    });

    const greetingSubtitle = useMemo(() => pickRandom(data?.greeting, DefaultGreetingSubtitle), [ data ]);

    return { greetingSubtitle };
}
