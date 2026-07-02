"use strict";

const $ = (sel) => document.querySelector(sel);

const stripExt = (name) => name.replace(/\.m4a$/i, "");
const isM4a = (f) => /\.m4a$/i.test(f.name);

function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

// Fisher–Yates, unbiased.
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- state ----
let tracks = []; // { name, url }  — alphabetical, index = "track id"
let queue = []; // ordered track ids for this play session
let queuePos = -1; // index into `queue`
let view = "picker"; // "picker" (A–Z) | "queue" (play order)

const audio = $("#audio");

// ---- file loading ----
function loadFiles(fileList) {
  const m4a = Array.from(fileList).filter(isM4a);
  tracks.forEach((t) => URL.revokeObjectURL(t.url));
  tracks = m4a
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((f) => ({ name: f.name, url: URL.createObjectURL(f) }));

  queue = [];
  queuePos = -1;
  view = "picker";
  $("#status").textContent =
    tracks.length > 0
      ? `${tracks.length} tracks. Tap one to start.`
      : "No .m4a files found in that selection.";
  renderList();
}

function renderList() {
  const ul = $("#tracklist");
  ul.innerHTML = "";
  if (view === "queue" && queue.length) {
    queue.forEach((id, pos) => {
      const li = document.createElement("li");
      li.textContent = stripExt(tracks[id].name);
      li.dataset.pos = String(pos);
      li.className = "track";
      ul.appendChild(li);
    });
  } else {
    tracks.forEach((t, id) => {
      const li = document.createElement("li");
      li.textContent = stripExt(t.name);
      li.dataset.id = String(id);
      li.className = "track";
      ul.appendChild(li);
    });
  }
  updateToggle();
  highlightCurrent();
}

function updateToggle() {
  const btn = $("#view-toggle");
  if (queue.length === 0) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  btn.textContent = view === "queue" ? "Pick start (A–Z)" : "Show queue";
}

function highlightCurrent() {
  const currentId = queuePos >= 0 ? queue[queuePos] : -1;
  document.querySelectorAll(".track").forEach((li) => {
    const id = li.dataset.id != null ? Number(li.dataset.id) : queue[Number(li.dataset.pos)];
    const isCur = id === currentId;
    li.classList.toggle("playing", isCur);
    if (isCur && view === "queue") li.scrollIntoView({ block: "nearest" });
  });
}

// ---- playback / queue ----
function startFrom(id) {
  const rest = tracks.map((_, i) => i).filter((i) => i !== id);
  queue = [id, ...shuffle(rest)];
  queuePos = 0;
  view = "queue";
  playCurrent();
}

function jumpTo(pos) {
  if (pos < 0 || pos >= queue.length) return;
  queuePos = pos;
  playCurrent();
}

function playCurrent() {
  const t = tracks[queue[queuePos]];
  if (!t) return;
  audio.src = t.url;
  audio.play().catch(() => {});
  $("#player").hidden = false;
  $("#now-playing").textContent = stripExt(t.name);
  requestAnimationFrame(reserveSpace);
  updatePlayPause();
  renderList();
  setMediaSession(t);
}

function next() {
  if (queuePos < queue.length - 1) {
    queuePos++;
    playCurrent();
  } else {
    audio.pause(); // end of queue: stop
  }
}

function prev() {
  // Restart current if >3s in or already first; else step back in the queue.
  if (audio.currentTime > 3 || queuePos <= 0) {
    audio.currentTime = 0;
  } else {
    queuePos--;
    playCurrent();
  }
}

function updatePlayPause() {
  $("#playpause").textContent = audio.paused ? "▶︎" : "⏸";
}

// Reserve bottom space equal to the fixed bar's height so the list isn't hidden behind it.
function reserveSpace() {
  const p = $("#player");
  document.body.style.paddingBottom = p.hidden ? "" : p.offsetHeight + "px";
}

function setMediaSession(t) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: stripExt(t.name) });
  navigator.mediaSession.setActionHandler("play", () => audio.play());
  navigator.mediaSession.setActionHandler("pause", () => audio.pause());
  navigator.mediaSession.setActionHandler("nexttrack", () => next());
  navigator.mediaSession.setActionHandler("previoustrack", () => prev());
  navigator.mediaSession.setActionHandler("seekto", (d) => {
    if (d.seekTime == null) return;
    if (d.fastSeek && typeof audio.fastSeek === "function") audio.fastSeek(d.seekTime);
    else audio.currentTime = d.seekTime;
    updatePositionState();
  });
}

function updatePositionState() {
  if (!("mediaSession" in navigator) || !("setPositionState" in navigator.mediaSession)) return;
  const d = audio.duration;
  if (!isFinite(d) || d <= 0) return;
  navigator.mediaSession.setPositionState({
    duration: d,
    playbackRate: audio.playbackRate || 1,
    position: Math.min(Math.max(audio.currentTime, 0), d),
  });
}

// ---- wiring ----
$("#pick-dir").addEventListener("change", (e) => loadFiles(e.target.files));
$("#pick-files").addEventListener("change", (e) => loadFiles(e.target.files));

$("#tracklist").addEventListener("click", (e) => {
  const li = e.target.closest(".track");
  if (!li) return;
  if (view === "queue") jumpTo(Number(li.dataset.pos));
  else startFrom(Number(li.dataset.id));
});

$("#view-toggle").addEventListener("click", () => {
  view = view === "queue" ? "picker" : "queue";
  renderList();
});

$("#playpause").addEventListener("click", () => {
  if (audio.paused) audio.play();
  else audio.pause();
});
$("#prev").addEventListener("click", () => prev());
$("#next").addEventListener("click", () => next());

const seek = $("#seek");
let seeking = false;
seek.addEventListener("input", () => {
  seeking = true;
  $("#cur").textContent = fmtTime(Number(seek.value));
});
seek.addEventListener("change", () => {
  audio.currentTime = Number(seek.value);
  seeking = false;
});

audio.addEventListener("loadedmetadata", () => {
  seek.max = String(audio.duration || 0);
  $("#dur").textContent = fmtTime(audio.duration);
  updatePositionState();
});
audio.addEventListener("timeupdate", () => {
  updatePositionState();
  if (seeking) return;
  seek.value = String(audio.currentTime);
  $("#cur").textContent = fmtTime(audio.currentTime);
});
audio.addEventListener("play", updatePlayPause);
audio.addEventListener("pause", updatePlayPause);
audio.addEventListener("ended", () => next());

window.addEventListener("resize", reserveSpace);
window.addEventListener("orientationchange", () => requestAnimationFrame(reserveSpace));

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
