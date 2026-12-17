/* PauschalePilot – reine Rechenlogik (Browser + Node). Beträge in Cent. Keine Steuerberatung. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PPLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var CATS = { uebungsleiter: 'Übungsleiter', ehrenamt: 'Ehrenamt', sonstige: 'Sonstige' };
  var DEFAULTS = { ulCap: 330000, ehCap: 96000 };
  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

  function parseEuro(str) {
    var s = String(str == null ? '' : str).trim().replace(/\s|€/g, '');
    if (!s) return NaN;
    if (s.indexOf(',') !== -1) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 100);
  }
  function formatEuro(c) {
    var neg = c < 0, v = Math.abs(Math.round(c));
    return (neg ? '−' : '') + Math.floor(v / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + String(v % 100).padStart(2, '0') + ' €';
  }
  function plain(c) { return (c / 100).toFixed(2).replace('.', ','); }

  function validateEntry(e) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') || isNaN(new Date(e.date + 'T00:00').getTime())) return 'Bitte ein gültiges Datum angeben.';
    if (!e.payer || !String(e.payer).trim()) return 'Bitte Zahler / Verein angeben.';
    if (!Number.isInteger(e.amount) || e.amount <= 0) return 'Bitte einen Betrag größer 0 angeben.';
    if (e.amount > 10000000) return 'Der Betrag ist unplausibel hoch.';
    if (!CATS[e.category]) return 'Bitte eine Kategorie wählen.';
    return null;
  }

  function yearEntries(state, year) { return state.entries.filter(function (e) { return e.date.slice(0, 4) === String(year); }); }

  /** Warnstufe: ok < 80 % ≤ warn80 < 95 % ≤ warn95 < 100 % = reached < over */
  function level(total, cap) {
    if (!cap) return 'ok';
    if (total > cap) return 'over';
    if (total === cap) return 'reached';
    var p = total / cap;
    return p >= 0.95 ? 'warn95' : p >= 0.8 ? 'warn80' : 'ok';
  }
  function capInfo(total, cap) {
    return { total: total, cap: cap, remaining: Math.max(0, cap - total), excess: Math.max(0, total - cap),
      pct: cap ? Math.round(total / cap * 1000) / 10 : 0, level: level(total, cap) };
  }

  function summary(state, year) {
    var s = state.settings || {}, t = { uebungsleiter: 0, ehrenamt: 0, sonstige: 0 };
    yearEntries(state, year).forEach(function (e) { t[e.category] += e.amount; });
    return { year: +year, ul: capInfo(t.uebungsleiter, s.ulCap == null ? DEFAULTS.ulCap : s.ulCap),
      eh: capInfo(t.ehrenamt, s.ehCap == null ? DEFAULTS.ehCap : s.ehCap), other: t.sonstige,
      total: t.uebungsleiter + t.ehrenamt + t.sonstige, count: yearEntries(state, year).length };
  }

  function monthly(state, year) {
    var rows = MONTHS.map(function (m, i) { return { month: i + 1, name: m, uebungsleiter: 0, ehrenamt: 0, sonstige: 0, total: 0, cumUL: 0 }; });
    yearEntries(state, year).forEach(function (e) { var r = rows[+e.date.slice(5, 7) - 1]; r[e.category] += e.amount; r.total += e.amount; });
    var cum = 0; rows.forEach(function (r) { cum += r.uebungsleiter; r.cumUL = cum; });
    return rows;
  }

  function perPayer(state, year) {
    var map = {};
    yearEntries(state, year).forEach(function (e) {
      var k = e.payer.trim(), key = k.toLowerCase();
      var p = map[key] || (map[key] = { payer: k, uebungsleiter: 0, ehrenamt: 0, sonstige: 0, total: 0, count: 0 });
      p[e.category] += e.amount; p.total += e.amount; p.count++;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.total - a.total || a.payer.localeCompare(b.payer); });
  }

  /**
   * Prognose für die Übungsleiter-Einnahmen: Ø pro Monat → Hochrechnung Jahresende.
   * Vergangenes Jahr: 12 Monate; laufendes Jahr: Monate bis inkl. aktuellem Monat; künftiges Jahr: bis zum spätesten Eintrag.
   */
  function forecast(state, year, now) {
    now = now || new Date(); year = +year;
    var sum = summary(state, year), ul = sum.ul.total, cap = sum.ul.cap, months;
    if (year < now.getFullYear()) months = 12;
    else if (year === now.getFullYear()) months = now.getMonth() + 1;
    else months = Math.max(1, yearEntries(state, year).reduce(function (m, e) { return Math.max(m, +e.date.slice(5, 7)); }, 0));
    var avg = Math.round(ul / months), projected = year < now.getFullYear() ? ul : avg * 12;
    var crossMonth = null;
    if (cap && avg > 0) {
      if (ul >= cap) { var mm = monthly(state, year); for (var i = 0; i < 12; i++) if (mm[i].cumUL >= cap) { crossMonth = i + 1; break; } }
      else if (projected > cap) crossMonth = Math.min(12, Math.ceil(cap / avg));
    }
    return { months: months, avg: avg, projected: projected, projectedLevel: level(projected, cap), crossMonth: crossMonth,
      crossMonthName: crossMonth ? MONTHS[crossMonth - 1] : null, final: year < now.getFullYear() };
  }

  function years(state, now) {
    var set = {}; set[(now || new Date()).getFullYear()] = 1;
    state.entries.forEach(function (e) { set[e.date.slice(0, 4)] = 1; });
    return Object.keys(set).map(Number).sort(function (a, b) { return b - a; });
  }

  function cell(v) { var s = String(v == null ? '' : v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function toCSV(state, year) {
    var rows = [['Datum', 'Zahler/Verein', 'Kategorie', 'Betrag (EUR)', 'Notiz']];
    yearEntries(state, year).slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (e) {
      var d = e.date.split('-'); rows.push([d[2] + '.' + d[1] + '.' + d[0], e.payer, CATS[e.category], plain(e.amount), e.note || '']);
    });
    var s = summary(state, year);
    rows.push([]);
    rows.push(['Summe Übungsleiter', '', '', plain(s.ul.total), 'Freibetrag ' + plain(s.ul.cap) + ' / Rest ' + plain(s.ul.remaining) + (s.ul.excess ? ' / darüber ' + plain(s.ul.excess) : '')]);
    rows.push(['Summe Ehrenamt', '', '', plain(s.eh.total), 'Freibetrag ' + plain(s.eh.cap) + ' / Rest ' + plain(s.eh.remaining) + (s.eh.excess ? ' / darüber ' + plain(s.eh.excess) : '')]);
    rows.push(['Summe Sonstige', '', '', plain(s.other), '']);
    rows.push(['Gesamt', '', '', plain(s.total), 'Eigene Aufstellung – keine Steuerberatung, ohne Gewähr']);
    return rows.map(function (r) { return r.map(cell).join(';'); }).join('\r\n');
  }

  /** Backup-Import prüfen */
  function parseBackup(text) {
    var d; try { d = JSON.parse(text); } catch (e) { throw new Error('Die Datei ist kein gültiges JSON.'); }
    if (!d || !Array.isArray(d.entries)) throw new Error('Keine PauschalePilot-Sicherung (entries fehlt).');
    d.entries.forEach(function (e, i) { var err = validateEntry(e); if (err) throw new Error('Eintrag ' + (i + 1) + ': ' + err); });
    d.settings = Object.assign({ ulCap: DEFAULTS.ulCap, ehCap: DEFAULTS.ehCap, name: '' }, d.settings || {});
    return { settings: d.settings, entries: d.entries };
  }

  return { CATS: CATS, DEFAULTS: DEFAULTS, MONTHS: MONTHS, parseEuro: parseEuro, formatEuro: formatEuro, validateEntry: validateEntry,
    level: level, summary: summary, monthly: monthly, perPayer: perPayer, forecast: forecast, years: years, toCSV: toCSV, parseBackup: parseBackup };
});
