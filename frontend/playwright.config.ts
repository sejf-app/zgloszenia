import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  reporter: "list",
  // Zapas na wolny start przeglądarki w Dockerze. Na szybkim komputerze niczego nie wydłuża.
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.BASE_URL ?? "http://localhost:8080",
    locale: "pl-PL",
  },
});
