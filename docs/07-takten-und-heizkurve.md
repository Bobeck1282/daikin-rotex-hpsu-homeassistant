# 7. Takten beenden und Heizkurve einstellen

Taktet der Verdichter, läuft er immer nur wenige Minuten. Das kostet Effizienz und Lebensdauer. Mein Ziel waren 10 bis 15 Starts am Tag mit Läufen über 30 Minuten.

## Die Ursache bei mir

Die Raumthermostate öffneten die Fußbodenventile im 15-Minuten-Raster nur für wenige Minuten. Die Wärmepumpe wurde ihre Wärme nicht los, erreichte sofort die Abschaltgrenze und startete kurz darauf neu.

Die Lösung: Das Wasser muss ständig durch möglichst viele Kreise fließen, dafür mit niedriger Temperatur.

## Reihenfolge

Ändere immer nur einen Punkt und beobachte ein bis zwei Tage.

### 1. Heizkreise öffnen

Stelle die Thermostate 1 bis 2 Grad über die Wunschtemperatur, bei mir auf 24 °C. Sie begrenzen dann nur noch nach oben. Die Raumtemperatur bestimmt ab jetzt die Heizkurve.

### 2. Heizkurve absenken

| Parameter | Bedeutung | vorher | jetzt |
|---|---|---|---|
| 1-00 | tiefste Außentemperatur | −10 °C | −10 °C |
| 1-01 | höchste Außentemperatur | 18 °C | 18 °C |
| 1-02 | Vorlauf bei 1-00 | 45 °C | 40 °C |
| 1-03 | Vorlauf bei 1-01 | 30 °C | 29 °C |
| Verschiebung | Hauptanzeige | 0 | −4 |

Das ergibt bei mir 36 °C Vorlauf bei −10 °C und rund 32 °C bei 0 °C.

- Bei Frost zu kalt: **1-02** anheben.
- An milden Tagen zu kalt: **1-03** anheben.
- Immer zu kalt oder zu warm: Verschiebung um 1 ändern.

Trage die Werte auch in `rotex_1_betrieb.yaml` ein. Dann zeigt `sensor.rotex_aussentemperatur_berechnet`, mit welcher Außentemperatur die Rotex rechnet. Bei mir liest ihr Fühler 2 bis 3 K zu warm.

### 3. Parameter 9-04 erhöhen

Er legt fest, wie weit der Vorlauf über den Sollwert steigen darf, bevor der Verdichter stoppt. Ab Werk ist das 1 K, möglich sind bis 4 K. Von 1 auf 3 K sank die Zahl der Starts von etwa zehn pro Stunde auf drei in zwei Stunden.

> [!IMPORTANT]
> **9-04 lässt sich nur in den ersten 3 Minuten nach dem Einschalten der Spannung ändern.** Danach nimmt die Regelung den Wert scheinbar an, speichert ihn aber nicht.

### 4. Überströmventil prüfen

![Überströmventil mit Skala in mbar](../images/foto-ueberstroemventil.jpg)

Zwischen Vor- und Rücklauf sitzt oft ein Überströmventil. Bei mir stand es auf etwa 100 mbar, sodass warmes Wasser direkt zurücklief. Nach dem Schließen (500 mbar) kam erstmals ein Lauf von über sieben Stunden zustande.

**Vorsicht:** Das Ventil sichert den Mindestdurchfluss. Schließe es nur, wenn immer genug Heizkreise offen sind. Laut Anleitung braucht die Anlage 600 l/h (10 l/min) beim Heizen und **1020 l/h (17 l/min) beim Abtauen**. Kontrolliere V am Display.

### 5. Mindestpause (optional)

An milden Tagen ist selbst die kleinste Leistung der Wärmepumpe zu viel. Dann hilft eine Zwangspause: Nach jedem Heizlauf sperrt Home Assistant die Rotex für 45 Minuten über den **EVU-Kontakt**.

1. Potentialfreien Schaltaktor an EVU 1 und EVU 2 anschließen. **Keine Spannung anlegen.**
2. Testen, bei welcher Stellung die Rotex sperrt. Bei mir sperrt der geschlossene Kontakt. Das hängt von den Parametern der Gruppe D ab, siehe Anleitung.
3. `rotex_6_mindestpause.yaml` kopieren und den Aktor eintragen.

Das Paket berücksichtigt drei Fälle, die mir anfangs Fehlpausen brachten:

- **Abtauen:** Die Pause startet erst nach 2 Minuten Stillstand.
- **Warmwasser:** Nach einer Ladung gibt es keine Pause.
- **Frost:** Unter −3 °C wird nicht gesperrt.

Bei mir ist zusätzlich eine Nachtsperre eingebaut, die zu meinen Thermostaten gehört. Das Paket hier enthält nur die Pause.

### 6. Reserveheizer begrenzen

Mit 5-01 legst du fest, unter welcher Außentemperatur der elektrische Reserveheizer mithelfen darf. Ich habe den Wert von 0 auf −5 °C gesenkt. Danach blieben die nächtlichen Zuschaltungen aus. Ob das zu deinem Haus passt, hängt von der Heizlast ab.

## Woran erkenne ich, dass es passt?

- Der Verdichter läuft bei Frost fast durch und taut nur ab.
- Alle Räume liegen im Wunschbereich, ohne dass Thermostate viel nachregeln.
- „kWh je K“ in der Bilanzkarte bleibt gleich oder sinkt.

Weiter: [8. Störungsmeldung](08-stoerungsmeldung.md)
