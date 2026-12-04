import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/outfit";
import { App } from "@/Presentation/App/App";
import "@/Presentation/Styles/Global.css";

const rootElement = document.getElementById("root");
if (rootElement === null)
{
    throw new Error("The UTCLSDM application root element is missing.");
}

const bootstrap = document.getElementById("app-bootstrap");
if (bootstrap !== null)
{
    // A lazy route can commit an empty fallback before the first screen is ready.
    const observer = new MutationObserver(() =>
    {
        if (rootElement.querySelector('main, [data-platform-loading="fullscreen"]') === null) return;

        observer.disconnect();
        bootstrap.remove();
        document.getElementById("app-bootstrap-style")?.remove();
    });
    observer.observe(rootElement, { childList: true, subtree: true });
}

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: false,
            staleTime: 0,
        },
    },
});

createRoot(rootElement).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <App />
        </QueryClientProvider>
    </StrictMode>,
);
