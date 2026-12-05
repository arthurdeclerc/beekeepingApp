// Story_005: the owner sees the members and changes a role. Two accounts: the
// CYPRESS_TEST_EMAIL owner and a new cypress-…@example.com member (needs CYPRESS_REGISTRATION_CODE).
const loginAs = (email: string, password: string) => {
  cy.visitApp('/login');
  cy.get('[data-testid="email-input"]').type(email);
  cy.get('[data-testid="password-input"]').type(password);
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="new-apiary-button"]').should('be.visible');
};

describe('Members', () => {
  it('lists members and demotes a contributor to read-only, who then cannot add hives', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    const memberEmail = `cypress-member-${stamp}@example.com`;
    const memberPassword = 'long-enough-password';
    const apiaryName = `Members test apiary ${stamp}`;
    let apiaryPath = '';

    // owner: apiary with one hive, invite the member as contributor
    cy.login();
    cy.visitApp('/');
    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.url().then((url) => {
      apiaryPath = new URL(url).pathname;
    });
    cy.get('[data-testid="members-button"]').click();
    cy.get('[data-testid="invite-button"]').click();
    cy.get('[data-testid="invite-email-input"]').type(memberEmail);
    cy.get('[data-testid="send-invite-button"]').click();
    cy.get(`[data-testid="pending-invitation-${memberEmail}"]`).should('be.visible');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // member: register, accept, can add hives as contributor
    cy.visitApp('/register');
    cy.get('[data-testid="name-input"]').type('Cypress Member');
    cy.get('[data-testid="email-input"]').type(memberEmail);
    cy.get('[data-testid="password-input"]').type(memberPassword);
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.acceptInvitation(apiaryName);
    cy.then(() => cy.visitApp(apiaryPath));
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.get('[data-testid="add-hive-button"]').should('be.visible');
    cy.get('[data-testid="members-button"]').should('not.exist');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // owner: members list, own row without picker, demote the member
    cy.login();
    cy.then(() => cy.visitApp(`${apiaryPath}/members`));
    cy.get('[data-testid="member-Demo Beekeeper"]').should('contain', '(you)').and('contain', 'Owner');
    cy.get('[data-testid^="member-Demo Beekeeper-role-"]').should('not.exist');
    cy.get('[data-testid="member-Cypress Member"]').should('contain', 'Contributor');
    // Story_028: the explanation shows what the current role may do
    cy.get('[data-testid="member-Cypress Member-role-explanation"]').should('contain', 'Can add and edit hives');
    cy.get('[data-testid="member-Cypress Member-role-read_only"]').click();
    cy.get('[data-testid="member-Cypress Member"]').should('contain', 'Read-only');
    cy.get('[data-testid="member-Cypress Member-role-explanation"]').should('contain', "can't change anything");
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // member: read-only now, no add-hive button
    loginAs(memberEmail, memberPassword);
    cy.then(() => cy.visitApp(apiaryPath));
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.contains(':visible', 'Read-only').should('be.visible');
    cy.get('[data-testid="add-hive-button"]').should('not.exist');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // owner: clean up
    cy.login();
    cy.then(() => cy.visitApp(apiaryPath));
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
  });
});

// A module, so helpers like loginAs stay local to this file.
export {};
