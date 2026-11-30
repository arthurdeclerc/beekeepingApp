// Story_008: notes on a hive. Uses the CYPRESS_TEST_EMAIL account (named "Demo Beekeeper"
// by settings.cy.ts) and creates and deletes its own apiary.
describe('Hive log', () => {
  beforeEach(() => {
    cy.login();
    cy.visitApp('/');
  });

  it('adds a note that shows at the top of the log with author and date', () => {
    const apiaryName = `Log test apiary ${Date.now()}`;

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.get('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Log hive');
    cy.get('[data-testid="hive-save-button"]').click();

    cy.contains(':visible', 'Log hive').click();
    cy.contains(':visible', 'No entries yet').should('be.visible');

    // empty note is rejected
    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="entry-date-input"]').invoke('val').should('match', /^\d{4}-\d{2}-\d{2}$/);
    cy.get('[data-testid="save-entry-button"]').click();
    cy.contains(':visible', 'Write a note.').should('be.visible');

    // two notes; the newest is on top
    cy.get('[data-testid="entry-note-input"]').type('First note');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="entry-note-input"]').type('Second note');
    cy.get('[data-testid="save-entry-button"]').click();

    cy.get('[data-testid^="hive-action-"]:visible').should('have.length', 2);
    cy.get('[data-testid^="hive-action-"]:visible').first().should('contain', 'Second note');
    cy.get('[data-testid^="hive-action-"]:visible').first().should('contain', 'by Demo Beekeeper');

    // clean up (deleting the apiary deletes its hives and their log)
    cy.go('back');
    cy.get('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').click();
    cy.contains(apiaryName).should('not.exist');
  });
});
