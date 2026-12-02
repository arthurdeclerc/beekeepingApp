// Story_008/009: the hive log. Uses the CYPRESS_TEST_EMAIL account (named "Demo Beekeeper"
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
  it('logs varroa, feeding, supers and inspection with their details (Story_009)', () => {
    const apiaryName = `Types test apiary ${Date.now()}`;

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.get('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Types hive');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Types hive').click();

    // varroa: product is required
    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="action-type-varroa_treatment"]').click();
    cy.get('[data-testid="varroa-dose-input"]').type('2 strips');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.contains(':visible', 'Enter the product.').should('be.visible');
    cy.get('[data-testid="varroa-product-input"]').type('Apivar');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="skip-reminder-button"]').click(); // Story_014: no follow-up here

    // feeding: 0 is rejected, 2 L sugar syrup is saved
    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="action-type-feeding"]').click();
    cy.get('[data-testid="feed-amount-input"]').type('0');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.contains(':visible', 'Enter an amount above 0').should('be.visible');
    cy.get('[data-testid="feed-amount-input"]').clear().type('2');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="skip-reminder-button"]').click(); // Story_014: no follow-up here

    // supers: 6 is rejected, 5 is saved
    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="action-type-super_change"]').click();
    cy.get('[data-testid="super-count-input"]').clear().type('6');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.contains(':visible', 'Enter a whole number from 1 to 5.').should('be.visible');
    cy.get('[data-testid="super-count-input"]').clear().type('5');
    cy.get('[data-testid="save-entry-button"]').click();

    // inspection with an optional note
    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="action-type-inspection"]').click();
    cy.get('[data-testid="inspection-queen-seen"]').click();
    cy.get('[data-testid="temperament-nervous"]').click();
    cy.get('[data-testid="entry-note-input"]').type('Swarm cells checked');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="skip-reminder-button"]').click(); // Story_014: no follow-up here

    // only this hive screen shows log cards; older entries may sit below the scroll edge
    cy.get('[data-testid^="hive-action-"]').should('have.length', 4);
    cy.get('[data-testid^="hive-action-"]').first()
      .should('contain', 'Inspection')
      .and('contain', 'Queen seen · no eggs/brood seen · nervous')
      .and('contain', 'Swarm cells checked');
    cy.contains('Apivar · 2 strips').scrollIntoView().should('be.visible');
    cy.contains('2 L sugar syrup').scrollIntoView().should('be.visible');
    cy.contains('5 supers added').scrollIntoView().should('be.visible');

    cy.go('back');
    cy.get('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').click();
    cy.contains(apiaryName).should('not.exist');
  });
  it('edits and deletes an own entry; the type stays fixed (Story_010)', () => {
    const apiaryName = `Edit test apiary ${Date.now()}`;

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.get('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Edit hive');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Edit hive').click();

    cy.get('[data-testid="add-entry-button"]').click();
    cy.get('[data-testid="action-type-feeding"]').click();
    cy.get('[data-testid="feed-amount-input"]').type('2');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="skip-reminder-button"]').click(); // Story_014: no follow-up here
    cy.contains(':visible', '2 L sugar syrup').should('be.visible');

    // edit: other types are locked, the amount changes
    cy.contains(':visible', 'tap to edit').click();
    cy.get('[data-testid="action-type-note"]').should('have.attr', 'aria-disabled', 'true');
    cy.get('[data-testid="feed-amount-input"]').should('have.value', '2').clear().type('3,5');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.contains(':visible', '3.5 L sugar syrup').should('be.visible');
    cy.get('[data-testid^="hive-action-"]').should('have.length', 1);

    // delete with confirmation
    cy.contains(':visible', 'tap to edit').click();
    cy.get('[data-testid="delete-entry-button"]').click();
    cy.get('[data-testid="confirm-delete-entry-button"]').click();
    cy.contains(':visible', 'No entries yet').should('be.visible');

    cy.go('back');
    cy.get('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').click();
    cy.contains(apiaryName).should('not.exist');
  });
});
