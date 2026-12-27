// Story_020: the honey inventory. Three new accounts (needs CYPRESS_REGISTRATION_CODE): an owner
// with two apiaries and jarred honey, a contributor of apiary B and a read-only member of apiary A.
// Jarred honey can't be deleted, so it stays with these cypress-… accounts until they are cleaned up.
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

function logout() {
  cy.visitApp('/');
  cy.get('[data-testid="logout-button"]').click();
  cy.get('[data-testid="login-button"]').should('be.visible');
}

/** Creates an apiary with one hive and a summer harvest; returns the apiary's path via the alias. */
function apiaryWithHarvest(apiaryName: string, hiveName: string, date: string, kg: string, alias: string) {
  cy.visitApp('/');
  cy.get('[data-testid="new-apiary-button"]').click();
  cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
  cy.get('[data-testid="apiary-save-button"]').click();
  cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
  cy.url().then((url) => cy.wrap(new URL(url).pathname).as(alias));
  cy.onScreen('[data-testid="add-hive-button"]').click();
  cy.get('[data-testid="hive-name-input"]').type(hiveName);
  cy.get('[data-testid="hive-save-button"]').click();
  cy.contains(':visible', hiveName).click();
  cy.get('[data-testid="add-harvest-button"]:visible').click();
  cy.get('[data-testid="harvest-date-input"]').clear().type(date);
  cy.get('[data-testid="harvest-kg-input"]').type(kg);
  cy.get('[data-testid="honey-type-summer"]').click();
  cy.get('[data-testid="save-harvest-button"]').click();
  cy.get('[data-testid="add-harvest-button"]:visible').should('be.visible');
}

function invite(apiaryPath: string, email: string, role: string) {
  cy.visitApp(`${apiaryPath}/members`);
  cy.get('[data-testid="invite-button"]').click();
  cy.get('[data-testid="invite-email-input"]').type(email);
  cy.get(`[data-testid="invite-role-${role}"]`).click();
  cy.get('[data-testid="send-invite-button"]').click();
  cy.get('[data-testid="invite-sent"]').should('be.visible');
}

function openHoney() {
  cy.visitApp('/');
  cy.get('[data-testid="honey-button"]').click();
  cy.get('[data-testid="jar-honey-button"]').should('be.visible');
}

/** Story_039: removes jar sizes of the signed-in user; Settings must be open. */
function removeSizes(sizes: number[]) {
  for (const grams of sizes) {
    cy.get(`[data-testid="remove-jar-size-${grams}"]`).scrollIntoView().click();
    cy.get(`[data-testid="jar-size-${grams}"]`).should('not.exist');
  }
}

