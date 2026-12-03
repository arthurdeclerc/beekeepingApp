// Story_017: record honey harvests with a lot number. Uses the CYPRESS_TEST_EMAIL account and its
// own apiary. Harvests survive deleting the apiary (OQ-015), so the test deletes them itself first.
// It uses the year 2031, so it never collides with real lot numbers of the demo owner.

/** The lot number shown on a harvest card ("… · lot 2031-04" → "2031-04"). */
function lotOf(card: JQuery<HTMLElement>): string {
  const match = /lot (\d{4}-\d+)/.exec(card.text());
  expect(match, 'lot number on the card').not.to.equal(null);
  return match?.[1] ?? '';
}

function addHarvest(date: string, kg: string, honeyType: string) {
  cy.get('[data-testid="add-harvest-button"]:visible').click();
  cy.get('[data-testid="harvest-date-input"]').clear().type(date);
  cy.get('[data-testid="harvest-kg-input"]').clear().type(kg);
  cy.get(`[data-testid="honey-type-${honeyType}"]`).click();
  cy.get('[data-testid="save-harvest-button"]').click();
}

describe('Honey harvest', () => {
  beforeEach(() => {
    cy.login();
    cy.visitApp('/');
  });

  it('records harvests with lot numbers in sequence, rejects bad kg and a duplicate lot', () => {
    const apiaryName = `Harvest test apiary ${Date.now()}`;
    cy.get('[data-testid="new-apiary-button"]').click();
    cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
    cy.get('[data-testid="apiary-save-button"]').click();
    cy.onScreen('[data-testid="add-hive-button"]').click();
    cy.get('[data-testid="hive-name-input"]').type('Hive 2');
    cy.get('[data-testid="hive-save-button"]').click();
    cy.contains(':visible', 'Hive 2').click();

    // AC4: 0 kg is rejected
    addHarvest('2031-06-01', '0', 'summer');
    cy.contains(':visible', 'Enter kg above 0 and up to 100').should('be.visible');
    cy.get('[data-testid="harvest-kg-input"]').clear().type('18');
    cy.get('[data-testid="save-harvest-button"]').click();

    // AC2: the harvest shows in the log with kg, type and lot
    cy.get('[data-testid="add-harvest-button"]:visible').should('be.visible');
    cy.get('[data-testid^="honey-harvest-"]').should('have.length', 1)
      .first().should('contain', '18 kg summer honey').and('contain', 'lot 2031-').and('contain', 'by Demo Beekeeper');

    // AC1: the next harvest gets the next lot number
    addHarvest('2031-07-01', '12,5', 'heather');
    cy.get('[data-testid^="honey-harvest-"]').should('have.length', 2);
    cy.get('[data-testid^="honey-harvest-"]').then((cards) => {
      const newest = lotOf(cards.first());
      const first = lotOf(cards.last());
      expect(Number(newest.split('-')[1])).to.equal(Number(first.split('-')[1]) + 1);
      cy.wrap(cards.first()).should('contain', '12.5 kg heather honey');

      // AC3: changing the newest lot to the first one is rejected
      cy.wrap(cards.first()).click();
      cy.get('[data-testid="harvest-lot-input"]').should('have.value', newest).clear().type(first);
      cy.get('[data-testid="save-harvest-button"]').click();
      cy.contains(':visible', 'You already use this lot number').should('be.visible');
      cy.get('[data-testid="harvest-lot-input"]').clear().type(newest);

      // clean up: delete it, then the first one
      cy.get('[data-testid="delete-harvest"]').scrollIntoView().click();
      cy.get('[data-testid="delete-harvest-confirm"]').scrollIntoView().click();
      cy.get('[data-testid^="honey-harvest-"]').should('have.length', 1);
    });
    cy.get('[data-testid^="honey-harvest-"]').first().click();
    cy.get('[data-testid="delete-harvest"]').scrollIntoView().click();
    cy.get('[data-testid="delete-harvest-confirm"]').scrollIntoView().click();
    cy.contains(':visible', 'No entries yet').should('be.visible');

    cy.go('back');
    cy.onScreen('[data-testid="delete-apiary-button"]').click();
    cy.get('[data-testid="confirm-delete-button"]').scrollIntoView().click();
    cy.get('[data-testid="new-apiary-button"]').should('be.visible');
    cy.contains(apiaryName).should('not.exist');
  });
});

export {};
