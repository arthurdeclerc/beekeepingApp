// Story_027: staying logged in. Simulates opening the app after a while: the stored access token has
// expired, and renewing it fails first (no network) and then works. Uses its own login (not the
// cached cy.login session) and logs out at the end.
const REFRESH_URL = '**/auth/v1/token?grant_type=refresh_token';

/** Makes the stored access token look expired, as after a night without using the app. */
function expireStoredToken() {
  cy.window().then((win) => {
    const key = Object.keys(win.localStorage).find((name) => /^sb-.+-auth-token$/.test(name));
    expect(key, 'stored session').to.be.a('string');
    // `as string`: checked just above.
    const session = JSON.parse(win.localStorage.getItem(key as string) ?? '{}') as { expires_at: number };
    session.expires_at = Math.floor(Date.now() / 1000) - 60;
    win.localStorage.setItem(key as string, JSON.stringify(session));
  });
}

/** Logs in through the form, without the cached cy.login session. */
function logIn() {
  // `as string`: Cypress.env() returns any; the test user is required to run these tests.
  cy.visitApp('/login');
  cy.get('[data-testid="email-input"]').type(Cypress.env('TEST_EMAIL') as string);
  cy.get('[data-testid="password-input"]').type(Cypress.env('TEST_PASSWORD') as string);
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="new-apiary-button"]').should('exist');
}

describe('Session', () => {
  it('stays logged in when the expired token cannot be renewed, and renews it later (AC1-AC3)', () => {
    logIn();

    // AC2: start without network for the token refresh: still logged in, no login screen
    expireStoredToken();
    cy.intercept('POST', REFRESH_URL, { forceNetworkError: true }).as('refreshOffline');
    cy.visitApp('/');
    cy.wait('@refreshOffline');
    cy.get('[data-testid="new-apiary-button"]').should('exist');
    cy.url().should('not.include', '/login');

    // AC1: with the network back, the token is renewed and the apiaries load
    cy.intercept('POST', REFRESH_URL, (request) => request.continue()).as('refreshOnline');
    cy.visitApp('/');
    cy.wait('@refreshOnline').its('response.statusCode').should('eq', 200);
    cy.contains(':visible', 'Garden').should('exist');
    cy.url().should('not.include', '/login');

    // AC3: logging out still logs out, also after a reload
    cy.get('[data-testid="logout-button"]').click();
    cy.url().should('include', '/login');
    cy.visit('/');
    cy.url().should('include', '/login');
  });

  // Story_032. An error in the app fails the test by itself.
  it('logs out without network, and stays logged out after a reload', () => {
    logIn();
    cy.intercept('POST', '**/auth/v1/logout*', { forceNetworkError: true }).as('logoutOffline');
    cy.get('[data-testid="logout-button"]').click();
    cy.wait('@logoutOffline');
    cy.url().should('include', '/login');
    cy.visitApp('/');
    cy.url().should('include', '/login');
  });

  it('logs out without network when the token has expired', () => {
    logIn();
    expireStoredToken();
    cy.intercept('POST', REFRESH_URL, { forceNetworkError: true }).as('refreshOffline');
    cy.visitApp('/');
    cy.wait('@refreshOffline');
    cy.get('[data-testid="logout-button"]').click();
    cy.url().should('include', '/login');
    // With the network back, the old session must not return.
    cy.intercept('POST', REFRESH_URL, (request) => request.continue());
    cy.visitApp('/');
    cy.url().should('include', '/login');
  });
});

export {};
