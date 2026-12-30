import type { BrowserContext } from '@playwright/test';
import { test, expect } from '../fixtures/auth';
import { AccountPage } from '../pages/AccountPage';
import { CONT_DEMO } from '../auth/cont-demo';
import { STARE_GOALA } from '../auth/fisiere';

const OPT_ORE = 8 * 60 * 60 * 1000;
const SPRE_LOGIN = /login\.html\?next=cont\.html$/;

// Guard: fără baseURL nu știm domeniul cookie-ului
function gazdaDin(baseURL: string | undefined): string {
  if (!baseURL) {
    throw new Error('Lipsește baseURL în proiectul din config');
  }
  return new URL(baseURL).hostname;
}

function tokenNou(): string {
  return `tt-test${Date.now().toString(36)}`;
}

async function puneSesiunea(
  context: BrowserContext,
  gazda: string,
  tokenCookie: string,
  tokenStocat: string,
) {
  const createdAt = Date.now();
  const sesiune = {
    email: CONT_DEMO.email,
    token: tokenStocat,
    createdAt,
    expiresAt: createdAt + OPT_ORE,
  };

  await context.addCookies([
    { name: 'tt_session', value: tokenCookie, domain: gazda, path: '/' },
  ]);
  // Rulează înaintea scripturilor paginii, la FIECARE navigare
  await context.addInitScript((valoare) => {
    window.localStorage.setItem('tt-session', valoare);
  }, JSON.stringify(sesiune));
}

// Pornim de la zero: sesiunea e doar ce construim noi
test.use({ storageState: STARE_GOALA });

test('sesiunea construită în test deschide contul', async ({
  context,
  baseURL,
}) => {
  const token = tokenNou();
  await puneSesiunea(context, gazdaDin(baseURL), token, token);

  const cont = new AccountPage(await context.newPage());
  await cont.goto();

  await expect(cont.page).toHaveURL(/cont\.html$/);
  await expect(cont.email).toHaveText(CONT_DEMO.email);
});

test('tokenuri diferite în cookie și localStorage trimit la login', async ({
  context,
  baseURL,
}) => {
  await puneSesiunea(context, gazdaDin(baseURL), tokenNou(), 'tt-altul');

  const cont = new AccountPage(await context.newPage());
  await cont.goto();

  await expect(cont.page).toHaveURL(SPRE_LOGIN);
});

test('după deconectare, sesiunea construită nu mai e validă', async ({
  context,
  baseURL,
}) => {
  const token = tokenNou();
  await puneSesiunea(context, gazdaDin(baseURL), token, token);

  const cont = new AccountPage(await context.newPage());
  await cont.goto();
  await expect(cont.email).toHaveText(CONT_DEMO.email);

  await cont.logout();
  await expect(cont.page).toHaveURL(/login\.html$/);

  // Cheia revine prin addInitScript, dar cookie-ul a fost șters
  await cont.goto();
  await expect(cont.page).toHaveURL(SPRE_LOGIN);

  const cookies = await context.cookies();
  expect(cookies.map((c) => c.name)).not.toContain('tt_session');
});

test('o sesiune expirată trimite la pagina de login', async ({
  context,
  baseURL,
}) => {
  const token = tokenNou();
  const acum = Date.now();
  const expirata = {
    email: CONT_DEMO.email,
    token,
    createdAt: acum - 9 * 60 * 60 * 1000,
    expiresAt: acum - 60 * 60 * 1000,
  };

  await context.addCookies([
    {
      name: 'tt_session',
      value: token,
      domain: gazdaDin(baseURL),
      path: '/',
    },
  ]);
  await context.addInitScript((valoare) => {
    window.localStorage.setItem('tt-session', valoare);
  }, JSON.stringify(expirata));

  const cont = new AccountPage(await context.newPage());
  await cont.goto();

  await expect(cont.page).toHaveURL(SPRE_LOGIN);
});
