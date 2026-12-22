// Story_019: jar honey from one or more harvests. Registers its own cypress-jarring-… account:
// a harvest in jars can't be deleted, so the honey stays with that test account and goes away
// when the test accounts are cleaned up (deleting an account removes its harvests and jarrings).

/** Creates an apiary with one hive and opens the hive. */
function createApiaryWithHive(apiaryName: string, hiveName: string) {
  cy.visitApp('/');
  cy.get('[data-testid="new-apiary-button"]').click();
  cy.get('[data-testid="apiary-name-input"]').type(apiaryName);
  cy.get('[data-testid="apiary-save-button"]').click();
  cy.onScreen('[data-testid="add-hive-button"]').click();
  cy.get('[data-testid="hive-name-input"]').type(hiveName);
  cy.get('[data-testid="hive-save-button"]').click();
  cy.contains(':visible', hiveName).click();
}

function addHarvest(date: string, kg: string, honeyType: string) {
  cy.get('[data-testid="add-harvest-button"]:visible').click();
  cy.get('[data-testid="harvest-date-input"]').clear().type(date);
  cy.get('[data-testid="harvest-kg-input"]').clear().type(kg);
  cy.get(`[data-testid="honey-type-${honeyType}"]`).click();
  cy.get('[data-testid="save-harvest-button"]').click();
  cy.get('[data-testid="add-harvest-button"]:visible').should('be.visible');
}

function openJarring() {
  cy.visitApp('/');
  cy.get('[data-testid="honey-button"]').click();
  cy.get('[data-testid="jar-honey-button"]').click();
  cy.get('[data-testid="jarring-date-input"]').should('be.visible');
}

/** What the jar screen loaded: the harvests, and the request to repeat as "someone else". */
interface LoadedHarvests {
  request: { url: string; headers: Record<string, string | string[]> };
  response?: { body: { id: string; lot_number: string }[] };
}

/** Story_037: jars `kg` of a harvest outside the open screen, as another beekeeper would. */
function useUpElsewhere({ request, response }: LoadedHarvests, lotNumber: string, kg: number) {
  const harvest = response?.body.find((row) => row.lot_number === lotNumber);
  cy.request({
    method: 'POST',
    url: request.url.replace('jarrable_harvests', 'create_jarring'),
    headers: { apikey: request.headers['apikey'], authorization: request.headers['authorization'] },
    body: {
      p_jarring_date: '2026-08-01',
      p_sources: [{ harvest_id: harvest?.id, kg }],
      p_lines: [{ grams: 250, count: 1 }],
    },
    log: false,
  });
}

