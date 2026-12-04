import { useCallback, useEffect, useRef, useState } from "react";
import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";
import { isReportDefinition } from "#platform/shared/Reporting/ReportDefinitionValidation.ts";
import type { ReportArtworkPlacement, ReportDesignerApi } from "./ReportDesignerContracts.ts";

/** The current report draft, artwork, and publication metadata. */
export interface ReportTemplateState
{
    readonly definition: ReportDefinition;

    readonly background: ArrayBuffer | null;

    readonly message: string;

    readonly error: boolean;

    readonly opened: number;

    readonly revisionNo: number | null;

    readonly publishedRevisionNo: number | null;

    readonly dirty: boolean;
}

/** The report operation currently running against the host application. */
export type ReportTemplateOperation = "reopen" | "save" | "publish" | "upload";

interface ReportTemplateOptions
{
    readonly api: ReportDesignerApi;

    readonly initialDefinition: ReportDefinition;

    readonly legacyStorageKey: string | undefined;

    readonly canEdit: boolean;

    readonly canPublish: boolean;

    readonly onEdit: () => void;

    readonly onReplace: () => void;

    readonly onScopeEnd: () => void;
}

interface ReportTemplate
{
    readonly state: ReportTemplateState | null;

    readonly operation: ReportTemplateOperation | null;

    readonly canPublishRevision: boolean;

    readonly reopen: () => void;

    readonly save: (definition: ReportDefinition) => void;

    readonly publish: () => void;

    readonly upload: (current: ReportDefinition, file: File, placement: ReportArtworkPlacement) => void;

    readonly replace: (definition: ReportDefinition, background: ArrayBuffer | null) => void;

    readonly markEdited: () => void;

    readonly showStatus: (message: string) => void;

    readonly showError: (message: string) => void;
}

function readLocalReport(key: string): ReportDefinition | null
{
    try
    {
        const document = localStorage.getItem(key);
        const value: unknown = document === null ? null : JSON.parse(document);

        return isReportDefinition(value) ? value : null;
    }
    catch
    {
        return null;
    }
}

function hasPublishableRevision(state: ReportTemplateState | null): boolean
{
    return state !== null && state.revisionNo !== null && state.revisionNo > 0 && !state.dirty && state.publishedRevisionNo !== state.revisionNo;
}

