import { backendAvailable, cameraStream } from "./services.js";
import {
  $,
  esc,
  brand,
  icon,
  link,
  cards,
  descriptions,
  button,
  panel,
  pending,
  read,
  write,
  prefs,
  applyPrefs,
  library,
  click,
} from "./shared.js";
import { publicPage } from "./public.js";
import { settingsPage, bindSettings, readPage, bindRead } from "./reading.js";
import { focusPage, bindFocus } from "./focus.js";
import { visionPage, bindVision } from "./vision.js";
import { materialsPage, bindMaterials } from "./materials.js";
import {
  session,
  teaching,
  bindTeaching,
  livePage,
  bindLive,
  hearPage,
  bindHear,
} from "./classroom.js";
import {
  languagesPage,
  bindLanguages,
  tutorPage,
  bindTutor,
} from "./learning.js";
const student = {
  Workspace: [
    ["overview", "Overview"],
    ["classroom", "Live Classroom"],
  ],
  Accessibility: [
    ...Object.entries(descriptions).map(([k, v]) => [k, v[0]]),
    ["languages", "Languages"],
  ],
  Learning: [
    ["tutor", "AI Tutor"],
    ["materials", "My Materials"],
  ],
  Preferences: [["settings", "Accessibility Settings"]],
};
const teacher = {
  Workspace: [
    ["overview", "Overview"],
    ["sessions", "Classroom Sessions"],
    ["preferences", "Student Accessibility Preferences"],
  ],
  Teaching: [
    ["materials", "Learning Materials"],
    ["insights", "Classroom Insights"],
  ],
  Management: [
    ["devices", "Hardware Control Center"],
    ["settings", "Settings"],
  ],
};
const intro = {
  overview: "Your local classroom workspace.",
  classroom: "Follow shared content and choose how to access the lesson.",
  languages: "Prepare classroom content for regional-language support.",
  tutor: "Prepare questions about your curriculum.",
  materials: "Find and revisit learning content saved on this device.",
  settings:
    "Choose the display, audio and learning preferences that work for you.",
  sessions: "Organize a local classroom session and share lesson content.",
  preferences: "Review the learning formats selected on this device.",
  insights: "Review available classroom activity.",
  devices: "Inspect the hardware used in the classroom kit.",
};
function lastDeviceActivity() {
  const oled = read("lastOled", null);
  const capture = read("lastCapture", null);
  return (
    (capture
      ? "<p>Last camera capture · " +
        new Date(capture).toLocaleString() +
        "</p>"
      : "") +
    (oled
      ? "<p>Last OLED write · " +
        (oled.sent ? "sent" : "delivery unconfirmed") +
        " · " +
        new Date(oled.time).toLocaleString() +
        "</p>"
      : "")
  );
}
const hardware = () =>
  '<div class="duo">' +
  panel(
    "Input devices",
    '<p id="cameraConfig" role="status">Checking camera preview configuration…</p>' +
      link("student/vision", "Open camera preview or scan →") +
      "<p>USB camera · Upload a photo from your device. Live USB capture awaits integration.</p><p>Microphone · Classroom capture awaits integration.</p>",
  ) +
  panel(
    "Processing devices",
    "<p>Host computer · See local backend availability above.</p><p>Arduino UNO Q · Bridge support is available in the standalone prototype.</p><p>Raspberry Pi and Jetson · Future deployment targets.</p>",
  ) +
  panel(
    "Output devices",
    "<p>OLED · Check the most recent serial write below.</p><p>Speaker · Read aloud uses the browser and device audio settings.</p><p>Classroom display and haptic bands · Awaiting integration.</p>",
  ) +
  panel(
    "Connectivity",
    "<p>ESP32 capture and preview require local network access. The serial port and baud rate are configured on the host.</p><p>Network and serial settings are managed in the local environment file.</p>",
  ) +
  "</div>" +
  panel(
    "Diagnostics",
    (lastDeviceActivity() ||
      "<p>No verified camera capture or serial write recorded.</p>") +
      "<h3>Recent hardware events on this browser</h3>" +
      (read("deviceEvents", [])
        .map(
          (e) =>
            `<p>${esc(new Date(e.time).toLocaleString())} · ${esc(e.device)} · ${esc(e.state)}</p>`,
        )
        .join("") || "<p>No device events yet.</p>"),
  );
function bindHardware() {
  const status = $("cameraConfig");
  cameraStream().then(
    (url) =>
      (status.textContent = url
        ? "ESP32 preview configured. Connection unverified until checked."
        : "ESP32 preview is unconfigured."),
    () =>
      (status.textContent =
        "ESP32 preview configuration could not be checked."),
  );
}
const preferences = () =>
  panel(
    "Local accessibility preferences",
    `<p>Preferred language · ${esc(prefs().language)}</p><p>Learning modes · ${esc(prefs().modes.join(", ") || "No default selected")}</p><p>Text size · ${prefs().size}px</p>${link("student/settings", "Open accessibility settings →")}`,
  );
const requests = () =>
  panel(
    "Student assistance requests",
    session()?.requests.length
      ? session()
          .requests.map(
            (time) =>
              `<p>Help requested locally · ${new Date(time).toLocaleTimeString()}</p>`,
          )
          .join("")
      : "No requests in the current local session.",
  );
