import { Component, type ReactNode } from "react";
import type { ErrorBoundaryProps } from "./ErrorBoundaryProps.ts";

interface ErrorBoundaryState
{
    readonly failed: boolean;
}

/** Contains child rendering failures; remount with a new key to reset its failed state. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState>
{
    /** Gets the failure flag without retaining sensitive thrown values. */
    public override state: ErrorBoundaryState = { failed: false };

    /** Selects the safe fallback after React catches a child rendering error. */
    public static getDerivedStateFromError(): ErrorBoundaryState
    {
        return { failed: true };
    }

    /** Renders either the contained content or the caller-supplied recovery presentation. */
    public override render(): ReactNode
    {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}
