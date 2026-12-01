// Story_004: an invited beekeeper accepts one invitation and declines another. Two accounts:
// the CYPRESS_TEST_EMAIL owner, and a new cypress-…@example.com account created with
// CYPRESS_REGISTRATION_CODE (the invitations are made before it exists, AC4).
describe('Respond to invitations', () => {
  it('shows invitations after sign-up; accept gives access, decline does not', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    const inviteeEmail = `cypress-invitee-${stamp}@example.com`;
    const acceptName = `Accept test apiary ${stamp}`;
    const declineName = `Decline test apiary ${stamp}`;
    const paths: Record<string, string> = {};

    // 1. the owner creates two apiaries and invites the (not yet registered) email
    cy.login();
    cy.visitApp('/');
    [
      { name: acceptName, role: 'contributor' },
      { name: declineName, role: 'read_only' },
    ].forEach(({ name, role }) => {
      cy.get('[data-testid="new-apiary-button"]:visible').click();
      cy.get('[data-testid="apiary-name-input"]:visible').type(name);
      cy.get('[data-testid="apiary-save-button"]:visible').click();
      cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', name);
      cy.url().then((url) => {
        paths[name] = new URL(url).pathname;
      });
      cy.get('[data-testid="members-button"]:visible').click();
      cy.get('[data-testid="invite-button"]').click();
      cy.get('[data-testid="invite-email-input"]').type(inviteeEmail);
      cy.get(`[data-testid="invite-role-${role}"]`).click();
      cy.get('[data-testid="send-invite-button"]').click();
      cy.get(`[data-testid="pending-invitation-${inviteeEmail}"]`).should('be.visible');
      cy.visitApp('/');
    });
    cy.get('[data-testid="logout-button"]').click();

    // 2. the invitee registers and sees both invitations
    cy.visitApp('/register');
    cy.get('[data-testid="name-input"]').type('Cypress Invitee');
    cy.get('[data-testid="email-input"]').type(inviteeEmail);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.get('[data-testid="invitations-block"]').should('contain', acceptName).and('contain', declineName);
    cy.get(`[data-testid="invitation-${acceptName}"]`).should('contain', 'Demo Beekeeper invites you as contributor');

    // accept: the apiary appears with the invited role
    cy.get(`[data-testid="accept-invitation-${acceptName}"]`).click();
    cy.contains(':visible', acceptName).scrollIntoView().should('be.visible');
    cy.get(`[data-testid="invitation-${acceptName}"]`).should('not.exist');

    // decline: the invitation disappears and there is no access
    cy.get(`[data-testid="decline-invitation-${declineName}"]`).click();
    cy.get('[data-testid="invitations-block"]').should('not.exist');
    cy.contains(declineName).should('not.exist');

    // the accepted apiary opens with the contributor role
    cy.contains(':visible', acceptName).click();
    cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', acceptName);
    cy.contains(':visible', 'Contributor').should('be.visible');
    cy.get('[data-testid="members-button"]').should('not.exist');
    cy.go('back');
    cy.get('[data-testid="logout-button"]').click();

    // 3. the owner sees the declined invitation, then cleans up
    cy.login();
    cy.then(() => {
      cy.visitApp(`${paths[declineName]}/invite`);
      cy.get(`[data-testid="pending-invitation-${inviteeEmail}"]`).should('contain', 'Declined');

      [acceptName, declineName].forEach((name) => {
        cy.visitApp(paths[name]);
        cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', name);
        cy.get('[data-testid="delete-apiary-button"]:visible').click();
        cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
        cy.get('[data-testid="new-apiary-button"]').should('be.visible');
      });
    });
  });
});
