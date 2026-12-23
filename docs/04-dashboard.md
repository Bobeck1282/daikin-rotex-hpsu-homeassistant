# 4. Dashboard

![Karte bei einer Warmwasserladung](../images/kombi-karte-warmwasser.png)

*Beispielwerte, dunkles Design, Warmwasserladung läuft.*

## Karten installieren

1. Die beiden Dateien aus [`www`](../www) nach `/config/www/` kopieren. Gibt es den Ordner noch nicht, lege ihn an und starte Home Assistant neu.
2. *Einstellungen → Dashboards → ⋮ → Ressourcen* öffnen und beide als **JavaScript-Modul** hinzufügen:
   - `/local/heizung-kombi-card.js?v=1`
   - `/local/heizung-bilanz-card.js?v=1`
3. In HACS die **mini-graph-card** installieren.
4. Browser neu laden (Strg + F5).

Fehlt „Ressourcen“ im Menü, schalte in deinem Benutzerprofil den erweiterten Modus ein. Nach einem Update der Karten erhöhst du die Zahl hinter `?v=`.

## Ansicht einfügen

1. Dashboard bearbeiten und eine neue Ansicht anlegen.
2. In der Ansicht *In YAML bearbeiten* wählen und den Inhalt durch [`heizungsanlage.yaml`](../homeassistant/dashboard/heizungsanlage.yaml) ersetzen.
3. Unter `floors` deine Räume eintragen.

## Anlagenkarte anpassen

```yaml
type: custom:heizung-kombi-card
tank_label: Speichertank 500 l
floors:
  - name: Obergeschoss
    rooms:
      - name: Bad
        climate: climate.bad          # Ist und Soll
        valve: switch.ventil_bad      # optional: Ventil auf/zu oder Öffnung in %
  - name: Erdgeschoss
    rooms:
      - name: Flur
        temperature: sensor.flur      # nur Temperatur, ohne Thermostat
entities:
  flow: null                          # Wert ausblenden
  tap: sensor.wasserzaehler_durchfluss # Wert ergänzen
```

- Möglich sind bis zu **3 Etagen und 16 Räume**. Die Zeilen werden bei vielen Räumen schmaler.
- Die Farbe eines Raums zeigt den Abstand zum Sollwert: blau zu kalt, grün passt, orange und rot zu warm.
- Ein Klick auf einen Wert öffnet seinen Verlauf.
- Alle Schlüssel für `entities` stehen oben in der Datei unter `HK_ENT`.
- Hast du Schritt 5, 6 oder 7 nicht gebaut, blende die passenden Zeilen aus: `flow`, `sperre`, `plan`, `pause`, `evu`.

## Bilanzkarte anpassen

```yaml
type: custom:heizung-bilanz-card
days: 5            # abgeschlossene Tage
room_target: 23    # deine Raumtemperatur
heater_kw: 9       # Leistung des Heizstabs
```

Die wichtigste Spalte ist **kWh je K**: Tagesstrom geteilt durch den Abstand zwischen Raum- und Außentemperatur. Damit vergleichst du kalte und milde Tage halbwegs fair. Kaminabende und Badetage verzerren den Wert trotzdem.

Die Karte füllt sich ab dem ersten vollen Tag nach der Einrichtung.

Weiter: [5. Durchfluss messen](05-durchfluss.md) oder direkt zu [7. Takten beenden](07-takten-und-heizkurve.md)
