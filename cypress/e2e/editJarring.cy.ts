// Story_025: edit or delete a jarring. A new account (needs CYPRESS_REGISTRATION_CODE) with one
// apiary and lot 2026-01 of 18 kg. The first jarring keeps a removal at the end (undo is
// Story_026), so its honey stays with this cypress-… account until it is cleaned up.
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

/** Jars `count` x 500 g from `kg` of lot 2026-01. */
function jar(kg: string, count: string) {
  cy.visitApp('/honey/jar');
  cy.get('[data-testid="jarring-harvest-2026-01"]').click();
  cy.get('[data-testid="jarring-kg-2026-01"]').type(kg);
  cy.get('[data-testid="jarring-count-500"]').scrollIntoView().type(count);
  cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
  cy.get('[data-testid="jarring-saved"]').should('contain', `Saved: ${count} jars.`);
}

/** Opens the edit screen of the jarring whose card shows `text`. */
function editJarringShowing(text: string) {
  openHoney();
  cy.contains('[data-testid^="jarring-card-"]:visible', text).find('[data-testid^="edit-jarring-"]').click();
  cy.onScreen('[data-testid="edit-jarring-date-input"]').should('exist');
}

describe('Edit jarring', () => {
  it('edits the count and kg, deletes a jarring and keeps the removal rules', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    register('Cypress Edit Jarring', `cypress-editjar-${stamp}@example.com`, code ?? '');

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(`Edit jarring apiary ${stamp}`);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Hive E');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Hive E').click();
    cy.get('[data-testid="add-harvest-button"]:visible').click();
    cy.get('[data-testid="harvest-date-input"]').clear().type('2026-07-01');
    cy.get('[data-testid="harvest-kg-input"]').type('18');
    cy.get('[data-testid="honey-type-summer"]').click();
    cy.get('[data-testid="save-harvest-button"]').click();
    cy.get('[data-testid="add-harvest-button"]:visible').should('be.visible');

    jar('15', '30');

    // AC2: jars heavier than the kg used are rejected
    editJarringShowing('30 × 500 g');
    cy.get('[data-testid="edit-jarring-kg-2026-01"]').clear().type('14');
    cy.get('[data-testid="save-jarring-changes-button"]').scrollIntoView().click();
    cy.get('[data-testid="edit-jarring-error"]').should('contain', 'more than the 14 kg of honey used');

    // AC1 + AC2: 28 jars from 14 kg; 4 kg left on the harvest
    cy.get('[data-testid="edit-jarring-count-500"]').clear().type('28');
    cy.get('[data-testid="save-jarring-changes-button"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]:visible').should('contain', '28 jars');

    // AC3: a second jarring of 6 jars from 3 kg, deleted again: the 3 kg come back
    jar('3', '6');
    editJarringShowing('6 × 500 g');
    cy.get('[data-testid="delete-jarring"]').scrollIntoView().click();
    cy.get('[data-testid="delete-jarring-confirm"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]:visible').should('contain', '28 jars');
    cy.get('[data-testid^="jarring-card-"]:visible').should('have.length', 1);
    cy.visitApp('/honey/jar');
    cy.get('[data-testid="jarring-harvest-2026-01"]').should('contain', '4 kg left');

    // AC4: after removing 2 jars the jarring can't be deleted, and 500 g can't go below 2
    openHoney();
    cy.get('[data-testid^="remove-jars-"]:visible').click();
    cy.get('[data-testid="removal-count-input"]').clear().type('2');
    cy.get('[data-testid="removal-reason-sold"]').click();
    cy.get('[data-testid="confirm-remove-jars"]').scrollIntoView().click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '26 jars');
    editJarringShowing('26 of 28 × 500 g left');
    cy.get('[data-testid="jarring-cannot-delete"]').scrollIntoView().should('be.visible');
    cy.get('[data-testid="delete-jarring"]').should('not.exist');
    cy.get('[data-testid="edit-jarring-count-500"]').clear().type('1');
    cy.get('[data-testid="save-jarring-changes-button"]').scrollIntoView().click();
    cy.contains('2 jars of this size were removed already').should('exist');
  });
});

export {};
