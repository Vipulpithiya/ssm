import { defineConfig } from "@playwright/test";

export default defineConfig({
    expect: {
        timeout: 5_000,
    },
    fullyParallel: false,
    reporter: "list",
    testDir: "./tests/e2e",
    timeout: 30_000,
    workers: 4,
    use: {
        baseURL: "http://127.0.0.1:4173",
        channel: "chrome",
        headless: true,
        trace: "retain-on-failure",
    },
    webServer: {
        command: "npm run preview -- --host 127.0.0.1 --port 4173",
        reuseExistingServer: true,
        timeout: 120_000,
        url: "http://127.0.0.1:4173/UTCLSDM/",
    },
});
