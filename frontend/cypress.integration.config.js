import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: process.env.APP_ORIGIN ?? 'http://127.0.0.1:5173',
    specPattern: 'cypress/integration/**/*.cy.js',
    supportFile: false,
    setupNodeEvents(on) {
      on('task', {
        demoPassword() {
          if (!process.env.DEMO_PASSWORD) throw new Error('Configure DEMO_PASSWORD para testar a conta local.');
          return process.env.DEMO_PASSWORD;
        },
      });
    },
  },
});
