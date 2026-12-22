import { readdirSync } from 'fs';
import { join } from 'path';
import vercelConfig from '../../vercel.json';

// Story_030: every screen opens directly (link or refresh) on the hosted site. The web export makes
// one HTML file per screen; Vercel finds /login by itself (cleanUrls), but a screen with an id in its
// path needs a rewrite in vercel.json. This fails when a new screen is added without one.

/** The routes of all screens in app/, e.g. /apiary/[id]/edit; groups and index are left out as in the URL. */
function screenRoutes(): string[] {
  return readdirSync(join(__dirname, '../../app'), { recursive: true, encoding: 'utf8' })
    .map((file) => file.replace(/\\/g, '/'))
    .filter((file) => file.endsWith('.tsx') && !/(^|\/)[_+][^/]*$/.test(file))
    .map((file) => `/${file.replace(/\.tsx$/, '')}`.replace(/\/\([^/]+\)/g, '').replace(/\/index$/, '') || '/');
}

/** The page Vercel serves for a path: the first rewrite whose pattern matches. */
function rewrittenTo(path: string): string | undefined {
  return vercelConfig.rewrites.find(({ source }) =>
    new RegExp(`^${source.replace(/:\w+/g, '[^/]+')}$`).test(path),
  )?.destination;
}

const routes = screenRoutes();
const routesWithId = routes.filter((route) => route.includes('['));

describe('hosted routes', () => {
  it('finds the screens', () => {
    expect(routes).toEqual(expect.arrayContaining(['/', '/login', '/honey', '/apiary/[id]/hive/[hiveId]']));
  });

  it('serves screens without an id under their own path', () => {
    expect(vercelConfig.cleanUrls).toBe(true);
  });

  it.each(routesWithId)('%s opens its own page', (route) => {
    expect(rewrittenTo(route.replace(/\[\w+\]/g, 'some-id'))).toBe(route);
  });

  it('has no rewrite to a page that does not exist', () => {
    expect(routesWithId).toEqual(expect.arrayContaining(vercelConfig.rewrites.map(({ destination }) => destination)));
  });

  it('leaves unknown paths alone, so they give a 404', () => {
    expect(rewrittenTo('/nope')).toBeUndefined();
    expect(rewrittenTo('/apiary/some-id/nope')).toBeUndefined();
  });
});
