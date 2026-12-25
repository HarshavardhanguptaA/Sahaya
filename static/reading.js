import {
  $,
  esc,
  read,
  write,
  button,
  panel,
  pending,
  select,
  options,
  langs,
  click,
  on,
  prefs,
  defaults,
  applyPrefs,
  updatePref,
  library,
  saveMaterial,
  speak,
  notice,
} from "./shared.js";
const settings = {
  size: ["Text size (px)", [14, 16, 18, 20, 24, 28, 32]],
  line: ["Line spacing", [1.3, 1.6, 1.8, 2, 2.4]],
  letter: ["Letter spacing (em)", [0, 0.03, 0.06, 0.1, 0.15]],
  word: ["Word spacing (em)", [0, 0.05, 0.1, 0.2, 0.3]],
  width: ["Reading width (characters)", [40, 52, 68, 80, 100]],
  speed: ["Speech speed", [0.5, 0.75, 1, 1.25, 1.5, 2]],
  theme: ["Background", ["Light", "Dark"]],
  language: ["Preferred language", langs],
};
const checks = {
  contrast: "High contrast",
  motion: "Reduced motion",
  reminders: "Allow optional reminders",
};
const check = (id, name, value) =>
  `<label class="check"><input id="${id}" type="checkbox" ${value ? "checked" : ""}>${name}</label>`;
export function preferenceFields(keys = Object.keys(settings)) {
  const p = prefs();
  return (
    '<div class="fields">' +
    keys.map((k) => select("pref-" + k, ...settings[k], p[k])).join("") +
    "</div>"
  );
}
export function bindPrefs() {
  for (const k of Object.keys(settings))
    on("pref-" + k, "change", (e) =>
      updatePref(
        k,
        typeof defaults[k] === "number"
          ? Number(e.target.value)
          : e.target.value,
      ),
    );
  for (const k of Object.keys(checks))
    on("pref-" + k, "change", (e) => updatePref(k, e.target.checked));
}
export function settingsPage() {
  const p = prefs();
  return (
    panel("Reading and playback", preferenceFields()) +
    panel(
      "Display and reminders",
      Object.entries(checks)
        .map(([k, v]) => check("pref-" + k, v, p[k]))
        .join(""),
    ) +
    panel(
      "Default learning modes",
      ["Captions", "Audio", "Reading", "Focus"]
        .map((m) => check("mode-" + m, m, p.modes.includes(m)))
        .join(""),
    ) +
    button("reset", "Reset to defaults")
  );
}
export function bindSettings(refresh) {
  bindPrefs();
  for (const m of ["Captions", "Audio", "Reading", "Focus"])
    on("mode-" + m, "change", (e) =>
      updatePref(
        "modes",
        e.target.checked
          ? [...prefs().modes, m]
          : prefs().modes.filter((v) => v !== m),
      ),
    );
  click("reset", () => {
    write("prefs", defaults);
    applyPrefs();
    refresh();
    notice("Default preferences restored.");
  });
}
export function readPage() {
  const draft = read("draft", "");
  return `<div class="secondary">${panel(
    "Reading input",
    `<label>Original lesson<textarea id="draft">${esc(draft)}</textarea></label><label>Saved material<select id="material"><option value="">Choose a material</option>${library()
      .map((m) => `<option value="${esc(m.id)}">${esc(m.title)}</option>`)
      .join(
        "",
      )}</select></label><div class="actions">${button("import", "Import latest OCR", read("ocr", "") ? "" : "disabled")}${button("save", "Save as note")}</div>`,
  )}${panel("Reading preferences", preferenceFields(["size", "line", "letter", "word", "width", "theme"]) + check("pref-contrast", "High contrast", prefs().contrast))}</div>${panel("Accessible reading", `<div class="actions">${button("minimal", "Distraction-free mode", 'aria-pressed="false"')}${check("ruler", "Line focus", false)}</div><div class="reading" id="passage"></div><div id="steps" hidden><p id="lineNumber" role="status"></p>${button("prev", "Previous line")} ${button("next", "Next line")}</div>`)}${panel("Audio assistance", preferenceFields(["speed"]) + '<label>Device voice<select id="voice"></select></label><p>Offline playback depends on voices installed on this device.</p><div class="actions">' + ["Read aloud", "Pause", "Resume", "Stop"].map((b, i) => button("audio" + i, b)).join("") + "</div>")}<div class="secondary">${panel("Reading guidance", pending("Lesson simplification, word decoding, syllables, contextual vocabulary, synchronized highlighting, exercises and spoken comprehension questions"))}</div>`;
}
export function bindRead() {
  bindPrefs();
  let index = 0;
  const display = () => {
    const text = $("draft").value;
    const passage = $("passage");
    passage.textContent = text || "Paste or import a lesson to begin reading.";
    const enabled = $("ruler").checked && Boolean(text);
    $("steps").hidden = !enabled;
    passage.classList.toggle("ruled", enabled);
    if (!enabled) return;
    const range = document.createRange();
    range.selectNodeContents(passage);
    const tops = [
      ...new Set(
        Array.from(range.getClientRects(), (rect) => Math.round(rect.top)),
      ),
    ];
    index = Math.max(0, Math.min(index, tops.length - 1));
    passage.style.setProperty(
      "--ruler-top",
      tops[index] - passage.getBoundingClientRect().top + "px",
    );
    $("prev").disabled = index === 0;
    $("next").disabled = index >= tops.length - 1;
    $("lineNumber").textContent = "Line " + (index + 1) + " of " + tops.length;
  };
  const observer = new ResizeObserver(display);
  observer.observe($("passage"));
  const change = (value) => {
    $("draft").value = value;
    write("draft", value);
    index = 0;
    display();
  };
  on("draft", "input", (e) => change(e.target.value));
  on("material", "change", (e) => {
    const m = library().find((x) => x.id === e.target.value);
    if (m) change(m.body);
  });
  click("import", () => change(read("ocr", "")));
  click("save", () => saveMaterial("", $("draft").value));
  on("ruler", "change", display);
  click("prev", () => {
    index--;
    display();
  });
  click("next", () => {
    index++;
    display();
  });
  click("minimal", (e) => {
    const active = document
      .querySelector(".shell")
      .classList.toggle("distraction");
    e.currentTarget.setAttribute("aria-pressed", active);
    e.currentTarget.textContent = active
      ? "Exit distraction-free mode"
      : "Distraction-free mode";
  });
  display();
  const synth = window.speechSynthesis;
  const voices = () => {
    if (!$("voice")) return;
    const last = $("voice").value;
    $("voice").innerHTML =
      '<option value="">Device default</option>' +
      (synth?.getVoices() || [])
        .map(
          (v) =>
            `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`,
        )
        .join("");
    $("voice").value = last;
  };
  voices();
  synth?.addEventListener("voiceschanged", voices);
  click("audio0", () => speak($("draft").value, $("voice").value));
  ["pause", "resume", "cancel"].forEach((a, i) =>
    click("audio" + (i + 1), () => synth?.[a]()),
  );
  return () => {
    observer.disconnect();
    synth?.removeEventListener("voiceschanged", voices);
  };
}
