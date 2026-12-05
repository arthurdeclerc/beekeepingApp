// Story_003: the owner invites beekeepers. Uses the CYPRESS_TEST_EMAIL account and its own
// apiary, so the invitations are deleted with it (cancelling arrives in Story_006).
describe('Invite beekeeper', () => {
  beforeEach(() => {
    cy.login();
    cy.visitApp('/');
  });

  it('invites by email, lists the pending invitation and refuses duplicates and members', () => {
    const apiaryName = `Invite test apiary ${Date.now()}`;
    const ownEmail = (Cypress.env('TEST_EMAIL') as string).toLowerCase(); // as string: env() returns any

    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);

    cy.get('[data-testid="members-button"]').click();
    cy.get('[data-testid="invite-button"]').click();
    cy.contains(':visible', 'No pending invitations.').should('be.visible');

    // invalid email
    cy.get('[data-testid="invite-email-input"]').type('not-an-email');
    cy.get('[data-testid="send-invite-button"]').click();
    cy.contains(':visible', 'Enter a valid email address.').should('be.visible');

    // a new beekeeper, with capitals: stored in lowercase
    cy.get('[data-testid="invite-email-input"]').clear().type('New.Beekeeper@Example.com');
    // Story_028: the explanation follows the chosen role (contributor is the default)
    cy.get('[data-testid="invite-role-explanation"]').should('contain', 'Can add and edit hives');
    cy.get('[data-testid="invite-role-read_only"]').click();
    cy.get('[data-testid="invite-role-explanation"]').should('contain', "can't change anything");
    cy.get('[data-testid="invite-role-administrator"]').click();
    cy.get('[data-testid="invite-role-explanation"]').should('contain', 'edit the apiary');
    cy.get('[data-testid="send-invite-button"]').click();
    cy.get('[data-testid="invite-sent"]').should('contain', 'new.beekeeper@example.com');
    cy.get('[data-testid="pending-invitation-new.beekeeper@example.com"]').should('contain', 'Administrator');

    // the same email again
    cy.get('[data-testid="invite-email-input"]').type('new.beekeeper@example.com');
    cy.get('[data-testid="send-invite-button"]').click();
    cy.get('[data-testid="invite-error"]').should('contain', 'already has a pending invitation');

    // the owner is already a member
    cy.get('[data-testid="invite-email-input"]').clear().type(ownEmail);
    cy.get('[data-testid="send-invite-button"]').click();
    cy.get('[data-testid="invite-error"]').should('contain', 'already a member');

    // back via Members to the apiary
    cy.go('back');
    cy.get('[data-testid="invite-button"]:visible').should('be.visible');
    cy.go('back');
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
  });
});
