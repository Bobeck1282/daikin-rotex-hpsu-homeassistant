// Heizungsbilanz-Karte – Tagesbilanz heute + letzte Tage (Strom, Wärme, COP, Kosten, Starts, Warmwasser, Heizstab)
//
//   type: custom:heizung-bilanz-card
//   title: Heizungsbilanz   (optional)
//   days: 5                 (optional, abgeschlossene Tage; Starts/Laufzeit reichen nur so weit wie der Recorder, Standard 10 Tage)
//   room_target: 23.5       (optional, Raumtemperatur für "kWh je K")
//   heater_kw: 9            (optional, Leistung des Heizstabs in kW)
//   entities: { … }         (optional, überschreibt die Vorgaben in HB_ENT; null blendet einen Wert aus)
//
// Abgeschlossene Tage kommen aus der Langzeitstatistik bzw. dem Verlauf, der laufende Tag aus den *_heute-Sensoren. Neu geladen alle 10 min.
const HB_VERSION = '1.1.0';

const HB_ENT = {
  strom: 'sensor.rotex_strom_heute',
  stromH: 'sensor.rotex_strom_heizen_gesamt', stromW: 'sensor.rotex_strom_warmwasser_gesamt',
  waermeH: 'sensor.rotex_warme_heizen_gesamt', waermeW: 'sensor.rotex_warme_warmwasser_gesamt',
  kosten: 'sensor.heizung_kosten_gesamt', kostenT: null /* optional: Kosten nur für den Netzbezug */,
  aussen: 'sensor.rotex_aussentemperatur', tank: 'sensor.espaltherma_dhw_tank_temp',
  // Live-Werte für heute
  tStromH: 'sensor.rotex_strom_heizen_heute', tStromW: 'sensor.rotex_strom_warmwasser_heute',
  tWaermeH: 'sensor.rotex_warme_heizen_heute', tWaermeW: 'sensor.rotex_warme_warmwasser_heute',
  tKosten: 'sensor.heizung_kosten_heute', tKostenT: null,
  // nur Verlauf (keine Langzeitstatistik)
  starts: 'sensor.rotex_verdichterstarts_heute', lauf: 'sensor.rotex_verdichterlaufzeit_heute',
  buh: 'binary_sensor.rotex_heizstab_lauft', v3: 'binary_sensor.rotex_warmwasserbereitung',
};

const HB_STYLE = `
ha-card{padding:14px 16px 10px;font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,sans-serif));color:var(--primary-text-color)}
.hd{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}
.hd h2{font-size:16px;font-weight:600;margin:0}
.hd span{font-size:12px;color:var(--secondary-text-color)}
.wrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap}
th{font-size:11.5px;font-weight:600;color:var(--secondary-text-color);text-align:right;padding:4px 8px;border-bottom:1px solid var(--divider-color);vertical-align:bottom}
th:first-child,td:first-child{text-align:left}
td{text-align:right;padding:6px 8px;border-bottom:1px solid color-mix(in srgb,var(--divider-color) 50%,transparent)}
td small{display:block;font-size:11px;color:var(--secondary-text-color);font-weight:400}
tr.today td{background:color-mix(in srgb,var(--primary-color) 9%,transparent)}
tr.sum td{font-weight:600;border-top:2px solid var(--divider-color);border-bottom:none}
.good{color:#43a047}.mid{color:#ef8a17}.bad{color:#e0433a}.dim{color:var(--secondary-text-color)}
.ft{font-size:11px;color:var(--secondary-text-color);margin-top:8px;line-height:1.45}
.err{color:var(--error-color);font-size:13px}`;

class HeizungBilanzCard extends HTMLElement {
  setConfig(c) {
    this._c = Object.assign({ days: 5, room_target: 23.5, heater_kw: 9, title: 'Heizungsbilanz' }, c || {});
    this._e = Object.assign({}, HB_ENT, this._c.entities || {});
  }

  set hass(h) {
    this._hass = h;
    if (!this._root) {
      this._root = this.attachShadow({ mode: 'open' });
      this._root.innerHTML = `<style>${HB_STYLE}</style><ha-card><div class="hd"><h2></h2><span id="st">lädt …</span></div><div class="wrap" id="tb"></div><div class="ft" id="ft"></div></ha-card>`;
      this._root.querySelector('h2').textContent = this._c.title;
    }
    const now = Date.now();
    if (!this._loading && (!this._t || now - this._t > 600000)) this._load();
    else if (this._data && (!this._lp || now - this._lp > 30000)) { this._lp = now; this._render(); }
  }

  _days() {
    const out = [], n = this._c.days;
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    for (let i = n; i >= 0; i--) { const a = new Date(d0); a.setDate(a.getDate() - i); const b = new Date(a); b.setDate(b.getDate() + 1); out.push([a, b]); }
    return out;
  }

