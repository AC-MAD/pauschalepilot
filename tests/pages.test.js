/* Seiten-Checks: noindex, keine erfundenen Claims, Preise als geplant, Rechtsseiten (Entwurf). */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('✓ ' + name); }
function assert(c, m) { if (!c) { console.error('✗ ' + m); process.exit(1); } }
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('alle Seiten haben noindex', () => pages.forEach(f => assert(/<meta name="robots" content="noindex, nofollow">/.test(read(f)), f + ' ohne noindex')));
test('Impressum und Datenschutz existieren als ENTWURF', () => ['impressum.html', 'datenschutz.html'].forEach(f => { assert(pages.includes(f), f + ' fehlt'); assert(read(f).includes('ENTWURF'), f + ' nicht als ENTWURF markiert'); }));
test('alle Seiten verlinken Impressum und Datenschutz', () => pages.forEach(f => { const t = read(f); assert(t.includes('href="impressum.html"') && t.includes('href="datenschutz.html"'), f + ' ohne Rechtslinks'); }));
test('keine Popularitäts-/Erfolgs-Claims', () => pages.forEach(f => assert(!/Beliebt|Bestseller|zufriedene|Kund(en|innen) vertrauen|monatlich kündbar|für immer/i.test(read(f)), f + ' enthält Claim')));
test('Preise als geplant / nicht buchbar gekennzeichnet', () => ['index.html', 'checkout.html'].forEach(f => { const t = read(f); assert(t.includes('2,99') && /nicht buchbar/.test(t), f + ' Preis nicht gekennzeichnet'); }));
test('keine Steuerberatungs-Formulierungen', () => [...pages, 'app.js', 'README.md'].forEach(f => assert(!/für die Steuererklärung|grundsätzlich steuerpflichtig|Steuerersparnis|Steuer sparen|§ 2 StBerG\)/i.test(read(f)), f + ' enthält Steuerberatungs-Wording')));
test('Disclaimer (StBerG) auf Landing und App', () => ['index.html', 'app.html'].forEach(f => assert(read(f).includes('keine Hilfe in Steuersachen (§§ 2, 3 StBerG)'), f + ' ohne Disclaimer')));
console.log('\n' + passed + ' Tests bestanden.');
