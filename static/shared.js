export const $ = (id) => document.getElementById(id);
export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("sahaya." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    localStorage.setItem("sahaya." + key, JSON.stringify(value));
    return true;
  } catch {
    notice("Storage unavailable. Changes could not be saved.");
    return false;
  }
}
let noticeTimer;
export function notice(message) {
  $("notice").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 6000);
}
export const link = (path, label, cls = "") =>
  `<a class="${cls}" href="#/${path}">${label}</a>`;
export const button = (id, label, attrs = "") =>
  `<button id="${id}" ${attrs}>${label}</button>`;
export const panel = (title, body) =>
  `<section class="panel"><h2>${title}</h2>${body}</section>`;
export const pending = (service) =>
  `<p class="pending">${service} awaits integration.</p>`;
export const options = (values, current) =>
  values
    .map(
      (v) =>
        `<option ${String(v) === String(current) ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
export const select = (id, label, values, current) =>
  `<label>${label}<select id="${id}">${options(values, current)}</select></label>`;
export const langs = ["English", "Tamil", "Hindi"];
export const descriptions = {
  hear: [
    "HearAssist",
    "Captions & sound",
    "Follow spoken lessons through captions, transcripts and visual announcements.",
  ],
  vision: [
    "VisionAssist",
    "Objects & text",
    "Identify objects and turn printed classroom materials into readable text.",
  ],
  read: [
    "ReadAssist",
    "Adaptive reading",
    "Shape the spacing, sound and rhythm of a lesson to suit your reading style.",
  ],
  focus: [
    "FocusAssist",
    "Tasks & attention",
    "Break learning into manageable tasks and return to the next small step.",
  ],
};
const paths = {
  hear: "M2 12h3l2-7 3 14 3-16 3 17 2-8h4",
  vision: "M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  read: "M3 5q5-2 9 2 4-4 9-2v14q-5-2-9 1-4-3-9-1zM12 7v13",
  focus: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m12-3a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  classroom: "M2 4h20v13H2zM12 17v4m-5 0h10",
  settings: "M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-9 0v6",
  materials: "M3 6h7l2 3h9v11H3z",
  languages: "M3 6h12m-6-3v3m4 0q-1 9-9 11m2-8q3 5 7 6m1 6 4-10 4 10m-7-3h6",
  tutor: "M3 4h18v13H9l-6 4z",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  kit: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5m-9 5v9",
  menu: "M3 6h18M3 12h18M3 18h18",
};
export const icon = (k) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k] || paths.classroom}"/></svg>`;
export const brand = () =>
  link(
    "",
    '<img width="38" height="38" src="/static/mark.svg" alt="">Sahaya <span>AI</span>',
    "brand",
  );
export const cards = (publicPage = false) =>
  `<div class="cards">${Object.entries(descriptions)
    .map(([k, [name, sub, desc]]) =>
      link(
        (publicPage ? "solutions/" : "student/") + k,
        `<span class="tile ${k}">${icon(k)}</span><small>${sub}</small><h3>${name}</h3><p>${desc}</p><span class="go">Explore ${icon("arrow")}</span>`,
        "card",
      ),
    )
    .join("")}</div>`;
export const library = () => read("materials", []);
export function saveMaterial(title, body, type = "Note", subject = "General") {
  if (!body.trim()) return notice("Add some content first.");
  if (
    write("materials", [
      {
        id: crypto.randomUUID(),
        title: title.trim() || body.trim().slice(0, 48),
        body,
        type,
        subject,
      },
      ...library(),
    ])
  )
    notice("Saved to local learning materials.");
}
export const defaults = {
  size: 16,
  line: 1.6,
  letter: 0,
  word: 0,
  width: 68,
  speed: 1,
  language: "English",
  theme: "Light",
  contrast: false,
  motion: false,
  reminders: false,
  modes: [],
};
export const prefs = () => ({ ...defaults, ...read("prefs", {}) });
export function applyPrefs() {
  const p = prefs(),
    r = document.documentElement;
  r.dataset.theme = p.theme;
  r.dataset.contrast = p.contrast;
  r.dataset.motion = p.motion;
  for (const [k, v] of Object.entries({
    size: p.size + "px",
    line: p.line,
    letter: p.letter + "em",
    word: p.word + "em",
    width: p.width + "ch",
  }))
    r.style.setProperty("--" + k, v);
}
export function updatePref(k, v) {
  write("prefs", { ...prefs(), [k]: v });
  applyPrefs();
}
export function speak(text, voice = "", language = prefs().language) {
  if (!text.trim()) return notice("Add text before starting playback.");
  if (!window.speechSynthesis)
    return notice("Speech playback is unavailable on this device.");
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = { English: "en-IN", Hindi: "hi-IN", Tamil: "ta-IN" }[language];
  u.voice =
    speechSynthesis.getVoices().find((v) => v.voiceURI === voice) || null;
  u.rate = Number(prefs().speed);
  u.onerror = (e) => {
    if (!["canceled", "interrupted"].includes(e.error))
      notice("Voice playback unavailable: " + e.error);
  };
  speechSynthesis.speak(u);
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notice("Copied to clipboard.");
  } catch {
    notice("Clipboard unavailable. Select the text and copy it manually.");
  }
}
export const on = (id, event, fn) => $(id)?.addEventListener(event, fn);
export const click = (id, fn) => on(id, "click", fn);
export const localNote =
  '<p class="muted">Stored in this browser on this device.</p>';
