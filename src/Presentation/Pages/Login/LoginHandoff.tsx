import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { homeSummaryQueryOptions } from "@/Application/Home/UseHomeData";
import { useMenus } from "@/Application/Navigation/UseMenus";

export default function LoginHandoff({ branchCode, onReady }: { readonly branchCode: number; readonly onReady: () => void }): null
{
    const queryClient = useQueryClient();
    const menus = useMenus("local");
    const [ preparedBranch, setPreparedBranch ] = useState<number | null>(null);

    useEffect(() =>
    {
        if (branchCode <= 0) return;
        let active = true;
        // Wait for the same query Home will use, including its failure result.
        void queryClient.prefetchQuery(homeSummaryQueryOptions(branchCode, "local")).then(() =>
        {
            if (active) setPreparedBranch(branchCode);
        });
        return () => { active = false; };
    }, [ branchCode, queryClient ]);

    const ready = !menus.isPending && preparedBranch === branchCode;
    useEffect(() => { if (ready) onReady(); }, [ ready, onReady ]);
    return null;
}
