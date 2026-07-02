# iCloud Music

Minimal offline PWA to shuffle-play local `.m4a` files on iPhone: pick a start track, play/pause, skip-next, seek. No artwork, no other features. Audio stays on-device (streamed via object URLs); nothing is uploaded.

## Usage

1. Open the [Pages URL](https://joshuascurr.github.io/icloud-music/) in Safari → **Add to Home Screen** → launch from the icon.
2. **Load folder** → pick your music folder (one tap on iOS).
3. Tap any track — it plays first, and the rest are shuffled into a fixed queue behind it. Auto-advances on track-end; stops at the end of the queue.
4. Controls: play/pause, skip-next, seek. Lock-screen / headphone controls work (play/pause/next). Tap another track anytime to re-pick the start and reshuffle.

Files are re-picked each launch (iOS has no persistent folder access for web apps). Nothing is uploaded; audio is streamed locally via object URLs.

### iOS validation (done)

- `webkitdirectory` one-tap folder pick — works.
- Background / lock-screen audio via Media Session — works.

## Stack

Vanilla HTML/CSS/JS, no build step, no dependencies. Hosted on GitHub Pages.
