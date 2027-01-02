import { ClockCircleOutlined as ActivityIcon, HistoryOutlined as HistoryIcon, ReloadOutlined as RefreshIcon } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useMemo, useState } from "react";
import { useAuthentication } from "@/Application/Authentication/Index";
import { profileService } from "@/Infrastructure/Profile/ProfileService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { Pagination } from "@/Presentation/ModelComponents/Pagination/Pagination";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import { TitledPageCard } from "@/Presentation/Pages/Shared/TitledPageCard";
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
        <TitledPageCard title="Login Activity" icon={<ActivityIcon />}>
            <div className="account-page account-page--activity">
                <div className="account-page__panel">
                    <div className="account-page__panel-header">
                        <span className="account-page__panel-icon" aria-hidden="true"><HistoryIcon /></span>
                        <h3>{"Login History"}</h3>
                        {activity.data ? <span className="account-page__panel-count">{rows.length}</span> : null}
                        <Button size="small" variant="outlined" className="account-page__panel-action" icon={<RefreshIcon />} disabled={activity.isFetching} onClick={(): void => { void activity.refetch(); }}>{"Refresh"}</Button>
                    </div>
                    {activity.isPending ? <p role="status" className="account-page__empty-note">{"Loading login activity..."}</p> : null}
                    {activity.isError ? <div className="account-page__activity-error"><Message severity="error">{"Could not load login activity. "}<Button variant="text" size="small" onClick={(): void => { void activity.refetch(); }}>{"Retry"}</Button></Message></div> : null}
                    {activity.data ? <>
                        <div className="account-page__activity-search">
                            <TextBox hideLabel label="Filter by IP, device or location" placeholder="Filter by IP, device or location" value={filter} onChange={handleFilterChange} />
                        </div>
                        {filtered.length > 0 ? <>
                            <div className="account-page__activity-grid" role="group" aria-label="Login activity records">
                                <Suspense fallback={<p role="status" className="account-page__empty-note">{"Loading activity grid..."}</p>}>
                                    <ActivityGrid rows={pagedRows} />
                                </Suspense>
                            </div>
                            <Pagination
                                className="account-page__activity-pagination"
                                currentPage={safePage}
                                totalPages={totalPages}
                                visibleNumbersCount={3}
                                onPageChange={setCurrentPage}
                            />
                        </> : <p className="account-page__empty-note">{rows.length ? "No activity matches the filter." : "No login activity has been recorded."}</p>}
                    </> : null}
                </div>
            </div>
        </TitledPageCard>
    );
}
