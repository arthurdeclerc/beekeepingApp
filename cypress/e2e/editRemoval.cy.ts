// Story_026: change or undo a jar removal. A new account (needs CYPRESS_REGISTRATION_CODE) with one
// apiary, lot 2026-01 of 18 kg and a jarring of 30 x 500 g. At the end the jarring is deleted again
// (Story_025); the account stays until the cypress-… accounts are cleaned up.
const password = 'long-enough-password';

function register(name: string, email: string, code: string) {
  cy.visitApp('/register');
  cy.get('[data-testid="name-input"]').type(name);
  cy.get('[data-testid="email-input"]').type(email);
  cy.get('[data-testid="password-input"]').type(password);
  cy.get('[data-testid="code-input"]').type(code);
  cy.get('[data-testid="register-button"]').click();
  cy.get('[data-testid="new-apiary-button"]').should('be.visible');
}

function openHoney() {
  cy.visitApp('/');
  cy.get('[data-testid="honey-button"]').click();
  cy.get('[data-testid="jar-honey-button"]').should('be.visible');
}

describe('Change or undo a removal', () => {
  it('changes the count and reason, rejects too many jars and undoes the removal', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    register('Cypress Edit Removal', `cypress-editrem-${stamp}@example.com`, code ?? '');

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(`Edit removal apiary ${stamp}`);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Hive R');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Hive R').click();
    cy.get('[data-testid="add-harvest-button"]:visible').click();
    cy.get('[data-testid="harvest-date-input"]').clear().type('2026-07-01');
    cy.get('[data-testid="harvest-kg-input"]').type('18');
    cy.get('[data-testid="honey-type-summer"]').click();
    cy.get('[data-testid="save-harvest-button"]').click();
    cy.get('[data-testid="add-harvest-button"]:visible').should('be.visible');

    cy.visitApp('/honey/jar');
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-kg-2026-01"]').type('15');
    cy.get('[data-testid="jarring-count-500"]').scrollIntoView().type('30');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 30 jars.');

    // 1 jar sold
    openHoney();
    cy.get('[data-testid^="remove-jars-"]:visible').click();
    cy.get('[data-testid="removal-reason-sold"]').click();
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '29 jars');

    // AC2: more than the 30 jars this removal may take is rejected
    cy.get('[data-testid^="change-removal-"]:visible').click();
    cy.get('[data-testid="removal-count-input"]').should('have.value', '1').clear().type('31');
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.contains('Only 30 jars of 500 g left.').should('exist');

    // AC2 + AC3: 1 sold becomes 3 given away; 27 left
    cy.get('[data-testid="removal-count-input"]').clear().type('3');
    cy.get('[data-testid="removal-reason-gift"]').click();
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '27 jars');
    cy.contains(':visible', '3 × 500 g gift · by Cypress Edit Removal on').should('exist');

    // AC1: undo it; all 30 jars are back and the removal is gone
    cy.get('[data-testid^="change-removal-"]:visible').click();
    cy.get('[data-testid^="undo-removal-"]').first().scrollIntoView().click();
    cy.get('[data-testid$="-confirm"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '30 jars');
    cy.get('[data-testid^="removal-"]:visible').should('not.exist');
    cy.get('[data-testid^="remove-jars-"]:visible').should('exist');

    // Clean-up: with no removals left the jarring can be deleted (Story_025)
    cy.get('[data-testid^="edit-jarring-"]:visible').click();
    cy.get('[data-testid="delete-jarring"]').scrollIntoView().click();
    cy.get('[data-testid="delete-jarring-confirm"]').scrollIntoView().click();
    cy.contains(':visible', 'No jars yet').should('exist');
  });
});

export {};
