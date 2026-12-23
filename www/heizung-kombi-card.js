// Heizung-Kombi-Karte – Rotex HPSU compact (Gen1) + Fußbodenheizung in einer Zeichnung
// Zeichnung und Farbskala nach der espaltherma-card von raomin (MIT, github.com/raomin/espaltherma-card).
//
//   type: custom:heizung-kombi-card
//   title: Heizung                      (optional)
//   tank_label: Speichertank 500 l      (optional)
//   heat_source: Wärmepumpe             (optional, Text unter "Strom heute")
//   entities: { power: sensor.xyz, … }  (optional, überschreibt die Vorgaben in HK_ENT; null blendet einen Wert aus)
//   floors:                             (optional, 1–3 Etagen, von oben nach unten)
//     - name: Obergeschoss
//       rooms:
//         - { name: Bad, climate: climate.bad, valve: switch.ventil_bad }
//         - { name: Büro, temperature: sensor.buero_temperatur }
const HK_VERSION = '2.0.0';

const HK_ENT = {
  // Messwerte aus ESPAltherma
  lw1: 'sensor.espaltherma_outlet_water_temp', lw2: 'sensor.espaltherma_leaving_water_temp_after_buh_r2t',
  inlet: 'sensor.espaltherma_inlet_water_temp', tank: 'sensor.espaltherma_dhw_tank_temp',
  r3t: 'sensor.espaltherma_refrig_temp_liquid_side', lwSp: 'sensor.espaltherma_lw_setpoint_main',
  err: 'sensor.espaltherma_error_code', warn: 'sensor.espaltherma_warning_code',
  esp: 'sensor.espaltherma_althermasensors', pump: 'binary_sensor.espaltherma_circulation_pump',
  // aus den Paketen dieses Projekts
  out: 'sensor.rotex_aussentemperatur', power: 'sensor.rotex_leistung', energy: 'sensor.rotex_strom_heute',
  dt: 'sensor.rotex_spreizung', v3: 'binary_sensor.rotex_warmwasserbereitung',
  comp: 'binary_sensor.rotex_verdichter_lauft', buh: 'binary_sensor.rotex_heizstab_lauft',
  starts: 'sensor.rotex_verdichterstarts_heute', startsH: 'sensor.rotex_verdichterstarts_letzte_stunde', runH: 'sensor.rotex_verdichterlaufzeit_heute',
  cop: 'sensor.rotex_cop_aktuell', copDay: 'sensor.rotex_cop_heute', copHeat: 'sensor.rotex_cop_heute_heizen', copDhw: 'sensor.rotex_cop_heute_warmwasser',
  heat: 'sensor.rotex_warmeleistung_5_min', flow: 'sensor.rotex_durchfluss',
  plan: 'schedule.warmwasser', pv: 'input_boolean.warmwasser_pv_boost', frei: 'binary_sensor.rotex_warmwasser_freigabe',
  sperre: 'switch.rotex_warmwasser_sperre', man: 'input_boolean.warmwasser_freigabe_manuell',
  minT: 'input_number.warmwasser_mindesttemperatur', price: 'sensor.rotex_strompreis', priceMax: 'input_number.warmwasser_preisgrenze',
  pause: 'timer.rotex_mindestpause', evu: 'switch.rotex_evu_sperre',
  // ohne Vorgabe: nur eintragen, wenn vorhanden
  anf: null, tap: null, zirk: null, zirkP: null,
};

// Wasserfarbe 15° blau … 55° rot (Skala der espaltherma-card)
const HK_SCALE = { light: ['#2e86de', '#737fb9', '#9e7494', '#c1626c', '#e0433a'], dark: ['#4f9cf0', '#8995ce', '#b18aaa', '#d37b85', '#f2645a'] };
function hkCol(v, dark) {
  if (v == null || isNaN(v)) return 'var(--divider-color)';
  const s = HK_SCALE[dark ? 'dark' : 'light'].map(h => [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)));
  const x = Math.max(0, Math.min(1, (v - 15) / 40)) * 4, i = Math.min(3, Math.floor(x));
  return 'rgb(' + s[i].map((c, j) => Math.round(c + (s[i + 1][j] - c) * (x - i))) + ')';
}
const hkEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Werte-Schilder: Schlüssel, Beschriftung, x, y, Breite, mit Zusatzzeile
const HK_TAGS = [
  ['out', 'Außen', 40, 118, 84, 0], ['lw2', 'Vorlauf', 336, 38, 104, 0], ['lw1', 'WP-Austritt', 342, 166, 104, 0],
  ['r3t', 'Kältemittel', 198, 374, 96, 0], ['inlet', 'Rücklauf', 312, 412, 104, 0], ['dt', 'Spreizung', 312, 468, 104, 0], ['flow', 'Durchfluss', 382, 566, 116, 0],
  ['power', 'Leistung', 20, 400, 150, 1], ['tap', 'Zapfung', 584, 280, 92, 0], ['zirk', 'Zirkulation', 684, 280, 92, 0],
];

