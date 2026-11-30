# Adventskalender – Freigabeprozess

Diese Regeln gelten für die Kalenderpfade, nicht als Auftrag zur Änderung der übrigen Unternehmenswebsite.

- Produktiv für Emily: `public/weihnachten26/`, URL `/weihnachten26/`.
- Getrennte Testversion: `public/weihnachten26-test/`, URL `/weihnachten26-test/`.
- Künftige Kalenderänderungen zunächst ausschließlich in der Testversion veröffentlichen und testen. Erst nach ausdrücklicher Freigabe von Henrik die geprüften Änderungen nach `/weihnachten26/` übernehmen. Keine automatische Übernahme beim Veröffentlichen der Testversion.
- Produktiv bleibt ohne Passwort erreichbar. Die Freigabe erfolgt pro Türchen ab dem jeweiligen Dezembertag 2026 um 00:00 Uhr Europe/Berlin; freigegebene Türchen bleiben später verfügbar. Keine automatische Öffnung.
- Test: Die bestehende Testadresse öffnet ohne Passwort, ohne Anmeldung und ohne speziellen Link direkt alle 24 Türchen, auch bei einem Erstbesuch. Musik von derselben Website direkt im Türchen abspielen und beim Schließen stoppen. Für persönlich reservierte Originalaufnahmen ohne Audiodatei keinen externen Player anbieten. Niemals diese Freischaltung in die Produktivversion übernehmen.
- Öffnungszustände trennen: produktiv `emi-2026-opened`, Test `emi-2026-test-opened`. Bestehende Produktivzustände niemals löschen oder umbenennen.
- Manifest, Start-URL, Icons und App-Geltungsbereich immer auf den jeweiligen Kalenderpfad begrenzen; Test-App klar als Test kennzeichnen.
- Beide Kalender nicht in öffentliche Menüs oder Sitemaps aufnehmen. Indexierungssperren erhalten. Bestehende Produktiv-Veröffentlichungsfrist unverändert lassen.
- Vor Veröffentlichung `node scripts/test-advent-calendars.mjs` und Projektbuild ausführen. Nach Veröffentlichung HTTP-Auslieferung, Indexierungssperre und unveränderte Produktivdateien prüfen.
