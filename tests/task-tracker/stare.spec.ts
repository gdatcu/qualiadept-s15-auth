import { test, expect } from '../fixtures/auth';
import { CONT_DEMO } from '../auth/cont-demo';

type SesiuneSalvata = { email: string; token: string };

test.describe('Suita A – cookie și localStorage din user.json', () => {
  test('contextul pornește cu cookie-ul tt_session', async ({
    cont,
    context,
  }) => {
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');

    expect(cookie).toBeDefined();
    expect(cookie?.path).toBe('/');
    expect(cookie?.value).toMatch(/^tt-/);
  });

  test('tokenul din localStorage este același cu cel din cookie', async ({
    cont,
    context,
  }) => {
    await expect(cont.email).toHaveText(CONT_DEMO.email);

    const cookies = await context.cookies();
    const cookie = cookies.find((c) => c.name === 'tt_session');
    const json = await cont.page.localStorage.getItem('tt-session');
    const sesiune: SesiuneSalvata = JSON.parse(json ?? '{}');

    expect(sesiune.email).toBe(CONT_DEMO.email);
    expect(sesiune.token).toBe(cookie?.value);
  });

  test('deconectarea șterge cookie-ul și cheia tt-session', async ({
    cont,
    context,
  }) => {
    await cont.logout();
    await expect(cont.page).toHaveURL(/login\.html$/);

    const cookies = await context.cookies();
    const nume = cookies.map((c) => c.name);
    const json = await cont.page.localStorage.getItem('tt-session');

    expect(nume).not.toContain('tt_session');
    expect(json).toBeNull();
  });
});
