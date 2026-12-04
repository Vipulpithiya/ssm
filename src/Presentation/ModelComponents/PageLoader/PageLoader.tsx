import { useLayoutEffect } from "react";
import { loadingActivity } from "@/Shared/LoadingActivity";

export interface PageLoaderProps
{
    readonly label?: string;
}

export function PageLoader({ label = "Loading…" }: PageLoaderProps): null
{
    useLayoutEffect(() => loadingActivity.begin({ label }), [ label ]);
    return null;
}
