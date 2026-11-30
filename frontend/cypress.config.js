import { defineConfig } from 'cypress';
import coverageTask from '@cypress/code-coverage/task';

export default defineConfig({
  expose: { coverage: false, codeCoverage: { checkCoverage: true } },
  defaultCommandTimeout: 8000,
  e2e: {
    baseUrl: 'http://127.0.0.1:5174',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    setupNodeEvents(on, config) {
      if (config.expose.coverage) coverageTask(on, config);
      return config;
    },
  },
  video: false,
});
