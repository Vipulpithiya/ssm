import { useLayoutEffect, useRef, useState } from "react";
import { useSecuritySessionScope } from "@/Application/Security/SecuritySessionScope";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import type { FormStatus } from "@/Presentation/ModelComponents/FormFooter/FormFooter";

/** Accepts a save only for the record and session that submitted the current draft. */
export function useFormStatus<Value>(recordId: number, draft: Value, changed: boolean)
{
    const session = useSecuritySessionScope();
    const activeRecordId = useRef(recordId);
    useLayoutEffect(() => { activeRecordId.current = recordId; }, [ recordId ]);
    const [ confirmation, setConfirmation ] = useState<{ recordId: number; session: number; draft: Value } | null>(null);
    const saved = confirmation?.recordId === recordId && confirmation.session === session
        && (!changed || Object.is(confirmation.draft, draft));
    const status: FormStatus = saved ? "Saved" : changed ? "Modified" : "Unchanged";
    const isCurrent = (): boolean => activeRecordId.current === recordId && session === authenticationTokenStorage.getSessionRevision();

    return {
        status,
        markSaved: (): void => { if (isCurrent()) setConfirmation({ recordId, session, draft }); },
        clearSaved: (): void => { if (isCurrent()) setConfirmation(null); },
    };
}
