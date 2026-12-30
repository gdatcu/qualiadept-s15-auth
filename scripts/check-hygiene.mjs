// Igienă S15: sesiuni salvate – verificare statică
// Folosire: node scripts/check-hygiene.mjs [fișiere...]
// Node 22+, fără dependențe: doar node:fs și node:path.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Din bucăți, ca scriptul să nu conțină parola demo întreagă
const PAROLA_DEMO = ['Playwright', '2026!'].join('');
const PAROLA_PERMISA = ['tests/auth/cont-demo.ts', 'tests/tema/'];

const RADACINA = [
  'global-setup.ts',
  'global-teardown.ts',
  'playwright.config.ts',
  'playwright.global.config.ts',
];
const EXTENSII = ['.ts', '.json'];

const parolaPermisa = (_linie, fisier) =>
  PAROLA_PERMISA.some((cale) => fisier.startsWith(cale));
// fs.rmSync(..., { force: true }) șterge un fișier, nu forțează un click
const stergeFisier = (linie) => linie.includes('rmSync(');

// cauta: textul căutat; arata: ce afișăm; permis: excepția
const PESTE_TOT = [
  { cauta: 'waitForTimeout', motiv: 'pauză fixă' },
  { cauta: 'force: true', motiv: 'acțiune forțată',
    permis: stergeFisier },
  { cauta: 'page.pause', motiv: 'pauză de depanare uitată' },
  { cauta: 'test.only', motiv: 'rulează un singur test' },
  { cauta: PAROLA_DEMO, arata: 'parola demo',
    motiv: 'scrisă literal, folosește CONT_DEMO',
    permis: parolaPermisa },
];
const SUITA_A = [
  { cauta: '.login(', motiv: 'login în test: suita pornește logată' },
  { cauta: 'TrackerLoginPage',
    motiv: 'Suita A nu trece prin pagina de login' },
  { cauta: "from '@playwright/test'",
    motiv: 'importă test și expect din ../fixtures/auth' },
];
const CLASA = [
  { cauta: 'expect(', motiv: 'asertare în clasa de pagină' },
  { cauta: 'test(', motiv: 'test definit în clasa de pagină' },
];

const normalizeaza = (cale) =>
  cale.replaceAll('\\', '/').replace(/^\.\//, '');
const esteSuitaA = (f) =>
  f.startsWith('tests/task-tracker/') && f.endsWith('.spec.ts');
const esteClasa = (f) => f.startsWith('tests/pages/');
const esteSetup = (f) =>
  /^tests\/(auth|saucedemo)\/.*\.setup\.ts$/.test(f);

function listeaza(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((intrare) => {
    const cale = join(dir, intrare.name);
    return intrare.isDirectory() ? listeaza(cale) : [cale];
  });
}

function implicite() {
  const dinTeste = listeaza('tests')
    .filter((f) => EXTENSII.some((e) => f.endsWith(e)));
  const dinRadacina = RADACINA.filter((f) => existsSync(f));
  return [...dinTeste, ...dinRadacina].map(normalizeaza);
}

function reguliPentru(fisier) {
  return [
    ...PESTE_TOT,
    ...(esteSuitaA(fisier) ? SUITA_A : []),
    ...(esteClasa(fisier) ? CLASA : []),
  ];
}

let probleme = 0;
function raporteaza(unde, ce, motiv) {
  probleme++;
  console.log(`✗ ${unde}`);
  console.log(`  ${ce} – ${motiv}`);
}

const argumente = process.argv.slice(2).map(normalizeaza);
const fisiere = argumente.length > 0 ? argumente : implicite();

for (const fisier of fisiere) {
  if (!existsSync(fisier)) {
    raporteaza(fisier, 'fișier', 'nu există');
    continue;
  }
  const text = readFileSync(fisier, 'utf8');
  text.split(/\r?\n/).forEach((linie, i) => {
    for (const regula of reguliPentru(fisier)) {
      if (!linie.includes(regula.cauta)) continue;
      if (regula.permis?.(linie, fisier)) continue;
      const ce = regula.arata ?? regula.cauta;
      raporteaza(`${fisier}:${i + 1}`, ce, regula.motiv);
    }
  });
  // Un setup care nu salvează starea lasă testele fără sesiune
  if (esteSetup(fisier) && !/storageState\(\{\s*path/.test(text)) {
    raporteaza(fisier, 'storageState({ path', 'setup-ul nu salvează');
  }
}

const gitignore = existsSync('.gitignore')
  ? readFileSync('.gitignore', 'utf8')
  : '';
if (!gitignore.includes('playwright/.auth')) {
  raporteaza('.gitignore', 'playwright/.auth', 'fișierele de stare '
    + 'ar ajunge în Git');
}

if (probleme > 0) {
  const text = probleme === 1 ? 'problemă găsită' : 'probleme găsite';
  console.log(`\n${probleme} ${text}.`);
  process.exit(1);
}
console.log(`✓ Igienă OK: ${fisiere.length} fișiere verificate.`);
