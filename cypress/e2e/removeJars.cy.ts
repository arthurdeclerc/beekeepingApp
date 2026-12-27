// Story_022: remove jars from a jarring. A new account (needs CYPRESS_REGISTRATION_CODE) with one
// apiary, a harvest and a jarring of 30 x 500 g. Jarrings can't be deleted yet (Story_025), so the
// honey stays with this cypress-… account until it is cleaned up.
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

describe('Remove jars', () => {
  it('removes 1 jar as sold from a jarring and rejects more than is left', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    register('Cypress Jars Owner', `cypress-jars-${stamp}@example.com`, code ?? '');

    // An apiary with a hive and lot 2026-01 of 18 kg
    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(`Jars apiary ${stamp}`);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Hive J');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Hive J').click();
    cy.get('[data-testid="add-harvest-button"]:visible').click();
    cy.get('[data-testid="harvest-date-input"]').clear().type('2026-07-01');
    cy.get('[data-testid="harvest-kg-input"]').type('18');
    cy.get('[data-testid="honey-type-summer"]').click();
    cy.get('[data-testid="save-harvest-button"]').click();
    cy.get('[data-testid="add-harvest-button"]:visible').should('be.visible');

    // 30 x 500 g from 15 kg
    openHoney();
    cy.get('[data-testid="jar-honey-button"]').click();
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-kg-2026-01"]').type('15');
    cy.get('[data-testid="jarring-count-500"]').scrollIntoView().type('30');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 30 jars.');

    // AC1 + AC3: remove 1 jar as sold; 29 left in the jarring and the stock, the removal listed
    openHoney();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '30 jars');
    cy.get('[data-testid^="remove-jars-"]:visible').click();
    cy.get('[data-testid="removal-size-500"]').should('contain', '30 left');
    cy.get('[data-testid="removal-reason-sold"]').click();
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '29 jars');
    cy.get('[data-testid^="jars-left-"]:visible').should('contain', '29 of 30 × 500 g left');
    cy.contains(':visible', '1 × 500 g sold · by Cypress Jars Owner on').should('exist');

    // AC2: more than the jars left is rejected and nothing changes
    cy.get('[data-testid^="remove-jars-"]:visible').click();
    cy.get('[data-testid="removal-count-input"]').clear().type('30');
    cy.get('[data-testid="removal-reason-gift"]').click();
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.contains(':visible', 'Only 29 jars of 500 g left.').should('exist');
    cy.get('[data-testid="cancel-remove-jars"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '29 jars');
    cy.get('[data-testid^="removal-form-"]').should('not.exist');

    // Story_041: the removal is saved but the connection drops before the reload: no error that
    // invites to remove again, and after loading again exactly one more jar is gone
    cy.get('[data-testid^="remove-jars-"]:visible').click();
    cy.get('[data-testid="removal-reason-gift"]').click();
    let isOffline = true;
    cy.intercept('**/rpc/honey_inventory', (request) => (isOffline ? request.destroy() : request.continue()));
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.get('[data-testid="honey-stale"]').should('contain', 'Your change is saved').then(() => {
      isOffline = false;
    });
    cy.get('[data-testid="honey-stale-retry"]').click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '28 jars');
  });
});

export {};
