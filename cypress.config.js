const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8081',
    // The specs talk to the hosted Supabase database; a save can take several seconds.
    defaultCommandTimeout: 10000,
    setupNodeEvents(on, config) {},
  },
});
