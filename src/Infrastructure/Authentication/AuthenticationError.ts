/** Safe application-facing authentication error. */
export class AuthenticationError extends Error
{
    public constructor(message: string)
    {
        super(message);
        this.name = "AuthenticationError";
    }
}
