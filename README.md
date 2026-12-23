# Alte Rotex-Wärmepumpe smart machen: HPSU compact in Home Assistant

Meine Rotex HPSU compact 508 ist von 2012. Sie hat kein WLAN, keine App und taktete im Herbst 2026 rund 58-mal am Tag. Heute sehe ich alle wichtigen Werte in Home Assistant, das Warmwasser lädt dann, wenn es passt, und der Verdichter startet noch 8- bis 14-mal am Tag.

Hier steht Schritt für Schritt, wie das geht: vom Stecker auf der Platine bis zum fertigen Dashboard. Alle Dateien liegen dabei.

**Wichtig:** Das betrifft Anlagen **ohne CAN-Bus** (Gen1, Datenzugang über den Servicestecker X10A). Neuere Geräte mit CAN-Bus (Gen2, Bedienteil RoCon) liest man anders aus, siehe Tabelle unten.

![Dashboard-Karte im Heizbetrieb](images/kombi-karte.png)

*Die Bilder der Karten zeigen Beispielwerte.*

> [!WARNING]
> Im Gerät liegen 230 V und 400 V an. Vor dem Öffnen allpolig abschalten und gegen Wiedereinschalten sichern. Arbeiten an 230 V gehören in die Hand einer Elektrofachkraft. Du baust auf eigene Gefahr nach, Garantie und Gewährleistung können erlöschen.

## Passt das zu deiner Anlage?

| Merkmal | Diese Anleitung | Andere Geräte |
|---|---|---|
| Baujahr | bis etwa 2013 (Gen1) | ab etwa 2014 (Gen2) |
| Regelung | zwei Bedienteile: Daikin-Regler links, HPRA1 rechts | ein Bedienteil: RoCon |
| Datenzugang | Servicestecker **X10A** auf der Hauptplatine | CAN-Bus, dafür gibt es eigene Projekte (z. B. pyHPSU) |

![Die beiden Bedienteile der Gen1](images/foto-bedienteile.jpg)

Sieht dein Gerät so aus, bist du hier richtig. Gebaut und betrieben habe ich alles an **einer** Anlage: HPSU compact 508 mit Außengerät RRLQ008BBV3 und Fußbodenheizung. Bei anderen Größen und Baujahren können Klemmen und Parameter abweichen.

Die Karten und die Pakete 0 bis 4 lassen sich auch mit anderen Daikin-Altherma-Geräten nutzen, die ESPAltherma auslesen kann. Dann müssen nur die Entitätsnamen angepasst werden.

## Was du bauen kannst

Fang mit den Schritten 1 bis 4 an. Damit hast du schon das Dashboard, ohne an der Regelung etwas zu verändern. Der Rest ist optional.

| Schritt | Ergebnis | Eingriff | 230 V |
|---|---|---|---|
| [1. Voraussetzungen](docs/01-voraussetzungen.md) | Material und Ausgangswerte liegen bereit | keiner | nein |
| [2. Werte auslesen](docs/02-espaltherma.md) | Temperaturen, Betriebsart und Fehlercode in Home Assistant | Stecker im Gerät | nein* |
| [3. Home Assistant einrichten](docs/03-home-assistant.md) | Starts, Laufzeit, Wärme, COP, Kosten | keiner | Stromzähler |
| [4. Dashboard](docs/04-dashboard.md) | Anlagenschema und Tagesbilanz | keiner | nein |
| [5. Durchfluss messen](docs/05-durchfluss.md) | COP mit Messwert statt Schätzung | **Sensor der Regelung** | nein* |
| [6. Warmwasser steuern](docs/06-warmwasser.md) | Laden nach Zeit, PV-Überschuss oder Strompreis | Zusatzplatine | **ja** |
| [7. Takten beenden](docs/07-takten-und-heizkurve.md) | lange Läufe, wenige Starts | Einstellungen, optional EVU-Kontakt | nein* |
| [8. Störungsmeldung](docs/08-stoerungsmeldung.md) | Push aufs Handy bei Fehlern | keiner | nein |
| [9. Fehlersuche](docs/09-fehlersuche.md) | die Fallen, in die ich getappt bin | | |

