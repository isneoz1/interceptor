/* Une session capturee, en tests — SWIFT (by D4RK)
 *
 * Quatre formats de plus, par requete (« Copier ») comme pour un lot entier
 * (« Exporter ») : la session rejouee comme une suite de tests.
 *
 *   playwright  @playwright/test, le contexte `request` : chaque requete
 *               devient un test qui verifie le statut capture ;
 *   cypress     cy.request, meme verification ;
 *   hurl        le format texte de Hurl (hurl.dev) : requetes et assertions,
 *               lancees par `hurl --test` ;
 *   restclient  le fichier .http de REST Client (VS Code) et des IDE
 *               JetBrains, une requete par bloc « ### ».
 *
 * Les en-tetes de la capture sont repris ; Cookie et Authorization aussi,
 * comme pour les autres generateurs : un export qui sort de la machine
 * merite l export assaini.
 */
import { NL, target, usableHeaders, bodyText, jsQuote, headerMap } from './codegen-util.js';

const statutDe = rec => (Number.isFinite(Number(rec.statusCode)) && rec.statusCode > 0 ? Number(rec.statusCode) : null);
const nomTest = rec => String(rec.method || 'GET').toUpperCase() + ' ' + target(rec);
const indenter = (texte, marge) => texte.split(NL).map(l => (l ? marge + l : l)).join(NL);

/* ------------------------------- Playwright -------------------------------- */
function testPlaywright(rec) {
  const methode = String(rec.method || 'GET').toLowerCase();
  const options = {};
  const h = headerMap(rec);
  if (Object.keys(h).length) options.headers = h;
  const corps = bodyText(rec);
  if (corps && !['get', 'head'].includes(methode)) options.data = corps;
  const appel = ['get', 'post', 'put', 'patch', 'delete', 'head'].includes(methode)
    ? 'request.' + methode + '(' + jsQuote(target(rec)) + (Object.keys(options).length ? ', ' + JSON.stringify(options, null, 2).split(NL).join(NL + '  ') : '') + ')'
    : 'request.fetch(' + jsQuote(target(rec)) + ', ' + JSON.stringify({ method: methode.toUpperCase(), ...options }, null, 2).split(NL).join(NL + '  ') + ')';
  const lignes = ['test(' + jsQuote(nomTest(rec)) + ', async ({ request }) => {', '  const response = await ' + appel + ';'];
  const statut = statutDe(rec);
  lignes.push(statut ? '  expect(response.status()).toBe(' + statut + ');' : '  expect(response.ok()).toBeTruthy();', '});');
  return lignes.join(NL);
}
export const toPlaywright = rec => ["import { test, expect } from '@playwright/test';", '', testPlaywright(rec)].join(NL);
export const lotPlaywright = (records, titre) => ["import { test, expect } from '@playwright/test';", '', '// ' + titre, '',
  'test.describe(' + jsQuote(titre) + ', () => {', ...records.map(r => indenter(testPlaywright(r), '  ') + NL), '});', ''].join(NL);

/* --------------------------------- Cypress --------------------------------- */
function testCypress(rec) {
  const options = { method: String(rec.method || 'GET').toUpperCase(), url: target(rec), failOnStatusCode: false };
  const h = headerMap(rec);
  if (Object.keys(h).length) options.headers = h;
  const corps = bodyText(rec);
  if (corps && !['GET', 'HEAD'].includes(options.method)) options.body = corps;
  const statut = statutDe(rec);
  return ['it(' + jsQuote(nomTest(rec)) + ', () => {',
    '  cy.request(' + JSON.stringify(options, null, 2).split(NL).join(NL + '  ') + ')' + (statut ? ".its('status').should('eq', " + statut + ');' : ';'), '});'].join(NL);
}
export const toCypress = rec => testCypress(rec);
export const lotCypress = (records, titre) => ['// ' + titre, '', 'describe(' + jsQuote(titre) + ', () => {', ...records.map(r => indenter(testCypress(r), '  ') + NL), '});', ''].join(NL);

/* ---------------------------------- Hurl ----------------------------------- */
export function toHurl(rec) {
  const lignes = [String(rec.method || 'GET').toUpperCase() + ' ' + target(rec)];
  for (const h of usableHeaders(rec)) lignes.push(h.name + ': ' + String(h.value == null ? '' : h.value));
  const corps = bodyText(rec);
  if (corps && !['GET', 'HEAD'].includes(String(rec.method || 'GET').toUpperCase())) {
    /* Un corps multiligne ou qui commence comme une section Hurl se met entre ``` . */
    lignes.push(/\n|^\[/.test(corps) || !/^[{[]/.test(corps.trim()) ? '```' + NL + corps + NL + '```' : corps);
  }
  const statut = statutDe(rec);
  if (statut) lignes.push('HTTP ' + statut);
  return lignes.join(NL);
}

/* ------------------------------- REST Client -------------------------------- */
export function toRestClient(rec) {
  const lignes = ['### ' + nomTest(rec), String(rec.method || 'GET').toUpperCase() + ' ' + target(rec)];
  for (const h of usableHeaders(rec)) lignes.push(h.name + ': ' + String(h.value == null ? '' : h.value));
  const corps = bodyText(rec);
  if (corps && !['GET', 'HEAD'].includes(String(rec.method || 'GET').toUpperCase())) lignes.push('', corps);
  return lignes.join(NL);
}

export const TESTS_GENERATEURS = { playwright: toPlaywright, cypress: toCypress, hurl: toHurl, restclient: toRestClient };
export const TESTS_MENU = [{ head: 'Tests' }, ['playwright', 'Playwright (test d API)'], ['cypress', 'Cypress (cy.request)'], ['hurl', 'Hurl'], ['restclient', 'REST Client (.http)']];
export const TESTS_FICHIERS = {
  playwright: ['spec.ts', 'text/plain', '//'], cypress: ['cy.js', 'text/javascript', '//'], hurl: ['hurl', 'text/plain', '#'], restclient: ['http', 'text/plain', '#']
};
/* Un lot n est pas une concatenation : un seul import, un seul bloc describe. */
export const TESTS_LOTS = { playwright: lotPlaywright, cypress: lotCypress };
