// Story_007: a member leaves a shared apiary; the owner cannot leave. Accounts: the
// CYPRESS_TEST_EMAIL owner and a new cypress-…@example.com member (CYPRESS_REGISTRATION_CODE).
describe('Leave apiary', () => {
  it('a member leaves and loses access; the owner has no leave option', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    const memberEmail = `cypress-leaver-${stamp}@example.com`;
    const apiaryName = `Leave test apiary ${stamp}`;
    let apiaryPath = '';

    // owner: apiary + invitation; the owner sees no leave option
    cy.login();
    cy.visitApp('/');
    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', apiaryName);
    cy.url().then((url) => {
      apiaryPath = new URL(url).pathname;
    });
    cy.get('[data-testid="leave-apiary"]').should('not.exist');
    cy.get('[data-testid="members-button"]').click();
    cy.get('[data-testid="invite-button"]').click();
    cy.get('[data-testid="invite-email-input"]').type(memberEmail);
    cy.get('[data-testid="send-invite-button"]').click();
    cy.get(`[data-testid="pending-invitation-${memberEmail}"]`).should('be.visible');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // member: register, accept, open the apiary and leave it
    cy.visitApp('/register');
    cy.get('[data-testid="name-input"]').type('Cypress Leaver');
    cy.get('[data-testid="email-input"]').type(memberEmail);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.get(`[data-testid="accept-invitation-${apiaryName}"]`).click();
    cy.then(() => cy.visitApp(apiaryPath));
    cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', apiaryName);
    cy.get('[data-testid="leave-apiary"]').scrollIntoView().click();
    cy.get('[data-testid="leave-apiary-confirm"]').scrollIntoView().click();

    // back on the list without the apiary; its URL no longer opens it
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
    cy.then(() => cy.visitApp(apiaryPath));
    cy.get('[data-testid="apiary-detail-name"]').should('not.exist');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // owner: the member is gone; clean up
    cy.login();
    cy.then(() => cy.visitApp(`${apiaryPath}/members`));
    cy.get('[data-testid="member-Demo Beekeeper"]').should('be.visible');
    cy.get('[data-testid="member-Cypress Leaver"]').should('not.exist');
    cy.then(() => cy.visitApp(apiaryPath));
    cy.get('[data-testid="delete-apiary-button"]:visible').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
  });
});