function overview(role) {
  const s = session(),
    target = role === "student" ? "classroom" : "sessions";
  return (
    panel(
      "Current classroom session",
      `<p>${esc(s?.title || "No active local classroom session.")}</p>${link(role + "/" + target, role === "student" ? "Open Live Classroom →" : "Manage sessions →", "btn primary")}`,
    ) +
    (role === "student"
      ? "<h2>Accessibility tools</h2>" +
        cards() +
        panel(
          "Continue learning",
          read("draft", "")
            ? link("student/read", "Continue reading your saved lesson →")
            : "Paste a lesson in ReadAssist to start reading.",
        )
      : requests()) +
    panel(
      "Recent learning materials",
      (library()
        .slice(0, 3)
        .map((m) => `<p>${esc(m.title)}</p>`)
        .join("") || "<p>No saved materials yet.</p>") +
        link(role + "/materials", "Open materials →"),
    ) +
    panel(
      "Quick actions",
      role === "student"
        ? link("student/read", "Adapt a lesson", "btn") +
            " " +
            link("student/focus", "Plan a task", "btn")
        : link("teacher/materials", "Add material", "btn") +
            " " +
            link("teacher/devices", "Inspect devices", "btn"),
    ) +
    preferences() +
    panel(
      "Connected devices",
      (lastDeviceActivity() || "<p>No verified device connection.</p>") +
        link("student/vision", "Check classroom camera →"),
    )
  );
}
const pages = {
  classroom: [livePage, bindLive],
  hear: [hearPage, bindHear],
  vision: [visionPage, bindVision],
  read: [readPage, bindRead],
  focus: [focusPage, bindFocus],
  languages: [languagesPage, bindLanguages],
  tutor: [tutorPage, bindTutor],
  materials: [materialsPage, bindMaterials],
  settings: [settingsPage, bindSettings],
  sessions: [teaching, bindTeaching],
  preferences: [preferences],
  devices: [hardware, bindHardware],
  insights: [
    () =>
      requests() +
      panel(
        "Learning analytics",
        pending(
          "Comprehension results, assignment completion and accessible material usage",
        ),
      ),
  ],
};
let cleanup,
  collapsed = matchMedia("(max-width:720px)").matches;
function render() {
  cleanup?.();
  cleanup = null;
  window.speechSynthesis?.cancel();
  applyPrefs();
  const path = location.hash.replace(/^#\/?/, "");
  const [role, id] = path.split("/");
  const groups =
    role === "student" ? student : role === "teacher" ? teacher : null;
  const entry =
    groups &&
    Object.values(groups)
      .flat()
      .find(([k]) => k === id);
  if (!entry) {
    $("app").innerHTML = publicPage(path);
    const title = document.querySelector("h1")?.textContent || "Home";
    document.title = title + " | Sahaya AI";
    document
      .querySelector(".publicnav .active")
      ?.setAttribute("aria-current", "page");
  } else {
    const label = role === "student" ? "Student" : "Teacher";
    const title = id === "overview" ? label + " Overview" : entry[1];
    document.title = title + " | Sahaya AI";
    $("app").innerHTML =
      `<div class="shell ${collapsed ? "collapsed" : ""}"><aside class="side" id="sidebar">${brand()}<nav aria-label="${label} workspace">${Object.entries(
        groups,
      )
        .map(
          ([name, items]) =>
            `<p class="group">${name}</p>${items.map(([k, t]) => `<a href="#/${role}/${k}" ${k === id ? 'aria-current="page"' : ""}>${icon(k)}${t}</a>`).join("")}`,
        )
        .join(
          "",
        )}</nav></aside><div><header class="top">${button("menu", icon("menu"), 'aria-label="Toggle workspace navigation" aria-controls="sidebar" aria-expanded="' + !collapsed + '"')}<strong>${label} workspace</strong><span class="status" id="status">Checking local backend…</span>${link(role + "/settings", icon("settings") + " Preferences")}${link("start", "Switch workspace")}</header><main tabindex="-1" class="work" id="main"><h1>${title}</h1><p>${id === "overview" ? "Welcome to your " + role + " workspace." : descriptions[id]?.[2] || intro[id] || ""}</p>${id === "overview" ? overview(role) : pages[id][0]()}</main></div></div>`;
    click("menu", (e) => {
      collapsed = !collapsed;
      document.querySelector(".shell").classList.toggle("collapsed", collapsed);
      e.currentTarget.setAttribute("aria-expanded", !collapsed);
      if (!collapsed && matchMedia("(max-width:720px)").matches)
        document.querySelector(".side a[aria-current]").focus();
    });
    const status = $("status");
    backendAvailable().then(
      (ok) =>
        (status.textContent = ok
          ? "Local backend available"
          : "Local backend unavailable"),
    );
    cleanup = pages[id]?.[1]?.(render);
  }
}
window.addEventListener("hashchange", () => {
  render();
  $("main").focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
document.querySelector(".skip").onclick = (e) => {
  e.preventDefault();
  $("main").focus();
};
window.addEventListener("storage", (e) => {
  if (e.key === "sahaya.prefs") applyPrefs();
  if (
    e.key === "sahaya.session" &&
    /\/(overview|classroom|hear|insights)$/.test(location.hash)
  )
    render();
});
render();
