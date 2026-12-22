// Story_031: a page that cannot load says so and can be tried again. Only reads the demo apiary
// "Garden"; the failing network is simulated per request.
const APIARIES = '**/rest/v1/my_apiaries*';
const HIVES = '**/rest/v1/hives*';
const LOG = '**/rest/v1/rpc/hive_log*';
const HARVESTS = '**/rest/v1/rpc/hive_harvests*';
// supabase-js retries a failed request by itself before it reports the error.
const FAILED = { timeout: 60000 };

/** Opens the first hive of Garden and passes its path on. */
function hivePath() {
  cy.visitApp('/');
  cy.contains(':visible', 'Garden').click();
  cy.get('[data-testid^="hive-card-"]:visible').first().click();
  cy.location('pathname').should('match', /\/hive\/[^/]+$/);
  return cy.location('pathname');
}

/** Makes these requests fail until the returned function is called. */
function failing(...urls: string[]) {
  let isOffline = true;
  urls.forEach((url) =>
    cy.intercept(url, (request) => (isOffline ? request.destroy() : request.continue())),
  );
  return () => cy.then(() => { isOffline = false; });
}

/** The error shows, nothing claims the data is gone, and the header is not a file path. */
function expectLoadError(testId = 'load-error') {
  cy.get(`[data-testid="${testId}"]`, FAILED).filter(':visible').should('contain', 'No connection');
  cy.contains(':visible', 'not found').should('not.exist');
  cy.contains(':visible', '[id]').should('not.exist');
}

describe('Loading errors', () => {
  beforeEach(() => cy.login());

  it('hives fail: hive screens show the error, and "Try again" loads them (AC1, AC3, AC5)', () => {
    hivePath().then((path) => {
      const goOnline = failing(HIVES);
      ['/move', '/edit', ''].forEach((screen) => {
        cy.visitApp(`${path}${screen}`);
        expectLoadError();
      });
      goOnline();
      cy.get('[data-testid="load-error-retry"]:visible').click();
      cy.get('[data-testid="edit-hive-button"]:visible').should('exist');
    });
  });

  it('hives fail: batch, new reminder and apiary screens show the error', () => {
    hivePath().then((path) => {
      const apiaryPath = path.replace(/\/hive\/.*/, '');
      const goOnline = failing(HIVES);
      cy.visitApp(`${apiaryPath}/batch`);
      expectLoadError();
      cy.visitApp(`${apiaryPath}/reminder/new`);
      expectLoadError();
      cy.visitApp(apiaryPath);
      expectLoadError('hives-error');
      goOnline();
      cy.get('[data-testid="hives-error-retry"]:visible').click();
      cy.get('[data-testid^="hive-card-"]:visible').should('exist');
    });
  });

  it('apiaries fail: the error shows, not "not found" (AC2, AC3)', () => {
    hivePath().then((path) => {
      const goOnline = failing(APIARIES);
      cy.visitApp(path);
      expectLoadError();
      cy.visitApp(path.replace(/\/hive\/.*/, ''));
      expectLoadError();
      goOnline();
      cy.get('[data-testid="load-error-retry"]:visible').click();
      cy.get('[data-testid="apiary-detail-name"]:visible').should('contain', 'Garden');
    });
  });

  it('log and harvests fail: the hive and the edit screens show the error', () => {
    hivePath().then((path) => {
      const goOnline = failing(LOG, HARVESTS);
      cy.visitApp(`${path}/log/some-id/edit`);
      expectLoadError();
      cy.visitApp(`${path}/harvest/some-id/edit`);
      expectLoadError();
      cy.visitApp(path);
      expectLoadError('hive-log-error');
      goOnline();
      cy.get('[data-testid="hive-log-error-retry"]:visible').click();
      cy.get('[data-testid="hive-log-error"]').should('not.exist');
    });
  });

  it('an apiary that does not exist still says "not found" (AC4)', () => {
    const unknown = '/apiary/00000000-0000-4000-8000-000000000000';
    cy.visitApp(unknown);
    cy.contains(':visible', 'Apiary not found').should('exist');
    cy.contains(':visible', '[id]').should('not.exist');
    cy.visitApp(`${unknown}/hive/00000000-0000-4000-8000-000000000001`);
    cy.contains(':visible', 'Hive not found').should('exist');
  });
});

export {};
