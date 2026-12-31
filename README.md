# New Year 2027 card

## Run locally

From this folder, run `npm run dev` and open <http://localhost:8000>. No packages need to be installed. If port 8000 is busy, stop the other server with Ctrl+C, or start another port in PowerShell with `$env:PORT=8001; npm run dev`.

## Edit the card

Use `config.js` to change the messages and media paths. Replace the text in `readMore.text` with your personal note. Add photos to `assets/photos` named `1.jpg` through `20.jpg`; the video and poster are `assets/video.mp4` and `assets/poster.jpg`. The video opens in an immersive full-screen player with native controls. It requests landscape orientation where supported and uses a rotated fit-to-screen layout as a fallback. Close it with the × button, Escape, or a click on the dark backdrop.

## Deploy

Deploy the folder as a static site on Vercel with preset “Other” and no build command. Keep the `assets` folder beside the HTML and JavaScript files.
