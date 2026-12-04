import { useContext, useRef, useState } from "react";
import { CloseCircleFilled } from "@ant-design/icons";
import { ConfigProvider, InputNumber, theme, type GetRef } from "antd";
import type { NumericTextBoxInputProps } from "./NumericTextBoxInputProps.ts";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";

function filterNumericText(text: string, separator: string, decimals: boolean, negative: boolean): string
{
    let result = "";
    let hasDecimal = false;
    let hasExponent = false;
    for (let index = 0; index < text.length; index += 1)
    {
        const character = text.charAt(index);
        if (character >= "0" && character <= "9")
        {
            result += character;
        }
        else if ((character === "-" || character === "+") && ((result.length === 0 && (character === "+" || negative)) || /[eE]$/.test(result)))
        {
            result += character;
        }
        else if (decimals && !hasDecimal && !hasExponent && text.startsWith(separator, index))
        {
            result += separator;
            hasDecimal = true;
            index += separator.length - 1;
        }
        else if (decimals && !hasExponent && (character === "e" || character === "E") && /[0-9]$/.test(result))
        {
            result += character;
            hasExponent = true;
        }
    }

    return result;
}

/** Receives Form.Item's value/change binding before rendering the numeric clear action. */
export function NumericTextBoxInput({ allowClear = true, clearClassName, defaultValue, onChange, onChangeCapture, onCompositionEndCapture, styles, suffix, ...props }: NumericTextBoxInputProps): React.JSX.Element
{
    const [ localValue, setLocalValue ] = useState<number | null>(defaultValue ?? null);
    const inputRef = useRef<GetRef<typeof InputNumber>>(null);
    const { componentDisabled } = ConfigProvider.useConfig();
    const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
    const { token } = theme.useToken();
    const controlled = Object.hasOwn(props, "value");
    const value = controlled ? props.value ?? null : localValue;
    const disabled = props.disabled ?? componentDisabled;
    const canClear = allowClear && !disabled && props.readOnly !== true && value !== null;
    const clearStyle = {
        fontSize: token.fontSizeIcon,
        borderRadius: token.borderRadiusSM,
        marginInline: suffix === undefined || suffix === null || suffix === false || suffix === "" ? 0 : token.paddingXXS,
        transition: `color ${token.motionDurationSlow}`,
        "--numeric-clear-color": token.colorTextQuaternary,
        "--numeric-clear-hover-color": token.colorIcon,
        "--numeric-clear-active-color": token.colorText,
    };

    function change(next: number | null): void
    {
        if (!controlled)
        {
            setLocalValue(next);
        }
        onChange?.(next);
    }

    function filterInput(input: HTMLInputElement): void
    {
        // Custom parsers and formatters own their display syntax.
        if (typeof props.parser === "function" || typeof props.formatter === "function")
        {
            return;
        }

        const text = input.value;
        const start = input.selectionStart ?? text.length;
        const end = input.selectionEnd ?? start;
        const filtered = filterNumericText(text, props.decimalSeparator ?? ".", props.precision !== 0, props.min === undefined || props.min < 0);
        if (filtered !== text)
        {
            input.value = filtered;
            if (input.selectionStart !== null)
            {
                input.setSelectionRange(filterNumericText(text.slice(0, start), props.decimalSeparator ?? ".", props.precision !== 0, props.min === undefined || props.min < 0).length, filterNumericText(text.slice(0, end), props.decimalSeparator ?? ".", props.precision !== 0, props.min === undefined || props.min < 0).length);
            }
        }
    }

    return <InputNumber<number> {...props} ref={inputRef} inputMode={props.inputMode ?? (props.precision === 0 ? "numeric" : "decimal")} value={value} onChange={change} onChangeCapture={(event): void =>
    {
        if (!(event.nativeEvent instanceof InputEvent) || !event.nativeEvent.isComposing)
        {
            filterInput(event.currentTarget);
        }
        onChangeCapture?.(event);
    }} onCompositionEndCapture={(event): void =>
    {
        filterInput(event.currentTarget);
        onCompositionEndCapture?.(event);
    }} suffix={<>
        {canClear ? <Tooltip title="Clear value"><button type="button" aria-label="Clear value" className={`${getPrefixCls("input-number", props.prefixCls)}-clear ${clearClassName}`} style={clearStyle} onMouseDown={(event): void =>
        {
            event.preventDefault();
        }} onKeyDown={(event): void =>
        {
            // Enter on Clear must not commit the numeric editor's pending text.
            event.stopPropagation();
        }} onBlur={(event): void =>
        {
            if (event.relatedTarget instanceof Node && inputRef.current?.nativeElement.contains(event.relatedTarget) === true)
            {
                event.stopPropagation();
            }
        }} onClick={(): void =>
        {
            inputRef.current?.focus();
            change(null);
        }}><CloseCircleFilled /></button></Tooltip> : null}
        {suffix}
    </>} styles={(info) =>
    {
        const resolved = typeof styles === "function" ? styles(info) : styles;

        return {
            ...resolved,
            root: {
                width: "100%",
                ...resolved?.root,
                ...(props.readOnly === true && !disabled ? { backgroundColor: token.colorFillTertiary } : {}),
            },
            input: { outline: "none", ...resolved?.input },
            suffix: {
                ...(allowClear ? { marginInlineEnd: props.controls === false || disabled || props.readOnly === true || props.mode === "spinner" ? 0 : "var(--ant-input-number-handle-width, 22px)" } : {}),
                ...resolved?.suffix,
            },
        };
    }} />;
}
