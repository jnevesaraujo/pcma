/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testMatch: ["**/*.test.ts"],
  collectCoverageFrom: ["src/**/*.ts", "!src/teste/**", "!src/servidor.ts", "!src/**/index.ts"],
  coverageDirectory: "cobertura",
  coverageReporters: ["text", "text-summary", "lcov"],
};
