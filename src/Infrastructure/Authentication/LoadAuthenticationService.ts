/** Loads the HTTP client when authentication or branding needs a request. */
export async function loadAuthenticationService()
{
    return (await import("./AuthenticationService")).authenticationService;
}
