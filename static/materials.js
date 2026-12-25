import {
  $,
  esc,
  panel,
  button,
  click,
  on,
  select,
  library,
  saveMaterial,
  speak,
  write,
  localNote,
} from "./shared.js";
export function materialsPage() {
  return (
    panel(
      "Find materials",
      '<label>Search<input type="search" id="search" placeholder="Search titles or content"></label><div class="fields">' +
        select("subject", "Subject", [
          "All subjects",
          ...new Set(library().map((m) => m.subject)),
        ]) +
        select("type", "Material type", [
          "All types",
          "Note",
          "Transcript",
          "OCR",
          "Bookmark",
        ]) +
        '</div><div id="matches" aria-live="polite"></div>',
    ) +
    panel(
      "Add a learning material",
      localNote +
        '<form id="newMaterial"><div class="fields"><label>Title<input id="title" required></label><label>Subject<input id="topic" value="General" required></label></div>' +
        select("kind", "Type", ["Note", "Transcript", "OCR", "Bookmark"]) +
        '<label>Content<textarea id="body" required></textarea></label><button class="primary">Save material</button></form>',
    )
  );
}
export function bindMaterials(refresh) {
  function filter() {
    const q = $("search").value.toLowerCase();
    const matches = library().filter(
      (m) =>
        (m.title + " " + m.body).toLowerCase().includes(q) &&
        ($("subject").selectedIndex === 0 ||
          m.subject === $("subject").value) &&
        ($("type").selectedIndex === 0 || m.type === $("type").value),
    );
    $("matches").innerHTML =
      matches
        .map(
          (m) =>
            `<article class="task"><h3>${esc(m.title)}</h3><p>${esc(m.subject)} · ${esc(m.type)}</p><div class="actions"><button data-read="${esc(m.id)}">Open in ReadAssist</button><button data-play="${esc(m.id)}">Read aloud</button></div></article>`,
        )
        .join("") ||
      (library().length
        ? "No materials match these filters."
        : "Your library is empty. Save a lesson, note or OCR result to begin.");
  }
  on("matches", "click", (e) => {
    const id = e.target.dataset.read || e.target.dataset.play;
    const m = library().find((m) => m.id === id);
    if (!m) return;
    if (e.target.dataset.read) {
      write("draft", m.body);
      location.hash = "/student/read";
    } else speak(m.body);
  });
  for (const id of ["search", "subject", "type"]) on(id, "input", filter);
  on("newMaterial", "submit", (e) => {
    e.preventDefault();
    saveMaterial(
      $("title").value,
      $("body").value,
      $("kind").value,
      $("topic").value,
    );
    refresh();
  });
  filter();
}