// Zeilen im Feld "Steuerung": Schlüssel, Beschriftung, Element-ID
const HK_PANEL = [['mode', 'Betriebsart', 'sMode'], ['anf', 'Anforderung', 'sAnf'], ['evu', 'EVU', 'sEvu'], ['pause', 'Mindestpause', 'sPause'],
  ['plan', 'WW-Zeitplan', 'sPlan'], ['sperre', 'WW-Sperre', 'sSperre'], ['err', 'Störung', 'sErr']];

const HK_TX = 892, HK_TW = 384, HK_MAN = 846, HK_TOP = 92, HK_BOTTOM = 586;

// Etagen und Räume: Raumhöhe passt sich der Anzahl an
function hkHouse(floors) {
  const n = floors.reduce((p, f) => p + f.rooms.length, 0);
  if (!n) return `<text class="ts" x="1068" y="330" text-anchor="middle">Räume unter „floors“ eintragen</text>`;
  const gap = 12, head = 34;
  const pitch = Math.min(40, Math.floor((HK_BOTTOM - HK_TOP - floors.length * head - (floors.length - 1) * gap) / n));
  const th = pitch - (pitch > 30 ? 6 : 3), two = th >= 30;
  let s = '', y = HK_TOP, i = 0;
  floors.forEach((F, fi) => {
    const h = head + F.rooms.length * pitch, y0 = y + 30;
    s += `<rect class="floor" x="836" y="${y}" width="446" height="${h}" rx="14"/>`;
    s += `<text class="tl" x="${HK_TX}" y="${y + 19}">${hkEsc(F.name)}</text><text class="ts" x="${HK_TX + HK_TW}" y="${y + 19}" text-anchor="end" id="cnt_${fi}"></text>`;
    if (F.rooms.length) s += `<rect class="mani" x="${HK_MAN}" y="${y0 - 4}" width="24" height="${F.rooms.length * pitch + 2}" rx="5"/>`;
    F.rooms.forEach((r, k) => {
      const yy = y0 + k * pitch, m = yy + th / 2, x0 = HK_TX, a = HK_MAN + 24, l = Math.min(9, th / 2 - 3);
      const v1 = a + 4, v2 = a + 11, v3 = a + 18, nx = x0 + 42, re = x0 + HK_TW - 12;
      s += `<g class="rv" id="rv_${i}"><path class="stub" d="M${a} ${m}H${v1}M${v3} ${m}H${x0}"/>`
        + (r.valve ? `<path class="vt" d="M${v1} ${m - 6}L${v2} ${m}L${v1} ${m + 6}Z"/><path class="vt" d="M${v3} ${m - 6}L${v2} ${m}L${v3} ${m + 6}Z"/>` : `<path class="stub" d="M${v1} ${m}H${v3}"/>`) + '</g>';
      const loop = `M${x0} ${m}V${m - l}H${x0 + 30}V${m - l / 3}H${x0 + 6}V${m + l / 3}H${x0 + 30}V${m + l}H${x0}`;
      s += `<g class="room click" data-ent="${hkEsc(r.climate || r.temperature || r.valve || '')}" id="room_${i}"><rect class="tile" x="${x0}" y="${yy}" width="${HK_TW}" height="${th}" rx="9"/>`
        + `<g class="br lp" id="lp_${i}"><path class="pipe loop" id="loop_${i}" d="${loop}"/></g>`
        + `<text class="rn" x="${nx}" y="${two && r.valve ? m - 2 : m + 5}">${hkEsc(r.name)}</text>`
        + (two ? `<text class="rs" x="${nx}" y="${m + 12}" id="rs_${i}"></text>` : '')
        + `<text class="ri" x="${re - 76}" y="${m + 6}" text-anchor="end" id="ri_${i}"></text>`
        + `<text class="rs" x="${re}" y="${m + 5}" text-anchor="end" id="rz_${i}" style="font-size:12px"></text></g>`;
      i++;
    });
    y += h + gap;
  });
  return s;
}

