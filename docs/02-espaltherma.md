# 2. Werte auslesen mit ESPAltherma

Ziel: Die Rotex meldet ihre Temperaturen, die Betriebsart und Fehlercodes an Home Assistant. ESPAltherma liest dabei nur mit.

## Firmware aufspielen

1. ESP32 per USB an den PC anschließen, **noch nicht** an die Rotex.
2. In Chrome oder Edge den Web-Installer öffnen: <https://espaltherma.pages.dev/>
3. Board wählen, installieren und WLAN eintragen.

## Anschließen

1. Wärmepumpe an der Sicherung ausschalten und gegen Einschalten sichern.
2. Abdeckhaube und Frontblende abnehmen. Die Platinen sitzen oben hinter der Blende:

   ![Geöffnetes Gerät mit abgenommener Blende](../images/foto-geoeffnet.jpg)

3. Auf der Hauptplatine **A1P** den blauen 8-poligen Stecker **X10A** suchen.

![Stecker X10A auf der Hauptplatine](../images/foto-x10a.jpg)

Zähle die Pins von der **Dreieck-Markierung** aus: Dort ist Pin 1. Am anderen Ende steht die „8“.

![Verdrahtung X10A, Pegelwandler, ESP32](../images/schaltbild-x10a.svg)

| X10A | Pegelwandler | ESP32 |
|---|---|---|
| Pin 1 (+5 V) | HV | nicht verbinden |
| Pin 3 (RX) | HV1 ↔ LV1 | GPIO 16 |
| Pin 4 (TX) | HV2 ↔ LV2 | GPIO 17 |
| Pin 8 (GND) | GND | GND |
| – | LV | 3V3 |

- Der ESP32 bekommt ein **eigenes USB-Netzteil**. Die 5 V der Rotex versorgen nur die HV-Seite des Pegelwandlers.
- GND muss trotzdem verbunden sein.
- Lass die Brücke bei SS1 und die Schalter SS2 unverändert.

## Einrichten

1. Rotex einschalten und die Weboberfläche des ESP öffnen: `http://espaltherma.local`
2. Modell bestätigen. Bei der Gen1 ist das **PROTOCOL_S_ROTEX**.
3. Verbindung prüfen. Bei mir: **RX = 17, TX = 16**. Kommen nur Timeouts, tausche die beiden Werte in der Oberfläche.
4. MQTT-Broker von Home Assistant eintragen und testen.
5. Die Experimental-Funktionen zum Schreiben von Sollwerten bleiben **aus**.
6. Admin-Passwort setzen.

Danach erscheint das Gerät von selbst in Home Assistant.

## Diese Entitäten brauchst du

| Entität | Bedeutung |
|---|---|
| `sensor.espaltherma_outlet_water_temp` | Vorlauf nach dem Wärmetauscher |
| `sensor.espaltherma_leaving_water_temp_after_buh_r2t` | Vorlauf nach dem Reserveheizer |
| `sensor.espaltherma_inlet_water_temp` | Rücklauf |
| `sensor.espaltherma_dhw_tank_temp` | Warmwasserspeicher |
| `sensor.espaltherma_lw_setpoint_main` | Vorlauf-Sollwert |
| `sensor.espaltherma_refrig_temp_liquid_side` | Kältemittel |
| `sensor.espaltherma_error_code` | Fehlercode, `0` = in Ordnung |
| `binary_sensor.espaltherma_circulation_pump` | Umwälzpumpe |
| `binary_sensor.espaltherma_priority_to_domestic_water` | 3-Wege-Ventil steht auf Warmwasser |

Heißen sie bei dir anders, benenne sie in Home Assistant so um. Dann passen alle weiteren Dateien.

**Das gibt die Gen1 nicht her:** Außentemperatur, Verdichterdrehzahl und Durchfluss. Dafür sind der eigene Außenfühler, der Stromzähler und Schritt 5 da.

## Datenbank schonen

ESPAltherma meldet alle 30 Sekunden. Einige Werte braucht niemand im Verlauf. In die `configuration.yaml`:

```yaml
recorder:
  exclude:
    entities:
      - sensor.espaltherma_althermasensors
      - sensor.espaltherma_uptime
      - sensor.espaltherma_freemem
      - sensor.espaltherma_wifirssi
```

Weiter: [3. Home Assistant einrichten](03-home-assistant.md)
