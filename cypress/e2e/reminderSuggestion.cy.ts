// Story_014: a follow-up reminder is suggested after a varroa treatment, feeding or inspection.
// Uses the CYPRESS_TEST_EMAIL account and creates and deletes its own apiary.

function createApiaryWithHives(apiaryName: string, hiveNames: string[]) {
  cy.get('[data-testid="new-apiary-button"]').click();
  cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
  cy.get('[data-testid="apiary-save-button"]').click();
  cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
  hiveNames.forEach((name) => {
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]:visible').type(name);
    cy.get('[data-testid="hive-save-button"]:visible').click();
    cy.contains(':visible', name).should('exist');
  });
}

function deleteApiary(apiaryName: string) {
  cy.onScreen('[data-testid="delete-apiary-button"]').click();
  cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
  cy.get('[data-testid="new-apiary-button"]').should('be.visible');
  cy.contains(apiaryName).should('not.exist');
}

/** Opens the log form on the current hive, picks a type and sets the entry date. */
function startEntry(type: string, date: string) {
  cy.get('[data-testid="add-entry-button"]:visible').click();
  cy.get(`[data-testid="action-type-${type}"]`).click();
  cy.get('[data-testid="entry-date-input"]').clear().type(date);
}

describe('Reminder suggestion', () => {
  beforeEach(() => {
    cy.login();
    cy.visitApp('/');
  });

  it('suggests after varroa and inspection, not after a note or supers; accept, change date, skip', () => {
    const apiaryName = `Suggest test apiary ${Date.now()}`;
    createApiaryWithHives(apiaryName, ['Hive 1']);
    cy.contains(':visible', 'Hive 1').click();

    // AC4: a note and a super change go straight back to the hive
    startEntry('note', '2026-12-01');
    cy.get('[data-testid="entry-note-input"]').type('Quiet colony');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');
    startEntry('super_change', '2026-12-01');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');
    cy.get('[data-testid="reminder-suggestion"]').should('not.exist');

    // AC1 + AC2: varroa on 2026-12-01 suggests 2026-12-15 on this hive; accept
    startEntry('varroa_treatment', '2026-12-01');
    cy.get('[data-testid="varroa-product-input"]').type('Apivar');
    cy.get('[data-testid="varroa-dose-input"]').type('2 strips');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="reminder-suggestion"]').should('be.visible');
    cy.get('[data-testid="reminder-title-input"]').should('have.value', 'Check varroa after treatment');
    cy.get('[data-testid="reminder-date-input"]').should('have.value', '2026-12-15');
    cy.get('[data-testid="reminder-target-apiary"]').should('have.attr', 'aria-checked', 'false');
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');
    cy.onScreen('[data-testid^="reminder-card-"]').should('have.length', 1)
      .first().should('contain', 'Check varroa after treatment').and('contain', '2026-12-15').and('contain', 'Hive 1');

    // inspection suggests 2026-12-10; change the date before saving
    startEntry('inspection', '2026-12-01');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="reminder-date-input"]').should('have.value', '2026-12-10').clear().type('2026-12-12');
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');
    cy.onScreen('[data-testid^="reminder-card-"]').filter(':contains("Next inspection")').should('contain', '2026-12-12');

    // AC2: skipping a feeding suggestion creates nothing
    startEntry('feeding', '2026-12-01');
    cy.get('[data-testid="feed-amount-input"]').type('2');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.get('[data-testid="reminder-title-input"]').should('have.value', 'Check food stores');
    cy.get('[data-testid="skip-reminder-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');
    cy.onScreen('[data-testid^="reminder-card-"]').should('have.length', 2);
    cy.get('[data-testid^="hive-action-"]').should('have.length', 5);

    cy.go('back');
    deleteApiary(apiaryName);
  });

  it('a batch feeding suggests ONE reminder for the whole apiary (AC3)', () => {
    const apiaryName = `Suggest batch test apiary ${Date.now()}`;
    createApiaryWithHives(apiaryName, ['Hive A', 'Hive B']);

    cy.onScreen('[data-testid="batch-button"]').click();
    cy.get('[data-testid="action-type-feeding"]').click();
    cy.get('[data-testid="entry-date-input"]').clear().type('2026-12-25');
    cy.get('[data-testid="feed-amount-input"]').type('2');
    cy.get('[data-testid="save-entry-button"]').should('contain', 'Log for 2 hives').click();

    // 2026-12-25 + 7 days crosses the year; the whole apiary is preselected
    cy.get('[data-testid="reminder-date-input"]').should('have.value', '2027-01-01');
    cy.get('[data-testid="reminder-target-apiary"]').should('have.attr', 'aria-checked', 'true');
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.get('[data-testid^="reminder-card-"]').should('have.length', 1)
      .first().should('contain', 'Check food stores').and('contain', 'Whole apiary').and('contain', '2027-01-01');

    deleteApiary(apiaryName);
  });
});

export {};
