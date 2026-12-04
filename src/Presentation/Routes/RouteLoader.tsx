import { Suspense, type ReactNode } from "react";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";

export function RouteLoader({ children }: { readonly children: ReactNode }): React.JSX.Element
{
    return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}