describe('Honey inventory', () => {
  it('shows stock per type, year and size, filters per apiary and follows the roles', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();
    const registrationCode = code ?? '';

    const stamp = Date.now();
    const ownerEmail = `cypress-honey-${stamp}@example.com`;
    const contributorEmail = `cypress-honeyc-${stamp}@example.com`;
    const readerEmail = `cypress-honeyr-${stamp}@example.com`;
    const apiaryA = `Honey apiary A ${stamp}`;
    const apiaryB = `Honey apiary B ${stamp}`;

    // owner: lot 2026-01 in A (18 kg), lot 2026-02 in B (5 kg)
    register('Cypress Honey Owner', ownerEmail, registrationCode);
    apiaryWithHarvest(apiaryA, 'Hive A', '2026-07-01', '18', 'pathA');
    apiaryWithHarvest(apiaryB, 'Hive B', '2026-07-15', '5', 'pathB');

    // 30 x 500 g from A, then a mixed jarring of 18 x 250 g from A and B
    openHoney();
    cy.get('[data-testid="jar-honey-button"]').click();
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-kg-2026-01"]').type('15');
    cy.get('[data-testid="jarring-count-500"]').scrollIntoView().type('30');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 30 jars.');
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-kg-2026-01"]').type('2');
    cy.get('[data-testid="jarring-harvest-2026-02"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-kg-2026-02"]').type('3');
    cy.get('[data-testid="jarring-count-250"]').scrollIntoView().type('18');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 18 jars.');

    cy.get<string>('@pathB').then((pathB) => invite(pathB, contributorEmail, 'contributor'));
    cy.get<string>('@pathA').then((pathA) => invite(pathA, readerEmail, 'read_only'));

    // AC1 + AC4: totals, the mixed label, lots and hives
    openHoney();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '30 jars');
    cy.get('[data-testid="stock-summer-2026-250"]').should('contain', '18 jars');
    cy.get('[data-testid^="jarring-card-"]:visible').should('have.length', 2);
    cy.contains(':visible', 'mixed').should('have.length', 1);
    cy.contains(':visible', `Lot 2026-01 · Hive A · ${apiaryA} · 15 kg`).should('exist');
    cy.contains(':visible', `Lot 2026-02 · Hive B · ${apiaryB} · 3 kg`).should('exist');

    // AC2: filter on B keeps only the mixed jarring, and the totals follow
    cy.get(`[data-testid="honey-filter-${apiaryB}"]`).click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('not.exist');
    cy.get('[data-testid="stock-summer-2026-250"]').should('contain', '18 jars');
    cy.get('[data-testid^="jarring-card-"]:visible').should('have.length', 1).and('contain', 'mixed');
    cy.get('[data-testid="honey-filter-all"]').click();
    cy.get('[data-testid="stock-summer-2026-500"]').should('contain', '30 jars');

    // Story_039: without jar sizes the owner is sent to Settings, and a size added there shows up.
    // No reload in between: that would hide a jar screen that keeps the old sizes.
    cy.visitApp('/settings');
    removeSizes([250, 450, 500, 1000]);
    openHoney();
    cy.get('[data-testid="jar-honey-button"]').click();
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-no-sizes"]').should('contain', 'You have no jar sizes yet. Add them in Settings.');
    cy.go('back');
    cy.get('[data-testid="jar-honey-button"]').should('be.visible');
    cy.go('back');
    cy.get('[data-testid="settings-button"]:visible').click();
    cy.get('[data-testid="jar-size-input"]').scrollIntoView().type('1000');
    cy.get('[data-testid="add-jar-size-button"]').scrollIntoView().click();
    cy.get('[data-testid="jar-size-1000"]').should('exist');
    cy.go('back');
    cy.get('[data-testid="honey-button"]:visible').click();
    cy.get('[data-testid="jar-honey-button"]:visible').click();
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-kg-2026-01"]').type('1');
    cy.get('[data-testid="jarring-count-1000"]').scrollIntoView().type('1');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('have.text', 'Saved: 1 jar.');
    openHoney();
    cy.get('[data-testid="stock-summer-2026-1000"]').should('have.text', '1 jar');
    cy.visitApp('/settings');
    removeSizes([1000]);
    logout();

    // AC3: the contributor of B sees only the jarring with honey from B, under the owner's name
    register('Cypress Honey Contributor', contributorEmail, registrationCode);
    cy.acceptInvitation(apiaryB);
    openHoney();
    cy.contains(':visible', 'Cypress Honey Owner').should('exist');
    cy.get('[data-testid="stock-summer-2026-250"]').should('contain', '18 jars');
    cy.get('[data-testid="stock-summer-2026-500"]').should('not.exist');
    // Story_039: only the owner can add jar sizes, so the contributor has to ask
    cy.get('[data-testid="jar-honey-button"]').click();
    cy.get('[data-testid="jarring-harvest-2026-02"]').click();
    cy.get('[data-testid="jarring-no-sizes"]').should(
      'contain',
      'Cypress Honey Owner has no jar sizes yet. Ask them to add some in Settings.',
    );
    logout();

    // AC3: the read-only member of A sees no honey data
    register('Cypress Honey Reader', readerEmail, registrationCode);
    cy.acceptInvitation(apiaryA);
    openHoney();
    cy.contains(':visible', 'No jars yet').should('exist');
    cy.get('[data-testid^="stock-summer-"]').should('not.exist');
    logout();

    // BR-STOCK-003: after deleting apiary B its honey stays, labelled deleted
    cy.visitApp('/login');
    cy.get('[data-testid="email-input"]').type(ownerEmail);
    cy.get('[data-testid="password-input"]').type(password);
    cy.get('[data-testid="login-button"]').click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.get<string>('@pathB').then((pathB) => cy.visitApp(pathB));
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    openHoney();
    cy.get(`[data-testid="honey-filter-${apiaryB} (deleted)"]`).should('exist');
    cy.contains(':visible', `Lot 2026-02 · Hive B (deleted) · ${apiaryB} (deleted) · 3 kg`).should('exist');
    cy.get('[data-testid="stock-summer-2026-250"]').should('contain', '18 jars');
  });
});

export {};
