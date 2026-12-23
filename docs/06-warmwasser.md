# 6. Warmwasser steuern (optional)

Ziel: Die Wärmepumpe lädt Warmwasser im Zeitfenster, bei PV-Überschuss oder bei günstigem Strom. Die Heizung läuft davon unabhängig weiter.

## Das Prinzip

Die Gen1 hat keinen direkten Eingang für „kein Warmwasser“. Sie hat aber einen **Solar-Eingang**: Meldet eine Solaranlage Wärme, lässt die Wärmepumpe die Warmwasserladung aus. Genau dieses Signal erzeugt ein Schaltaktor.

- Aktor **EIN** = „Solar aktiv“ = Wärmepumpe lädt **kein** Warmwasser
- Aktor **AUS** = normaler Betrieb

Dafür braucht es die Zusatzplatine **EKRP1HB(AA)**, bei Rotex im „Sol-Pac“ enthalten. Ohne sie sind Parameter C-00 und die BSK-Klemmen wirkungslos.

![Zusatzplatine mit den Klemmen YC und Y1 bis Y4](../images/foto-sol-pac-platine.jpg)

## Einbau

> [!WARNING]
> Der Solar-Eingang arbeitet mit **230 V**. Einbau nur durch eine Elektrofachkraft, Anlage vorher allpolig abschalten.

![Schaltbild Warmwasser-Sperre](../images/schaltbild-sol-pac.svg)

1. Zusatzplatine nach ihrer Anleitung auf den freien Platz **A4P** setzen. Das Flachkabel geht von **X33A** (A1P) auf **X2A/CN2** (A4P), der Brückenstecker auf X1A/CN1.
2. Stecker **XS8** mit YC und Y3 verbinden.
3. Vor dem Anklemmen messen, ob die Belegung bei dir stimmt (Anlage stromlos):
   - BSK 2 ↔ Y3: Durchgang
   - YC ↔ N: Durchgang
   - BSK 2 ↔ N: **kein** Durchgang
4. Aktor anschließen: L-Eingang an **BSK 1** (im Schaltplan „BSK L1“, führt 230 V), N an **N**, L-Ausgang an **BSK 2**. So stammt die Spannung aus dem Stromkreis der Rotex.
5. Parameter **C-00** von 1 auf **0** stellen (Solar hat Vorrang).

![Klemmleiste X1 im Schaltkasten](../images/foto-klemmleiste.jpg)

**Test:** Warmwasserladung starten und den Aktor einschalten. Das 3-Wege-Ventil muss sofort zurück auf Heizen schalten, ohne Fehlermeldung. Bei mir dauerte das eine Sekunde.

## Home Assistant

1. `rotex_5_warmwasser.yaml` in den Paketordner kopieren. Das Paket nutzt `notify.rotex_meldung` aus `rotex_4_stoerung.yaml`.
2. Aktor und PV-Sensoren an den Stellen `<-- ANPASSEN` eintragen.
3. Nach dem Neustart diese Werte setzen:
   - `input_number.warmwasser_mindesttemperatur`: bei mir 35 °C
   - `input_number.warmwasser_preisgrenze`: bei mir 0,20 €/kWh, mit 0 abgeschaltet
4. Zeitfenster unter *Einstellungen → Geräte & Dienste → Helfer* ansehen und in der Datei anpassen. Vorgabe ist 13 bis 20 Uhr.
5. Das Warmwasser-Zeitprogramm am Bedienteil **ausschalten**, sonst arbeiten zwei Steuerungen gegeneinander.

**Freigegeben wird, wenn einer dieser Punkte zutrifft:** Zeitfenster, PV-Boost, manuelle Freigabe, Speicher unter der Mindesttemperatur, Strompreis unter der Grenze oder Fühler seit 30 Minuten ohne Wert. Eine laufende Ladung wird nicht unterbrochen.

**PV-Boost:** Startet bei mehr als 1200 W Überschuss über 10 Minuten. Die Schwelle von 42,5 °C muss knapp unter dem Punkt liegen, an dem die Rotex selbst nachlädt (Sollwert minus Parameter 6-00).

## Wenn der Strom ausfällt

Nach einem Stromausfall startet die Rotex schneller als Home Assistant. Stand der Aktor dann auf AUS, lud sie sofort ungeplant Warmwasser. Mit Tasmota löst du das in der Konsole, **Zeile für Zeile**:

```
PowerOnState 1
```
```
Rule1 ON System#Boot DO RuleTimer1 1800 ENDON ON Mqtt#Disconnected DO RuleTimer1 1800 ENDON ON Mqtt#Connected DO RuleTimer1 0 ENDON ON Rules#Timer=1 DO Power1 0 ENDON
```
```
Rule1 1
```

Der Aktor startet damit gesperrt. Ist MQTT 30 Minuten lang nicht erreichbar, gibt er das Warmwasser selbst wieder frei.

## Meine Parameter

| Parameter | Bedeutung | vorher | jetzt |
|---|---|---|---|
| Sollwert | Warmwasser | 47 °C | 45 °C |
| 6-00 | Nachladen, wenn der Speicher so weit fällt | 2 K | 2 K |
| 8-02 | Sperre nach einer Ladung | 3 h | 1 h |
| 4-03 | Heizstab für Warmwasser | 3 | 0 (nur von Hand) |
| C-00 | Vorrang Solar | 1 | 0 |

Warum 45 °C? Bei Frost schaffte meine Wärmepumpe nur rund 45 °C im Speicher. Mit höherem Sollwert wurde die Ladung nie fertig und startete stündlich neu.

> [!IMPORTANT]
> **Hygiene:** Niedrige Speichertemperaturen und ein abgeschalteter Heizstab betreffen auch den Legionellenschutz. Kläre mit deinem Fachbetrieb, was für deinen Speicher und deine Leitungen gilt, besonders bei Zirkulation, langen Leitungen oder Vermietung.

Weiter: [7. Takten beenden](07-takten-und-heizkurve.md)
