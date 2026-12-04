import { useLayoutEffect, useTransition, type TransitionStartFunction } from "react";
import { loadingActivity } from "@/Shared/LoadingActivity";

export function useLoadingTransition(): TransitionStartFunction
{
    const [ pending, startTransition ] = useTransition();
    useLayoutEffect(() => pending ? loadingActivity.begin() : undefined, [ pending ]);
    return startTransition;
}
