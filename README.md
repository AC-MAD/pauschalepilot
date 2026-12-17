# PauschalePilot – Die 3.300 € Übungsleiterpauschale im Blick

PauschalePilot: Einnahmen als Übungsleiter:in aus allen Vereinen erfassen, den Freibetrag von 3.300 € (§ 3 Nr. 26 EStG) live verfolgen und die Jahresübersicht für die Steuererklärung als CSV oder PDF exportieren. Lokal im Browser, ohne Konto.

> **Hinweis:** Keine Steuer- oder Rechtsberatung.

**Live:** https://www.chouifi.com/pauschalepilot/ · **App:** [app.html](https://www.chouifi.com/pauschalepilot/app.html) · **Demo-Checkout:** [checkout.html](https://www.chouifi.com/pauschalepilot/checkout.html)

## Funktionen

- **Alle Vereine, eine Übersicht** – Ideal, wenn du gleichzeitig bei Schwimmverein, DLRG-Gruppe oder Sportclub tätig bist. Summen pro Zahler inklusive.
- **Live-Fortschrittsbalken** – Freibetrag, Rest und Prozent auf einen Blick – mit Warnungen bei 80 %, 95 %, 100 % und bei Überschreitung.
- **Prognose zum Jahresende** – Aus deinem Monatsdurchschnitt hochgerechnet: „Bei diesem Tempo erreichst du den Freibetrag im Oktober.“
- **Kategorien getrennt** – Übungsleiter (§ 3 Nr. 26), Ehrenamt (§ 3 Nr. 26a) und Sonstiges werden getrennt gegen den jeweiligen Freibetrag gerechnet.
- **Export für die Steuererklärung** – Jahresübersicht als CSV (Excel/LibreOffice) und druckfertig als PDF mit Monatsübersicht und Unterschriftszeile.
- **Lokal & ohne Konto** – Deine Daten bleiben auf deinem Gerät (localStorage). JSON-Backup zum Sichern und Umziehen.

## Preise

| Tarif | Preis | Enthalten |
|---|---|---|
| **Free** | 0 € für immer | Live-Freibetrag-Tracker · Monats- & Zahlerübersicht · CSV-Export · JSON-Backup |
| **Pro** | 2,99 € / Monat | Alles aus Free · Druck-/PDF-Jahresübersicht · Prognose & Warnstufen · Mehrjahres-Archiv · Vereinslogo im PDF (geplant) |

> Der Checkout (`checkout.html`) ist ein **klar gekennzeichneter Demo-Checkout**: Tarifauswahl + Demo-Erfolgsseite, **keine echte Zahlung, keine Karten- oder Personendatenfelder**. Der gewählte Demo-Tarif wird nur im localStorage gespeichert. In der Demo sind alle Funktionen freigeschaltet; mit „(geplant)“ markierte Punkte sind noch nicht umgesetzt.

## Nutzung

1. **Zahlung eintragen** – Datum, Verein, Betrag – optional Stunden × Satz.
2. **Freibetrag verfolgen** – Balken, Rest und Prognose aktualisieren sich sofort.
3. **Jahr abschließen** – CSV oder PDF exportieren und mit den Vereinsbescheinigungen abgleichen.

## Rechenlogik (Kurzfassung)

- **Kategorien:** Übungsleiter (gegen Freibetrag § 3 Nr. 26 EStG, Standard 3.300 €), Ehrenamt (§ 3 Nr. 26a EStG, Standard 960 €), Sonstige (wird nur angezeigt, nicht angerechnet). Beide Freibeträge sind in den Einstellungen änderbar.
- **Warnstufen:** < 80 % ok · ab 80 % Achtung · ab 95 % fast ausgeschöpft · 100 % erreicht · darüber: Überschreitung mit Betrag und Hinweis.
- **Prognose:** Ø Übungsleiter-Einnahmen pro Monat (laufendes Jahr: bis inkl. aktuellem Monat) × 12; Monat der voraussichtlichen Überschreitung = ⌈Freibetrag / Ø⌉. Abgeschlossene Jahre zeigen die tatsächlichen Werte.
- **Jahreszuordnung:** nach dem eingetragenen Datum (Zahlungseingang).

> **Keine Steuer- oder Rechtsberatung (§ 2 StBerG).** PauschalePilot ist eine Rechen- und Organisationshilfe für eigene Aufzeichnungen und berechnet keine Steuerschuld. Freibetragswerte bitte selbst prüfen.


## Screenshots

![app](docs/app.png)
![checkout](docs/checkout.png)
![landing](docs/landing.png)
![mobile](docs/mobile.png)

## Technik

- Vanilla HTML/CSS/JS, keine Abhängigkeiten, kein Build-Schritt, kein Backend
- Daten ausschließlich im `localStorage` des Browsers (JSON-Backup/Export möglich)
- Mobil-optimiert, Tastaturbedienung, sichtbarer Fokus, ARIA-Labels, Skip-Link
- Deutsche Oberfläche

| Datei | Zweck |
|---|---|
| `index.html` | Landingpage (Hero, Funktionen, Preise, FAQ) |
| `app.html`, `app.js` | Die App |
| `logic.js` | Reine Rechen-/Bewertungslogik (Browser + Node) |
| `checkout.html` | Demo-Checkout |
| `tests/logic.test.js` | Unit-Tests der Logik |

### Lokal starten & testen

```bash
python3 -m http.server 8000
```

```bash
node tests/logic.test.js
```

## Rechtliches

- Impressum: [PLATZHALTER]
- Alle Beispieldaten sind fiktiv. Es gibt keine echten Kund:innen, Bewertungen oder Ergebnisse.

## Lizenz

© 2026 AC-MAD. **Alle Rechte vorbehalten.** Siehe [LICENSE](LICENSE). Der Quellcode ist einsehbar, aber nicht zur Nutzung, Vervielfältigung oder Weiterverbreitung freigegeben.
