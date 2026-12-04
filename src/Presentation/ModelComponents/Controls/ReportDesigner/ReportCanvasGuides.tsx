import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { A4HeightMm, A4WidthMm, type ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";
import { reportBandHeightRange, reportMarginMaximum, type ReportPageBand } from "./ReportPrintSpace.ts";
import type { ReportCanvasGuide, ReportCanvasGuidesProps } from "./ReportCanvasGuidesProps.ts";
import styles from "./ReportDesigner.module.css";

const Guides = [
    { key: "pageHeader", label: "Header" },
    { key: "pageFooter", label: "Footer" },
    { key: "top", label: "Top margin" },
    { key: "bottom", label: "Bottom margin" },
    { key: "left", label: "Left margin" },
    { key: "right", label: "Right margin" },
] as const;

interface GuideDrag
{
    readonly key: ReportCanvasGuide;

    readonly pointer: number;

    readonly startPosition: number;

    readonly startDistance: number;

    readonly pixelsPerMm: number;

    distance: number;
}

function isPageBand(key: ReportCanvasGuide): key is ReportPageBand
{
    return key === "pageHeader" || key === "pageFooter";
}

/** Editor-only controls attached to the scaled paper so they follow scrolling and zoom. */
export function ReportCanvasGuides({ host, definition, disabled, onResize }: ReportCanvasGuidesProps): React.JSX.Element | null
{
    const [ paper, setPaper ] = useState<HTMLElement | null>(null);
    const [ preview, setPreview ] = useState<{ key: ReportCanvasGuide; distance: number } | null>(null);
    const drag = useRef<GuideDrag | null>(null);

    useEffect(() =>
    {
        const container = host.current;
        if (container === null)
        {
            return undefined;
        }

        let attached: HTMLElement | null | undefined;
        function findPaper(): void
        {
            const next = container?.querySelector(".ruler-container")?.parentElement ?? null;
            if (attached !== next)
            {
                attached = next;
                setPaper(next);
            }
        }

        findPaper();
        const observer = new MutationObserver(findPaper);
        observer.observe(container, { childList: true, subtree: true });

        return (): void =>
        {
            observer.disconnect();
        };
    }, [ host ]);

    if (paper === null)
    {
        return null;
    }

    function finish(event: PointerEvent<HTMLInputElement>, apply: boolean): void
    {
        const action = drag.current;
        if (action?.pointer !== event.pointerId)
        {
            return;
        }

        drag.current = null;
        setPreview(null);
        if (apply && action.startDistance !== action.distance)
        {
            onResize(action.key, action.distance);
        }
    }

    function drop(event: PointerEvent<HTMLInputElement>): void
    {
        finish(event, true);
    }

    function cancel(event: PointerEvent<HTMLInputElement>): void
    {
        finish(event, false);
    }

    const margins = preview !== null && !isPageBand(preview.key)
        ? { ...definition.margins, [preview.key]: preview.distance } : definition.margins;
    const shade: CSSProperties & Record<`--report-margin-${keyof ReportMarginsMm}`, string> = {
        "--report-margin-top": `${margins.top / A4HeightMm * 100}%`,
        "--report-margin-bottom": `${margins.bottom / A4HeightMm * 100}%`,
        "--report-margin-left": `${margins.left / A4WidthMm * 100}%`,
        "--report-margin-right": `${margins.right / A4WidthMm * 100}%`,
    };

    const controls = Guides.map(({ key, label }) =>
    {
        const isBand = isPageBand(key);
        const across = key === "left" || key === "right";
        const fromFarEdge = key === "right" || key === "bottom" || key === "pageFooter";
        const pageSize = across ? A4WidthMm : A4HeightMm;
        const current = isBand ? definition[key]?.heightMm ?? 0 : definition.margins[key];
        const distance = preview?.key === key ? preview.distance : current;
        const { minimum, maximum } = isBand ? reportBandHeightRange(definition, key)
            : { minimum: 0, maximum: reportMarginMaximum(definition, key) };
        const unavailable = disabled || minimum > maximum;
        const inset = key === "pageHeader" ? margins.top : key === "pageFooter" ? margins.bottom : 0;
        const offset = fromFarEdge ? pageSize - inset - distance : inset + distance;
        const position = across ? { left: `${offset / pageSize * 100}%` } : { top: `${offset / pageSize * 100}%` };
        const limit = (value: number): number => Math.min(maximum, Math.max(minimum, value));

        function start(event: PointerEvent<HTMLInputElement>): void
        {
            if (unavailable || event.button !== 0 || drag.current !== null)
            {
                return;
            }
            const bounds = paper?.getBoundingClientRect();
            const pixelsPerMm = ((across ? bounds?.width : bounds?.height) ?? 0) / pageSize;
            if (pixelsPerMm <= 0)
            {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { key, pointer: event.pointerId, startPosition: across ? event.clientX : event.clientY, startDistance: current, pixelsPerMm, distance: current };
        }

        function move(event: PointerEvent<HTMLInputElement>): void
        {
            const action = drag.current;
            if (action?.pointer !== event.pointerId)
            {
                return;
            }
            const pointerPosition = across ? event.clientX : event.clientY;
            const delta = (pointerPosition - action.startPosition) * (fromFarEdge ? -1 : 1) / action.pixelsPerMm;
            const next = limit(Math.round((action.startDistance + delta) * 2) / 2);
            if (next !== action.distance)
            {
                action.distance = next;
                setPreview({ key, distance: next });
            }
        }

        function keyDown(event: KeyboardEvent<HTMLInputElement>): void
        {
            const next = event.key === "Home" ? minimum : event.key === "End" ? maximum
                : event.key === (across ? "ArrowRight" : "ArrowUp") ? limit(current + .5)
                    : event.key === (across ? "ArrowLeft" : "ArrowDown") ? limit(current - .5) : null;
            if (next !== null && !unavailable)
            {
                event.preventDefault();
                event.stopPropagation();
                onResize(key, next);
            }
        }

        return <label key={key} className={styles.stationeryGuide} style={position} data-margin={!isBand} data-across={across}>
            <input type="range" className={styles.guideInput} min={minimum} max={Math.max(minimum, maximum)} step="any" value={distance} disabled={unavailable}
                aria-label={`${label} guide`} aria-orientation={across ? "horizontal" : "vertical"} aria-valuetext={`${distance} mm`}
                onPointerDown={start} onPointerMove={move} onPointerUp={drop} onPointerCancel={cancel} onLostPointerCapture={cancel}
                onKeyDown={keyDown} onChange={(event): void =>
                {
                    const value = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(value) && value !== current)
                    {
                        onResize(key, limit(value));
                    }
                }} />
            <span className={styles.guideLabel} aria-hidden="true">{`${label} ${distance} mm`}</span>
        </label>;
    });

    return createPortal(<>
        <div className={styles.marginShading} aria-hidden="true" style={shade} />
        {controls}
    </>, paper);
}
