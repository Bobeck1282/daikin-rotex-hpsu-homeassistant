# 3. Home Assistant einrichten

Alle Berechnungen liegen als **Pakete** bei. Du trägst deine Sensoren an einer Stelle ein, der Rest greift darauf zu.

## Pakete einbinden

1. In der `configuration.yaml` ergänzen:

   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```

2. Im Ordner der `configuration.yaml` den Ordner `packages` anlegen.
3. Aus [`homeassistant/packages`](../homeassistant/packages) diese Dateien hineinkopieren:

| Datei | Inhalt | Wann |
|---|---|---|
| `rotex_0_zuordnung.yaml` | deine Sensoren | immer |
| `rotex_1_betrieb.yaml` | Verdichter, Heizstab, Starts, Laufzeit | immer |
| `rotex_2_cop.yaml` | Wärme, Strom, COP | immer |
| `rotex_3_kosten.yaml` | Stromkosten | immer |
| `rotex_4_stoerung.yaml` | Push bei Störung | [Schritt 8](08-stoerungsmeldung.md) |
| `rotex_5_warmwasser.yaml` | Warmwasser-Steuerung | erst nach [Schritt 6](06-warmwasser.md) |
| `rotex_6_mindestpause.yaml` | Mindestpause | erst nach [Schritt 7](07-takten-und-heizkurve.md) |

## Eigene Sensoren eintragen

Öffne `rotex_0_zuordnung.yaml` und ersetze alles, was mit `<-- ANPASSEN` markiert ist:

- Leistung der Wärmepumpe in **Watt**
- Zählerstand der Wärmepumpe in **kWh**
- Außentemperatur
- Strompreis: feste Zahl oder Sensor

Danach unter *Entwicklerwerkzeuge → YAML* die **Konfiguration prüfen** und Home Assistant neu starten.

## Schwellen prüfen

Verdichter und Heizstab werden an der Leistung erkannt. Vergleiche die Werte mit deiner Anlage (`rotex_1_betrieb.yaml`):

| Zustand | Bei mir | Schwelle |
|---|---|---|
| Standby, nur Pumpe und Regelung | 90–150 W | |
| Verdichter läuft | 0,6–2,9 kW | über **250 W** |
| Heizstab (9 kW) läuft | 9–10 kW | über **4000 W** |

Hat dein Heizstab eine andere Leistung, ändere dort `heizstab = 9000`.

**Warum gibt es „ohne Abtauen“?** Beim Abtauen stoppt der Verdichter etwa eine Minute, läuft zwei Minuten und stoppt noch einmal. Ohne Filter zählt das als zwei Starts.

## Ersatzwerte für den Durchfluss

Die Wärme wird so berechnet:

```
Wärme [kW] = Durchfluss [l/min] / 60 × 4,186 × (Vorlauf − Rücklauf)
```

Ohne Durchflusssensor in Home Assistant brauchst du zwei Ersatzwerte. Lies **V** am rechten Display ab, einmal beim Heizen und einmal bei einer Warmwasserladung. Trage beides ein:

- `input_number.rotex_durchfluss_angenommen`
- `input_number.rotex_durchfluss_warmwasser_angenommen`

> [!NOTE]
> Der COP ist eine Rechnung, keine geeichte Messung. Bei 1,5 bis 3 K Spreizung macht schon 0,1 K Fühlerfehler mehrere Prozent aus. Rechne mit ±10 bis 15 %. Zum Vergleichen von Tagen reicht das, zum Vergleich mit Prospektwerten nicht.

Weiter: [4. Dashboard](04-dashboard.md)
