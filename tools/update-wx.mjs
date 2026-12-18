// Sækir veður, snjóflóðahættu og stöðu lyfta/brekkna í Sölden og Gurgl og skrifar wx.json.
// Keyrir í GitHub Actions (sjá .github/workflows/wx.yml). Engir aukapakkar: Node 20+.
// Ef gagnalind bregst er eldri gildum úr wx.json haldið, svo appið tæmist aldrei.
// Svæðislyklar (id) eru þeir sömu og í VT27-kóðanum: vt = Sölden, me = Jöklarnir, co = Gurgl.
import { readFile, writeFile } from "node:fs/promises";

const TZ = "Europe/Vienna";
const UA = { "user-agent": "Solden26-skidaferdaapp (+https://gudnitho.github.io/Solden26/)", "accept-language": "en" };
const PTS = {
  vt: { name: "Sölden", pts: [[46.9686, 11.0074, 1377, "Sölden 1.377 m"], [46.9358, 10.9750, 3058, "Gaislachkogl 3.058 m"]] },
  me: { name: "Jöklarnir", pts: [[46.9380, 10.9320, 2675, "Rettenbach 2.675 m"], [46.9240, 10.9180, 3340, "Schwarze Schneid 3.340 m"]] },
  co: { name: "Gurgl", pts: [[46.8710, 11.0270, 1907, "Obergurgl 1.907 m"], [46.8800, 11.0650, 3030, "Wurmkogl 3.030 m"]] },
};
// snjóflóðasvæði Tíról (heiti í EAWS-gögnum) sem ná yfir Ötztal
const AVA = /ötztal|oetztal|gurgl|weißkugel|weisskugel|geigen|venter|glockturm|kauner/i;
const DW = ["Sun", "Mán", "Þri", "Mið", "Fim", "Fös", "Lau"], DIRS = ["N", "NA", "A", "SA", "S", "SV", "V", "NV"];

const log = (...a) => console.log(...a);
async function get(url, type = "json", tries = 2) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(r.status + " " + url);
      return type === "json" ? await r.json() : await r.text();
    } catch (e) { if (i === tries - 1) { log("VILLA:", e.message); return null } await new Promise(r => setTimeout(r, 3000)) }
  }
}
const rd = v => typeof v === "number" ? Math.round(v) : null;
function ic(c) { if (typeof c !== "number") return null; if (c === 0) return "sol"; if (c <= 2) return "lettskyjad"; if (c === 3) return "skyjad"; if (c === 45 || c === 48) return "thoka"; if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snjokoma"; if (c >= 51) return "rigning"; return "skyjad" }
function localParts(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: `${p.year}-${p.month}-${p.day}T${p.hour}:00`, h: +p.hour };
}
function isoWithOffset(d = new Date()) {
  const L = localParts(d), m = new Intl.DateTimeFormat("en", { timeZone: TZ, timeZoneName: "longOffset" }).formatToParts(d).find(x => x.type === "timeZoneName").value.replace("GMT", "") || "+00:00";
  const mm = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, minute: "2-digit" }).format(d).padStart(2, "0");
  return `${L.hour.slice(0, 13)}:${mm}:00${m}`;
}
export const norm = t => String(t || "").toLowerCase().replace(/ß/g, "ss").replace(/ü/g, "u").replace(/ue/g, "u").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

