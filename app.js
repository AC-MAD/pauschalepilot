(function () {
  'use strict';
  var L = window.PPLogic, KEY = 'pauschalepilot.v1';
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2800); }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function blank() { return { settings: { name: '', ulCap: L.DEFAULTS.ulCap, ehCap: L.DEFAULTS.ehCap }, entries: [] }; }
  var state = (function () { try { return L.parseBackup(localStorage.getItem(KEY)); } catch (e) { return blank(); } })();
  var year = new Date().getFullYear();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Speichern nicht möglich.'); } }
  try { var p = JSON.parse(localStorage.getItem('pauschalepilot.plan')); if (p && p.name) $('#plan-pill').textContent = 'Demo-Plan: ' + p.name; } catch (e) {}

  var MSG = {
    ok: function (s) { return 'Alles im grünen Bereich: noch ' + L.formatEuro(s.remaining) + ' frei.'; },
    warn80: function (s) { return 'Achtung: ' + String(s.pct).replace('.', ',') + ' % des Freibetrags erreicht. Noch ' + L.formatEuro(s.remaining) + ' frei.'; },
    warn95: function (s) { return 'Fast ausgeschöpft: nur noch ' + L.formatEuro(s.remaining) + ' frei. Sprich ggf. mit deinem Verein über die weitere Abrechnung.'; },
    reached: function () { return 'Freibetrag genau ausgeschöpft. Jede weitere Einnahme liegt über dem Freibetrag.'; },
    over: function (s) { return 'Freibetrag um ' + L.formatEuro(s.excess) + ' überschritten. Der übersteigende Betrag ist grundsätzlich steuerpflichtig und ggf. sozialversicherungsrelevant – keine Steuerberatung, bitte im Einzelfall prüfen lassen.'; }
  };
  function setBar(el, info) {
    el.className = 'bar' + (el.classList.contains('small') ? ' small' : '') + ' ' + info.level;
    var w = Math.min(100, info.pct); el.querySelector('span').style.width = w + '%';
    el.setAttribute('aria-valuenow', Math.round(w)); el.setAttribute('aria-valuetext', String(info.pct).replace('.', ',') + ' % – ' + L.formatEuro(info.total) + ' von ' + L.formatEuro(info.cap));
  }

  function render() {
    var ys = L.years(state); if (ys.indexOf(year) === -1) ys.push(year);
    $('#year').innerHTML = ys.sort(function (a, b) { return b - a; }).map(function (y) { return '<option' + (y === year ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '<option value="' + (Math.max.apply(null, ys) + 1) + '">' + (Math.max.apply(null, ys) + 1) + ' (neu)</option>';
    var s = L.summary(state, year), f = L.forecast(state, year);
    $('#status-year').textContent = year;
    setBar($('#ul-bar'), s.ul); setBar($('#eh-bar'), s.eh);
    $('#k-ul').textContent = L.formatEuro(s.ul.total); $('#k-rest').textContent = L.formatEuro(s.ul.remaining);
    $('#k-pct').textContent = String(s.ul.pct).replace('.', ',') + ' %'; $('#k-total').textContent = L.formatEuro(s.total);
    $('#ul-alert').innerHTML = '<div class="alert ' + s.ul.level + '">' + esc(MSG[s.ul.level](s.ul)) + '</div>';
    $('#eh-text').textContent = L.formatEuro(s.eh.total) + ' von ' + L.formatEuro(s.eh.cap);
    $('#eh-alert').innerHTML = s.eh.level === 'ok' ? '' : '<div class="alert ' + s.eh.level + '">Ehrenamt: ' + esc(MSG[s.eh.level](s.eh)) + '</div>';
    var ft;
    if (!s.ul.total) ft = 'Noch keine Übungsleiter-Einnahmen in ' + year + '.';
    else if (f.final) ft = 'Jahr abgeschlossen: ' + L.formatEuro(f.projected) + ' Übungsleiter-Einnahmen (Ø ' + L.formatEuro(f.avg) + ' pro Monat).' + (f.crossMonth ? ' Der Freibetrag wurde im ' + f.crossMonthName + ' überschritten bzw. erreicht.' : '');
    else ft = 'Ø ' + L.formatEuro(f.avg) + ' pro Monat (über ' + f.months + ' Monat' + (f.months > 1 ? 'e' : '') + ') → hochgerechnet ' + L.formatEuro(f.projected) + ' bis Jahresende. ' +
      (f.crossMonth ? (s.ul.total >= s.ul.cap ? 'Freibetrag im ' + f.crossMonthName + ' erreicht.' : 'Bei diesem Tempo erreichst du den Freibetrag voraussichtlich im ' + f.crossMonthName + '.') : 'Bei diesem Tempo bleibst du unter dem Freibetrag.');
    $('#forecast').textContent = ft;

    var pp = L.perPayer(state, year);
    $('#payer-table').innerHTML = pp.length ? '<table><thead><tr><th scope="col">Zahler</th><th scope="col" class="num">Übungsl.</th><th scope="col" class="num">Ehrenamt</th><th scope="col" class="num">Sonst.</th><th scope="col" class="num">Summe</th></tr></thead><tbody>' +
      pp.map(function (p) { return '<tr><td>' + esc(p.payer) + ' <span class="muted">(' + p.count + ')</span></td><td class="num">' + L.formatEuro(p.uebungsleiter) + '</td><td class="num">' + L.formatEuro(p.ehrenamt) + '</td><td class="num">' + L.formatEuro(p.sonstige) + '</td><td class="num"><strong>' + L.formatEuro(p.total) + '</strong></td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">Noch keine Einträge in ' + year + '.</p>';

    var mm = L.monthly(state, year);
    $('#month-table').innerHTML = '<table><thead><tr><th scope="col">Monat</th><th scope="col" class="num">Übungsleiter</th><th scope="col" class="num">Ehrenamt</th><th scope="col" class="num">Sonstige</th><th scope="col" class="num">Kumuliert ÜL</th></tr></thead><tbody>' +
      mm.map(function (m) { var empty = !m.total; return '<tr' + (empty ? ' class="muted"' : '') + '><td>' + m.name + '</td><td class="num">' + L.formatEuro(m.uebungsleiter) + '</td><td class="num">' + L.formatEuro(m.ehrenamt) + '</td><td class="num">' + L.formatEuro(m.sonstige) + '</td><td class="num">' + L.formatEuro(m.cumUL) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><th scope="row">Summe</th><td class="num"><strong>' + L.formatEuro(s.ul.total) + '</strong></td><td class="num"><strong>' + L.formatEuro(s.eh.total) + '</strong></td><td class="num"><strong>' + L.formatEuro(s.other) + '</strong></td><td></td></tr></tfoot></table>';

    var es = state.entries.filter(function (e) { return e.date.slice(0, 4) === String(year); }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    $('#entry-table').innerHTML = es.length ? '<table><thead><tr><th scope="col">Datum</th><th scope="col">Zahler</th><th scope="col">Kategorie</th><th scope="col">Notiz</th><th scope="col" class="num">Betrag</th><th scope="col" class="no-print"><span class="sr-only">Aktionen</span></th></tr></thead><tbody>' +
      es.map(function (e) { return '<tr><td>' + new Date(e.date + 'T00:00').toLocaleDateString('de-DE') + '</td><td>' + esc(e.payer) + '</td><td>' + L.CATS[e.category] + '</td><td class="muted">' + esc(e.note || '') + '</td><td class="num">' + L.formatEuro(e.amount) + '</td><td class="no-print" style="white-space:nowrap"><button class="btn small secondary" type="button" data-edit="' + e.id + '">Bearbeiten</button> <button class="btn small danger" type="button" data-del="' + e.id + '" aria-label="Eintrag ' + esc(e.payer) + ' vom ' + e.date + ' löschen">×</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">Keine Einträge in ' + year + '.</p>';

    var payers = {}; state.entries.forEach(function (e) { payers[e.payer.trim()] = 1; });
    $('#payers').innerHTML = Object.keys(payers).sort().map(function (p) { return '<option value="' + esc(p) + '">'; }).join('');
    $('#set-name').value = state.settings.name || '';
    $('#set-ul').value = (state.settings.ulCap / 100).toFixed(2).replace('.', ',');
    $('#set-eh').value = (state.settings.ehCap / 100).toFixed(2).replace('.', ',');
    $('#print-title').textContent = 'Jahresübersicht Übungsleiter-/Ehrenamtseinnahmen ' + year;
    $('#print-sub').textContent = (state.settings.name || '[Name]') + ' · Stand ' + new Date().toLocaleDateString('de-DE');
  }

  $('#year').addEventListener('change', function () { year = +this.value; render(); });

  /* Erfassen / Bearbeiten */
  function calc() { var h = parseFloat(String($('#e-hours').value).replace(',', '.')), r = L.parseEuro($('#e-rate').value); if (h > 0 && r > 0) $('#e-amount').value = (Math.round(h * r) / 100).toFixed(2).replace('.', ','); }
  $('#e-hours').addEventListener('input', calc); $('#e-rate').addEventListener('input', calc);
  function resetForm() { $('#e-id').value = ''; ['#e-amount', '#e-hours', '#e-rate', '#e-note'].forEach(function (s) { $(s).value = ''; }); $('#e-date').value = String(year) === today().slice(0, 4) ? today() : year + '-01-01'; $('#e-submit').textContent = 'Speichern'; $('#e-cancel').hidden = true; $('#e-error').textContent = ''; }
  $('#e-cancel').addEventListener('click', resetForm);
  $('#entry-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var e = { id: $('#e-id').value || uid(), date: $('#e-date').value, payer: $('#e-payer').value.trim(), amount: L.parseEuro($('#e-amount').value), category: $('#e-cat').value, note: $('#e-note').value.trim() };
    var err = L.validateEntry(e); $('#e-error').textContent = err || ''; if (err) return;
    var i = state.entries.findIndex(function (x) { return x.id === e.id; });
    if (i >= 0) state.entries[i] = e; else state.entries.push(e);
    save(); year = +e.date.slice(0, 4); toast(i >= 0 ? 'Eintrag aktualisiert.' : 'Einnahme gespeichert.'); resetForm(); render(); $('#e-amount').focus();
  });
  $('#entry-table').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var e = state.entries.find(function (x) { return x.id === (b.dataset.edit || b.dataset.del); }); if (!e) return;
    if (b.dataset.del) { if (!confirm('Eintrag löschen?')) return; state.entries = state.entries.filter(function (x) { return x !== e; }); save(); render(); return; }
    $('#e-id').value = e.id; $('#e-date').value = e.date; $('#e-payer').value = e.payer; $('#e-amount').value = (e.amount / 100).toFixed(2).replace('.', ','); $('#e-cat').value = e.category; $('#e-note').value = e.note || '';
    $('#e-hours').value = ''; $('#e-rate').value = ''; $('#e-submit').textContent = 'Änderung speichern'; $('#e-cancel').hidden = false;
    $('#entry-form').scrollIntoView({ behavior: 'smooth' }); $('#e-date').focus();
  });

  /* Einstellungen */
  $('#settings-form').addEventListener('submit', function (ev) {
    ev.preventDefault(); var ul = L.parseEuro($('#set-ul').value), eh = L.parseEuro($('#set-eh').value);
    if (isNaN(ul) || isNaN(eh)) { toast('Bitte gültige Freibeträge angeben.'); return; }
    state.settings = { name: $('#set-name').value.trim(), ulCap: ul, ehCap: eh }; save(); render(); toast('Einstellungen gespeichert.');
  });

  /* Export / Import */
  $('#btn-csv').addEventListener('click', function () { download('pauschalepilot-' + year + '.csv', '\ufeff' + L.toCSV(state, year), 'text/csv;charset=utf-8'); });
  $('#btn-print').addEventListener('click', function () { window.print(); });
  $('#btn-json').addEventListener('click', function () { download('pauschalepilot-backup.json', JSON.stringify(state, null, 2), 'application/json'); });
  $('#import-json').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { state = L.parseBackup(r.result); save(); render(); toast('Backup geladen (' + state.entries.length + ' Einträge).'); } catch (e) { toast('Import fehlgeschlagen: ' + e.message); } };
    r.readAsText(f); this.value = '';
  });
  $('#btn-clear').addEventListener('click', function () { if (!confirm('Wirklich ALLE Einträge und Einstellungen löschen?')) return; state = blank(); save(); resetForm(); render(); toast('Alle Daten gelöscht.'); });
  $('#btn-demo').addEventListener('click', function () {
    if (state.entries.length && !confirm('Vorhandene Daten durch fiktive Beispieldaten ersetzen?')) return;
    var y = year, n = new Date(), last = y === n.getFullYear() ? n.getMonth() + 1 : 12, entries = [];
    for (var m = 1; m <= last; m++) {
      var mm = String(m).padStart(2, '0');
      entries.push({ id: uid(), date: y + '-' + mm + '-05', payer: 'Schwimmverein Beispielstadt (fiktiv)', amount: 18000, category: 'uebungsleiter', note: '12 h × 15 €' });
      if (m % 2 === 0) entries.push({ id: uid(), date: y + '-' + mm + '-12', payer: 'Turnverein Musterdorf (fiktiv)', amount: 12000, category: 'uebungsleiter', note: '8 h × 15 €' });
      if (m % 4 === 0) entries.push({ id: uid(), date: y + '-' + mm + '-20', payer: 'Förderverein Beispiel (fiktiv)', amount: 6000, category: 'ehrenamt', note: 'Kassenprüfung' });
    }
    state = { settings: { name: 'Max Beispiel (fiktiv)', ulCap: state.settings.ulCap, ehCap: state.settings.ehCap }, entries: entries };
    save(); resetForm(); render(); toast('Fiktive Beispieldaten geladen.');
  });

  resetForm(); render();
})();
