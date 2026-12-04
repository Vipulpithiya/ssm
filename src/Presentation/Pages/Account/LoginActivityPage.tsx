import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useMemo, useState } from "react";
import { useAuthentication } from "@/Application/Authentication/Index";
import { profileService } from "@/Infrastructure/Profile/ProfileService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { Pagination } from "@/Presentation/ModelComponents/Pagination/Pagination";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import "./AccountPage.css";
import type { ActivityDisplay } from "./ActivityGrid";

const PAGE_SIZE = 10;
const ActivityGrid = lazy(() => import("./ActivityGrid").then((module) => ({ default: module.ActivityGrid })));

/** Read-only login history with client-side filter and pagination. */
export function LoginActivityPage(): React.JSX.Element
{
    const branch = useAuthentication().session?.branchCode ?? 0;
    const [ filter, setFilter ] = useState("");
    const [ currentPage, setCurrentPage ] = useState(1);
    const activity = useQuery({
        queryKey: [ "account", "login-activity", branch ],
        queryFn: ({ signal }) => profileService.getLoginActivity(signal),
        retry: false,
        staleTime: 30_000,
    });
    const rows = useMemo((): readonly ActivityDisplay[] => (activity.data ?? [])
        .map((item): ActivityDisplay => {
            const parsed = new Date(item.Login_At);
            return {
                date: Number.isNaN(parsed.getTime()) ? null : parsed,
                ip: item.Login_IP || "—",
                device: item.Login_Device || "—",
                location: item.Login_Location || "—",
                accuracy: item.Login_Accuracy == null ? "—" : String(item.Login_Accuracy),
            };
        })
        .toSorted((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0)), [ activity.data ]);

    const handleFilterChange = (value: string): void => {
        setFilter(value);
        setCurrentPage(1);
    };

    const filtered = useMemo((): readonly ActivityDisplay[] => {
        const normalized = filter.trim().toLocaleLowerCase();
        if (!normalized)
        {
            return rows;
        }
        return rows.filter((row) =>
            [ row.ip, row.device, row.location ].some((value) => value.toLocaleLowerCase().includes(normalized)));
    }, [ rows, filter ]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const pagedRows = useMemo((): readonly ActivityDisplay[] => {
        const startIndex = (safePage - 1) * PAGE_SIZE;
        return filtered.slice(startIndex, startIndex + PAGE_SIZE);
    }, [ filtered, safePage ]);

    return (
        <section className="account-page">
            <div className="account-page__surface">
                <div className="account-page__section-heading">
                    <div><h2 className="account-page__section-title">{"Login Activity"}</h2><p className="account-page__hint">{"Sign-in history reported by UTCLSDMAPI. Times are displayed in your local timezone."}</p></div>
                    <Button variant="outlined" disabled={activity.isFetching} onClick={(): void => { void activity.refetch(); }}>{"Refresh"}</Button>
                </div>
                {activity.isPending ? <p role="status">{"Loading login activity..."}</p> : null}
                {activity.isError ? <Message severity="error">{"Could not load login activity. "}<Button variant="text" onClick={(): void => { void activity.refetch(); }}>{"Retry"}</Button></Message> : null}
                {activity.data ? <>
                    <div className="account-page__activity-search">
                        <TextBox label="Filter by IP, device or location" value={filter} onChange={handleFilterChange} />
                    </div>
                    <div className="account-page__activity-grid" aria-label="Login activity records">
                        {filtered.length > 0 ? <>
                            <Suspense fallback={<p role="status">{"Loading activity grid..."}</p>}>
                                <ActivityGrid rows={pagedRows} />
                            </Suspense>
                            <Pagination
                                currentPage={safePage}
                                totalPages={totalPages}
                                visibleNumbersCount={3}
                                onPageChange={setCurrentPage}
                            />
                        </> : <p className="account-page__hint">{rows.length ? "No activity matches the filter." : "No login activity has been recorded."}</p>}
                    </div>
                </> : null}
            </div>
        </section>
    );
}
