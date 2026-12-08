# Leonida Companion — GTA VI PS5 Guide (iPhone Web App)

A mobile-first, spoiler-aware GTA VI companion guide built for PS5 players viewing on an iPhone, wired to your own Gemini API key with Google Search grounding.

## Features
- **Quick Q&A**: Instant search across PS5 mechanics (double-tap `Triangle` to keep engine running, `Triangle` + hold `L1` for trunk outfits/gear, Vehicle Controls menu, fuel/WAiNK, manual saves) plus **Ask Gemini (Search)** and **+ Save Tip** so answers are cached locally.
- **Chapters ("Tips Before Starting")**: Chapters 1–5 checklists covering missables, money/save advice, and **Allow Spoilers**-gated point-of-no-return warnings, plus live **Fetch Internet Consensus Tips via Gemini**.
- **Layered Mission Helper**: Progressive reveal (**1. Spoiler-Free Nudge → 2. Gameplay Steps → 3. Full Walkthrough & Spoilers** locked behind **Allow Spoilers**).
- **Gemini API Setup**: Your API key stays in `localStorage` on your iPhone/browser. Defaults to `gemini-flash-latest` with options for `gemini-2.5-flash`, `gemini-2.5-flash-lite`, and `gemini-2.5-pro`.

## Running on iPhone
### Option 1: Home Wi-Fi (Quickest Local Test)
Run from PowerShell:
```powershell
.\serve.ps1
```
Open the printed `http://<YOUR-PC-IP>:8080` URL in iPhone Safari.

### Option 2: Free HTTPS Hosting (Best for iPhone PWA + Mic)
Upload this folder (no build step required!) to **Cloudflare Pages**, **Netlify Drop**, or **GitHub Pages**, then open on iPhone Safari and tap **Share → Add to Home Screen**.
