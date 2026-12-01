// Story_006: the owner removes a member and cancels an invitation. Accounts: the
// CYPRESS_TEST_EMAIL owner and two new cypress-…@example.com accounts (CYPRESS_REGISTRATION_CODE).
const register = (name: string, email: string, password: string, code: string) => {
  cy.visitApp('/register');
  cy.get('[data-testid="name-input"]').type(name);
  cy.get('[data-testid="email-input"]').type(email);
  cy.get('[data-testid="password-input"]').type(password);
  cy.get('[data-testid="code-input"]').type(code);
  cy.get('[data-testid="register-button"]').click();
  cy.get('[data-testid="new-apiary-button"]').should('be.visible');
};

const loginAs = (email: string, password: string) => {
  cy.visitApp('/login');
  cy.get('[data-testid="email-input"]').type(email);
  cy.get('[data-testid="password-input"]').type(password);
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="new-apiary-button"]').should('be.visible');
};

describe('Remove member and cancel invitation', () => {
  it('a removed member loses access; a cancelled invitation never shows up', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    const memberEmail = `cypress-removed-${stamp}@example.com`;
    const cancelledEmail = `cypress-cancelled-${stamp}@example.com`;
    const password = 'long-enough-password';
    const apiaryName = `Remove test apiary ${stamp}`;
    let apiaryPath = '';

    // owner: apiary, invite both emails
    cy.login();
    cy.visitApp('/');
    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', apiaryName);
    cy.url().then((url) => {
      apiaryPath = new URL(url).pathname;
    });
    cy.get('[data-testid="members-button"]').click();
    [memberEmail, cancelledEmail].forEach((email) => {
      cy.get('[data-testid="invite-button"]:visible').click();
      cy.get('[data-testid="invite-email-input"]').type(email);
      cy.get('[data-testid="send-invite-button"]').click();
      cy.get(`[data-testid="pending-invitation-${email}"]`).should('be.visible');
      cy.go('back');
    });

    // owner cancels the second invitation (with confirmation)
    cy.get(`[data-testid="cancel-invitation-${cancelledEmail}"]`).click();
    cy.get(`[data-testid="cancel-invitation-${cancelledEmail}-confirm"]`).click();
    cy.get(`[data-testid="pending-invitation-${cancelledEmail}"]`).should('not.exist');
    cy.get(`[data-testid="pending-invitation-${memberEmail}"]`).should('be.visible');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // the cancelled email registers: no invitation
    register('Cypress Cancelled', cancelledEmail, password, code ?? '');
    cy.get('[data-testid="invitations-block"]').should('not.exist');
    cy.get('[data-testid="logout-button"]').click();

    // the member registers and accepts
    register('Cypress Removed', memberEmail, password, code ?? '');
    cy.get(`[data-testid="accept-invitation-${apiaryName}"]`).click();
    cy.contains(':visible', apiaryName).should('exist');
    cy.get('[data-testid="logout-button"]').click();

    // owner removes the member (keep first, then confirm)
    cy.login();
    cy.then(() => cy.visitApp(`${apiaryPath}/members`));
    cy.get('[data-testid="member-Cypress Removed"]').should('be.visible');
    cy.get('[data-testid="remove-member-Cypress Removed"]').click();
    cy.get('[data-testid="remove-member-Cypress Removed-keep"]').click();
    cy.get('[data-testid="member-Cypress Removed"]').should('be.visible');
    cy.get('[data-testid="remove-member-Cypress Removed"]').click();
    cy.get('[data-testid="remove-member-Cypress Removed-confirm"]').click();
    cy.get('[data-testid="member-Cypress Removed"]').should('not.exist');
    cy.get('[data-testid^="remove-member-Demo Beekeeper"]').should('not.exist');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // the removed member: the apiary is gone from the list and its URL shows nothing
    loginAs(memberEmail, password);
    cy.contains(apiaryName).should('not.exist');
    cy.then(() => cy.visitApp(apiaryPath));
    cy.get('[data-testid="apiary-detail-name"]').should('not.exist');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // owner: clean up
    cy.login();
    cy.then(() => cy.visitApp(apiaryPath));
    cy.get('[data-testid="delete-apiary-button"]:visible').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
  });
});

// A module, so helpers like loginAs stay local to this file.
export {};
