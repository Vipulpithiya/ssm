import { Spinner } from "@/Presentation/ModelComponents/Controls/Spinner/Spinner";
import { AntDesignProvider } from "@/Presentation/Theme/AntDesignProvider";
import type { LoadingStatus } from "@/Shared/LoadingActivity";

export default function GlobalLoadingSpinner({ label, blocking }: LoadingStatus): React.JSX.Element
{
    return (
        <AntDesignProvider>
            <Spinner blocking={blocking} description={label} fullscreen />
        </AntDesignProvider>
    );
}