// ---------- 1. Veðurspá (Open-Meteo) ----------
async function weather(prev) {
  const now = localParts();
  const out = [];
  for (const [id, R] of Object.entries(PTS)) {
    const old = (prev.resorts || []).find(r => r.id === id) || {};
    const J = [];
    for (const p of R.pts) {
      J.push(await get(`https://api.open-meteo.com/v1/forecast?latitude=${p[0]}&longitude=${p[1]}&elevation=${p[2]}&hourly=temperature_2m,snowfall,weather_code,wind_speed_10m,wind_direction_10m,freezing_level_height&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max&timezone=${encodeURIComponent(TZ)}&past_days=1&forecast_days=7`));
    }
    if (J.some(j => !j || !j.hourly)) { log("Veðurspá vantar fyrir", id, "– eldri gildum haldið"); out.push(old.id ? old : { id, name: R.name, levels: R.pts.map(p => ({ name: p[3] })), forecast: [] }); continue }
    const levels = R.pts.map((p, li) => {
      const j = J[li], h = j.hourly, t = h.time, today = j.daily.time[1];
      let i = t.indexOf(now.hour); if (i < 0) i = t.length - 1;
      const iam = t.indexOf(today + "T09:00"), ipm = t.indexOf(today + "T15:00");
      let f = 0; for (let x = Math.max(0, i - 23); x <= i; x++) f += h.snowfall[x] || 0;
      const ws = h.wind_speed_10m[i], wd = h.wind_direction_10m[i];
      const ol = (old.levels || [])[li] || {};
      return { name: p[3], temp_am: rd(h.temperature_2m[iam]), temp_pm: rd(h.temperature_2m[ipm]), icon_am: ic(h.weather_code[iam]), icon_pm: ic(h.weather_code[ipm]), sky: "",
        wind: typeof ws === "number" ? Math.round(ws) + " km/klst" + (typeof wd === "number" ? " " + DIRS[Math.round(wd / 45) % 8] : "") : "", fresh_cm: Math.round(f), depth_cm: ol.depth_cm ?? null };
    });
    const v = J[0].daily, top = J[1].daily, fc = []; let sn = 0;
    for (let d = 1; d < v.time.length && fc.length < 6; d++) {
      const dt = new Date(v.time[d] + "T12:00:00Z");
      fc.push({ date: v.time[d], day: DW[dt.getUTCDay()], icon: ic(v.weather_code[d]), snow_cm: rd(top.snowfall_sum[d]), t_min: rd(v.temperature_2m_min[d]), t_max: rd(v.temperature_2m_max[d]), wind: rd(top.wind_speed_10m_max[d]) });
      if (d <= 3) sn += top.snowfall_sum[d] || 0;
    }
    const fz = J[0].hourly.freezing_level_height, ix = J[0].hourly.time.indexOf(now.hour), fzv = fz[ix < 0 ? fz.length - 1 : ix];
    out.push({ id, name: R.name, snow_next_cm: Math.round(sn), snow_days: 3, avalanche: old.avalanche ?? null, freezing_m: typeof fzv === "number" ? Math.round(fzv / 50) * 50 : null, levels, forecast: fc });
  }
  return out;
}

// ---------- 2. Snjóflóðahætta (EAWS / avalanche.report, Tíról AT-07) ----------
const LV = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 };
async function avalanche(resorts) {
  const L = localParts(), dates = [L.date, new Date(Date.now() - 864e5).toISOString().slice(0, 10)];
  if (L.h >= 17) dates.unshift(new Date(Date.now() + 864e5).toISOString().slice(0, 10));
  let bulletins = [];
  for (const d of dates) {
    const j = await get(`https://static.avalanche.report/eaws_bulletins/${d}/${d}-AT-07.raw.json`, "json", 1);
    if (j && Array.isArray(j.bulletins)) { bulletins = j.bulletins; log("Snjóflóðaspá AT-07", d, j.bulletins.length); break }
  }
  let best = null;
  for (const b of bulletins) {
    const names = (b.regions || []).map(x => `${x.name || ""} ${x.regionID || ""}`).join(" ");
    if (!AVA.test(names)) continue;
    for (const dr of b.dangerRatings || []) { const v = LV[dr.mainValue]; if (v && (best == null || v > best)) best = v }
  }
  if (best != null) resorts.forEach(r => { r.avalanche = best });
}

