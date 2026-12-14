# Clank Inu — recovered static copy

A locally runnable reconstruction of `clankinu.xyz`, created from the supplied HAR capture and the header markup.

## Run locally

**Windows:** open PowerShell in this folder and run:

```powershell
py -m http.server 8000
```

**macOS / Linux:**

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. You can also try opening `index.html` directly, but a local server is more reliable for video and font loading.

## Upload to a new host

Unzip the archive and upload the contents of this folder to the root of a static host (for example, Cloudflare Pages, Netlify, or a new GitHub Pages repository). There is no build step or package installation.

## What was recovered

- Original page copy, navigation labels, chapter descriptions, FAQ and token details.
- Captured original stylesheet, Next.js page/runtime chunks, brand SVGs and fonts.
- Both captured hero video encodings (480p and 1080p) and the desktop AVIF poster.
- Scroll-controlled chapter navigation, progress scrubber, play/pause, menu, reading mode, FAQ interactions and synthesized ambient audio.

## Known gaps in the supplied capture

The HAR contains the four-second **hero / charging-spot loop** and desktop poster, but not the original scene images/frame sequences (`below`, `connection`, `restored`, `network`), the adaptive animation manifests, or the separate mobile poster. The reconstructed story therefore uses the preserved hero loop as its visual background while the original chapter copy and scroll progression remain available. This is a functional visual reconstruction, not a byte-for-byte rebuild of the original animation.

The original captured Next.js chunks are retained under `assets/_next/` for reference. The working copy uses a small local controller in `assets/js/site.js` so it does not depend on the original site's server endpoints.