const HK_SVG = (floors, has, tankLabel) => `<svg viewBox="0 0 1300 620" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Schema der Heizungsanlage">
<defs><linearGradient id="lg"><stop offset="0"/><stop offset=".25"/><stop offset=".5"/><stop offset=".75"/><stop offset="1"/></linearGradient></defs>
<rect class="area" x="190" y="30" width="340" height="515" rx="26"/>
<text class="tl" x="210" y="56">Innengerät</text>
<text class="tl" x="95" y="392" text-anchor="middle">Außengerät</text>
<rect class="eq" id="odu" x="20" y="170" width="150" height="190" rx="18"/>
<circle class="ln" cx="95" cy="238" r="48"/>
<g id="fan" style="fill:var(--ea-cold);opacity:.8"><ellipse cx="95" cy="215" rx="8" ry="20"/><ellipse cx="95" cy="215" rx="8" ry="20" transform="rotate(120 95 238)"/><ellipse cx="95" cy="215" rx="8" ry="20" transform="rotate(240 95 238)"/></g>
<circle cx="95" cy="238" r="5" class="eq"/>
<g class="click" data-key="comp"><rect class="eq" x="33" y="310" width="13" height="30" rx="6.5"/><path class="ln" d="M46 331H52"/>
<rect class="eq" id="comp" x="52" y="300" width="30" height="50" rx="12"/>
<text class="tl" x="90" y="318">Verdichter</text>
<text class="tv" x="90" y="340" id="sComp"></text></g>
<path d="M170 240H230M170 330H230" style="stroke:var(--ea-refr);stroke-width:7;fill:none;stroke-linecap:round"/>
<path d="M170 240H230M170 330H230" style="stroke:var(--ea-card);stroke-width:3;fill:none"/>
<circle class="sens" cx="206" cy="330" r="4.5"/>
<rect class="eq" x="230" y="200" width="40" height="160" rx="8"/>
<path class="ln" d="M234 212l32 12-32 12 32 12-32 12 32 12-32 12 32 12-32 12 32 12-32 12 32 12"/>
<text class="tl" x="250" y="192" text-anchor="middle">Wärmetauscher</text>
<g id="gMain" class="br act"><path class="pipe" id="pSup" d="M270 220H330V90H470"/><path class="pipe" id="pRet" d="M520 525H300V340H270"/></g>
<g class="click" data-key="buh"><rect class="eq" id="buhBox" x="318" y="108" width="24" height="54" rx="8"/>
<path class="ln" d="M330 114v4l-6 4 12 6-12 6 12 6-12 6 6 4v6" style="stroke:var(--ea-hot)"/>
<text class="tl" x="310" y="132" text-anchor="end">Heizstab</text><text class="ts" x="310" y="150" text-anchor="end" id="sBuh"></text></g>
<g class="click" data-key="tank"><rect class="eq" x="590" y="28" width="150" height="236" rx="34"/>
<rect id="tankFill" x="594" y="32" width="142" height="228" rx="31" style="opacity:.2"/></g>
<path class="eq" d="M822 84L1052 20L1290 84V594H822Z" style="stroke-linejoin:round"/>
<g id="gDhw" class="br"><path class="pipe" id="pDhw" d="M494 90H598"/>
<path class="pipe" id="pCoil" style="stroke-width:4.5" d="M598 90l40 10-36 14 36 14-36 14 36 14-36 14 36 14-36 14 36 14-36 14-12 4"/>
<path class="pipe" id="pDhwR" d="M590 232H555V525H520"/></g>
<path d="M547 400H563" style="stroke:var(--ea-card);stroke-width:14"/>
<g id="gSp" class="br act">
<path class="pipe" id="pRetH" d="M864 122V576H520V525"/>
<path class="pipe" id="pSpace" d="M482 102V400H572V562H852V122"/>
</g>
${hkHouse(floors)}
<g class="valve"><path id="vL" d="M470 81V99L482 90Z"/><path id="vR" class="shut" d="M494 81V99L482 90Z"/><path id="vB" d="M473 102H491L482 90Z"/></g>
<g class="click" data-key="v3"><text class="tl" x="494" y="128">3-Wege-Ventil</text><text class="ts" x="494" y="145" id="sV3"></text></g>
<g class="click" data-key="pump" id="gPump"><circle class="eq" cx="440" cy="525" r="16"/><path d="M425 525l21-12v24z" style="fill:var(--ea-ink2)"/>
<text class="tl" x="440" y="556" text-anchor="middle" id="sPump"></text></g>
<circle class="sens" cx="330" cy="186" r="4.5"/><circle class="sens" cx="390" cy="90" r="4.5"/><circle class="sens" cx="300" cy="440" r="4.5"/>
<g class="click" data-key="lwSp"><text class="ts" x="500" y="62" text-anchor="middle" id="sLwSp"></text></g>
<g id="tags">${HK_TAGS.filter(g => has(g[0])).map(g => `<g class="tag" data-key="${g[0]}" transform="translate(${g[2]},${g[3]})"><rect width="${g[4]}" height="${g[5] ? 60 : 46}" rx="14"/><text class="tl" x="12" y="18" style="font-size:11.5px" id="l_${g[0]}">${g[1]}</text><text class="tv" x="12" y="38" id="g_${g[0]}"></text>${g[5] ? `<text class="ts" x="12" y="53" style="font-size:11.5px" id="h_${g[0]}"></text>` : ''}</g>`).join('')}</g>
<g class="click" data-key="tank"><text class="tl" x="665" y="60" text-anchor="middle" style="font-size:13px">${hkEsc(tankLabel)}</text><text class="tl" x="690" y="104" text-anchor="middle">Warmwasser</text>
<text class="tb" x="690" y="146" text-anchor="middle" id="sTank" style="font-size:32px"></text></g>
<g id="panel"><rect class="pnl" x="584" y="332" width="192" height="${36 + HK_PANEL.filter(r => r[0] === 'mode' || has(r[0])).length * 24}" rx="14"/>
<text class="tl" x="598" y="354">Steuerung</text>
${HK_PANEL.filter(r => r[0] === 'mode' || has(r[0])).map((r, i) => `<g class="click" data-key="${r[0]}"><rect class="hit" x="588" y="${361 + i * 24}" width="184" height="24"/><text class="ts" x="598" y="${377 + i * 24}">${r[1]}</text><text class="pv" x="764" y="${377 + i * 24}" text-anchor="end" id="${r[2]}"></text></g>`).join('')}</g>
<text class="tl" x="1052" y="60" text-anchor="middle">Heizkreise</text>
<text class="ts" x="1052" y="78" text-anchor="middle" id="sHouse"></text>
<rect x="24" y="508" width="136" height="7" rx="3.5" fill="url(#lg)"/>
<text class="ts" x="24" y="534">15°</text><text class="ts" x="92" y="534" text-anchor="middle">35°</text><text class="ts" x="160" y="534" text-anchor="end">55°</text>
<text class="tl" x="24" y="498">Wassertemperatur</text>
</svg>`;