// ---------- 3. Lyftur, brekkur og snjódýpt (Intermaps) ----------
// lykill í appinu -> regla á heiti lyftunnar í Intermaps-gögnunum (forskeyti eins og "8EUB" eða "SL" eru tekin af)
const LIFTKEYS = {
  giggijoch: /^giggijoch(bahn)?$/, giggi_mini: /minilift|minigiggijoch/, rotkogl: /hochsoldenrotkogl|rotkogl/, langegg: /langegg/, silberbrunnl: /silberbr/, hainbachkar: /hainbachkar/,
  rosskirpl: /rosskirpl|rosskirpl/, seekogl: /seekogl/, einzeiger: /einzeiger/, schwarzkogl: /schwarzkogl/, gletscherexpress: /gletscherexpress/,
  gaislach1: /gaislachkogl(bahn)?i$|gaislachkogl1$/, gaislach2: /gaislachkogl(bahn)?ii$|gaislachkogl2$/, gratl: /gratl/, heidebahn: /heide/, wasserkar: /wasserkar/,
  innerwald: /innerwald/, gaislachalm: /gaislachalm/, zentrum: /zentrumshuttle|zentrum/,
  schwarzeschneid1: /schwarzeschneid(bahn)?i$/, schwarzeschneid2: /schwarzeschneid(bahn)?ii$/, tiefenbach: /tiefenbach(bahn)?$/, seiterkar: /seiterkar/, mutkogl: /mutkogl/, karleskogl: /karleskogl/, seiterjochl: /seiterj/,
  // Gurgl
  g_hohemut1: /hohemut(bahn)?i$/, g_hohemut2: /hohemut(bahn)?ii$/, g_festkogl: /festkogl/, g_topexpress: /topexpress/, g_wurmkogl1: /wurmkogl(bahn)?i$|bubblewurmkogl/, g_wurmkogl2: /wurmkogl(bahn)?ii$/,
  g_kirchenkar: /kirchenkar/, g_steinmann: /steinmann/, g_rosskar: /rosskar/, g_schermer: /schermer/,
};
function stripType(t) { return String(t || "").replace(/^\s*(\d+\s*)?(EUB|SK|SB|KSB|SL|3S|PB|GB|ZUB|FB|DSB|6SK|8SK|4SK|BB|TB)\b\.?\s*/i, "").replace(/^\s*[A-Z]\d{2}\s+/, "") }
function st(s) { s = String(s || "").toLowerCase(); if (!s) return null; if (/^open|geöffnet|in betrieb|^1$|true/.test(s)) return "open"; if (/clos|geschlossen|prep|vorbereitung|out of|^0$|false/.test(s)) return "closed"; return null }
function hhmm(v) { const m = String(v || "").match(/(\d{1,2})[:.](\d{2})/); return m ? m[1].padStart(2, "0") + ":" + m[2] : null }
async function intermaps(slugs, prefix) {
  for (const slug of slugs) {
    const j = await get(`https://winter.intermaps.com/${slug}/data?lang=en`, "json", 1);
    if (!j) continue;
    const items = [];
    const walk = (o, kind) => { if (Array.isArray(o)) o.forEach(x => walk(x, kind)); else if (o && typeof o === "object") { if (o.popup && (o.popup.title || o.title)) items.push([o, kind]); else Object.values(o).forEach(x => walk(x, kind)) } };
    if (Array.isArray(j.lifts) || Array.isArray(j.slopes)) { walk(j.lifts || [], "lift"); walk(j.slopes || j.runs || [], "run") } else walk(j, null);
    const lifts = {}, runs = {}, hours = {}, cnt = { lifts_open: 0, lifts_total: 0, runs_open: 0, runs_total: 0 };
    for (const [it, kind] of items) {
      const p = it.popup || {}, title = p.title || it.title || "", s = st(p.status ?? it.status), type = String(p["lynx-type"] || it.type || "").toLowerCase(), id = String(it.id || "");
      const isRun = kind ? kind === "run" : (type === "slope" || /^R_/.test(id) || /slope|piste|ski ?route/i.test((p.subtitle || "") + " " + title));
      const isLift = kind ? kind === "lift" : (!isRun && /^L_/.test(id));
      if (isRun) {
        const n = String(p.number || (title.match(/(\d{1,3}[a-z]?)\b/i) || [])[1] || "").toLowerCase();
        cnt.runs_total++; if (s === "open") cnt.runs_open++;
        if (n) { const k = prefix + n; runs[k] = runs[k] === "open" ? "open" : (s ?? runs[k] ?? null) }
      } else if (isLift) {
        const raw = stripType(title); if (!raw) continue;
        cnt.lifts_total++; if (s === "open") cnt.lifts_open++;
        lifts[raw] = lifts[raw] === "open" ? "open" : (s ?? lifts[raw] ?? null);
        const info = p.info || {}, a = hhmm(info["opening-hours-from"]), b = hhmm(info["opening-hours-to"]);
        if (a && b) hours[raw] = a + "-" + b;
      }
    }
    // snjódýpt ef hún er í gögnunum (leitað að reitum með "snow" í nafninu)
    const snow = {};
    const sw = (o, path) => { if (Array.isArray(o)) o.forEach((x, i) => sw(x, path + "." + i)); else if (o && typeof o === "object") Object.entries(o).forEach(([k, v]) => { if (/snow|schnee/i.test(k) && (typeof v === "number" || typeof v === "string") && String(v).length < 40) snow[path + "." + k] = v; sw(v, path + "." + k) }) };
    sw(j, "");
    log("Intermaps", slug, cnt, "snjóreitir:", Object.keys(snow).length);
    if (cnt.lifts_total) return { slug, lifts, runs, hours, cnt, snow, keys: Object.keys(j).slice(0, 20) };
  }
  return null;
}
function keyed(raw, rawHours) {
  const L = {}, H = {}, byNorm = Object.entries(raw).map(([t, s]) => [norm(t), t, s]);
  for (const [k, re] of Object.entries(LIFTKEYS)) {
    const hit = byNorm.filter(([n]) => re.test(n));
    if (!hit.length) continue;
    L[k] = hit.some(h => h[2] === "open") ? "open" : (hit.find(h => h[2]) || [])[2] ?? null;
    const hh = hit.map(h => rawHours[h[1]]).find(Boolean); if (hh) H[k] = hh;
  }
  return { L, H };
}
function snowDepth(snow) {
  // reynt að lesa "dalur/fjall" (valley/mountain) úr reitunum; annars null
  const ent = Object.entries(snow).map(([k, v]) => [k.toLowerCase(), typeof v === "number" ? v : parseFloat(String(v).replace(",", "."))]).filter(([, v]) => isFinite(v) && v >= 0 && v < 900);
  const pick = re => { const e = ent.find(([k]) => re.test(k)); return e ? Math.round(e[1]) : null };
  return { valley: pick(/valley|tal|min|low/), mountain: pick(/mountain|berg|max|high|top/) };
}

