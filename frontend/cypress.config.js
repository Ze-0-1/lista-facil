import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    setupNodeEvents(on) {
      on('task', {
        logA11yViolations(violations) {
          console.log(`axe violations:\n${JSON.stringify(violations, null, 2)}`);
          return null;
        },
      });
    },
  },
  video: false,
});
