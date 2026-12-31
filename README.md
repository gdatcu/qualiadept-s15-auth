# QualiAdept QA Automation Bootcamp – Sesiunea 15: Global Setup & Authentication State

English version: https://github.com/gdatcu/qualiadept-s15-auth-en

Repository-ul Sesiunii 15 (Modulul 6 – Arhitectură Premium & Scalabilitate): testele **pornesc deja autentificate**.
Login-ul rulează o singură dată, în proiectul `setup` (`tests/auth/auth.setup.ts`), care salvează sesiunea cu
`storageState` în `playwright/.auth/user.json`. Proiectele de teste depind de el (`dependencies: ['setup']`) și
încarcă sesiunea salvată; proiectul `teardown` o șterge la final. Varianta clasică, cu `globalSetup`, are config separat.
Lanțul de fixture-uri: `tracker.ts` (S14) → `auth.ts` (loginPage, cont, vizitator) → `auth-worker.ts` (o sesiune per worker).

Aplicația testată: **Task Tracker v1.3** la <https://tasktracker.qualiadept.eu> (`login.html`, `cont.html`, cont demo afișat
pe pagina de login). Copia locală identică este în `task-tracker/` (`BASE_URL=http://localhost:3000`), plus `serve.json`:
oprește URL-urile scurtate ale `serve` (altfel `cont.html` ar deveni `/cont` și verificările de URL ar pica).

> 🔐 `playwright/.auth/` conține cookie-uri și tokenuri: este în `.gitignore` și nu se urcă niciodată în repository.

## Pornire rapidă

```bash
git clone https://github.com/gdatcu/qualiadept-s15-auth.git
cd qualiadept-s15-auth
npm install
npx playwright install
npm run check:hygiene
npm run typecheck
npm run test:tracker
```

Cerințe: Node.js 22, 24 sau 26, `@playwright/test` 1.66 și TypeScript 7.1 (din `package.json`).
Comenzile de rulare la îndemână: [CHEATSHEET.md](CHEATSHEET.md).

## Ce conține

| Folder / fișier | Conținut |
|---|---|
| `tests/pages/` | Clasele de pagină din S13, neschimbate, plus `TrackerLoginPage` și `AccountPage` (paginile noi din v1.3) |
| `tests/auth/` | `cont-demo.ts` (contul demo, din `TT_USER`/`TT_PASS` dacă există), `fisiere.ts` (căile fișierelor de stare), `auth.setup.ts`, `auth.teardown.ts` |
| `tests/fixtures/` | `tracker.ts` (din S14, neschimbat), `auth.ts` (loginPage, cont, vizitator), `auth-worker.ts` (workerStorageState) |
| `tests/s15/` | Exemplele și rezolvările din capitolele 1–3, 5 și 7 ale materialului |
| `tests/s15-global/` + `global-setup.ts`, `global-teardown.ts`, `playwright.global.config.ts` | Varianta clasică (cap. 4) |
| `tests/task-tracker/` | Suita A – Task Tracker cu sesiunea salvată, pe Chromium, Firefox și WebKit |
| `tests/saucedemo/` | Suita B – SauceDemo (magazin demo, `data-test`), cu propriul proiect setup |
| `tests/todomvc/` | Suita C – TodoMVC, pornită dintr-o stare salvată (`tests/data/todomvc-stare.json`) |
| `tests/tema/` | Starter-ul temei (Modulul 15 pe certify.qualiadept.eu) – **fără soluție** |
| `scripts/check-hygiene.mjs` | Igiena S15: fără parola demo în teste, fără login în suita autentificată, `playwright/.auth` ignorat |
| `task-tracker/` | Copia locală a aplicației (v1.3) |

## Proiecte și scripturi

| Comandă | Ce face |
|---|---|
| `npm test` | Proiectele implicite: `setup` → `task-tracker-*` și `s15-exemple` → `teardown`; `saucedemo-setup` → `saucedemo`; `todomvc` |
| `npm run test:tracker` | Doar Suita A (`task-tracker-*`), cu `setup` rulat automat înainte |
| `npm run test:exemple` | Exemplele din material (`s15-exemple`) |
| `npm run test:global` | `playwright.global.config.ts`: `globalSetup` → `global-chromium` → `globalTeardown` |
| `npm run test:todomvc` | Doar Suita C |
| `npm run test:saucedemo` | Doar Suita B (cu `saucedemo-setup`) |
| `npm run test:tema` | Starter-ul temei (proiectele `tema-setup` și `tema`, excluse din `npm test`) |
| `npm run check:hygiene` | Verificarea de igienă pe `tests/` |
| `npm run typecheck` | Verificarea tipurilor (`tsc --noEmit`; `tests/tema` este exclus, starter-ele sunt incomplete) |
| `npm run report` | Raportul HTML |

În UI mode (`npm run test:ui`) proiectul `setup` nu rulează implicit: activează-l din filtre, rulează `auth.setup.ts`
o dată, apoi dezactivează-l.

## Tema M15

Starter-ul este în `tests/tema/` (`auth.setup.ts` și `task-tracker-auth.spec.ts`), identic cu Workspace-ul platformei.
Pe platformă `process.env` nu este disponibil, deci contul demo se scrie direct în `auth.setup.ts`. Regulile se verifică
pe tot textul fișierelor, inclusiv pe comentarii: șterge TODO-urile înainte de Submit.

Site-urile publice (SauceDemo, TodoMVC) se pot schimba fără anunț; testele pe ele nu intră în CI-ul echipei.
