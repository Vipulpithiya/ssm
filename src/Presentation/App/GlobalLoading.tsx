import { lazy, Suspense, useSyncExternalStore } from "react";
import { loadingActivity } from "@/Shared/LoadingActivity";

const GlobalLoadingSpinner = lazy(() => import("./GlobalLoadingSpinner"));

export function GlobalLoading(): React.JSX.Element | null
{
    const loading = useSyncExternalStore(loadingActivity.subscribe, loadingActivity.getSnapshot);
    if (loading === null) return null;

    const fallback = <output className="app-startup app-loading-fallback"
        style={{ pointerEvents: loading.blocking ? undefined : "none" }}>{loading.label}</output>;
    return (
        <Suspense fallback={fallback}>
            <GlobalLoadingSpinner {...loading} />
        </Suspense>
    );
}
