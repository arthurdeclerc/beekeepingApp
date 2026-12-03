// Story_015: the user's own follow-up days. Uses the CYPRESS_TEST_EMAIL account, creates and
// deletes its own apiary, and sets feeding back to 7 days at the end (other specs expect 7).
describe('Follow-up days', () => {
  beforeEach(() => {
    cy.login();
  });

  it('rejects 0 and 366, saves 10 and uses it for the next feeding suggestion', () => {
    const apiaryName = `Defaults test apiary ${Date.now()}`;

    // AC2: out of range is rejected; AC1: 10 is saved and kept after a reload
    cy.visitApp('/settings');
    cy.get('[data-testid="follow-up-days-feeding"]').clear().type('0');
    cy.get('[data-testid="follow-up-days-inspection"]').clear().type('366');
    cy.get('[data-testid="save-follow-up-days-button"]').scrollIntoView().click();
    cy.contains('Enter a whole number from 1 to 365.').scrollIntoView().should('be.visible');
    cy.get('[data-testid="follow-up-saved"]').should('not.exist');
    cy.get('[data-testid="follow-up-days-feeding"]').clear().type('10');
    cy.get('[data-testid="follow-up-days-inspection"]').clear().type('9');
    cy.get('[data-testid="save-follow-up-days-button"]').scrollIntoView().click();
    cy.get('[data-testid="follow-up-saved"]').should('exist');
    cy.visitApp('/settings');
    cy.get('[data-testid="follow-up-days-feeding"]').should('have.value', '10');

    // a feeding on 2026-12-01 now suggests 2026-12-11
    cy.visitApp('/');
    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Hive 1');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Hive 1').click();
    cy.get('[data-testid="add-entry-button"]:visible').click();
    cy.get('[data-testid="action-type-feeding"]').click();
    cy.get('[data-testid="entry-date-input"]').clear().type('2026-12-01');
    cy.get('[data-testid="feed-amount-input"]').type('2');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="reminder-date-input"]').should('have.value', '2026-12-11');
    cy.get('[data-testid="skip-reminder-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');

    // clean up: the apiary, and feeding back to 7 days
    cy.go('back');
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
    cy.visitApp('/settings');
    cy.get('[data-testid="follow-up-days-feeding"]').clear().type('7');
    cy.get('[data-testid="save-follow-up-days-button"]').scrollIntoView().click();
    cy.get('[data-testid="follow-up-saved"]').should('exist');
  });
});
