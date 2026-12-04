import { Empty } from "antd";
import type { EmptyStateProps } from "./EmptyStateProps.ts";

/** Renders an empty state with optional application actions. */
export function EmptyState({ actions, description, image }: EmptyStateProps): React.JSX.Element
{
    return (
        <section aria-live="polite">
            <Empty description={description} image={image}>
                {actions}
            </Empty>
        </section>
    );
}