const HK_STYLE = `
:host{--ea-card:var(--ha-card-background,var(--card-background-color,#fff));--ea-ink:var(--primary-text-color);--ea-ink2:var(--secondary-text-color);
--ea-line:var(--divider-color);--ea-soft:color-mix(in srgb,var(--ea-ink) 7%,var(--ea-card));--ea-hot:#e0433a;--ea-cold:#2e86de;--ea-refr:#7d8597;--ea-act:#ef8a17;--ea-font:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,sans-serif))}
:host([dark]){--ea-hot:#f2645a;--ea-cold:#4f9cf0;--ea-refr:#979dac;--ea-act:#ffa040}
ha-card{padding:8px;overflow:hidden;position:relative;display:flex;flex-direction:column}
.lnk{position:absolute;top:10px;right:14px;font-size:12px;color:var(--ea-ink2);text-decoration:none;opacity:.75}.lnk:hover{opacity:1;text-decoration:underline}
.hd{font:600 16px var(--ea-font);color:var(--ea-ink);margin:6px 12px 0}
.wrap{overflow-x:auto}
svg{display:block;width:100%;height:auto;max-height:calc(100vh - 210px);min-width:min(640px,100vw - 32px)}
.pipe{fill:none;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;transition:stroke .8s}
.pipe.loop{stroke-width:3}
.fl{fill:none;stroke:var(--ea-card);stroke-width:2.4;stroke-dasharray:2 16;stroke-linecap:round;opacity:0}
.loop+.fl{stroke-width:1.2;stroke-dasharray:1.5 9}
.flowing .act .fl{opacity:.95;animation:fl .9s linear infinite}
.flowing .lp:not(.act) .fl{opacity:0;animation:none}
@keyframes fl{to{stroke-dashoffset:-18}}
.br{transition:opacity .6s}.br:not(.act){opacity:.28}
.eq{fill:var(--ea-card);stroke:var(--ea-ink2);stroke-width:1.6}
.ln{fill:none;stroke:var(--ea-ink2);stroke-width:1.5}
.area{fill:var(--ea-soft);stroke:none}
.tag rect,.pnl{fill:var(--ea-card);stroke:var(--ea-line);stroke-width:1.2}
.tag,.click,.room{cursor:pointer}
.hit{fill:transparent}.click:hover .hit{fill:var(--ea-soft)}
.tl{font:600 12px var(--ea-font);fill:var(--ea-ink2)}
.tv{font:600 18px var(--ea-font);fill:var(--ea-ink)}
.tag.ww rect{stroke:var(--ea-hot);stroke-width:1.8}.tag.ww .tl{fill:var(--ea-hot)}
.tag.tapon rect{fill:rgba(46,134,222,.28);stroke:#2e86de;stroke-width:1.8}
.tag.zirkon rect{fill:rgba(239,159,39,.28);stroke:#ef9f27;stroke-width:1.8}
.tb{font:600 38px var(--ea-font);fill:var(--ea-ink)}
.ts{font:500 13px var(--ea-font);fill:var(--ea-ink2)}
.pv{font:600 13px var(--ea-font);fill:var(--ea-ink)}
.pv.act{fill:var(--ea-act)}.pv.bad{fill:var(--ea-hot)}.pv.dim{fill:var(--ea-ink2);font-weight:500}
.rn{font:600 13px var(--ea-font);fill:var(--ea-ink)}
.rs{font:500 11px var(--ea-font);fill:var(--ea-ink2)}
.rs.act{fill:var(--ea-act);font-weight:600}
.ri{font:600 17px var(--ea-font);fill:var(--ea-ink)}
.tile{fill:var(--ea-card);stroke:var(--ea-line);stroke-width:1;transition:fill .6s}
.room.cold .tile{fill:color-mix(in srgb,#42a5f5 16%,var(--ea-card))}.room.ok .tile{fill:color-mix(in srgb,#66bb6a 14%,var(--ea-card))}
.room.warm .tile{fill:color-mix(in srgb,#ffa726 18%,var(--ea-card))}.room.hot .tile{fill:color-mix(in srgb,#ef5350 18%,var(--ea-card))}
.room:hover .tile{stroke:var(--ea-ink2)}
.floor{fill:none;stroke:var(--ea-line);stroke-dasharray:4 3}
.mani{fill:var(--ea-card);stroke:var(--ea-ink2);stroke-width:1.4}
.stub{stroke:var(--ea-line);stroke-width:3;fill:none}
.vt{fill:var(--ea-card);stroke:var(--ea-ink2);stroke-width:1.3}
.rv.on .vt{fill:var(--ea-act);stroke:var(--ea-act)}.rv.on .stub{stroke:var(--ea-act)}
#fan{transform-origin:95px 238px}
.fanon #fan{animation:spin 1.6s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.valve path{fill:var(--ea-card);stroke:var(--ea-ink2);stroke-width:1.5}.valve path.shut{fill:var(--ea-ink2)}
.comp #comp{fill:var(--primary-color);stroke:var(--primary-color)}
.lock #odu{stroke-dasharray:6 4}
.buhon #buhBox{stroke:var(--ea-hot);stroke-width:2.4;fill:color-mix(in srgb,var(--ea-hot) 18%,var(--ea-card))}
.sens{fill:var(--ea-ink2)}
@media (prefers-reduced-motion:reduce){.flowing .act .fl,.fanon #fan{animation:none!important}}
.today{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:0 20px;margin:6px 10px 2px;border-top:1px solid var(--ea-line);font-family:var(--ea-font)}
.today>div{padding:10px 0 8px;cursor:pointer}
.today .k{font-size:12px;font-weight:600;color:var(--ea-ink2)}
.today .v{font-size:24px;font-weight:600;color:var(--ea-ink);line-height:1.15;margin-top:2px}.today .v small{font-size:12px;font-weight:500;color:var(--ea-ink2);margin-left:4px}
.today .s{font-size:12px;color:var(--ea-ink2);margin-top:2px}
.today .v.good{color:#43a047}.today .v.mid{color:var(--ea-act)}.today .v.bad{color:var(--ea-hot)}
.foot{font-size:10px;color:var(--ea-ink2);opacity:.6;text-align:right;margin:0 10px 2px;font-family:var(--ea-font)}`;

