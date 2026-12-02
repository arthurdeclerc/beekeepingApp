// Story_011: one action for several hives. Uses the CYPRESS_TEST_EMAIL account and creates
// and deletes its own apiary with three hives.
describe('Batch action', () => {
  beforeEach(() => {
    cy.login();
    cy.visitApp('/');
  });

  it('logs a feeding on the ticked hives only, and needs at least one hive', () => {
    const apiaryName = `Batch test apiary ${Date.now()}`;

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    ['Hive A', 'Hive B', 'Hive C'].forEach((name) => {
      cy.get('[data-testid="add-hive-button"]:visible').click();
      cy.get('[data-testid="hive-name-input"]:visible').type(name);
      cy.get('[data-testid="hive-save-button"]:visible').click();
      cy.contains(':visible', name).should('be.visible');
    });

    cy.get('[data-testid="batch-button"]').click();
    cy.get('[data-testid="batch-count"]').should('contain', '3 of 3 hives selected');

    // none ticked: saving is disabled
    ['Hive A', 'Hive B', 'Hive C'].forEach((name) => cy.get(`[data-testid="batch-hive-${name}"]`).click());
    cy.get('[data-testid="batch-count"]').should('contain', 'Select at least one hive.');
    cy.get('[data-testid="save-entry-button"]').should('have.attr', 'aria-disabled', 'true');

    // tick A and B, log 2 L sugar syrup
    cy.get('[data-testid="batch-hive-Hive A"]').click();
    cy.get('[data-testid="batch-hive-Hive B"]').click();
    cy.get('[data-testid="action-type-feeding"]').click();
    cy.get('[data-testid="feed-amount-input"]').type('2');
    cy.get('[data-testid="save-entry-button"]').should('contain', 'Log for 2 hives').click();
    cy.get('[data-testid="skip-reminder-button"]').click(); // Story_014: no follow-up here

    // back on the apiary (the batch screen also shows hive names): A and B have the entry, C has none
    cy.get('[data-testid="batch-count"]').should('not.exist');
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.contains(':visible', 'Hive A').click();
    cy.contains(':visible', '2 L sugar syrup').should('be.visible');
    cy.go('back');
    cy.contains(':visible', 'Hive B').click();
    cy.contains(':visible', '2 L sugar syrup').should('be.visible');
    cy.go('back');
    cy.contains(':visible', 'Hive C').click();
    cy.contains(':visible', 'No entries yet').should('be.visible');
    cy.go('back');

    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    // the confirmation can open below the scroll edge
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
  });
});
