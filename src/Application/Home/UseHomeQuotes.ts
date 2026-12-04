import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

interface HomeQuotesData
{
    readonly welcomeBanner?: readonly string[];
    readonly greeting?: readonly string[];
}

const DefaultQuote = "Small steps every day lead to big results.";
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

/** Fetches editable quotes from public/quotes.json and returns a random selection per page visit. */
export function useHomeQuotes(): { readonly quote: string; readonly greetingSubtitle: string }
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

    const quote = useMemo(() => pickRandom(data?.welcomeBanner, DefaultQuote), [ data ]);
    const greetingSubtitle = useMemo(() => pickRandom(data?.greeting, DefaultGreetingSubtitle), [ data ]);

    return { quote, greetingSubtitle };
}
