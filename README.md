# iCloud Music

Minimal offline PWA to shuffle-play local `.m4a` files on iPhone: pick a start track, play/pause, skip-next, seek. No artwork, no other features. Audio stays on-device (streamed via object URLs); nothing is uploaded.

## Status: spike

Step-1 de-risk before building the full app. This spike tests the two iOS unknowns:

1. **`webkitdirectory`** — can a whole folder be picked in one tap on iOS Safari?
2. **Background / lock-screen audio** — does playback continue when the screen locks, with lock-screen controls (Media Session)?

### On-device test

1. Open the Pages URL in Safari → **Add to Home Screen** → launch from the icon.
2. **Pick folder** → check it's one tap and the `.m4a` count is correct.
3. Select a track → **Play** → **lock the screen** → confirm audio continues and the lock screen shows the filename + play/pause.

## Stack

Vanilla HTML/CSS/JS, no build step, no dependencies. Hosted on GitHub Pages.
