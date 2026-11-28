declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Logs in through the login screen with CYPRESS_TEST_EMAIL / CYPRESS_TEST_PASSWORD. */
      login(): Chainable<void>;
      /** Visits a page and waits until React has hydrated it, so typing and clicks work. */
      visitApp(path: string): Chainable<void>;
    }
  }
}

// The web build is pre-rendered HTML; the dev bundle takes seconds to hydrate it, and
// until then inputs are inert. React marks hydrated DOM nodes with a __reactProps$ key.
Cypress.Commands.add('visitApp', (path: string) => {
  cy.visit(path);
  cy.get('[data-testid]', { timeout: 60000 }).should(($elements) => {
    const isHydrated = Object.keys($elements[0]).some((key) => key.startsWith('__reactProps$'));
    expect(isHydrated, 'page hydrated').to.equal(true);
  });
});

Cypress.Commands.add('login', () => {
  // `as string`: Cypress.env() returns any; the test user is required to run these tests.
  const email = Cypress.env('TEST_EMAIL') as string;
  const password = Cypress.env('TEST_PASSWORD') as string;

  cy.session(
    [email],
    () => {
      cy.visitApp('/login');
      cy.get('[data-testid="email-input"]').type(email);
      cy.get('[data-testid="password-input"]').type(password);
      cy.get('[data-testid="login-button"]').click();
      cy.get('[data-testid="new-apiary-button"]').should('exist');
    },
    {
      validate: () => {
        cy.visitApp('/');
        cy.url().should('not.include', '/login');
      },
    },
  );
});

export {};
