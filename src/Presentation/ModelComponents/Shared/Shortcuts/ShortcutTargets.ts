/** Returns whether an element is currently visible to the user. */
export function isShortcutTargetVisible(element: HTMLElement): boolean
{
    return element.isConnected && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
}

/** Finds the topmost visible popup, leaving its keyboard handling ahead of page commands. */
export function shortcutOverlay(): HTMLElement | undefined
{
    return Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"],.ant-dropdown,.ant-select-dropdown,.ant-picker-dropdown,.ant-popover')).findLast(isShortcutTargetVisible);
}

/** Finds an explicitly registered button in the current application or overlay. */
export function shortcutButton(command: string, scope: ParentNode = document): HTMLButtonElement | undefined
{
    return Array.from(scope.querySelectorAll<HTMLButtonElement>(`button[data-platform-command="${command}"]`)).find(isShortcutTargetVisible);
}

/** Checks busy and permission states again immediately before invoking an existing action. */
export function isShortcutButtonEnabled(button: HTMLButtonElement): boolean
{
    return isShortcutTargetVisible(button) && !button.disabled && button.dataset["platformCommandDisabled"] !== "true";
}

/** Uses the Ant Design input adapters' existing clear behavior without changing values directly. */
export function clearShortcutInput(): boolean
{
    const input = document.activeElement;
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) || input.disabled || input.readOnly && input.closest(".ant-select") === null)
    {
        return false;
    }
    const field = input.closest(".ant-input-affix-wrapper,.ant-input-number,.ant-select,.ant-picker");
    const clear = field?.querySelector<HTMLElement>(".ant-input-clear-icon,.ant-input-number-clear,.ant-select-clear,.ant-picker-clear");
    if (clear === null || clear === undefined || !isShortcutTargetVisible(clear))
    {
        return false;
    }
    clear.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    clear.click();
    input.focus();

    return true;
}

/** Focuses the current grid search, or the sole visible grid search on the page. */
export function focusShortcutGridSearch(): boolean
{
    const scope = document.activeElement?.closest("[data-platform-grid]") ?? document;
    const target = Array.from(scope.querySelectorAll<HTMLInputElement>("[data-platform-grid-search] input")).filter(isShortcutTargetVisible);
    if (target.length !== 1)
    {
        return false;
    }
    target[0]?.focus();
    target[0]?.select();

    return true;
}
