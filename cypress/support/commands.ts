declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Logs in through the login screen with CYPRESS_TEST_EMAIL / CYPRESS_TEST_PASSWORD. */
      login(): Chainable<void>;
      /** Visits a page and waits until React has hydrated it, so typing and clicks work. */
      visitApp(path: string): Chainable<void>;
      /** Like cy.get, but only on the active screen (see the command for why not :visible). */
      onScreen(selector: string): Chainable<JQuery<HTMLElement>>;
      /** Accepts an invitation on the home screen and waits until it is really accepted. */
      acceptInvitation(apiaryName: string): Chainable<void>;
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

// Expo Router keeps earlier screens mounted with display: none. `:visible` skips those, but also
// skips elements of the active screen that are scrolled out of view; offsetParent is only null
// for the hidden screens. A query, so it retries like cy.get.
Cypress.Commands.addQuery('onScreen', function (selector: string) {
  const getFn = cy.now('get', selector) as (subject: unknown) => JQuery<HTMLElement>;
  return (subject) => getFn(subject).filter((_, element) => element.offsetParent !== null);
});

// The invitation card also shows the apiary name, so waiting for that name passes too early:
// wait until the card is gone, which only happens after the server accepted it.
Cypress.Commands.add('acceptInvitation', (apiaryName: string) => {
  cy.get(`[data-testid="accept-invitation-${apiaryName}"]`).click();
  cy.get(`[data-testid="invitation-${apiaryName}"]`).should('not.exist');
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