describe('Jar honey', () => {
  it('jars from one and from two harvests, checks kg, weight and mixing, and locks the harvest', function () {
    // `as string | undefined`: Cypress.env() returns any.
    const code = Cypress.env('REGISTRATION_CODE') as string | undefined;
    if (code === undefined || code === '') this.skip();

    cy.visitApp('/register');
    cy.get('[data-testid="name-input"]').type('Cypress Jarring');
    cy.get('[data-testid="email-input"]').type(`cypress-jarring-${Date.now()}@example.com`);
    cy.get('[data-testid="password-input"]').type('long-enough-password');
    cy.get('[data-testid="code-input"]').type(code ?? '');
    cy.get('[data-testid="register-button"]').click();
    cy.get('[data-testid="new-apiary-button"]').should('exist');

    // A fresh owner: lots 2026-01 (summer 18 kg), 2026-02 (spring 4 kg), 2026-03 (summer 5 kg, other apiary)
    createApiaryWithHive('Jarring apiary A', 'Hive A');
    addHarvest('2026-07-01', '18', 'summer');
    addHarvest('2026-05-01', '4', 'spring');
    createApiaryWithHive('Jarring apiary B', 'Hive B');
    addHarvest('2026-07-15', '5', 'summer');

    openJarring();
    cy.get('[data-testid="jarring-harvest-2026-01"]').should('contain', '18 kg left').click();
    // AC4: spring can't be mixed with summer; AC5: summer from the other apiary can
    cy.get('[data-testid="jarring-harvest-2026-02"]').should('not.exist');
    cy.get('[data-testid="jarring-harvest-2026-03"]').should('exist');

    // AC2: more kg than remaining is rejected
    cy.get('[data-testid="jarring-kg-2026-01"]').type('19');
    cy.get('[data-testid="jarring-count-500"]').scrollIntoView().type('30');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.contains('Only 18 kg left in this harvest.').scrollIntoView().should('be.visible');

    // AC3: jars heavier than the kg used are rejected
    cy.get('[data-testid="jarring-kg-2026-01"]').clear().type('15');
    cy.get('[data-testid="jarring-count-500"]').clear().type('31');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-error"]').should('contain', 'The jars hold 15.5 kg, more than the 15 kg of honey used.');

    // AC1: 30 x 500 g from 15 kg leaves 3 kg
    cy.get('[data-testid="jarring-count-500"]').clear().type('30');
    cy.get('[data-testid="jarring-totals"]').should('contain', 'In jars: 15 kg of 15 kg used');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 30 jars.');
    cy.get('[data-testid="jarring-harvest-2026-01"]').should('contain', '3 kg left');

    // AC5 + AC3: two apiaries in one jarring; 4.5 kg of jars from 5 kg is allowed, the rest is info
    cy.get('[data-testid="jarring-harvest-2026-01"]').click();
    cy.get('[data-testid="jarring-kg-2026-01"]').type('2');
    cy.get('[data-testid="jarring-harvest-2026-03"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-kg-2026-03"]').type('3');
    cy.get('[data-testid="jarring-count-250"]').scrollIntoView().type('18');
    cy.get('[data-testid="jarring-totals"]').should('contain', 'In jars: 4.5 kg of 5 kg used · 0.5 kg not in jars');
    cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
    cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 18 jars.');
    cy.get('[data-testid="jarring-harvest-2026-01"]').should('contain', '1 kg left');
    cy.get('[data-testid="jarring-harvest-2026-03"]').should('contain', '2 kg left');
    cy.get('[data-testid="jarring-harvest-2026-02"]').should('contain', '4 kg left');

    // A harvest in jars can't be deleted and keeps its type and year (agreed 2026-12-04)
    cy.visitApp('/');
    cy.contains(':visible', 'Jarring apiary A').click();
    cy.contains(':visible', 'Hive A').click();
    cy.get('[data-testid^="honey-harvest-"]').filter(':contains("lot 2026-01")').first().scrollIntoView().click();
    cy.get('[data-testid="harvest-in-jars"]').should('contain', '17 kg of this harvest is in jars');
    cy.get('[data-testid="harvest-cannot-delete"]').should('exist');
    cy.get('[data-testid="delete-harvest"]').should('not.exist');
    cy.get('[data-testid="harvest-kg-input"]').clear().type('16');
    cy.get('[data-testid="save-harvest-button"]').scrollIntoView().click();
    cy.contains('17 kg of this harvest is already in jars. Enter at least that.').scrollIntoView().should('be.visible');

    // Story_037: lot 2026-03 is used up by someone else while it is picked together with 2026-01
    cy.intercept('POST', '**/rest/v1/rpc/jarrable_harvests*').as('harvests');
    openJarring();
    cy.wait('@harvests').then((loaded) => {
      cy.get('[data-testid="jarring-harvest-2026-01"]').click();
      cy.get('[data-testid="jarring-kg-2026-01"]').type('1');
      cy.get('[data-testid="jarring-harvest-2026-03"]').scrollIntoView().click();
      cy.get('[data-testid="jarring-kg-2026-03"]').type('2');
      cy.get('[data-testid="jarring-count-250"]').scrollIntoView().type('4');
      useUpElsewhere(loaded, '2026-03', 2);
      cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
      // AC1 + AC2: it says so, drops that harvest and keeps the rest; saving again works
      cy.get('[data-testid="jarring-error"]').should('contain', 'A chosen harvest is no longer available.');
      cy.get('[data-testid="jarring-harvest-2026-03"]').should('not.exist');
      cy.get('[data-testid="jarring-kg-2026-01"]').should('have.value', '1');
      cy.get('[data-testid="jarring-count-250"]').should('have.value', '4');
      cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
      cy.get('[data-testid="jarring-saved"]').should('contain', 'Saved: 4 jars.');

      // The last harvest with honey left is used up: the message still shows above the empty list
      cy.get('[data-testid="jarring-harvest-2026-02"]').scrollIntoView().click();
      cy.get('[data-testid="jarring-kg-2026-02"]').type('4');
      cy.get('[data-testid="jarring-count-250"]').scrollIntoView().type('16');
      useUpElsewhere(loaded, '2026-02', 4);
      cy.get('[data-testid="save-jarring-button"]').scrollIntoView().click();
      cy.get('[data-testid="jarring-error"]').should('contain', 'A chosen harvest is no longer available.');
      cy.contains(':visible', 'No honey to jar').should('exist');
    });
  });
});

export {};
