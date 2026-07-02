"use strict";

const $ = (sel) => document.querySelector(sel);

const logEl = $("#log");
function log(msg) {
  const line = document.createElement("div");
  line.textContent = msg;
  logEl.appendChild(line);
}

const stripExt = (name) => name.replace(/\.m4a$/i, "");
const isM4a = (f) => /\.m4a$/i.test(f.name);

let tracks = []; // { name, url }
let currentIndex = -1;

function loadFiles(fileList) {
  const all = Array.from(fileList);
  const m4a = all.filter(isM4a);

  tracks.forEach((t) => URL.revokeObjectURL(t.url));
  tracks = m4a
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((f) => ({ name: f.name, url: URL.createObjectURL(f) }));

  $("#pick-result").textContent =
    `Selected ${all.length} item(s); ${m4a.length} .m4a file(s) loaded.`;
  log(`picked ${all.length} items, ${m4a.length} .m4a`);

  renderList();
}

function renderList() {
  const sel = $("#track-select");
  sel.innerHTML = "";
  tracks.forEach((t, i) => {
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = stripExt(t.name);
    sel.appendChild(opt);
  });
  $("#playback").hidden = tracks.length === 0;
  if (tracks.length > 0) sel.selectedIndex = 0;
}

const audio = $("#audio");

function playIndex(i) {
  const t = tracks[i];
  if (!t) return;
  currentIndex = i;
  audio.src = t.url;
  audio
    .play()
    .then(() => {
      log(`playing: ${t.name}`);
      setMediaSession(t);
    })
    .catch((e) => log(`play error: ${e}`));
}

function setMediaSession(t) {
  if (!("mediaSession" in navigator)) {
    log("mediaSession NOT supported");
    return;
  }
  navigator.mediaSession.metadata = new MediaMetadata({ title: stripExt(t.name) });
  navigator.mediaSession.setActionHandler("play", () => audio.play());
  navigator.mediaSession.setActionHandler("pause", () => audio.pause());
  navigator.mediaSession.setActionHandler("nexttrack", () => log("nexttrack pressed"));
  log("mediaSession set");
}

$("#pick-dir").addEventListener("change", (e) => loadFiles(e.target.files));
$("#pick-files").addEventListener("change", (e) => loadFiles(e.target.files));

$("#play").addEventListener("click", () => {
  const sel = $("#track-select");
  playIndex(currentIndex >= 0 ? currentIndex : sel.selectedIndex);
});
$("#pause").addEventListener("click", () => audio.pause());
$("#next").addEventListener("click", () => log("next button (spike: no queue yet)"));
$("#track-select").addEventListener("dblclick", () => playIndex($("#track-select").selectedIndex));

audio.addEventListener("pause", () => log("audio paused"));
audio.addEventListener("play", () => log("audio play event"));
audio.addEventListener("ended", () => log("audio ended"));

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("sw.js")
      .then(() => log("service worker registered"))
      .catch((e) => log(`sw error: ${e}`));
  });
}

log("ready");
