// Story_002: change the display name in Settings. Uses the CYPRESS_TEST_EMAIL account and
// leaves its name set to "Demo Beekeeper". Settings scrolls (Story_018 jar sizes), hence scrollIntoView.
describe('Settings', () => {
  beforeEach(() => {
    cy.login();
    cy.visitApp('/');
    cy.get('[data-testid="settings-button"]').click();
    cy.get('[data-testid="display-name-input"]').should('be.visible');
  });

  it('rejects an empty name', () => {
    cy.get('[data-testid="display-name-input"]').clear();
    cy.get('[data-testid="save-display-name-button"]').click();
    cy.contains(':visible', 'Enter a name of 1 to 50 characters.').should('be.visible');
    cy.get('[data-testid="settings-saved"]').should('not.exist');
  });

  it('saves a new name and keeps it after a reload', () => {
    const name = `Cypress ${Date.now()}`;
    cy.get('[data-testid="display-name-input"]').clear().type(name);
    cy.get('[data-testid="save-display-name-button"]').click();
    cy.get('[data-testid="settings-saved"]').scrollIntoView().should('be.visible');
    cy.get('[data-testid="shown-as"]').should('contain', name);

    cy.visitApp('/settings');
    cy.get('[data-testid="display-name-input"]').should('have.value', name);

    // leave the demo account with a readable name
    cy.get('[data-testid="display-name-input"]').clear().type('Demo Beekeeper');
    cy.get('[data-testid="save-display-name-button"]').click();
    cy.get('[data-testid="settings-saved"]').scrollIntoView().should('be.visible');
  });

  // Story_021: notifications only exist in the phone app; the web build says so instead of a time field.
  it('explains that reminder notifications are for the phone app', () => {
    cy.get('[data-testid="notification-time-web"]').scrollIntoView().should('be.visible');
    cy.get('[data-testid="notification-time-input"]').should('not.exist');
  });
});
