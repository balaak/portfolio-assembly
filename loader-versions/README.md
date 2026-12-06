# Loader greeting versions

Saved variants of the 0→100 preloader greeting. **Production = v7.**
These are standalone demo pages, not part of the published site (`build/`).

| File | What it is |
|---|---|
| `loader-v7-arabic-english.html` | **Production.** هلا (hala: "hi") → مرحبا (marhaba: "hello") → Hello. Arabic is revealed letter by letter, never scrambled. Only English scrambles. 4.2s. |
| `loader-v10-five-languages.html` | Arabic → English → Malayalam → Tamil → Kannada. Every change is a scramble (noise = base letters only, kept apart). 5.25s. |
| `loader-compare.html` | v7 vs "Arabic scrambles too" (v9) side by side. |

## View them

```bash
python3 -m http.server 8901
# then open http://localhost:8901/loader-versions/loader-v7-arabic-english.html
```

(Serve from the repo root, so `../build/css/tokens.css` and the fonts resolve.)

## Notes
- Arabic font: Noto Kufi Arabic (self-hosted in `build/assets/fonts/noto-kufi/`).
- Malayalam / Tamil / Kannada / Devanagari use system fallback fonts only. Download the matching Noto Sans font (SIL OFL) before putting any of these live.
- Have a native speaker review the words before launch.