  async _load() {
    this._loading = true;
    const E = this._e, days = this._days(), start = days[0][0], end = days[days.length - 1][1];
    try {
      const stats = await this._hass.callWS({
        type: 'recorder/statistics_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        statistic_ids: [E.strom, E.stromH, E.stromW, E.waermeH, E.waermeW, E.kosten, E.kostenT, E.aussen, E.tank].filter(Boolean),
        period: 'day', types: ['change', 'mean', 'min'],
      });
      const hist = await this._hass.callWS({
        type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        entity_ids: [E.starts, E.lauf, E.buh, E.v3].filter(Boolean), minimal_response: true, no_attributes: true, significant_changes_only: false,
      });
      this._data = { days, stats, hist };
      this._t = Date.now(); this._lp = this._t;
      this._render();
    } catch (e) {
      console.error('heizung-bilanz-card', e);
      this._root.getElementById('tb').innerHTML = `<div class="err">Daten konnten nicht geladen werden: ${e && e.message || e}</div>`;
      this._t = Date.now() - 540000; // in 1 min erneut versuchen
    }
    this._loading = false;
  }

  _render() {
    const { days, stats, hist } = this._data, E = this._e, C = this._c, h = this._hass;
    const ms = v => typeof v === 'number' ? (v < 1e11 ? v * 1000 : v) : new Date(v).getTime();
    const stat = (id, a, key) => { const r = (stats[id] || []).find(x => Math.abs(ms(x.start) - a.getTime()) < 3 * 3600e3); return r && r[key] != null ? r[key] : null; };
    const live = id => { const s = h.states[id]; const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; };
    const pts = id => (hist[id] || []).map(p => ({ t: ms(p.lu != null ? p.lu : p.lc), s: p.s }));
    const maxIn = (id, a, b) => { let m = null; for (const p of pts(id)) if (p.t >= a && p.t < b) { const v = parseFloat(p.s); if (!isNaN(v)) m = m == null ? v : Math.max(m, v); } return m; };
    const onTime = (id, a, b, now) => { // Stunden an, Anzahl Einschaltvorgänge
      const P = pts(id); let hrs = 0, cnt = 0, prev = null;
      for (let i = 0; i < P.length; i++) {
        const t0 = P[i].t, t1 = i + 1 < P.length ? P[i + 1].t : Math.min(b, now);
        const s0 = Math.max(t0, a), s1 = Math.min(t1, b);
        if (P[i].s === 'on') { if (s1 > s0) hrs += (s1 - s0) / 3600e3; if (t0 >= a && t0 < b && prev !== 'on') cnt++; }
        if (!['unavailable', 'unknown'].includes(P[i].s)) prev = P[i].s;
      }
      return [hrs, cnt];
    };
    const fx = (v, d = 1) => v == null || isNaN(v) ? '—' : Number(v).toFixed(d).replace('.', ',');
    const eur = v => v == null ? '—' : fx(v, 2) + ' €';
    const hm = x => { if (x == null) return '—'; const m = Math.round(x * 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; };
    const div = (a, b) => a != null && b != null && b > 0.05 ? a / b : null;
    const now = Date.now(), wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

    const rows = days.map(([a, b], i) => {
      const today = i === days.length - 1;
      const r = {
        label: today ? 'Heute' : wd[a.getDay()] + ' ' + a.getDate() + '.' + (a.getMonth() + 1) + '.', today,
        strom: today ? live(E.strom) : stat(E.strom, a, 'change'),
        sH: today ? live(E.tStromH) : stat(E.stromH, a, 'change'), sW: today ? live(E.tStromW) : stat(E.stromW, a, 'change'),
        wH: today ? live(E.tWaermeH) : stat(E.waermeH, a, 'change'), wW: today ? live(E.tWaermeW) : stat(E.waermeW, a, 'change'),
        k: today ? live(E.tKosten) : stat(E.kosten, a, 'change'), kT: today ? live(E.tKostenT) : stat(E.kostenT, a, 'change'),
        aussen: stat(E.aussen, a, 'mean'), tankMin: stat(E.tank, a, 'min'),
        starts: today ? live(E.starts) : maxIn(E.starts, a.getTime(), b.getTime()),
        lauf: today ? live(E.lauf) : maxIn(E.lauf, a.getTime(), b.getTime()),
      };
      if (today) { const am = stat(E.aussen, a, 'mean'); r.aussen = am != null ? am : live(E.aussen); }
      [r.buhH, r.buhN] = onTime(E.buh, a.getTime(), b.getTime(), now);
      [, r.ww] = onTime(E.v3, a.getTime(), b.getTime(), now);
      r.w = r.wH != null || r.wW != null ? (r.wH || 0) + (r.wW || 0) : null;
      r.cop = div(r.w, r.strom); r.copH = div(r.wH, r.sH); r.copW = div(r.wW, r.sW);
      r.perK = r.aussen != null && r.strom != null && !today ? r.strom / Math.max(1, C.room_target - r.aussen) : null;
      r.avg = r.starts > 0 && r.lauf != null ? r.lauf * 60 / r.starts : null;
      return r;
    });

    // Summe/Ø über die abgeschlossenen Tage
    const done = rows.filter(r => !r.today), S = k => { const v = done.map(r => r[k]).filter(x => x != null); return v.length ? v.reduce((p, q) => p + q, 0) : null; };
    const sum = { label: 'Summe ' + done.length + ' Tage', sum: true };
    ['strom', 'sH', 'sW', 'wH', 'wW', 'w', 'k', 'kT', 'starts', 'lauf', 'buhH', 'buhN', 'ww'].forEach(k => sum[k] = S(k));
    const aV = done.map(r => r.aussen).filter(x => x != null); sum.aussen = aV.length ? aV.reduce((p, q) => p + q, 0) / aV.length : null;
    const tV = done.map(r => r.tankMin).filter(x => x != null); sum.tankMin = tV.length ? Math.min(...tV) : null;
    sum.cop = div(sum.w, sum.strom); sum.copH = div(sum.wH, sum.sH); sum.copW = div(sum.wW, sum.sW);
    const kd = done.filter(r => r.aussen != null && r.strom != null);
    sum.perK = kd.length ? kd.reduce((p, r) => p + r.strom, 0) / kd.reduce((p, r) => p + Math.max(1, C.room_target - r.aussen), 0) : null;
    sum.avg = sum.starts > 0 && sum.lauf != null ? sum.lauf * 60 / sum.starts : null;
    const perKavg = sum.perK;

    const cCop = v => v == null ? '' : v >= 3.2 ? 'good' : v >= 2.6 ? 'mid' : 'bad';
    const cSt = (v, n) => v == null ? '' : v <= 15 * n ? 'good' : v <= 25 * n ? 'mid' : 'bad';
    const cK = v => v == null || perKavg == null ? '' : v <= perKavg * 0.95 ? 'good' : v >= perKavg * 1.05 ? 'bad' : '';
    const td = r => {
      const n = r.sum ? done.length : 1;
      return `<tr class="${r.today ? 'today' : r.sum ? 'sum' : ''}">
<td>${r.label}</td>
<td>${r.aussen == null ? '—' : fx(r.aussen) + ' °C'}${r.sum ? '<small>Ø</small>' : ''}</td>
<td>${fx(r.strom)} kWh<small>H ${fx(r.sH)} · WW ${fx(r.sW)}</small></td>
<td>${fx(r.w)} kWh<small>H ${fx(r.wH)} · WW ${fx(r.wW)}</small></td>
<td class="${cCop(r.cop)}">${fx(r.cop, 2)}<small>H ${fx(r.copH, 2)} · WW ${fx(r.copW, 2)}</small></td>
<td>${eur(r.k)}${E.kostenT ? `<small>tatsächl. ${eur(r.kT)}</small>` : ''}</td>
<td class="${r.sum ? '' : cK(r.perK)}">${fx(r.perK, 2)}${r.sum ? '<small>Ø</small>' : ''}</td>
<td class="${cSt(r.starts, n)}">${fx(r.starts, 0)}<small>${hm(r.lauf)}${r.avg != null ? ' · Ø ' + Math.round(r.avg) + ' min' : ''}</small></td>
<td>${fx(r.ww, 0)}<small>min ${r.tankMin == null ? '—' : fx(r.tankMin) + ' °C'}</small></td>
<td class="${r.buhH > 0.01 ? 'bad' : 'dim'}">${r.buhH > 0.01 ? hm(r.buhH) : '—'}<small>${r.buhH > 0.01 ? '≈ ' + fx(r.buhH * C.heater_kw) + ' kWh' : 'aus'}</small></td>
</tr>`;
    };
    const head = `<tr><th>Tag</th><th>Außen</th><th>Strom<br>gesamt</th><th>Wärme<br>gesamt</th><th>COP</th><th>Kosten<br>(Netzpreis)</th><th>kWh je K</th><th>Starts<br>Laufzeit</th><th>WW-<br>Ladungen</th><th>Heizstab</th></tr>`;
    const html = `<table>${head}${rows.slice().reverse().map(td).join('')}${td(sum)}</table>`;
    const tb = this._root.getElementById('tb');
    if (tb.innerHTML !== html) tb.innerHTML = html;
    const t = new Date(this._t);
    this._root.getElementById('st').textContent = 'Stand ' + t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' · heute live';
    this._root.getElementById('ft').innerHTML = `H = Heizen, WW = Warmwasser. kWh je K = Strom ÷ (${fx(C.room_target)} °C − Außen Ø): je kleiner, desto sparsamer, unabhängig vom Wetter (grün/rot = 5 % besser/schlechter als der Schnitt). `
      + `Heizstab-Strom geschätzt mit ${fx(C.heater_kw, 0)} kW. Starts/Laufzeit aus dem Verlauf (nur so lange, wie der Recorder speichert).`;
  }

  getCardSize() { return 6; }
  getGridOptions() { return { columns: 'full', rows: 'auto' }; }
}
if (!customElements.get('heizung-bilanz-card')) customElements.define('heizung-bilanz-card', HeizungBilanzCard);
window.customCards = window.customCards || [];
if (!window.customCards.find(c => c.type === 'heizung-bilanz-card')) window.customCards.push({ type: 'heizung-bilanz-card', name: 'Heizungsbilanz', description: 'Tagesbilanz: heute + letzte Tage' });
console.info('heizung-bilanz-card ' + HB_VERSION);
