# 9. Fehlersuche

| Problem | Das prüfen |
|---|---|
| ESPAltherma meldet nur Timeouts | RX und TX in der Oberfläche tauschen, GND verbunden, Pin 1 an der Dreieck-Markierung gezählt, Modell PROTOCOL_S_ROTEX, klassisches ESP32-Board |
| Viele Template-Warnungen im Protokoll | kommen aus der automatischen Einrichtung der Beta-Firmware. Firmware aktualisieren. |
| Karte zeigt „ESP offline“ | Entitätsnamen mit [Schritt 2](02-espaltherma.md) vergleichen |
| „Custom element doesn't exist“ | Ressource als JavaScript-Modul eingetragen? Browser mit Strg + F5 neu laden |
| COP fehlt | Die ersten 5 Minuten nach einem Start bleibt er leer. Danach Ersatzwerte für den Durchfluss prüfen |
| COP plötzlich viel zu hoch | Durchfluss mit dem Display vergleichen. Kalibrierung noch da? |
| **Fehler 7H** | Zu wenig Durchfluss oder gestörtes Signal: Stecker am Sensor und auf der Platine, Anlagendruck, Luft, Sensor verschmutzt. Zum Test den Trennverstärker am Sensor abklemmen |
| Warmwasser lädt trotz Sperre | C-00 = 0? Zusatzplatine richtig gesteckt? Aktor wirklich EIN? |
| Warmwasser lädt nach Neustart | Tasmota-Regel aus [Schritt 6](06-warmwasser.md#wenn-der-strom-ausfällt) |
| Zeitprogramm am Bedienteil verschoben | Nach jedem Stromausfall steht die Uhr der Rotex falsch |
| 9-04 springt zurück | Nur in den ersten 3 Minuten nach dem Einschalten änderbar |
| Wärmepumpe steht, obwohl Räume kalt sind | EVU-Kontakt gesperrt? Timer der Mindestpause ansehen |
| Thermostat-Aktor hängt | Homematic IP: Ein- und Ausschaltverzögerungen in der Direktverknüpfung zwischen Fußboden-Controller und Kesselaktor machten bei mir Ärger. Die Nachlaufzeit direkt am Controller funktioniert. |

## Alles zurückbauen

1. Automationen deaktivieren, Warmwasser-Aktor auf AUS, EVU-Aktor auf „frei“.
2. C-00 zurück auf 1.
3. Parameter nach deiner Liste aus [Schritt 1](01-voraussetzungen.md) zurückstellen.
4. Trennverstärker und ESP32 bei stromloser Anlage abziehen.

Die Rotex läuft dann wieder wie vorher, ganz ohne Home Assistant.
