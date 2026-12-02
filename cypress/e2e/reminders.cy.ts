// Story_012/013: create, complete and delete reminders. Accounts: the CYPRESS_TEST_EMAIL
// owner ("Demo Beekeeper") and, for the read-only test, a new cypress-…@example.com account.

/** A date `offset` days from today as YYYY-MM-DD (local time, like the app). */
function isoDate(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const month = `0${date.getMonth() + 1}`.slice(-2);
  const day = `0${date.getDate()}`.slice(-2);
  return `${date.getFullYear()}-${month}-${day}`;
}

function createApiary(apiaryName: string) {
  cy.get('[data-testid="new-apiary-button"]').click();
  cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
  cy.get('[data-testid="apiary-save-button"]').click();
  cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
}

describe('Reminders', () => {
  it('creates an apiary and a hive reminder; overdue is marked and listed first', () => {
    const apiaryName = `Reminder test apiary ${Date.now()}`;
    cy.login();
    cy.visitApp('/');
    createApiary(apiaryName);
    cy.contains(':visible', 'No reminders').should('be.visible');
    cy.get('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Hive 3');
    cy.get('[data-testid="hive-save-button"]').click();

    // apiary reminder next week; a blank title is rejected first
    cy.get('[data-testid="add-reminder-button"]:visible').click();
    cy.get('[data-testid="reminder-date-input"]').invoke('val').should('equal', isoDate(0));
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.contains(':visible', 'Enter a title.').should('be.visible');
    cy.get('[data-testid="reminder-title-input"]').type('Order fondant');
    cy.get('[data-testid="reminder-date-input"]').clear().type(isoDate(7));
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.contains(':visible', 'Order fondant').should('be.visible');

    // hive reminder from the hive screen, with the hive preselected, already overdue
    cy.contains(':visible', 'Hive 3').click();
    cy.get('[data-testid="add-hive-reminder-button"]:visible').click();
    cy.get('[data-testid="reminder-title-input"]').type('Check queen');
    cy.get('[data-testid="reminder-date-input"]').clear().type(isoDate(-2));
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.get('[data-testid="add-entry-button"]:visible').should('be.visible');
    // the hive screen shows only its own reminder
    cy.get('[data-testid^="reminder-card-"]:visible').should('have.length', 1)
      .first().should('contain', 'Check queen').and('contain', 'Overdue');

    // the apiary lists both, overdue first, with target and creator (going back unmounts the
    // hive screen, so only the apiary's cards remain; they may sit above the scroll edge)
    cy.go('back');
    cy.get('[data-testid^="reminder-card-"]').should('have.length', 2);
    cy.get('[data-testid^="reminder-card-"]').first()
      .should('contain', 'Check queen').and('contain', 'Overdue').and('contain', 'Hive 3')
      .and('contain', 'by Demo Beekeeper');
    cy.get('[data-testid^="reminder-card-"]').last()
      .should('contain', 'Order fondant').and('contain', 'Whole apiary').and('not.contain', 'Overdue');

    // clean up (deleting the apiary deletes its hives and reminders)
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
  });

  it('marks a reminder as done and deletes another (Story_013)', () => {
    const apiaryName = `Reminder done test apiary ${Date.now()}`;
    cy.login();
    cy.visitApp('/');
    createApiary(apiaryName);

    ['Feed colonies', 'Clean bottom boards'].forEach((title) => {
      cy.get('[data-testid="add-reminder-button"]:visible').click();
      cy.get('[data-testid="reminder-title-input"]').type(title);
      cy.get('[data-testid="save-reminder-button"]').click();
      cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
      cy.contains(':visible', title).should('be.visible');
    });
    cy.get('[data-testid^="reminder-card-"]').should('have.length', 2);

    // done: moves to the Done section with who and when
    cy.contains('[data-testid^="reminder-card-"]', 'Feed colonies')
      .find('[data-testid^="complete-reminder-"]').click();
    cy.get('[data-testid="reminders-done-heading"]').should('be.visible');
    cy.contains('[data-testid^="reminder-card-"]', 'Feed colonies')
      .should('contain', 'Done by Demo Beekeeper on')
      .and('not.contain', 'Mark as done');
    cy.get('[data-testid^="reminder-card-"]').last().should('contain', 'Feed colonies');

    // delete: "Keep" first keeps it, then "Yes, delete" removes it
    cy.contains('[data-testid^="reminder-card-"]', 'Clean bottom boards').within(() => {
      cy.get('[data-testid^="delete-reminder-"]').first().click();
      cy.get('[data-testid$="-keep"]').click();
      cy.get('[data-testid^="delete-reminder-"]').first().click();
      cy.get('[data-testid$="-confirm"]').scrollIntoView().click();
    });
    cy.contains('Clean bottom boards').should('not.exist');
    cy.get('[data-testid^="reminder-card-"]').should('have.length', 1);

    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
  });

  it('a read-only member sees the reminders but cannot add one', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    const stamp = Date.now();
    const memberEmail = `cypress-reminder-${stamp}@example.com`;
    const apiaryName = `Reminder read test apiary ${stamp}`;
    let apiaryPath = '';

    // owner: apiary with one reminder, invite a read-only member
    cy.login();
    cy.visitApp('/');
    createApiary(apiaryName);
    cy.url().then((url) => {
      apiaryPath = new URL(url).pathname;
    });
    cy.get('[data-testid="add-reminder-button"]:visible').click();
    cy.get('[data-testid="reminder-title-input"]').type('Winter check');
    cy.get('[data-testid="save-reminder-button"]').click();
    cy.get('[data-testid^="reminder-card-"]').should('have.length', 1);
    cy.onScreen('[data-testid="members-button"]').click();
    cy.get('[data-testid="invite-button"]').click();
    cy.get('[data-testid="invite-email-input"]').type(memberEmail);
    cy.get('[data-testid="invite-role-read_only"]').click();
    cy.get('[data-testid="send-invite-button"]').click();
    cy.get(`[data-testid="pending-invitation-${memberEmail}"]`).should('be.visible');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // member: register, accept, see the reminder without an add button
    cy.visitApp('/register');
    cy.get('[data-testid="name-input"]').type('Cypress Reader');
    cy.get('[data-testid="email-input"]').type(memberEmail);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.acceptInvitation(apiaryName);
    cy.then(() => cy.visitApp(apiaryPath));
    cy.onScreen('[data-testid="apiary-detail-name"]').should('contain', apiaryName);
    cy.get('[data-testid^="reminder-card-"]').should('have.length', 1)
      .first().should('contain', 'Winter check').and('contain', 'by Demo Beekeeper');
    cy.get('[data-testid="add-reminder-button"]').should('not.exist');
    // Story_013 AC3: no Done or Delete for read-only members
    cy.get('[data-testid^="complete-reminder-"]').should('not.exist');
    cy.get('[data-testid^="delete-reminder-"]').should('not.exist');
    cy.visitApp('/');
    cy.get('[data-testid="logout-button"]').click();

    // owner: clean up
    cy.login();
    cy.then(() => cy.visitApp(apiaryPath));
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
  });
});

export {};
