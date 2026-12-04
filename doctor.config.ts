import { defineConfig } from "react-doctor/api";

export default defineConfig({
    ignore: {
        files: [
            "src/Presentation/ModelComponents/Controls/**",
            "src/Presentation/ModelComponents/EntryPoints/**",
            "src/Presentation/ModelComponents/Provider/**",
            "src/Presentation/ModelComponents/Shared/**",
            "src/Presentation/ModelComponents/Theme/**",
            "src/Presentation/ModelComponents/Headless.ts",
            "src/Presentation/ModelComponents/Index.ts",
        ],
        overrides: [
            {
                // TESTAPI authenticates exclusively with a JWT Bearer header and returns the JWT to browser code.
                // A real fix requires TESTAPI to issue a server-set HttpOnly/Secure/SameSite cookie; the frontend
                // cannot create an HttpOnly cookie itself. Keep this exception scoped only to the token adapter.
                files: [ "src/Infrastructure/Authentication/AuthenticationTokenStorage.ts" ],
                rules: [ "react-doctor/auth-token-in-web-storage" ],
            },
        ],
    },
});