// ---------- 4. Texti og saga ----------
function seasonText(sS, sG, resorts) {
  const parts = [];
  if (sS && sS.cnt) parts.push(`Sölden: ${sS.cnt.lifts_open} af ${sS.cnt.lifts_total} lyftum opnar` + (sS.cnt.runs_total ? ` og ${sS.cnt.runs_open} af ${sS.cnt.runs_total} brekkum.` : "."));
  if (sG && sG.cnt) parts.push(`Gurgl: ${sG.cnt.lifts_open} af ${sG.cnt.lifts_total} lyftum opnar.`);
  const so = resorts.find(r => r.id === "vt");
  if (so && so.levels[1] && so.levels[1].depth_cm != null) parts.push(`Snjódýpt í Sölden: ${so.levels[0].depth_cm ?? "–"} cm niðri og ${so.levels[1].depth_cm} cm uppi.`);
  return parts.join(" ");
}
function noteText(resorts) {
  const so = resorts.find(r => r.id === "vt"), out = [];
  if (so && so.snow_next_cm) out.push(`Um ${so.snow_next_cm} cm af nýjum snjó spáð á toppana næstu 3 daga.`);
  const av = Math.max(...resorts.map(r => r.avalanche || 0));
  if (av) out.push(`Snjóflóðahætta ${av}/5.`);
  return out.join(" ");
}
function seasonOf(date) { const y = +date.slice(0, 4), m = +date.slice(5, 7); return m >= 8 ? `${y}/${String(y + 1).slice(2)}` : `${y - 1}/${String(y).slice(2)}` }

