# Sölden 2026

Appið fyrir skíðaferðina til Sölden og Gurgl, 26. desember 2026 – 2. janúar 2027. Gist á Hotel Tyrolerhof í Sölden.

Opna: https://gudnitho.github.io/Solden26/

- iPhone: opna slóðina í Safari → Deila → „Bæta á heimaskjá“.
- Android: opna í Chrome → ⋮ → „Bæta á heimaskjá“ / „Setja upp forrit“.

Appið er byggt á VT27 (Val Thorens) og er með sömu eiginleika: Í dag, Dagskrá, Hópurinn, pakklista, brekkukort með leiðsögn (2D og 3D), opnunarstöðu lyfta og brekkna, veður, Matur & Après, Slopes, Spotify, Fróðleiksmola, velkomuskjá og offline-virkni. Engar dagatalstengingar.

## Uppsetning (einu sinni)

1. **Settings → Pages → Source: GitHub Actions.**
2. (Valfrjálst) **Settings → Secrets and variables → Actions → New repository secret**: `ANTHROPIC_API_KEY`. Þá skrifar Claude veðurtextana og tillögu dagsins inn í `wx.json`. Án lykils virkar allt annað.
3. **Actions → „Veður og opnunarstaða“ → Run workflow** til að sækja fyrstu gögnin strax.

## Hvernig veðrið uppfærist

Áætlaðar keyrslur geta ekki pushað á GitHub, svo það er GitHub Actions sem sér um þetta. `.github/workflows/wx.yml` keyrir á 3 klst. fresti og við hvert push. Hún keyrir:

- `tools/update-wx.mjs`: veður frá Open-Meteo (Sölden, Gaislachkogl, Rettenbach, Schwarze Schneid, Obergurgl, Wurmkogl), snjóflóðahætta frá avalanche.report (Tíról, Ötztal) og opnunarstaða lyfta og brekkna frá Intermaps.
- `tools/ai-text.mjs` (ef lykillinn er til): textar Claude.

Útkoman fer í `wx.json`, sem er commitað með innbyggða `GITHUB_TOKEN` og síðan birt á Pages. `status.src` í `wx.json` sýnir hvaðan opnunarstaðan kom.

## Hvar á að breyta

Allt er í `index.html`:

| Hvað | Hvar |
|---|---|
| Þátttakendur, fjölskyldur, myndir | `FAMILIES`: `[nafn, "ski", false, mynd]`, myndin sem data-URL eins og í VT27 |
| Símanúmer og gælunöfn | `PHONE`, `NICK` (símanúmerin eru aldrei tekin út) |
| Slopes-hópur, Spotify-lagalisti, myndaalbúm | `LINKS = {slopes:"", spotify:"", photos:""}`. Hnapparnir birtast þegar hlekkur er kominn inn |
| Flug, skutl og plan dagsins | `DAYS` (ferðadagarnir 26. des og 2. jan eru með „kemur síðar“) |
| Hótelið | HTML-hlutinn `Hotel Tyrolerhof` |

Eftir breytingu á skrám sem appið geymir offline þarf að hækka `C` í `sw.js` (`solden26-v1` → `solden26-v2`).

## Útlit
Sex útlit eru á sömu síðunni: Morgunroði (sjálfgefið), Plakat ’72, Heimsbikar, Après, Áramót og Alpanótt. Hver sími velur sitt með hnappnum „Útlit“ efst á forsíðunni eða undir „Meira“ og valið geymist í símanum (`so-look`). Útlitin eru CSS-breytur undir `html[data-look="…"]`; myndir (`fjall-*.webp`), letur (`letur-*.woff2`) og vélin (`utlit-2.js`) eru geymd með appinu svo allt virki án nets. Merkið (skíðagleraugu með Äußere Schwarze Schneide í glerinu, krosslögð skíði og stafir) er í lögum í `merki-1.js` fyrir opnunina og sú skrá er aðeins sótt þegar appið er opnað af heimaskjá.
