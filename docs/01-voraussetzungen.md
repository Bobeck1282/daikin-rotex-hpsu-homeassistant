# 1. Voraussetzungen

## Das brauchst du für die Schritte 2 bis 4

- Home Assistant mit MQTT-Broker (Mosquitto-App) und [HACS](https://hacs.xyz)
- **ESP32-DevKit**, die klassische Bauform. Mit einem ESP32-S3 Mini bekam ich nur Timeouts.
- **Pegelwandler** 5 V auf 3,3 V, z. B. mit BSS138, 4 Kanäle
- eigenes USB-Netzteil für den ESP32
- vier Kabel mit passenden Buchsen für den Stecker X10A (8-polig)
- **Stromzähler** für die Wärmepumpe, der Leistung (W) und Energie (kWh) liefert, z. B. Shelly Pro 3EM. Einbau durch eine Elektrofachkraft.
- Außenfühler im Schatten, der in Home Assistant ankommt

## Zusätzlich für die optionalen Schritte

| Schritt | Material |
|---|---|
| 5 Durchfluss | Trennverstärker Phoenix Contact MCR-C-UI/UI-DCI (2810913), Netzteil 24 V DC, ESP8266 (NodeMCU) mit eigenem 5-V-Netzteil, ADS1115, Widerstände 22 kΩ, 10 kΩ und 100 kΩ, Kondensator 100 nF |
| 6 Warmwasser | Zusatzplatine Daikin EKRP1HB(AA), bei Rotex als „Sol-Pac“ verkauft, und ein Schaltaktor für 230 V, z. B. Sonoff TH mit Tasmota |
| 7 Mindestpause | potentialfreier Schaltaktor |

## Zuerst: Ausgangswerte notieren

**Mach das, bevor du irgendetwas änderst.** Gehe alle Parameter am Bedienteil durch und schreibe sie auf oder fotografiere sie. Nur so kommst du sicher zurück.

1. Linkes Bedienteil: Taste **TEST** mindestens 5 Sekunden drücken.
2. Mit **TEMP ▲** die Gruppe wählen, mit **TEMP ▼** den Parameter.
3. Werte mit den Tasten **TIMER ▲/▼** ändern, mit der Speichertaste übernehmen. Zum Ablesen nichts drücken.
4. Mit **TEST** verlassen.

Am rechten Display (HPRA1) findest du unter „Messwerte“ die Temperaturen und den Durchfluss V. Fotografiere sie einmal im Heizbetrieb und einmal bei einer Warmwasserladung. Diese Werte brauchst du später.

> [!TIP]
> Führe ein Logbuch: Datum, was geändert wurde, alter Wert, neuer Wert. Ändere immer nur **eine** Sache und warte dann ein bis zwei Tage. Eine Fußbodenheizung reagiert langsam.

Weiter: [2. Werte auslesen](02-espaltherma.md)