// ---------- keyrsla ----------
const prev = JSON.parse(await readFile("wx.json", "utf8").catch(() => "{}"));
const resorts = await weather(prev);
await avalanche(resorts);
const sS = await intermaps(["soelden"], "");
const sG = await intermaps(["obergurgl", "gurgl", "obergurgl-hochgurgl", "obergurgl_hochgurgl", "oetztal_gurgl"], "g");
let status = prev.status || null;
if (sS || sG) {
  const raw = Object.assign({}, sS ? sS.lifts : {}, sG ? Object.fromEntries(Object.entries(sG.lifts).map(([k, v]) => ["Gurgl " + k, v])) : {});
  const rawH = Object.assign({}, sS ? sS.hours : {}, sG ? Object.fromEntries(Object.entries(sG.hours).map(([k, v]) => ["Gurgl " + k, v])) : {});
  const k1 = keyed(sS ? sS.lifts : {}, sS ? sS.hours : {}), k2 = keyed(sG ? sG.lifts : {}, sG ? sG.hours : {});
  // Gurgl-lyklar (g_) eingöngu úr Gurgl-gögnum og öfugt
  const L = {}, H = {};
  Object.entries(k1.L).forEach(([k, v]) => { if (!k.startsWith("g_")) L[k] = v }); Object.entries(k1.H).forEach(([k, v]) => { if (!k.startsWith("g_")) H[k] = v });
  Object.entries(k2.L).forEach(([k, v]) => { if (k.startsWith("g_")) L[k] = v }); Object.entries(k2.H).forEach(([k, v]) => { if (k.startsWith("g_")) H[k] = v });
  status = { updated: isoWithOffset(), lifts: L, runs: Object.assign({}, sS ? sS.runs : {}, sG ? sG.runs : {}), hours: H, all: raw, allHours: rawH,
    counts: { soelden: sS ? sS.cnt : null, gurgl: sG ? sG.cnt : null }, src: { soelden: sS && sS.slug, gurgl: sG && sG.slug } };
  const dS = sS ? snowDepth(sS.snow) : {}, dG = sG ? snowDepth(sG.snow) : {};
  const so = resorts.find(r => r.id === "vt"), gu = resorts.find(r => r.id === "co");
  if (so && dS.valley != null) so.levels[0].depth_cm = dS.valley; if (so && dS.mountain != null) so.levels[1].depth_cm = dS.mountain;
  if (gu && dG.valley != null) gu.levels[0].depth_cm = dG.valley; if (gu && dG.mountain != null) gu.levels[1].depth_cm = dG.mountain;
  status.debug = { soeldenKeys: sS && sS.keys, soeldenSnow: sS && Object.fromEntries(Object.entries(sS.snow).slice(0, 30)), gurglSnow: sG && Object.fromEntries(Object.entries(sG.snow).slice(0, 15)) };
}
const today = localParts().date;
let hist = Array.isArray(prev.hist) ? prev.hist.filter(h => h[1] !== today) : [];
const so = resorts.find(r => r.id === "vt");
if (so && so.levels[1] && typeof so.levels[1].depth_cm === "number") hist.push([seasonOf(today), today, so.levels[1].depth_cm, so.levels[0].depth_cm ?? null]);
hist = hist.slice(-150);
const wx = Object.assign({}, prev, {
  updated: isoWithOffset(),
  season: seasonText(sS, sG, resorts),
  note: noteText(resorts),
  resorts,
  status,
  hist,
  sources: ["Open-Meteo", "Bergbahnen Sölden / Gurgl (Intermaps)", "avalanche.report (EAWS)"],
});
await writeFile("wx.json", JSON.stringify(wx, null, 1) + "\n");
log("wx.json skrifað", wx.updated);
