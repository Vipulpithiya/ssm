import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

export const SessionQueryPrefix = [ "authentication", "session" ] as const;
export const getSessionQueryKey = () => [ ...SessionQueryPrefix, authenticationTokenStorage.getSessionRevision() ] as const;
