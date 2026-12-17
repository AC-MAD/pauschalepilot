// Ausführen: node tests/logic.test.js
const assert = require('assert');
const L = require('../logic.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };
const E = (date, payer, amount, category = 'uebungsleiter') => ({ id: date + payer, date, payer, amount, category, note: '' });
const st = (entries, settings = {}) => ({ settings: Object.assign({ ulCap: 330000, ehCap: 96000 }, settings), entries });

t('parseEuro / formatEuro', () => {
  assert.strictEqual(L.parseEuro('3.300,00'), 330000); assert.strictEqual(L.parseEuro('12,5'), 1250);
  assert.ok(isNaN(L.parseEuro('-5'))); assert.ok(isNaN(L.parseEuro('abc')));
  assert.strictEqual(L.formatEuro(330000), '3.300,00 €');
});
t('validateEntry', () => {
  assert.strictEqual(L.validateEntry(E('2027-01-15', 'DLRG', 10000)), null);
  assert.ok(L.validateEntry(E('2027-13-40', 'X', 100)));
  assert.ok(L.validateEntry(E('2027-01-15', ' ', 100)));
  assert.ok(L.validateEntry(E('2027-01-15', 'X', 0)));
  assert.ok(L.validateEntry(E('2027-01-15', 'X', 100, 'foo')));
});
t('Warnstufen 80/95/100/über', () => {
  assert.strictEqual(L.level(263999, 330000), 'ok');
  assert.strictEqual(L.level(264000, 330000), 'warn80');
  assert.strictEqual(L.level(313500, 330000), 'warn95');
  assert.strictEqual(L.level(330000, 330000), 'reached');
  assert.strictEqual(L.level(330001, 330000), 'over');
});
t('summary trennt Kategorien und Jahre', () => {
  const s = L.summary(st([E('2026-03-01', 'A', 200000), E('2026-05-01', 'B', 150000), E('2026-05-02', 'B', 50000, 'ehrenamt'), E('2026-06-01', 'C', 9999, 'sonstige'), E('2027-01-01', 'A', 70000)]), 2026);
  assert.strictEqual(s.ul.total, 350000); assert.strictEqual(s.ul.excess, 20000); assert.strictEqual(s.ul.remaining, 0); assert.strictEqual(s.ul.level, 'over');
  assert.strictEqual(s.eh.total, 50000); assert.strictEqual(s.eh.remaining, 46000);
  assert.strictEqual(s.other, 9999); assert.strictEqual(s.total, 409999); assert.strictEqual(s.count, 4);
  assert.strictEqual(s.ul.pct, 106.1);
});
t('eigener Freibetrag aus Einstellungen', () => {
  assert.strictEqual(L.summary(st([E('2026-01-01', 'A', 300000)], { ulCap: 300000 }), 2026).ul.level, 'reached');
});
t('monthly mit kumulierter Summe', () => {
  const m = L.monthly(st([E('2026-01-10', 'A', 10000), E('2026-01-20', 'B', 5000), E('2026-03-01', 'A', 20000)]), 2026);
  assert.strictEqual(m.length, 12); assert.strictEqual(m[0].uebungsleiter, 15000); assert.strictEqual(m[2].cumUL, 35000); assert.strictEqual(m[11].cumUL, 35000);
});
t('perPayer gruppiert case-insensitiv, sortiert absteigend', () => {
  const p = L.perPayer(st([E('2026-01-01', 'DLRG', 1000), E('2026-02-01', 'dlrg ', 2000), E('2026-02-01', 'SV', 5000, 'ehrenamt')]), 2026);
  assert.deepStrictEqual(p.map(x => [x.payer, x.total, x.count]), [['SV', 5000, 1], ['DLRG', 3000, 2]]);
});
t('forecast laufendes Jahr + Überschreitungsmonat', () => {
  // bis Ende April 4 × 400 € = 1.600 € → Ø 400 €/Monat → 4.800 € Jahresende, Grenze 3.300 im September (3300/400 = 8,25 → 9)
  const s = st(['01', '02', '03', '04'].map(m => E('2027-' + m + '-15', 'A', 40000)));
  const f = L.forecast(s, 2027, new Date('2027-04-20T12:00'));
  assert.strictEqual(f.months, 4); assert.strictEqual(f.avg, 40000); assert.strictEqual(f.projected, 480000);
  assert.strictEqual(f.projectedLevel, 'over'); assert.strictEqual(f.crossMonth, 9); assert.strictEqual(f.crossMonthName, 'September');
});
t('forecast unter Grenze → kein Überschreitungsmonat', () => {
  const f = L.forecast(st([E('2027-01-15', 'A', 20000)]), 2027, new Date('2027-01-31T12:00'));
  assert.strictEqual(f.projected, 240000); assert.strictEqual(f.crossMonth, null); assert.strictEqual(f.projectedLevel, 'ok'); // 2.400 € = 72,7 %
});
t('forecast vergangenes Jahr ist final; tatsächlicher Überschreitungsmonat', () => {
  const f = L.forecast(st([E('2026-02-01', 'A', 200000), E('2026-07-01', 'A', 200000)]), 2026, new Date('2027-01-05T12:00'));
  assert.strictEqual(f.final, true); assert.strictEqual(f.projected, 400000); assert.strictEqual(f.crossMonth, 7);
});
t('years enthält aktuelles Jahr', () => {
  assert.deepStrictEqual(L.years(st([E('2025-01-01', 'A', 1)]), new Date('2026-12-17')), [2026, 2025]);
});
t('CSV: Semikolon, Dezimalkomma, Escaping, Summen', () => {
  const csv = L.toCSV(st([E('2026-02-01', 'Verein; "Nord"', 12345), Object.assign(E('2026-01-01', 'B', 5000, 'ehrenamt'), { note: 'Zeile1\nZeile2' })]), 2026);
  const lines = csv.split('\r\n');
  assert.strictEqual(lines[0], 'Datum;Zahler/Verein;Kategorie;Betrag (EUR);Notiz');
  assert.ok(lines[1].startsWith('01.01.2026;B;Ehrenamt;50,00;"Zeile1'));
  assert.ok(csv.includes('01.02.2026;"Verein; ""Nord""";Übungsleiter;123,45;'));
  assert.ok(csv.includes('Summe Übungsleiter;;;123,45;Freibetrag 3300,00 / Rest 3176,55'));
});
t('parseBackup validiert', () => {
  const ok = L.parseBackup(JSON.stringify({ entries: [E('2026-01-01', 'A', 100)] }));
  assert.strictEqual(ok.settings.ulCap, 330000);
  assert.throws(() => L.parseBackup('nope'), /kein gültiges JSON/);
  assert.throws(() => L.parseBackup('{}'), /entries fehlt/);
  assert.throws(() => L.parseBackup(JSON.stringify({ entries: [E('2026-01-01', 'A', -1)] })), /Eintrag 1/);
});
console.log(`\n${n} Tests bestanden.`);
