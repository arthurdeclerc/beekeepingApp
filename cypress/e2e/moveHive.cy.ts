// Story_016: move a hive to another apiary. Two new accounts (needs CYPRESS_REGISTRATION_CODE): an
// owner with apiaries A and B, and a member who is contributor in A and read-only in B. A harvest
// survives deleting its apiary, so the test data stays with these cypress-… accounts until cleanup.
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

function login(email: string) {
  cy.visitApp('/login');
  cy.get('[data-testid="email-input"]').type(email);
  cy.get('[data-testid="password-input"]').type(password);
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="new-apiary-button"]').should('be.visible');
}

function logout() {
  cy.visitApp('/');
  cy.get('[data-testid="logout-button"]').click();
  cy.get('[data-testid="login-button"]').should('be.visible');
}

/** Creates an apiary with the given hives; saves the apiary's path in the alias. */
function apiaryWithHives(apiaryName: string, hiveNames: string[], alias: string) {
  cy.visitApp('/');
  cy.get('[data-testid="new-apiary-button"]').click();
  cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
  cy.get('[data-testid="apiary-save-button"]').click();
  cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
  cy.url().then((url) => cy.wrap(new URL(url).pathname).as(alias));
  hiveNames.forEach((hiveName) => {
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type(hiveName);
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', hiveName).should('be.visible');
  });
}

function invite(apiaryPath: string, email: string, role: string) {
  cy.visitApp(`${apiaryPath}/members`);
  cy.get('[data-testid="invite-button"]').click();
  cy.get('[data-testid="invite-email-input"]').type(email);
  cy.get(`[data-testid="invite-role-${role}"]`).click();
  cy.get('[data-testid="send-invite-button"]').click();
  cy.get('[data-testid="invite-sent"]').should('be.visible');
}

function openHive(apiaryPath: string, hiveName: string) {
  cy.visitApp(apiaryPath);
  // the hive card, not a reminder that mentions the hive
  cy.contains('[data-testid^="hive-card-"]', hiveName).scrollIntoView().click();
  cy.onScreen('[data-testid="add-entry-button"]').should('exist');
}

describe('Move hive', () => {
  it('moves a hive with its log, reminder and harvest; checks name clash, roles and old access', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();
    const registrationCode = code ?? '';

    const stamp = Date.now();
    const ownerEmail = `cypress-move-${stamp}@example.com`;
    const memberEmail = `cypress-movem-${stamp}@example.com`;
    const apiaryA = `Move apiary A ${stamp}`;
    const apiaryB = `Move apiary B ${stamp}`;

    // owner: A with Hive 1 and Hive 2, B with its own Hive 2 (for the name clash)
    register('Cypress Move Owner', ownerEmail, registrationCode);
    apiaryWithHives(apiaryA, ['Hive 1', 'Hive 2'], 'pathA');
    apiaryWithHives(apiaryB, ['Hive 2'], 'pathB');

    // Hive 1 gets a note, a reminder and a harvest
    cy.get<string>('@pathA').then((pathA) => openHive(pathA, 'Hive 1'));
    cy.onScreen('[data-testid="add-entry-button"]').scrollIntoView().click();
    cy.get('[data-testid="entry-note-input"]').type('Strong colony');
    cy.get('[data-testid="save-entry-button"]').click();
    cy.onScreen('[data-testid^="hive-action-"]').should('contain', 'Strong colony');
    cy.get('[data-testid="add-hive-reminder-button"]:visible').click();
    cy.get('[data-testid="reminder-title-input"]').type('Check queen');
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.get('[data-testid^="reminder-card-"]:visible').should('contain', 'Check queen');
    cy.onScreen('[data-testid="add-harvest-button"]').scrollIntoView().click();
    cy.get('[data-testid="harvest-kg-input"]').type('12');
    cy.get('[data-testid="honey-type-summer"]').click();
    cy.get('[data-testid="save-harvest-button"]').click();
    cy.onScreen('[data-testid="add-harvest-button"]').should('exist');
    // no apiary to move to yet would hide the button; the owner has B, so it shows
    cy.onScreen('[data-testid="move-hive-button"]').should('exist');

    cy.get<string>('@pathA').then((pathA) => invite(pathA, memberEmail, 'contributor'));
    cy.get<string>('@pathB').then((pathB) => invite(pathB, memberEmail, 'read_only'));
    logout();

    // AC4: contributor in A but read-only in B: no move option. Then leave B, so A is the only
    // apiary this member shares with the hive (for AC2).
    register('Cypress Move Member', memberEmail, registrationCode);
    cy.acceptInvitation(apiaryA);
    cy.acceptInvitation(apiaryB);
    cy.get<string>('@pathA').then((pathA) => openHive(pathA, 'Hive 1'));
    cy.onScreen('[data-testid="edit-hive-button"]').should('exist');
    cy.get('[data-testid="move-hive-button"]').should('not.exist');
    cy.get<string>('@pathB').then((pathB) => cy.visitApp(pathB));
    cy.get('[data-testid="leave-apiary"]').scrollIntoView().click();
    cy.get('[data-testid="leave-apiary-confirm"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    logout();

    // AC3: Hive 2 can't move to B, which already has a Hive 2
    login(ownerEmail);
    cy.get<string>('@pathA').then((pathA) => openHive(pathA, 'Hive 2'));
    cy.onScreen('[data-testid="move-hive-button"]').scrollIntoView().click();
    cy.get(`[data-testid="move-target-${apiaryB}"]`).click();
    cy.get('[data-testid="move-hive-confirm"]').click();
    cy.get('[data-testid="move-error"]').should('contain', 'Rename the hive first');

    // AC1 + AC5: Hive 1 moves to B with its note, reminder and harvest; the history shows the move
    cy.get<string>('@pathA').then((pathA) => openHive(pathA, 'Hive 1'));
    cy.url().then((url) => cy.wrap(new URL(url).pathname).as('oldHivePath'));
    cy.onScreen('[data-testid="move-hive-button"]').scrollIntoView().click();
    cy.get(`[data-testid="move-target-${apiaryB}"]`).click();
    cy.get('[data-testid="move-hive-confirm"]').click();
    cy.get<string>('@pathB').then((pathB) => cy.url().should('include', `${pathB}/hive/`));
    cy.onScreen('[data-testid^="hive-action-"]').should('contain', 'Strong colony');
    cy.get('[data-testid^="reminder-card-"]:visible').should('have.length', 1).and('contain', 'Check queen');
    cy.onScreen('[data-testid^="honey-harvest-"]').should('contain', `Harvested in ${apiaryA}`);
    cy.onScreen('[data-testid^="hive-move-"]')
      .should('have.length', 1)
      .and('contain', `${apiaryA} → ${apiaryB}`)
      .and('contain', 'by Cypress Move Owner');
    // A keeps only Hive 2; B now lists Hive 1 too
    cy.get<string>('@pathA').then((pathA) => cy.visitApp(pathA));
    cy.onScreen('[data-testid^="hive-card-"]').should('have.length', 1).and('contain', 'Hive 2');
    logout();

    // AC2: the member of only A no longer sees the hive
    login(memberEmail);
    cy.get<string>('@pathA').then((pathA) => cy.visitApp(pathA));
    cy.onScreen('[data-testid^="hive-card-"]').should('have.length', 1).and('contain', 'Hive 2');
    cy.get<string>('@oldHivePath').then((oldHivePath) => cy.visitApp(oldHivePath));
    cy.contains(':visible', 'Hive not found').should('be.visible');
  });
});

export {};
