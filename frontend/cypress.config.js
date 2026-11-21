import { defineConfig } from 'cypress'
import coverageTask from '@cypress/code-coverage/task'

export default defineConfig({
  expose: {
    coverage: false,
    codeCoverage: { checkCoverage: true },
  },
  e2e: {
    baseUrl: 'http://127.0.0.1:5173',
    setupNodeEvents(on, config) {
      if (config.expose.coverage) {
        coverageTask(on, config)
      }
      return config
    },
  },
})
