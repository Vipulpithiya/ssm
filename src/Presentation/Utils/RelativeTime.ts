/** Uses the timestamp's offset (for example, St. Kitts -04:00) and the browser clock. */
export function formatRecentTime(value: string, now: number): string
{
    const stamp = new Date(value).getTime();
    if (!Number.isFinite(stamp))
    {
        return value;
    }
    const elapsed = Math.max(0, Math.floor((now - stamp) / 1000));
    if (elapsed < 60) return "just now";
    const minutes = Math.floor(elapsed / 60);
    if (minutes < 60) return `${minutes} ${minutes === 1 ? "min" : "mins"} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
    return new Date(stamp).toLocaleString();
}
