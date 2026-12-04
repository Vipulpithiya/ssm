import type { ReactNode } from "react";
import type { DialogIconProps } from "./DialogIconProps.ts";

function renderSuccessSymbol(color: string, reducedMotion: boolean): ReactNode
{
    return <path d="M24 42 L34 52 L56 30" fill="none" stroke={color} strokeDasharray="50" strokeDashoffset={reducedMotion ? 0 : 50} strokeLinecap="round" strokeLinejoin="round" strokeWidth="4.5">{reducedMotion ? null : <animate attributeName="stroke-dashoffset" begin="0.3s" dur="0.32s" fill="freeze" from="50" to="0" />}</path>;
}

function renderErrorSymbol(color: string, reducedMotion: boolean): ReactNode
{
    return <><path d="M30 30 L50 50" fill="none" stroke={color} strokeDasharray="36" strokeDashoffset={reducedMotion ? 0 : 36} strokeLinecap="round" strokeWidth="4.5">{reducedMotion ? null : <animate attributeName="stroke-dashoffset" begin="0.3s" dur="0.25s" fill="freeze" from="36" to="0" />}</path><path d="M50 30 L30 50" fill="none" stroke={color} strokeDasharray="36" strokeDashoffset={reducedMotion ? 0 : 36} strokeLinecap="round" strokeWidth="4.5">{reducedMotion ? null : <animate attributeName="stroke-dashoffset" begin="0.42s" dur="0.25s" fill="freeze" from="36" to="0" />}</path></>;
}

function renderWarningSymbol(color: string, reducedMotion: boolean): ReactNode
{
    return <><rect fill={color} height="24" opacity={reducedMotion ? 1 : 0} rx="2.5" width="5" x="37.5" y="24">{reducedMotion ? null : <animate attributeName="opacity" begin="0.3s" dur="0.25s" fill="freeze" from="0" to="1" />}</rect><circle cx="40" cy="56" fill={color} opacity={reducedMotion ? 1 : 0} r="3">{reducedMotion ? null : <animate attributeName="opacity" begin="0.48s" dur="0.2s" fill="freeze" from="0" to="1" />}</circle></>;
}
function renderInformationSymbol(color: string, reducedMotion: boolean): ReactNode
{
    return <><circle cx="40" cy="28" fill={color} opacity={reducedMotion ? 1 : 0} r="3">{reducedMotion ? null : <animate attributeName="opacity" begin="0.28s" dur="0.2s" fill="freeze" from="0" to="1" />}</circle><rect fill={color} height="18" opacity={reducedMotion ? 1 : 0} rx="2.5" width="5" x="37.5" y="36">{reducedMotion ? null : <animate attributeName="opacity" begin="0.42s" dur="0.25s" fill="freeze" from="0" to="1" />}</rect></>;
}

function renderConfirmationSymbol(color: string, reducedMotion: boolean): ReactNode
{
    return <><path d="M32 32 Q32 22 40 22 Q48 22 48 30 Q48 36 40 38 L40 44" fill="none" stroke={color} strokeDasharray="48" strokeDashoffset={reducedMotion ? 0 : 48} strokeLinecap="round" strokeWidth="4">{reducedMotion ? null : <animate attributeName="stroke-dashoffset" begin="0.3s" dur="0.3s" fill="freeze" from="48" to="0" />}</path><circle cx="40" cy="54" fill={color} opacity={reducedMotion ? 1 : 0} r="3">{reducedMotion ? null : <animate attributeName="opacity" begin="0.52s" dur="0.18s" fill="freeze" from="0" to="1" />}</circle></>;
}

/** Renders the animated operation result status glyph. */
export function DialogIcon(props: DialogIconProps): React.JSX.Element
{
    const circleAnimation = props.reducedMotion ? null : <animate attributeName="stroke-dashoffset" dur="0.55s" fill="freeze" from="226" to="0" />;

    return (
        <svg aria-hidden="true" fill="none" height="80" viewBox="0 0 80 80" width="80">
            <circle cx="40" cy="40" fill="none" r="36" stroke={props.color} strokeDasharray="226" strokeDashoffset={props.reducedMotion ? 0 : 226} strokeWidth="3">{circleAnimation}</circle>
            {props.kind === "success" ? renderSuccessSymbol(props.color, props.reducedMotion) : null}
            {props.kind === "error" ? renderErrorSymbol(props.color, props.reducedMotion) : null}
            {props.kind === "warning" ? renderWarningSymbol(props.color, props.reducedMotion) : null}
            {props.kind === "info" ? renderInformationSymbol(props.color, props.reducedMotion) : null}
            {props.kind === "confirm" ? renderConfirmationSymbol(props.color, props.reducedMotion) : null}
        </svg>
    );
}
