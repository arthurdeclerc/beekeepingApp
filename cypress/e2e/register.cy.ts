// Story_001: sign-up with a registration code.
// The wrong-code test needs the "Before User Created" hook enabled in Supabase (migration 004).
// The happy-path test needs CYPRESS_REGISTRATION_CODE and creates a real account each run.
describe('Create account screen', () => {
  beforeEach(() => {
    cy.visitApp('/register');
  });

  it('is reachable from the login screen', () => {
    cy.visitApp('/login');
    cy.get('[data-testid="go-to-register-button"]').click();
    cy.url().should('include', '/register');
  });

  it('shows field errors and does not submit an incomplete form', () => {
    cy.get('[data-testid="password-input"]').type('short');
    cy.get('[data-testid="register-button"]').click();
    cy.contains('Enter a name of 1 to 50 characters.').should('be.visible');
    cy.contains('Enter a valid email address.').should('be.visible');
    cy.contains('Use at least 8 characters.').should('be.visible');
    cy.contains('Enter the registration code you received.').should('be.visible');
    cy.url().should('include', '/register');
  });

  it('rejects a wrong registration code', () => {
    cy.get('[data-testid="name-input"]').type('Cypress');
    cy.get('[data-testid="email-input"]').type(`wrong-code-${Date.now()}@example.com`);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type('definitely-not-the-code');
    cy.get('[data-testid="register-button"]').click();
    cy.get('[data-testid="register-error"]').should('contain', 'Invalid registration code.');
    cy.url().should('include', '/register');
  });

  it('creates an account with the right code and logs in', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    cy.get('[data-testid="name-input"]').type('Cypress Beekeeper');
    cy.get('[data-testid="email-input"]').type(`cypress-${Date.now()}@example.com`);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.get('[data-testid="new-apiary-button"]').should('exist');
  });
});
