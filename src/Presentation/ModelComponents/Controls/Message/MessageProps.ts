import type { PlatformFeedbackKey } from "#platform/shared/Feedback/FeedbackKind.ts";

/** Configures a transient Ant Design message. */
export interface MessageProps
{
    readonly durationSeconds?: number;

    readonly key?: PlatformFeedbackKey;

    readonly onClose?: () => void;
}

/** Backward-compatible public message options name. */
export type PlatformMessageOptions = MessageProps;