class HeizungKombiCard extends HTMLElement {
  setConfig(config) {
    const c = config || {};
    if (c.floors && !Array.isArray(c.floors)) throw new Error('„floors“ muss eine Liste sein');
    if (c.floors && c.floors.length > 3) throw new Error('Höchstens 3 Etagen');
    this._config = c;
    this._ent = Object.assign({}, HK_ENT, c.entities || {});
    this._floors = (c.floors || []).map(f => ({ name: f.name || '', rooms: f.rooms || [] }));
    this._rooms = this._floors.reduce((p, f, fi) => p.concat(f.rooms.map(r => Object.assign({ fi }, r))), []);
    if (this._rooms.length > 16) throw new Error('Höchstens 16 Räume');
    if (this._root) { this._root.innerHTML = ''; this._fill(); this._sig = null; if (this._hass) this.hass = this._hass; }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._root) { this._root = this.attachShadow({ mode: 'open' }); this._fill(); this._listen(); }
    // nur neu zeichnen, wenn sich ein beobachteter Wert geändert hat (höchstens alle 1,5 s)
    const ids = Object.values(this._ent).concat(...this._rooms.map(r => [r.climate, r.temperature, r.valve])).filter(Boolean);
    const sig = ids.map(e => { const s = hass.states[e]; return s ? s.last_updated : '-'; }).join(';') + (hass.themes && hass.themes.darkMode ? 'd' : 'l');
    if (sig === this._sig) return;
    this._sig = sig;
    if (this._timer) return;
    const wait = this._last ? Math.max(0, 1500 - (Date.now() - this._last)) : 0;
    this._timer = setTimeout(() => { this._timer = null; this._last = Date.now(); this._safePaint(); }, wait);
  }

  disconnectedCallback() { clearTimeout(this._tick); }

  _fill() {
    const t = this._config.title ? `<div class="hd">${hkEsc(this._config.title)}</div>` : '';
    const has = k => !!this._ent[k];
    this._todayHtml = null;
    this._root.innerHTML = `<style>${HK_STYLE}</style><ha-card>${t}<a class="lnk" id="lnk" target="_blank" rel="noopener" hidden>ESPAltherma ↗</a><div class="wrap">${HK_SVG(this._floors, has, this._config.tank_label || 'Speichertank')}</div><div class="today" id="today"></div><div class="foot">Zeichnung nach espaltherma-card (raomin, MIT)</div></ha-card>`;
    this._root.querySelectorAll('.pipe').forEach(p => { const c = p.cloneNode(); c.removeAttribute('id'); c.removeAttribute('style'); c.setAttribute('class', 'fl'); p.after(c); });
  }

  _listen() {
    this._root.addEventListener('click', ev => {
      const path = ev.composedPath();
      const r = path.find(n => n.dataset && n.dataset.ent), g = path.find(n => n.dataset && n.dataset.key);
      const id = r ? r.dataset.ent : g ? (g.dataset.key === 'mode' ? this._ent.comp : this._ent[g.dataset.key]) : null;
      if (id) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: id } }));
    });
  }

  _safePaint() {
    try { this._paint(); }
    catch (e) { console.error('heizung-kombi-card', e); const w = this._root.querySelector('.today'); if (w) { w.textContent = 'Heizung-Kombi-Karte: ' + (e && e.message || e); this._todayHtml = null; } }
  }

  _paint() {
    const hass = this._hass, E = this._ent, q = s => this._root.querySelector(s);
    const bad = ['unknown', 'unavailable'];
    const S = k => E[k] ? hass.states[E[k]] : undefined;
    const st = k => { const s = S(k); return s ? s.state : 'unavailable'; };
    const num = s => { const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; };
    const n = k => num(S(k));
    const on = k => st(k) === 'on';
    const fx = (v, d = 1) => (v == null || isNaN(v)) ? '—' : Number(v).toFixed(d).replace('.', ',');
    const deg = v => v == null ? '—' : fx(v) + '°';
    const tx = (id, s) => { const el = q('#' + id); if (el && el.textContent !== s) el.textContent = s; };
    const cls = (id, c, b) => { const el = q('#' + id); if (el) el.classList.toggle(c, !!b); };
    const dark = !!(hass.themes && hass.themes.darkMode);
    this.toggleAttribute('dark', dark);
    this._root.querySelectorAll('#lg stop').forEach((s, i) => s.setAttribute('stop-color', HK_SCALE[dark ? 'dark' : 'light'][i]));
    const svg = q('svg');

    // ESPAltherma online? (Werte nur verwenden, wenn der ESP liefert)
    const espOn = ['lw1', 'lw2', 'inlet'].some(k => n(k) != null);
    const lw2 = n('lw2'), lw1 = n('lw1'), ret = n('inlet');
    const lw = lw2 != null ? lw2 : lw1;
    const tank = n('tank') > 0 ? n('tank') : null;
    const mid = (a, b) => (a != null && b != null ? (a + b) / 2 : a);

    const comp = on('comp'), buh = on('buh'), v3 = on('v3'), evu = on('evu'), anf = on('anf');
    const pump = S('pump') && !bad.includes(st('pump')) ? on('pump') : (comp || buh);
    const pauseS = S('pause'), pauseOn = !!pauseS && pauseS.state === 'active';
    let pauseMin = null;
    clearTimeout(this._tick);
    if (pauseOn) {
      if (pauseS.attributes.finishes_at) pauseMin = Math.max(0, Math.ceil((new Date(pauseS.attributes.finishes_at) - Date.now()) / 60000));
      this._tick = setTimeout(() => { this._sig = null; if (this._hass) this.hass = this._hass; }, 30000);
    }

    // Schilder
    tx('g_out', deg(n('out'))); tx('g_lw2', deg(lw2)); tx('g_lw1', deg(lw1)); tx('g_r3t', deg(n('r3t'))); tx('g_inlet', deg(ret));
    tx('l_lw2', v3 ? 'Vorlauf · WW' : 'Vorlauf'); tx('l_inlet', v3 ? 'Rücklauf · WW' : 'Rücklauf');
    ['lw2', 'inlet'].forEach(k => { const t = q('.tag[data-key="' + k + '"]'); if (t) t.classList.toggle('ww', v3); });
    const dt = n('dt') != null ? n('dt') : (lw1 != null && ret != null ? lw1 - ret : null);
    tx('g_dt', dt == null ? '—' : fx(dt) + ' K');
    const flw = n('flow'); tx('g_flow', flw == null ? '—' : fx(flw) + ' l/min');
    const pw = n('power'); tx('g_power', pw == null ? '—' : Math.round(pw).toLocaleString('de-DE') + ' W');
    const heat = n('heat'), cop = n('cop');
    tx('h_power', (heat != null && pw > 150 ? 'Wärme ' + fx(heat) + ' kW' : 'Wärme —') + (cop != null ? ' · COP ' + fx(cop) : ''));
    const tap = n('tap'); tx('g_tap', tap == null ? '—' : fx(tap) + ' l/min');
    const zOn = on('zirk'), zP = n('zirkP');
    tx('g_zirk', !S('zirk') ? '—' : (zOn ? 'an' : 'aus') + (zP != null ? ' · ' + Math.round(zP) + ' W' : ''));
    const tTap = q('.tag[data-key="tap"]'), tZirk = q('.tag[data-key="zirk"]');
    if (tTap) tTap.classList.toggle('tapon', tap != null && tap > 0.1);
    if (tZirk) tZirk.classList.toggle('zirkon', zOn);

    // Rohrfarben
    [['pSup', lw], ['pDhw', lw], ['pCoil', mid(lw, tank)], ['pDhwR', ret], ['pSpace', v3 ? null : lw], ['pRet', ret], ['pRetH', v3 ? null : ret]]
      .forEach(([id, v]) => { q('#' + id).style.stroke = hkCol(v, dark); });
    q('#tankFill').style.fill = hkCol(tank, dark);
    q('#gDhw').classList.toggle('act', v3); q('#gSp').classList.toggle('act', !v3);
    q('#vR').classList.toggle('shut', !v3); q('#vB').classList.toggle('shut', v3);
    svg.classList.toggle('flowing', pump); svg.classList.toggle('comp', comp); svg.classList.toggle('fanon', comp);
    svg.classList.toggle('lock', evu); svg.classList.toggle('buhon', buh);

    tx('sComp', comp ? 'läuft' : pauseOn ? 'Pause' : evu ? 'gesperrt' : 'aus');
    tx('sBuh', buh ? 'an' : '');
    tx('sV3', v3 ? 'zum Speicher' : 'zum Haus');
    tx('sPump', pump ? 'Pumpe an' : 'Pumpe aus');
    const lwSp = n('lwSp'); tx('sLwSp', lwSp ? 'Soll ' + fx(lwSp) + '°' : '');

    // Warmwasser
    tx('sTank', deg(tank));
    const planS = S('plan'), planOn = !!planS && planS.state === 'on';
    let nt = '';
    if (planS && planS.attributes.next_event) { const d = new Date(planS.attributes.next_event); if (!isNaN(d)) nt = (planOn ? ' bis ' : ' ab ') + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); }
    tx('sPlan', on('pv') ? '☀ PV-Boost' : planS ? (planOn ? 'an' : 'aus') + nt : '—'); cls('sPlan', 'act', planOn || on('pv')); cls('sPlan', 'dim', !planOn && !on('pv'));
    const spS = S('sperre'), spOk = !!spS && !bad.includes(spS.state), spOn = spOk && spS.state === 'on';
    let spTxt = '—';
    if (spOn) spTxt = 'gesperrt';
    else if (spOk) {
      const mt = n('minT'), pr = n('price'), pm = n('priceMax');
      spTxt = 'frei' + (v3 ? ' · lädt' : on('man') ? ' · manuell' : on('pv') ? ' · PV' : planOn ? ' · Zeitfenster'
        : (tank != null && mt != null && tank < mt) ? ' · unter ' + fx(mt, 0) + '°' : (pr != null && pm != null && pr < pm) ? ' · Preis' : '');
    }
    tx('sSperre', spTxt); cls('sSperre', 'act', spOk && !spOn); cls('sSperre', 'dim', !spOk);

    // Steuerung
    const err = st('err').trim(), warn = st('warn').trim(), none = ['0', '', '00', 'None'].concat(bad);
    const errOn = !none.includes(err), warnOn = !none.includes(warn);
    tx('sMode', comp ? (v3 ? 'Warmwasser' : 'Heizen') : buh ? 'Heizstab' : pauseOn ? 'Mindestpause' : evu ? 'EVU-Sperre' : 'Standby'); cls('sMode', 'act', comp || buh); cls('sMode', 'bad', evu && !pauseOn && !comp);
    tx('sAnf', anf ? 'an' : 'aus'); cls('sAnf', 'act', anf); cls('sAnf', 'dim', !anf);
    tx('sEvu', !S('evu') || bad.includes(st('evu')) ? '—' : evu ? 'gesperrt' : 'frei'); cls('sEvu', 'bad', evu); cls('sEvu', 'dim', !evu);
    tx('sPause', pauseOn ? (pauseMin != null ? 'noch ' + pauseMin + ' min' : 'aktiv') : 'inaktiv'); cls('sPause', 'act', pauseOn); cls('sPause', 'dim', !pauseOn);
    tx('sErr', !espOn ? 'ESP offline' : errOn ? 'Fehler ' + err : warnOn ? 'Warnung ' + warn : 'keine'); cls('sErr', 'bad', errOn || !espOn); cls('sErr', 'act', warnOn && !errOn); cls('sErr', 'dim', espOn && !errOn && !warnOn);

    // Räume
    let open = 0, valves = 0; const cnt = this._floors.map(() => [0, 0]);
    this._rooms.forEach((r, i) => {
      const c = r.climate ? hass.states[r.climate] : null, a = c ? c.attributes : {};
      const vs = r.valve ? hass.states[r.valve] : null;
      // Ventil: Schalter/Binärsensor (on) oder Ventilöffnung in % (Zahl > 0)
      const vOn = !!vs && (vs.state === 'on' || parseFloat(vs.state) > 0);
      const flowOn = r.valve ? vOn : a.hvac_action ? a.hvac_action === 'heating' : true;
      const ist = r.temperature ? num(hass.states[r.temperature]) : a.current_temperature != null ? Number(a.current_temperature) : null;
      const soll = c && c.state !== 'off' && a.temperature != null ? Number(a.temperature) : null;
      if (r.valve) { valves++; cnt[r.fi][1]++; if (vOn) { open++; cnt[r.fi][0]++; } }
      cls('rv_' + i, 'on', vOn); cls('lp_' + i, 'act', flowOn && !v3);
      q('#loop_' + i).style.stroke = flowOn && !v3 ? hkCol(mid(lw, ret), dark) : 'var(--ea-line)';
      tx('ri_' + i, ist == null ? '—' : fx(ist) + '°');
      tx('rz_' + i, soll == null ? (c && c.state === 'off' ? 'aus' : '') : 'Soll ' + fx(soll));
      tx('rs_' + i, !r.valve ? '' : vOn ? 'Ventil offen' : 'Ventil zu'); cls('rs_' + i, 'act', vOn);
      const d = ist != null && soll != null ? ist - soll : null, room = q('#room_' + i);
      ['cold', 'ok', 'warm', 'hot'].forEach(k => room.classList.remove(k));
      if (d != null) room.classList.add(d < -0.5 ? 'cold' : d <= 0.5 ? 'ok' : d <= 1.5 ? 'warm' : 'hot');
    });
    cnt.forEach((c, i) => tx('cnt_' + i, c[1] ? c[0] + ' von ' + c[1] + ' Ventilen offen' : ''));
    tx('sHouse', [E.anf ? (anf ? 'Anforderung an' : 'keine Anforderung') : '', valves ? open + ' von ' + valves + ' Ventilen offen' : ''].filter(Boolean).join(' · '));

    // Link zur ESPAltherma-Weboberfläche
    const ip = S('esp') && S('esp').attributes.IP, lnk = q('#lnk');
    const ipOk = /^[0-9a-zA-Z.:-]+$/.test(ip || '');
    lnk.hidden = !ipOk; if (ipOk) lnk.href = 'http://' + ip + '/';

    // Tageswerte
    const starts = n('starts'), runH = n('runH');
    const hm = h => { if (h == null) return '—'; const m = Math.round(h * 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; };
    const avg = starts > 0 && runH != null ? runH * 60 / starts : null;
    const fig = (key, k, v, unit, s, c) => `<div data-key="${key}"><div class="k">${k}</div><div class="v${c ? ' ' + c : ''}">${v}${unit ? `<small>${unit}</small>` : ''}</div><div class="s">${s}</div></div>`;
    let h = fig('starts', 'Verdichterstarts heute', fx(starts, 0), '', 'letzte Stunde: ' + fx(n('startsH'), 0), starts == null ? '' : starts <= 15 ? 'good' : starts <= 25 ? 'mid' : 'bad');
    h += fig('runH', 'Laufzeit heute', hm(runH), '', avg != null ? 'Ø ' + Math.round(avg) + ' min je Start' : '', avg == null ? '' : avg >= 30 ? 'good' : avg >= 15 ? 'mid' : 'bad');
    h += fig('copDay', 'COP heute', fx(n('copDay'), 2), '', 'Heizen ' + fx(n('copHeat'), 2) + ' · WW ' + fx(n('copDhw'), 2));
    h += fig('energy', 'Strom heute', fx(n('energy')), 'kWh', hkEsc(this._config.heat_source || 'Wärmepumpe'));
    if (h !== this._todayHtml) { q('#today').innerHTML = h; this._todayHtml = h; }
  }

  getCardSize() { return 14; }
  getGridOptions() { return { columns: 'full', rows: 'auto' }; }
  static getStubConfig() { return { title: 'Heizung', floors: [{ name: 'Erdgeschoss', rooms: [{ name: 'Wohnzimmer', climate: 'climate.wohnzimmer' }] }] }; }
}
if (!customElements.get('heizung-kombi-card')) customElements.define('heizung-kombi-card', HeizungKombiCard);
window.customCards = window.customCards || [];
if (!window.customCards.find(c => c.type === 'heizung-kombi-card')) window.customCards.push({ type: 'heizung-kombi-card', name: 'Heizung (Kombi)', description: 'Rotex HPSU + Heizkreise in einer Zeichnung' });
console.info('heizung-kombi-card ' + HK_VERSION);
