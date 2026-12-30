import { defineConfig, devices } from '@playwright/test';
import { USER_FILE, SAUCE_STANDARD_FILE } from './tests/auth/fisiere';

const TASK_TRACKER_URL =
  process.env.BASE_URL ?? 'https://tasktracker.qualiadept.eu';
const local = /localhost|127\.0\.0\.1/.test(TASK_TRACKER_URL);

// Setările comune pentru proiectele pe Task Tracker
const TRACKER = {
  baseURL: TASK_TRACKER_URL,
  testIdAttribute: 'data-testid',
};
const chrome = devices['Desktop Chrome'];
const SAUCE = {
  baseURL: 'https://www.saucedemo.com',
  testIdAttribute: 'data-test',
};

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },
  // Copia locală (task-tracker/) pornește doar când BASE_URL e localhost
  webServer: local
    ? {
        command: 'npx serve task-tracker -l 3000',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
      }
    : undefined,
  projects: [
    {
      // Login o singură dată, salvează playwright/.auth/user.json
      name: 'setup',
      testDir: './tests/auth',
      testMatch: /.*\.setup\.ts/,
      teardown: 'teardown',
      use: { ...chrome, ...TRACKER },
    },
    {
      // Rulează după toate proiectele care depind de setup
      name: 'teardown',
      testDir: './tests/auth',
      testMatch: /.*\.teardown\.ts/,
    },
    {
      name: 'task-tracker-chromium',
      testDir: './tests/task-tracker',
      dependencies: ['setup'],
      use: { ...chrome, ...TRACKER, storageState: USER_FILE },
    },
    {
      name: 'task-tracker-firefox',
      testDir: './tests/task-tracker',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Firefox'],
        ...TRACKER,
        storageState: USER_FILE,
      },
    },
    {
      name: 'task-tracker-webkit',
      testDir: './tests/task-tracker',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Safari'],
        ...TRACKER,
        storageState: USER_FILE,
      },
    },
    {
      // FĂRĂ storageState aici: fiecare fișier își alege starea
      name: 's15-exemple',
      testDir: './tests/s15',
      dependencies: ['setup'],
      use: { ...chrome, ...TRACKER },
    },
    {
      // Două setup-uri: standard_user și problem_user
      name: 'saucedemo-setup',
      testDir: './tests/saucedemo',
      testMatch: /.*\.setup\.ts/,
      use: { ...chrome, ...SAUCE },
    },
    {
      name: 'saucedemo',
      testDir: './tests/saucedemo',
      testIgnore: /.*\.setup\.ts/,
      dependencies: ['saucedemo-setup'],
      use: { ...chrome, ...SAUCE, storageState: SAUCE_STANDARD_FILE },
    },
    {
      // Starea inițială vine din tests/data, nu dintr-un setup
      name: 'todomvc',
      testDir: './tests/todomvc',
      use: {
        ...chrome,
        baseURL: 'https://demo.playwright.dev/todomvc/',
      },
    },
    {
      name: 'tema-setup',
      testDir: './tests/tema',
      testMatch: /.*\.setup\.ts/,
      default: false,
      use: { ...chrome, ...TRACKER },
    },
    {
      name: 'tema',
      testDir: './tests/tema',
      testIgnore: /.*\.setup\.ts/,
      dependencies: ['tema-setup'],
      default: false,
      use: { ...chrome, ...TRACKER },
    },
  ],
});