\* Der Anschluss selbst führt Kleinspannung, im geöffneten Gerät liegt aber Netzspannung direkt daneben.

## So hängt alles zusammen

```mermaid
flowchart LR
  subgraph Rotex
    X10A[Servicestecker X10A]
    VFS[Durchflusssensor VFS]
    SOL[Solar-Eingang<br>Zusatzplatine]
    EVU[EVU-Kontakt]
  end
  X10A --> ESP1[ESP32 mit ESPAltherma]
  VFS --> TV[Trennverstärker] --> ESP2[ESP8266 mit ESPHome]
  Z[Stromzähler Wärmepumpe] --> HA
  ESP1 -- MQTT --> HA[Home Assistant]
  ESP2 --> HA
  HA --> A1[Schaltaktor] --> SOL
  HA --> A2[Schaltaktor] --> EVU
  HA --> D[Dashboard und Push]
```

## Was es gebracht hat

| | 8.–15. November | 14.–20. Dezember |
|---|---|---|
| Außentemperatur im Mittel | 3,2 °C | 4,8 °C |
| Verdichterstarts pro Tag | rund 58 | 8 bis 14 |
| Lauf im Mittel | 7 Minuten | über 1 Stunde |

Geholfen haben vor allem offene Heizkreise, eine flachere Heizkurve, der Parameter 9-04, das geschlossene Überströmventil und die Mindestpause. Ohne die Messwerte hätte ich die Ursachen nicht gefunden.

Im Dezember zähle ich Abtaupausen nicht mehr als Start, im November waren sie noch enthalten.

**Ehrlich dazu:** Eine Stromersparnis kann ich nicht sauber belegen. Wetter und Raumtemperaturen waren in beiden Zeiträumen verschieden, und wir heizen heute wärmer als vorher.

![Tagesbilanz mit Beispielwerten](images/bilanz-karte.png)

## Das hat mich am meisten Zeit gekostet

- **Durchflusssensor direkt am ESP.** Der ESP hat das Signal verfälscht, und die Rotex rechnet mit demselben Signal. Ich habe deshalb ein Ventil getauscht, das vermutlich in Ordnung war. Seitdem hängt ein Trennverstärker dazwischen.
- **Parameter 9-04 ließ sich nicht speichern.** Er ist nur in den ersten drei Minuten nach dem Einschalten änderbar.
- **Falsche Hauptplatine.** Eine neuere A1P aus derselben Baureihe passte mechanisch, lief mit dem alten Außengerät aber nicht sauber.
- **Brücken an den BSK-Klemmen ohne Wirkung.** Der Solar-Eingang funktioniert erst mit der Zusatzplatine.
- **Kalibrierung nach Stromausfall weg.** `restore_value: true` reicht beim ESP8266 nicht, es braucht zusätzlich `restore_from_flash: true`. Aufgefallen ist es erst Tage später.

## Stand der Dateien

- Die Pakete, das Dashboard und die Karten sind aus meiner laufenden Installation abgeleitet und für andere Anlagen verallgemeinert.
- Die Pakete sind mit Home Assistant 2026.12 geprüft und mit simulierten Werten getestet. Die ESPHome-Datei ist mit ESPHome 2026.12 auf gültige Konfiguration geprüft. **In genau dieser Fassung liefen sie noch nicht an einer echten Anlage.** Kontrolliere deshalb jeden Schritt.
- ESPAltherma 2 ist noch eine Beta, Namen von Entitäten können sich ändern.

## Danke und Lizenz

Grundlage ist [ESPAltherma](https://github.com/raomin/ESPAltherma) von raomin. Zeichnung und Farbskala der Anlagenkarte stammen aus seiner [espaltherma-card](https://github.com/raomin/espaltherma-card).

Alles hier steht unter der [MIT-Lizenz](LICENSE). Rotex, Daikin, Grundfos und Phoenix Contact sind Marken ihrer Inhaber, dieses Projekt hat mit ihnen nichts zu tun.
