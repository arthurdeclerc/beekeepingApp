const LOGIN_URL = '**/auth/v1/token?grant_type=password';

describe('Login screen', () => {
  beforeEach(() => {
    cy.visitApp('/login');
  });

  it('renders the login form', () => {
    cy.get('[data-testid="email-input"]').should('exist');
    cy.get('[data-testid="password-input"]').should('exist');
    cy.get('[data-testid="login-button"]').should('exist');
  });

  it('shows validation errors for empty fields', () => {
    cy.get('[data-testid="login-button"]').click();
    cy.contains('Enter a valid email address.').should('be.visible');
    cy.contains('Enter your password.').should('be.visible');
  });

  it('shows a generic error for wrong credentials', () => {
    cy.get('[data-testid="email-input"]').type('nobody@example.com');
    cy.get('[data-testid="password-input"]').type('wrong-password');
    cy.get('[data-testid="login-button"]').click();
    cy.get('[data-testid="login-error"]').should('contain', 'Incorrect email or password.');
  });

  it('redirects unauthenticated users from the home screen to login', () => {
    cy.visit('/');
    cy.url().should('include', '/login');
  });

  it('logs in with valid credentials and navigates to home', () => {
    // Provide a Supabase test user: CYPRESS_TEST_EMAIL / CYPRESS_TEST_PASSWORD
    // `as string`: Cypress.env() returns any; the values are required to run this test.
    const testEmail = Cypress.env('TEST_EMAIL') as string;
    const testPassword = Cypress.env('TEST_PASSWORD') as string;

    cy.get('[data-testid="email-input"]').type(testEmail);
    cy.get('[data-testid="password-input"]').type(testPassword);
    cy.get('[data-testid="login-button"]').click();

    cy.url().should('not.include', '/login');
  });

  // Story_034, AC1 + AC2
  it('keeps the password and does not lock the form when the connection fails five times', () => {
    // `as string`: Cypress.env() returns any; the values are required to run this test.
    const password = Cypress.env('TEST_PASSWORD') as string;
    cy.get('[data-testid="email-input"]').type(Cypress.env('TEST_EMAIL') as string);
    cy.get('[data-testid="password-input"]').type(password, { log: false });

    cy.intercept('POST', LOGIN_URL, { forceNetworkError: true }).as('offline');
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      cy.get('[data-testid="login-button"]').click();
      cy.wait('@offline');
      cy.get('[data-testid="login-error"]').should('contain', 'No connection.');
      cy.get('[data-testid="password-input"]').should('have.value', password);
    }

    // Back online: the same form logs in at once.
    cy.intercept('POST', LOGIN_URL, (request) => request.continue());
    cy.get('[data-testid="login-button"]').click();
    cy.get('[data-testid="new-apiary-button"]').should('exist');
  });

  // Story_034, AC3. The answer is faked, so the test doesn't use up the server's login limit.
  it('clears the password each time and locks the form after five wrong passwords', () => {
    cy.intercept('POST', LOGIN_URL, {
      statusCode: 400,
      body: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' },
    }).as('wrongPassword');
    cy.get('[data-testid="email-input"]').type('nobody@example.com');
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      cy.get('[data-testid="password-input"]').type('wrong-password');
      cy.get('[data-testid="login-button"]').click();
      cy.wait('@wrongPassword');
      cy.get('[data-testid="login-error"]').should('contain', 'Incorrect email or password.');
      cy.get('[data-testid="password-input"]').should('have.value', '');
    }
    cy.get('[data-testid="password-input"]').type('wrong-password');
    cy.get('[data-testid="login-button"]').click();
    cy.get('[data-testid="login-error"]').should('contain', 'Too many attempts. Try again in');
  });
});
