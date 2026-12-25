import {
  $,
  esc,
  read,
  write,
  prefs,
  updatePref,
  button,
  panel,
  pending,
  select,
  langs,
  click,
  on,
  notice,
  saveMaterial,
  speak,
  link,
} from "./shared.js";
export const session = () => read("session", null);
const note =
  "<p>Local classroom preview. Sessions and shared content are available to workspaces in this browser profile.</p>";
export function teaching() {
  const s = session();
  return (
    panel(
      "Classroom session",
      note +
        (s
          ? `<h3>${esc(s.title)}</h3>${button("end", "End local session")}`
          : '<form id="start"><label>Lesson title<input id="lessonTitle" required></label><button class="primary">Start local session</button></form>'),
    ) +
    (s
      ? panel(
          "Share lesson content",
          '<form id="share"><label>Original lesson<textarea id="lesson" required>' +
            esc(s.lesson) +
            "</textarea></label><button>Share content locally</button></form>",
        ) +
        panel(
          "Announcements",
          '<form id="announce"><label>Announcement<input id="message" required></label><button>Post announcement locally</button></form><p>' +
            esc(s.announcement) +
            "</p>",
        )
      : "") +
    panel(
      "Haptic alerts",
      pending("Teacher-approved haptic delivery") +
        button("alert", "Send haptic alert", "disabled"),
    )
  );
}
export function bindTeaching(refresh) {
  on("start", "submit", (e) => {
    e.preventDefault();
    const title = $("lessonTitle").value.trim();
    if (!title) return;
    write("session", {
      id: crypto.randomUUID(),
      title,
      lesson: "",
      events: [],
      requests: [],
      announcement: "",
    });
    refresh();
  });
  click("end", () => {
    write("session", null);
    refresh();
    notice("Local session ended.");
  });
  for (const [form, input, key, label] of [
    ["share", "lesson", "lesson", "Lesson content shared"],
    ["announce", "message", "announcement", "Announcement posted"],
  ])
    on(form, "submit", (e) => {
      e.preventDefault();
      const s = session();
      if (!s) return refresh();
      const value = $(input).value.trim();
      if (!value) return;
      s[key] = value;
      s.events.push({ label, time: Date.now() });
      write("session", s);
      refresh();
      notice(label + " locally.");
    });
}
export function livePage() {
  const s = session(),
    joined = s && read("joined", "") === s.id,
    lesson = joined ? s.lesson : "";
  return (
    panel(
      esc(s?.title || "No current classroom session"),
      note +
        button(
          "join",
          joined ? "Leave local session" : "Join local session",
          s ? "" : "disabled",
        ),
    ) +
    '<div class="duo">' +
    panel(
      "Original lesson content",
      '<div class="reading">' +
        esc(lesson || "Shared lesson content will appear here.") +
        '</div><div class="actions">' +
        button("play", "Read aloud", lesson ? "" : "disabled") +
        button("stop", "Stop audio", lesson ? "" : "disabled") +
        button("bookmark", "Bookmark lesson", lesson ? "" : "disabled") +
        "</div>",
    ) +
    panel(
      "Live transcription",
      pending("Live transcription and translation") +
        select(
          "format",
          "Accessible format",
          ["Original", "Captions", "Audio", "Reading", "Focus"],
          read("format", prefs().modes[0] || "Original"),
        ) +
        select("lessonLang", "Language", langs, prefs().language) +
        '<p id="formatHint"></p>',
    ) +
    "</div>" +
    panel(
      "Lesson timeline",
      joined && s.events.length
        ? s.events
            .map(
              (e) =>
                `<p>${new Date(e.time).toLocaleTimeString()} · ${esc(e.label)}</p>`,
            )
            .join("")
        : "No lesson events yet.",
    ) +
    panel(
      "Learning support",
      button("help", "Request assistance locally", joined ? "" : "disabled") +
        " " +
        button("catch", "Catch Me Up", "disabled") +
        pending("Catch-up summaries"),
    )
  );
}
export function bindLive(refresh) {
  click("join", () => {
    const s = session();
    if (s) write("joined", read("joined", "") === s.id ? "" : s.id);
    refresh();
  });
  click("bookmark", () => {
    const s = session();
    if (s) saveMaterial(s.title, s.lesson, "Bookmark");
  });
  click("play", () => speak(session()?.lesson || ""));
  click("stop", () => window.speechSynthesis?.cancel());
  click("help", () => {
    const s = session();
    if (!s || read("joined", "") !== s.id) return;
    s.requests.push(Date.now());
    write("session", s);
    notice("Assistance request saved in the local teacher workspace.");
  });
  on("lessonLang", "change", (e) => updatePref("language", e.target.value));
  const hint = () => {
    const v = $("format").value;
    $("formatHint").innerHTML = {
      Captions: "Live captions await integration.",
      Reading: link("student/read", "Adapt lesson in ReadAssist →"),
      Focus: link("student/focus", "Open FocusAssist →"),
      Audio: "Use Read aloud after lesson content is shared.",
      Original: "Showing the original shared lesson.",
    }[v];
    if (v === "Reading")
      $("formatHint").querySelector("a").onclick = () => {
        if (session()?.lesson && read("joined", "") === session().id)
          write("draft", session().lesson);
      };
  };
  hint();
  on("format", "change", () => {
    write("format", $("format").value);
    hint();
  });
}
export function hearPage() {
  const h = read("hearing", {}),
    s = session();
  return (
    panel(
      "Live captions",
      '<div class="reading" id="caption">Waiting for a caption service.</div>' +
        pending("Continuous offline speech recognition") +
        button("mic", "Start microphone", "disabled") +
        '<label>Audio upload<input type="file" accept="audio/*" disabled></label><p>The separate transcription prototype uses cloud speech services. Audio upload is unavailable in this local workspace.</p>',
    ) +
    panel(
      "Caption preferences",
      select(
        "captionSize",
        "Caption size (px)",
        [18, 22, 28, 36],
        h.size || 22,
      ) +
        select(
          "captionLang",
          "Preferred language",
          langs,
          h.language || prefs().language,
        ) +
        `<label class="check"><input id="captionContrast" type="checkbox" ${h.contrast ? "checked" : ""}> High-contrast captions</label><label class="check"><input id="haptics" type="checkbox" ${h.haptics ? "checked" : ""}> Prefer haptic feedback when available</label>`,
    ) +
    panel(
      "Important announcement",
      esc(s?.announcement || "No local classroom announcements."),
    ) +
    panel(
      "Transcript history",
      "No captured transcripts. " +
        link("student/materials", "Open saved materials →"),
    )
  );
}
export function bindHear() {
  const h = read("hearing", {});
  function style() {
    $("caption").style.fontSize = (h.size || 22) + "px";
    $("caption").style.background = h.contrast ? "black" : "";
    $("caption").style.color = h.contrast ? "white" : "";
  }
  for (const [id, k] of [
    ["captionSize", "size"],
    ["captionLang", "language"],
    ["captionContrast", "contrast"],
    ["haptics", "haptics"],
  ])
    on(id, "change", (e) => {
      h[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      write("hearing", h);
      style();
    });
  style();
}
