// Story_024: dark mode. The colour of an unselected Appearance chip (the card surface) shows which
// colour set is active: white in light, dark green-grey in dark. The choice lives in this browser's
// storage, which Cypress clears after each test, so nothing has to be cleaned up.
const LIGHT_SURFACE = 'rgb(255, 255, 255)';
const DARK_SURFACE = 'rgb(33, 40, 36)';

/**
 * Makes the browser report a light or dark system setting, like a phone switching (AC1).
 * Inside cy.then, so it runs in turn with the other commands (not when the test is queued).
 */
function emulateSystemScheme(value: 'light' | 'dark') {
  cy.then(() =>
    Cypress.automation('remote:debugger:protocol', {
      command: 'Emulation.setEmulatedMedia',
      params: { features: [{ name: 'prefers-color-scheme', value }] },
    }),
  );
}

describe('Appearance', () => {
  beforeEach(() => {
    cy.login();
  });

  afterEach(() => {
    emulateSystemScheme('light');
  });

  it('Dark and Light override the system and are kept after a reload (AC2, AC3)', () => {
    emulateSystemScheme('light');
    cy.visitApp('/settings');

    cy.get('[data-testid="appearance-dark"]').scrollIntoView().click();
    cy.get('[data-testid="appearance-dark"]').should('have.attr', 'aria-checked', 'true');
    cy.get('[data-testid="appearance-light"]').should('have.css', 'background-color', DARK_SURFACE);
    cy.visitApp('/settings');
    cy.get('[data-testid="appearance-light"]').should('have.css', 'background-color', DARK_SURFACE);

    cy.get('[data-testid="appearance-light"]').scrollIntoView().click();
    cy.get('[data-testid="appearance-dark"]').should('have.css', 'background-color', LIGHT_SURFACE);
    // Light wins even when the system is dark
    emulateSystemScheme('dark');
    cy.visitApp('/settings');
    cy.get('[data-testid="appearance-light"]').should('have.attr', 'aria-checked', 'true');
    cy.get('[data-testid="appearance-dark"]').should('have.css', 'background-color', LIGHT_SURFACE);
  });

  it('System is the default and follows the phone setting without a reload (AC1, AC4)', () => {
    emulateSystemScheme('dark');
    cy.visitApp('/settings');
    cy.get('[data-testid="appearance-system"]').should('have.attr', 'aria-checked', 'true');
    cy.get('[data-testid="appearance-light"]').should('have.css', 'background-color', DARK_SURFACE);

    // AC4: after a Light override, System follows the (dark) phone setting again
    cy.get('[data-testid="appearance-light"]').scrollIntoView().click();
    cy.get('[data-testid="appearance-dark"]').should('have.css', 'background-color', LIGHT_SURFACE);
    cy.get('[data-testid="appearance-system"]').scrollIntoView().click();
    cy.get('[data-testid="appearance-light"]').should('have.css', 'background-color', DARK_SURFACE);

    // AC1: the phone switches to light while the app is open
    emulateSystemScheme('light');
    cy.get('[data-testid="appearance-light"]').should('have.css', 'background-color', LIGHT_SURFACE);
  });
});

export {};
