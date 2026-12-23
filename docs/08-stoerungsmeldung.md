# 8. Störungsmeldung aufs Handy

Bei mir fiel die Heizung an einem Dezemberabend aus. Gemerkt habe ich es erst am nächsten Morgen, nach elf Stunden. Seitdem kommt eine Nachricht.

1. Home-Assistant-App auf dem Handy einrichten.
2. `rotex_4_stoerung.yaml` in den Paketordner kopieren.
3. `mobile_app_MEIN_HANDY` durch deinen Dienst ersetzen. Du findest ihn unter *Entwicklerwerkzeuge → Aktionen*, wenn du nach `notify.mobile_app` suchst.
4. Konfiguration prüfen und neu starten.

Du bekommst eine Nachricht,

- wenn 30 Sekunden lang ein Fehlercode ansteht,
- wenn der Fehler wieder weg ist,
- wenn ESPAltherma 30 Minuten lang nichts liefert.

**Testen:** Unter *Entwicklerwerkzeuge → Zustände* `sensor.espaltherma_error_code` auf `7H` setzen und eine halbe Minute warten. ESPAltherma überschreibt den Wert unter Umständen vorher, dann versuche es noch einmal.

Diese Codes übersetzt die Nachricht: 7H Durchfluss, 80 Rücklauffühler, 81 Vorlauffühler, E3 Hochdruck, E4 Niederdruck, U4 Kommunikation, A1 Hauptplatine, HC Speicherfühler. Selbst erlebt habe ich nur 7H. Im Zweifel gilt die Anleitung deines Geräts.

Weiter: [9. Fehlersuche](09-fehlersuche.md)
