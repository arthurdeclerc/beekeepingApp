// Story_018: the user's jar sizes in Settings. The second test uses the CYPRESS_TEST_EMAIL account
// and leaves its sizes as they were (250/450/500/1000), so other specs can rely on them.
describe('Jar sizes', () => {
  it('a new account starts with 250, 450, 500 and 1000 g (AC1)', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    cy.visitApp('/register');
    cy.get('[data-testid="name-input"]').type('Cypress Jar Sizes');
    cy.get('[data-testid="email-input"]').type(`cypress-jars-${Date.now()}@example.com`);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.get('[data-testid="new-apiary-button"]').should('exist');

    cy.visitApp('/settings');
    for (const grams of [250, 450, 500, 1000]) {
      cy.get(`[data-testid="jar-size-${grams}"]`).should('contain', `${grams} g`);
    }
  });

  it('adds 330 g, rejects a duplicate and 0, and removes a size (AC2-AC4)', () => {
    cy.login();
    cy.visitApp('/settings');
    cy.get('[data-testid="jar-size-500"]').should('exist');

    // AC3: a duplicate and 0 are rejected
    cy.get('[data-testid="jar-size-input"]').scrollIntoView().type('500');
    cy.get('[data-testid="add-jar-size-button"]').scrollIntoView().click();
    cy.contains('You already have 500 g.').scrollIntoView().should('be.visible');
    cy.get('[data-testid="jar-size-input"]').clear().type('0');
    cy.get('[data-testid="add-jar-size-button"]').scrollIntoView().click();
    cy.contains('The size must be more than 0 g.').scrollIntoView().should('be.visible');

    // AC2: 330 g is added and kept after a reload
    cy.get('[data-testid="jar-size-input"]').clear().type('330');
    cy.get('[data-testid="add-jar-size-button"]').scrollIntoView().click();
    cy.get('[data-testid="jar-size-330"]').should('exist');
    cy.get('[data-testid="jar-size-input"]').should('have.value', '');
    cy.visitApp('/settings');
    cy.get('[data-testid="jar-size-330"]').should('exist');

    // AC4: after removing 450 g it is no longer in the list
    cy.get('[data-testid="remove-jar-size-450"]').scrollIntoView().click();
    cy.get('[data-testid="jar-size-450"]').should('not.exist');
    cy.visitApp('/settings');
    cy.get('[data-testid="jar-size-500"]').should('exist');
    cy.get('[data-testid="jar-size-450"]').should('not.exist');

    // clean up: back to 250/450/500/1000, checked after a reload
    cy.get('[data-testid="jar-size-input"]').scrollIntoView().type('450');
    cy.get('[data-testid="add-jar-size-button"]').scrollIntoView().click();
    cy.get('[data-testid="jar-size-450"]').should('exist');
    cy.get('[data-testid="remove-jar-size-330"]').scrollIntoView().click();
    cy.get('[data-testid="jar-size-330"]').should('not.exist');
    cy.visitApp('/settings');
    cy.get('[data-testid="jar-size-450"]').should('exist');
    cy.get('[data-testid="jar-size-330"]').should('not.exist');
  });
});

export {};
