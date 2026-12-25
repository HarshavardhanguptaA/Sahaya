import { brand, cards, descriptions, icon, link, panel } from "./shared.js";
const links = [
  ["", "Home"],
  ["how", "How It Works"],
  ["solutions", "Accessibility"],
  ["kit", "Sahaya Kit"],
  ["about", "About"],
];
const launch = () =>
  link("start", "Launch Sahaya " + icon("arrow"), "btn primary");
const flow = () =>
  `<div class="flow">${[
    ["Classroom input", "Capture a lesson with the camera or microphone."],
    ["Sahaya AI engine", "Process supported inputs on the classroom computer."],
    [
      "Personalized accessibility",
      "Choose captions, speech or adjustable reading.",
    ],
    ["Student learning", "Read, revisit and organize the lesson at your pace."],
  ]
    .map(
      ([a, b], i) =>
        `<article><span>0${i + 1}</span><h3>${a}</h3><p>${b}</p></article>`,
    )
    .join("")}</div>`;
const kit = () =>
  '<section class="hardware panel"><img src="/static/classroom-prototype.jpeg" alt="Wired classroom prototype with exposed boards and a round speaker on a workbench."><div><h2>Inside the Sahaya Kit</h2>' +
  "<p>The prototype pairs an ESP32-CAM with local YOLO and OCR processing. Recognized text can be sent to an Arduino controller and OLED over USB serial.</p><h3>Planned classroom kit</h3><p>A microphone and camera feed an edge processor. A display, speaker and optional haptic devices provide different ways to follow the lesson.</p></div></section>";
const privacy = () =>
  panel(
    "Offline by design",
    "<p>The interface, reading tools and task list run from the local computer. The camera uses local Wi-Fi. Uploaded images are processed by the local Flask server. The separate speech prototype requires a cloud service. Device voices vary.</p>",
  );
const start = () =>
  `<div class="duo">${link("student/overview", "<h2>Student workspace</h2><p>Follow a lesson, adapt your reading and organize tasks.</p>Open student workspace →", "card")}${link("teacher/overview", "<h2>Teacher workspace</h2><p>Prepare lesson materials and manage classroom activities.</p>Open teacher workspace →", "card")}</div>`;
const section = (title, body) =>
  `<section class="section"><h2>${title}</h2>${body}</section>`;
const solutions = () => section("Accessibility solutions", cards(true));
const barriers = () =>
  panel(
    "Different ways into the same lesson",
    "<p>Speech can be hard to hear, board work hard to see and dense print hard to decode. A missed instruction can interrupt a task. An unfamiliar classroom language can hide an otherwise familiar idea. Sahaya brings captions, audio, adjustable text and structured tasks into one learning space.</p>",
  );
export function publicPage(path) {
  const name = path.split("/")[1],
    detail = descriptions[name];
  const content = {
    "": `<section class="hero"><div><div class="eyebrow"><i></i> Classroom accessibility platform</div><h1>One Classroom.<br><em>Every Learner.</em></h1><p>An offline-first AI accessibility platform that transforms classroom lessons into personalized learning experiences for students of all abilities.</p><div class="actions">${launch()}${link("how", "Explore How It Works", "btn")}</div></div><img src="/static/lesson.svg" alt="Classroom input flows through the Sahaya Kit to captions, audio, reading and focus tools."></section>${solutions()}${barriers()}${section("How it works", flow())}${kit()}${privacy()}${section("Choose your workspace", start())}`,
    how: "<h1>How it works</h1>" + flow() + privacy(),
    solutions: "<h1>Accessibility solutions</h1>" + cards(true) + barriers(),
    kit:
      "<h1>Sahaya Kit</h1>" +
      kit() +
      link("student/vision", "Open camera tools →", "btn"),
    about: "<h1>About Sahaya</h1>" + barriers() + privacy(),
    start:
      "<h1>Choose your workspace</h1><p>Open a local workspace on this device. No account is required.</p>" +
      start(),
  };
  return `<header class="publicnav">${brand()}<nav aria-label="Website">${links.map(([p, t]) => link(p, t, path === p ? "active" : "")).join("")}</nav>${link("start", "Launch Workspace " + icon("arrow"), "btn primary")}</header><main tabindex="-1" id="main" class="public ${path ? "inner" : ""}">${content[path] ?? (detail ? `<h1>${detail[0]}</h1>${panel(detail[1], "<p>" + detail[2] + "</p>" + link("student/" + name, "Open " + detail[0] + " →", "btn primary"))}` : "<h1>Page unavailable</h1>")}</main><footer>${brand()}${link("start", "Choose workspace →")}</footer>`;
}
