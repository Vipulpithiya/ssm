import { Drawer as AntDrawer, Grid } from "antd";
import { useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { lockOverlayMask } from "#platform/shared/Overlays/OverlaySafety.ts";
import type { DrawerProps } from "./DrawerProps.ts";

const DefaultMobileSize = "100%";

/** Renders an Ant Design drawer that fills narrow screens and cannot close while busy. */
export function Drawer(props: DrawerProps): React.JSX.Element
{
    const { busy = false, mask, mobileSize = DefaultMobileSize, onClose, ...drawerProps } = props;
    const screens = Grid.useBreakpoint();
    const closable = busy ? false : props.closable;
    const keyboard = busy ? false : props.keyboard;
    const lockedMask = lockOverlayMask(mask, busy);
    const size = screens.sm === false ? mobileSize : props.size;
    const focusScope = `citl-drawer-${useId()}`;
    const [ initialFocus ] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const returnFocus = useRef(initialFocus);
    const rememberFocus = useEffectEvent((event: FocusEvent): void =>
    {
        const target = event.target;
        if (!props.open && target instanceof HTMLElement && !Array.from(document.getElementsByClassName(focusScope)).some((root) => root.contains(target)))
        {
            returnFocus.current = target;
        }
    });
    useLayoutEffect((): (() => void) =>
    {
        document.addEventListener("focusin", rememberFocus);

        return (): void =>
        {
            document.removeEventListener("focusin", rememberFocus);
        };
    }, []);

    return (
        <AntDrawer
            {...drawerProps}
            rootClassName={`${props.rootClassName ?? ""} ${focusScope}`}
            destroyOnHidden={props.destroyOnHidden ?? true}
            focusable={{
                focusTriggerAfterClose: false,
                trap: props.focusable?.trap ?? true,
            }}
            afterOpenChange={(open): void =>
            {
                props.afterOpenChange?.(open);
                // Capture before portal autofocus, then restore after its closing animation.
                if (!open && props.focusable?.focusTriggerAfterClose !== false && returnFocus.current?.isConnected === true)
                {
                    returnFocus.current.focus({ preventScroll: true });
                }
            }}
            {...(closable === undefined ? {} : { closable })}
            {...(keyboard === undefined ? {} : { keyboard })}
            loading={busy || props.loading === true}
            {...(lockedMask === undefined ? {} : { mask: lockedMask })}
            open={props.open}
            {...(size === undefined ? {} : { size })}
            onClose={(): void =>
            {
                if (!busy)
                {
                    onClose();
                }
            }}
        />
    );
}
