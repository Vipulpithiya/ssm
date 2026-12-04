/** Credential-free browser and operating-system presentation. */
export interface DeviceLogoProps
{
    /** Browser display name supplied by the owning profile. */
    readonly browser: string;

    /** Operating-system display name supplied by the owning profile. */
    readonly platform: string;

    /** Client type used only to choose an image fallback. */
    readonly clientType: string;
}
