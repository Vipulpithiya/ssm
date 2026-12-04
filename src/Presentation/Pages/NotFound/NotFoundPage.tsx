import "./NotFoundPage.css";

export interface NotFoundPageProps
{
    readonly compact?: boolean;
}

/** Standard application 404 used for routes/pages that are not implemented or available. */
export function NotFoundPage({ compact = false }: NotFoundPageProps): React.JSX.Element
{
    return (
        <section className={compact ? "not-found-page not-found-page--compact" : "not-found-page"} aria-labelledby="not-found-title">
            <div className="not-found-page__content">
                <strong className="not-found-page__code">{"404"}</strong>
                <h1 id="not-found-title">{"Page not found"}</h1>
                <p>{"This page is not available yet."}</p>
            </div>
        </section>
    );
}