/** Coordinates draft editing, publication, and artwork through the host API. */
export function useReportTemplate({ api, initialDefinition, legacyStorageKey, canEdit, canPublish, onEdit, onReplace, onScopeEnd }: ReportTemplateOptions): ReportTemplate
{
    const [ state, setState ] = useState<ReportTemplateState | null>(null);
    const [ operation, setOperation ] = useState<ReportTemplateOperation | null>(null);
    const request = useRef<AbortController | null>(null);
    const revision = useRef<number | null>(null);
    const editCount = useRef(0);

    const showError = useCallback((message: string): void =>
    {
        setState((current) => ({
            ...(current ?? { definition: initialDefinition, background: null, opened: 0, revisionNo: null, publishedRevisionNo: null, dirty: false }),
            message,
            error: true,
        }));
    }, [ initialDefinition ]);

    const showStatus = useCallback((message: string): void =>
    {
        setState((current) => current === null || (current.message === message && !current.error)
            ? current : { ...current, message, error: false });
    }, []);

    const markEdited = useCallback((): void =>
    {
        editCount.current += 1;
        onEdit();
        setState((current) => current === null || (current.dirty && !current.error && current.message === "Unsaved changes")
            ? current : { ...current, message: "Unsaved changes", error: false, dirty: true });
    }, [ onEdit ]);

    const run = useCallback((kind: ReportTemplateOperation, work: (signal: AbortSignal) => Promise<void>): void =>
    {
        if (request.current !== null)
        {
            return;
        }

        const controller = new AbortController();
        request.current = controller;
        setOperation(kind);
        function complete(): void
        {
            if (request.current === controller)
            {
                request.current = null;
                setOperation(null);
            }
        }

        work(controller.signal).then(complete, (failure: unknown): void =>
        {
            if (!controller.signal.aborted)
            {
                showError(failure instanceof Error ? failure.message : "The template operation could not be completed.");
            }
            complete();
        });
    }, [ showError ]);

    const reopen = useCallback((): void =>
    {
        run("reopen", async (signal): Promise<void> =>
        {
            const response = await api.reopen(signal);
            const snapshot = response.RESULT_DATA;
            if (snapshot === undefined)
            {
                return;
            }
            signal.throwIfAborted();
            const legacy = snapshot.revisionNo === 0 && legacyStorageKey !== undefined ? readLocalReport(legacyStorageKey) : null;
            const definition = snapshot.definition ?? legacy ?? initialDefinition;
            const fileId = definition.backgroundFileId;
            const read = api.readBackground;
            const background = fileId !== undefined && fileId !== null && fileId !== "" && read !== undefined ? await read(fileId, signal) : null;
            signal.throwIfAborted();
            revision.current = snapshot.revisionNo;
            editCount.current = 0;
            onReplace();
            setState((current) => ({
                definition,
                background,
                message: legacy === null ? response.RESULT_MESSAGE : "Save this browser layout to create its first server revision.",
                error: false,
                opened: (current?.opened ?? 0) + 1,
                revisionNo: snapshot.revisionNo,
                publishedRevisionNo: snapshot.publishedRevisionNo ?? null,
                dirty: legacy !== null,
            }));
        });
    }, [ api, initialDefinition, legacyStorageKey, onReplace, run ]);

    useEffect(() =>
    {
        reopen();

        return (): void =>
        {
            onScopeEnd();
            request.current?.abort();
            request.current = null;
        };
    }, [ onScopeEnd, reopen ]);

    const save = useCallback((definition: ReportDefinition): void =>
    {
        const expectedRevision = revision.current;
        if (!canEdit || expectedRevision === null)
        {
            showError("Open the template before saving.");

            return;
        }

        const savedEditCount = editCount.current;
        run("save", async (signal): Promise<void> =>
        {
            const response = await api.save(definition, expectedRevision, signal);
            const savedRevision = response.RESULT_DATA;
            if (signal.aborted || savedRevision === undefined)
            {
                return;
            }

            revision.current = savedRevision;
            setState((current) => current === null ? current : {
                ...current,
                revisionNo: savedRevision,
                dirty: editCount.current !== savedEditCount,
                message: response.RESULT_MESSAGE,
                error: false,
            });
        });
    }, [ api, canEdit, run, showError ]);

    const canPublishRevision = canPublish && hasPublishableRevision(state);
    function publish(): void
    {
        const expectedRevision = revision.current;
        if (!canPublishRevision || expectedRevision === null)
        {
            return;
        }

        run("publish", async (signal): Promise<void> =>
        {
            const response = await api.publish(expectedRevision, signal);
            const publishedRevisionNo = response.RESULT_DATA;
            if (signal.aborted || publishedRevisionNo === undefined)
            {
                return;
            }

            setState((current) => current === null ? current : {
                ...current,
                publishedRevisionNo,
                message: response.RESULT_MESSAGE,
                error: false,
            });
        });
    }

    function replace(definition: ReportDefinition, background: ArrayBuffer | null): void
    {
        editCount.current += 1;
        onReplace();
        setState((current) => current === null ? current : {
            ...current,
            definition,
            background,
            opened: current.opened + 1,
            dirty: true,
            error: false,
            message: "Unsaved changes",
        });
    }

    function upload(current: ReportDefinition, file: File, placement: ReportArtworkPlacement): void
    {
        const uploadFile = api.uploadBackground;
        const read = api.readBackground;
        if (!canEdit || uploadFile === undefined || read === undefined)
        {
            return;
        }

        run("upload", async (signal): Promise<void> =>
        {
            const response = await uploadFile(file, signal, placement);
            const fileId = response.RESULT_DATA;
            if (fileId === undefined)
            {
                return;
            }
            signal.throwIfAborted();
            const background = await read(fileId, signal);
            signal.throwIfAborted();
            replace({ ...current, backgroundFileId: fileId }, background);
        });
    }

    return { state, operation, canPublishRevision, reopen, save, publish, upload, replace, markEdited, showStatus, showError };
}
