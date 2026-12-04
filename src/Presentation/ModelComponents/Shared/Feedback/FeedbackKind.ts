/** Feedback categories rendered by platform feedback controls. */
export const FeedbackKinds = {
    Error: "error",
    Information: "info",
    Loading: "loading",
    Success: "success",
    Warning: "warning",
} as const;

/** Represents one feedback category. */
export type FeedbackKind = typeof FeedbackKinds[keyof typeof FeedbackKinds];

/** Represents a non-loading feedback category. */
export type ResultFeedbackKind = Exclude<FeedbackKind, "loading">;

/** Identifies feedback that can be updated or dismissed. */
export type PlatformFeedbackKey = string | number;
