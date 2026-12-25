import {
  $,
  esc,
  read,
  write,
  prefs,
  button,
  panel,
  pending,
  select,
  langs,
  click,
  on,
  copy,
  speak,
} from "./shared.js";
export function languagesPage() {
  const state = read("translation", {});
  return (
    '<div class="duo">' +
    panel(
      "Original content",
      select(
        "source",
        "Source language",
        langs,
        state.source || prefs().language,
      ) +
        '<label>Lesson text<textarea id="original">' +
        esc(state.original) +
        '</textarea></label><div class="actions">' +
        button("copy", "Copy original") +
        button("play", "Read original aloud") +
        button("stop", "Stop") +
        "</div>",
    ) +
    panel(
      "Translated content",
      select("target", "Target language", langs, state.target || "Tamil") +
        pending("IndicTrans2 translation") +
        button("translate", "Translate", "disabled") +
        " " +
        button("copyTranslation", "Copy translation", "disabled") +
        " " +
        button("playTranslation", "Read translation aloud", "disabled"),
    ) +
    "</div>" +
    panel(
      "Language packs",
      "English, Tamil and Hindi are planned. Translation packs are awaiting installation and model integration.",
    )
  );
}
export function bindLanguages() {
  const state = read("translation", {});
  for (const k of ["source", "target", "original"])
    on(k, "input", (e) => {
      state[k] = e.target.value;
      write("translation", state);
    });
  click("copy", () => copy($("original").value));
  click("play", () => speak($("original").value, "", $("source").value));
  click("stop", () => window.speechSynthesis?.cancel());
}
const prompts = [
  "Explain the main idea",
  "Help me work through an example",
  "What should I review first?",
];
export function tutorPage() {
  const t = read("tutor", {});
  return (
    panel(
      "Lesson context",
      '<div class="fields">' +
        select(
          "grade",
          "Grade",
          ["Choose grade", ...Array.from({ length: 12 }, (_, i) => i + 1)],
          t.grade,
        ) +
        select(
          "subject",
          "Subject",
          ["General", "Mathematics", "Science", "Languages", "Social studies"],
          t.subject,
        ) +
        `<label>Chapter<input id="chapter" value="${esc(t.chapter)}"></label>` +
        select("language", "Language", langs, t.language || prefs().language) +
        select(
          "style",
          "Explanation style",
          ["Step by step", "Concise", "With examples"],
          t.style,
        ) +
        "</div>",
    ) +
    panel(
      "Conversation",
      pending("Local tutor model and curriculum retrieval") +
        '<p>No messages yet. You can prepare a question below.</p><div class="actions">' +
        prompts.map((p, i) => button("prompt" + i, p)).join("") +
        '</div><label>Student question<textarea id="question">' +
        esc(t.question) +
        '</textarea></label><div class="actions">' +
        button("send", "Send question", "disabled") +
        button("voice", "Voice input", "disabled") +
        button("clear", "Clear conversation and draft") +
        "</div>",
    ) +
    panel(
      "Curriculum sources",
      "References will appear when a curriculum collection is connected.",
    )
  );
}
export function bindTutor() {
  const t = read("tutor", {});
  for (const k of [
    "grade",
    "subject",
    "chapter",
    "language",
    "style",
    "question",
  ])
    on(k, "input", (e) => {
      t[k] = e.target.value;
      write("tutor", t);
    });
  function question(q) {
    $("question").value = t.question = q;
    write("tutor", t);
    $("question").focus();
  }
  prompts.forEach((p, i) => click("prompt" + i, () => question(p)));
  click("clear", () => question(""));
}
