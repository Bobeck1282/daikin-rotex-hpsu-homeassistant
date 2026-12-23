# 5. Durchfluss messen (optional)

Damit rechnet der COP mit dem echten Durchfluss statt mit einem Ersatzwert.

> [!CAUTION]
> **Die Rotex braucht dieses Signal zum Regeln und als Schutz.** Zeigt es zu wenig an, schaltet sie mit Fehler **7H** ab und heizt nicht mehr. Bei mir ist das zweimal passiert: einmal durch einen losen Stecker nach Arbeiten im Gerät, einmal mit flackerndem Signal, dessen Ursache noch offen ist. Ich kann nicht ausschließen, dass der Abgriff beteiligt war.
>
> Bau das nur, wenn dir die Genauigkeit das Risiko wert ist, und richte vorher die [Störungsmeldung](08-stoerungsmeldung.md) ein. Für das Dashboard reichen die Ersatzwerte.

## Warum ein Trennverstärker?

Der Sensor ist ein Grundfos **VFS 5-100** mit 0,5 bis 3,5 V Ausgang. Zuerst hatte ich den ESP über 10 kΩ direkt angeschlossen. Das lief einen Tag gut, dann sprang der Wert von 18 auf 34 l/min, und zwar auch am Display der Rotex. Nach dem Abklemmen stimmte die Anzeige sofort wieder.

Der Trennverstärker belastet das Signal kaum und trennt die beiden Massen.

## Verdrahtung

![Schaltbild Durchflussmessung](../images/schaltbild-durchfluss.svg)

| Von | Nach |
|---|---|
| VFS weiß (HPRA1-Stecker Position 5) | Trennverstärker IN U |
| VFS grün (Position 3) | Trennverstärker GND 1 |
| Netzteil 24 V + / − | Trennverstärker +24 V / GND 3 |
| Trennverstärker OUT U | über 22 kΩ an ADS1115 A0 |
| ADS1115 A0 | über 10 kΩ an ADS1115 GND |
| Trennverstärker GND 2 | ADS1115 GND und ESP G |
| ADS1115 VDD, SDA, SCL | ESP 3V3, D2, D1 |
| ADS1115 ADDR | GND |

- **Grün darf nur an GND 1.** Keine Verbindung zum ESP oder zu einem Netzteil.
- 100 kΩ und 100 nF sitzen parallel zwischen Weiß und Grün am Eingang. Ohne den Widerstand zeigte Home Assistant bei stehender Pumpe rund 16 l/min an.
- Braun (+5 V) und Gelb (Temperatur) bleiben unberührt.
- 22 kΩ oben, 10 kΩ unten. Vertauscht bekommt der ADS1115 im Fehlerfall zu viel Spannung.

**DIP-Schalter am MCR-C-UI/UI-DCI** für 0–10 V Eingang und 0–10 V Ausgang: Block 1 nur Schalter 4 auf ON, Block 2 Schalter 3, 5 und 6 auf ON. Vergleiche das mit der Tabelle auf deinem Gerät. Danach Nullpunkt mit kurzgeschlossenem Eingang prüfen und mit einer Batterie testen, ob am Ausgang dieselbe Spannung ankommt.

## ESPHome

1. [`rotex-durchfluss.yaml`](../esphome/rotex-durchfluss.yaml) in ESPHome anlegen.
2. Einträge aus [`secrets.yaml.beispiel`](../esphome/secrets.yaml.beispiel) in deine `secrets.yaml` übernehmen.
3. Widerstände nachmessen und `teiler` eintragen: (R1 + R2) / R2.
4. Aufspielen und in Home Assistant hinzufügen. Der Sensor soll `sensor.rotex_durchfluss` heißen, sonst umbenennen.

## Prüfen und kalibrieren

1. **Rückwirkung prüfen:** V am Display ablesen, einmal mit und einmal ohne angeschlossenen Trennverstärker. Beide Werte müssen gleich sein.
2. **Punkt 1:** Im Heizbetrieb Display und Home Assistant gleichzeitig ablesen.
3. **Punkt 2:** Dasselbe bei einer Warmwasserladung.
4. Faktor und Offset berechnen (A = Anzeige am Display, H = Wert in Home Assistant bei Faktor 1 und Offset 0):

   ```
   Faktor = (A2 − A1) / (H2 − H1)
   Offset = A1 − Faktor × H1
   ```

   Bei mir: 17,32 und 27,32 am Display, 15,96 und 24,57 in Home Assistant. Das ergibt Faktor 1,161 und Offset −1,2.
5. Werte in die beiden Kalibrier-Felder eintragen und zusätzlich in der ESPHome-Datei als `initial_value` hinterlegen.
6. Mindestens zwei Minuten warten, dann den ESP kurz vom Netzteil trennen. Danach müssen die Werte noch da sein. Ein Neustart per Software reicht als Test nicht.

> [!TIP]
> Zeigt schon das Rotex-Display einen auffällig niedrigen Durchfluss? Dann ist vielleicht der Sensor verschmutzt. Bei mir lagen braune Ablagerungen auf dem Messflügel. Nach dem Reinigen stieg der Wert im Heizbetrieb deutlich.

Weiter: [6. Warmwasser steuern](06-warmwasser.md)
