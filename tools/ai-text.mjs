// Valfrjálst: lætur Claude skrifa veðuryfirlit og tillögu dagsins á íslensku beint í wx.json (answers, answersAt, suggest).
// Keyrir aðeins ef leyniorðið ANTHROPIC_API_KEY er skráð (Settings → Secrets and variables → Actions).
// Appið notar svörin aðeins ef þau eru skrifuð sama dag (austurrískur tími); annars reiknar það textana sjálft úr spánni.
import { readFile, writeFile } from "node:fs/promises";

const KEY = process.env.ANTHROPIC_API_KEY;
if (!KEY) { console.log("Enginn ANTHROPIC_API_KEY – svörum í wx.json ekki breytt."); process.exit(0) }
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const FORCE = process.env.FORCE_AI === "true";
const MIN_AGE_H = +(process.env.AI_MIN_AGE_H || 10);

const wx = JSON.parse(await readFile("wx.json", "utf8"));
const age = wx.answersAt ? (Date.now() - new Date(wx.answersAt).getTime()) / 36e5 : 999;
if (!FORCE && age < MIN_AGE_H) { console.log(`Svörin eru ${age.toFixed(1)} klst. gömul – bíður.`); process.exit(0) }

const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna", dateStyle: "short", timeStyle: "short" }).format(new Date());
const today = now.slice(0, 10);
const tomorrow = new Date(Date.parse(today + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
const firstSki = "2026-12-27", lastSki = "2027-01-01";
const sugDate = tomorrow < firstSki ? firstSki : tomorrow;
const AREAS = ["giggi", "gaislach", "gletscher", "big3", "gurgl", "thoka"];

const PLAN = `Ferðin: 26. des 2026 – 2. jan 2027. Gisting: Hotel Tyrolerhof, Dorfstraße 70, í miðbæ Sölden (1.377 m), um 250 m frá Giggijochbahn.
Dagskrá (sjálfgefið svæði, hópurinn getur breytt):
- Lau 26. des: ferðadagur.
- Sun 27. des: skíðadagur 1 – giggi
- Mán 28. des: skíðadagur 2 – gaislach
- Þri 29. des: skíðadagur 3 – gletscher
- Mið 30. des: skíðadagur 4 – gurgl
- Fim 31. des: skíðadagur 5 – big3 (gamlárskvöld um kvöldið)
- Fös 1. jan: skíðadagur 6 – thoka (rólegur nýársdagur)
- Lau 2. jan: heimferð.
Svæði sem hægt er að velja (lykill: lýsing):
giggi: Giggijoch, Rotkogl og Hochsölden (breiðar brekkur, sól síðdegis)
gaislach: Gaislachkogl 3.058 m (brattari, lengri brekkur, sól á morgnana)
gletscher: Rettenbach- og Tiefenbachjökull upp í 3.340 m (hátt og berskjaldað)
big3: BIG3 Rally um alla þrjá 3000 m tindana (langur dagur, aðeins í góðu veðri)
gurgl: Obergurgl-Hochgurgl, um 30 mín. með leigubíl upp dalinn (pantaður kvöldið áður)
thoka: dalbrekkurnar og neðri hlutar fjallanna (þoka, rok, lélegt skyggni)
Regla hópsins: í þoku, roki eða mikilli snjókomu: thoka eða giggi. Í sól og logni: gletscher, big3 eða gaislach. Jöklarnir og Gaislachkogl II loka fyrst í roki.`;

const prompt = `Þú skrifar veðuryfirlit á íslensku fyrir skíðaferða-app íslensks hóps (vanir skíðamenn) í Sölden og Gurgl í Ötztal, Austurríki.
Klukkan í Austurríki er ${now}. Í dag er ${today}.

${PLAN}

Nýjustu gögn (JSON: spá frá Open-Meteo fyrir neðri og efri punkt hvers svæðis, snjóflóðahætta 1–5, staða lykillyfta "open"/"closed"):
${JSON.stringify({ updated: wx.updated, season: wx.season, resorts: wx.resorts, lifts: wx.status && wx.status.lifts, counts: wx.status && wx.status.counts })}

Svaraðu EINGÖNGU með JSON-hlut, án annars texta, á þessu formi:
{"answers":{
 "today":{"intro":"…","vt":"…","me":"…","co":"…","outro":"…"},
 "tomorrow":{"intro":"…","vt":"…","me":"…","co":"…","outro":"…"},
 "next3":{"intro":"…","vt":"• Dagur: …\\n• …","me":"…","co":"…","outro":"…"},
 "plan":"…",
 "best":"…"},
 "suggest":{"date":"${sugDate}","area":"<einn lykill úr listanum>","text":"…"}}
Reglur:
- vt = Sölden (þorpið 1.377 m, Gaislachkogl 3.058 m), me = Jöklarnir (Rettenbach 2.675 m, Schwarze Schneid 3.340 m), co = Gurgl (Obergurgl 1.907 m, Wurmkogl 3.030 m).
- Stuttar, hnitmiðaðar setningar. Hiti í °, vindur í km/klst, snjór í cm. Notaðu aðeins tölur úr gögnunum; skáldaðu ekkert.
- "plan": berðu spána saman við skíðadaga ferðarinnar. Ef ferðin er meira en 6 dögum frá, segðu að of snemmt sé að breyta planinu og lýstu stöðunni á svæðinu (snjór, opnar lyftur).
- "best": besta svæðið fyrir morgundaginn (eða fyrsta skíðadag) og af hverju, með lyftum og brekkum sem passa. Ef morgundagurinn er ekki í ferðinni, bættu við línunni "(Á við morgundaginn, ekki ferðadagana.)".
- "suggest.text": 1–2 setningar, á við daginn ${sugDate}.
- Engin markdown-merki önnur en "• " í upphafi lína.`;

const r = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
  body: JSON.stringify({ model: MODEL, max_tokens: 4000, messages: [{ role: "user", content: prompt }] }),
});
if (!r.ok) { console.log("Villa frá Claude:", r.status, (await r.text()).slice(0, 500)); process.exit(0) }
const j = await r.json();
const txt = (j.content || []).filter(c => c.type === "text").map(c => c.text).join("");
let out;
try { out = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1)) } catch (e) { console.log("Gat ekki lesið svarið:", txt.slice(0, 400)); process.exit(0) }
if (out.suggest && !AREAS.includes(out.suggest.area)) out.suggest = null;
if (out.suggest && (out.suggest.date < firstSki || out.suggest.date > lastSki)) out.suggest.date = sugDate;
wx.answers = out.answers || wx.answers || null;
wx.answersAt = new Date().toISOString();
wx.answersModel = MODEL;
if (out.suggest) wx.suggest = out.suggest;
await writeFile("wx.json", JSON.stringify(wx, null, 1) + "\n");
console.log("Svör Claude skrifuð í wx.json.");
