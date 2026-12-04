import type { ReactNode } from "react";
import type { FeedbackKind, PlatformFeedbackKey } from "#platform/shared/Feedback/FeedbackKind.ts";
import type { MessageProps } from "./MessageProps.ts";

/** Closes one transient message. */
export type PlatformMessageHandle = () => void;

/** Exposes headless message operations implemented by the default Ant Design adapter. */
export interface PlatformMessageApi
{
    readonly show: (kind: FeedbackKind, content: ReactNode, options?: MessageProps) => PlatformMessageHandle;

    readonly success: (content: ReactNode, options?: MessageProps) => PlatformMessageHandle;

    readonly information: (content: ReactNode, options?: MessageProps) => PlatformMessageHandle;

    readonly warning: (content: ReactNode, options?: MessageProps) => PlatformMessageHandle;

    readonly error: (content: ReactNode, options?: MessageProps) => PlatformMessageHandle;

    readonly loading: (content: ReactNode, options?: MessageProps) => PlatformMessageHandle;

    readonly destroy: (key?: PlatformFeedbackKey) => void;
}
