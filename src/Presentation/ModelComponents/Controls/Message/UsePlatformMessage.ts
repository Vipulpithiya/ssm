import { App } from "antd";
import { useCallback, useMemo, type ReactNode } from "react";
import { usePlatformUiProvider } from "#platform/provider/PlatformUiContext.ts";
import { FeedbackKinds, type FeedbackKind } from "#platform/shared/Feedback/FeedbackKind.ts";
import type { PlatformMessageApi, PlatformMessageHandle } from "./MessageApi.ts";
import type { MessageProps } from "./MessageProps.ts";

/** Returns transient message operations bound to the current Ant Design provider and theme. */
export function usePlatformMessage(): PlatformMessageApi
{
    usePlatformUiProvider();
    const { message } = App.useApp();
    const show = useCallback((kind: FeedbackKind, content: ReactNode, options: MessageProps = {}): PlatformMessageHandle =>
    {
        const close = message.open({
            content,
            type: kind,
            ...(options.durationSeconds === undefined ? {} : { duration: options.durationSeconds }),
            ...(options.key === undefined ? {} : { key: options.key }),
            ...(options.onClose === undefined ? {} : { onClose: options.onClose }),
        });

        return (): void =>
        {
            close();
        };
    }, [ message ]);

    return useMemo<PlatformMessageApi>(() => ({
        destroy: (key): void =>
        {
            message.destroy(key);
        },
        error: (content, options): PlatformMessageHandle => show(FeedbackKinds.Error, content, options),
        information: (content, options): PlatformMessageHandle => show(FeedbackKinds.Information, content, options),
        loading: (content, options): PlatformMessageHandle => show(FeedbackKinds.Loading, content, options),
        show,
        success: (content, options): PlatformMessageHandle => show(FeedbackKinds.Success, content, options),
        warning: (content, options): PlatformMessageHandle => show(FeedbackKinds.Warning, content, options),
    }), [ message, show ]);
}
