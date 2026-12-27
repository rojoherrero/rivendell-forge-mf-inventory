/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: "npm",
  testRunner: "vitest",
  vitest: {
    configFile: "vite.config.ts",
    related: true,
  },
  coverageAnalysis: "perTest",
  concurrency: 4,
  timeoutMS: 15000,
  timeoutFactor: 2,
  plugins: [
    "@stryker-mutator/vitest-runner",
    "./src/contracts/stryker-jsx-ignorer.mjs",
  ],
  ignorers: ["jsx-ui-attributes"],
  mutate: [
    "src/pages/MaterialsPage.tsx",
    "src/features/materials/CreateMaterialModal.tsx",
    "src/features/materials/StockAdjustmentPanel.tsx",
    "src/features/materials/MaterialDetailModal.tsx",
  ],
  reporters: ["html", "json", "clear-text", "progress"],
  jsonReporter: {
    fileName: "reports/mutation/mutation.json",
  },
  htmlReporter: {
    fileName: "reports/mutation/index.html",
  },
  thresholds: {
    high: 90,
    low: 85,
    break: 85,
  },
};
