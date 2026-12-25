import {
  $,
  esc,
  read,
  write,
  panel,
  pending,
  button,
  click,
  on,
  notice,
  prefs,
} from "./shared.js";
export function focusPage() {
  const f = read("focus", {});
  return (
    panel(
      "Current learning objective",
      `<label>My objective<input id="objective" value="${esc(f.objective)}" placeholder="What would you like to work on?"></label><label class="check"><input type="checkbox" id="single" ${f.single ? "checked" : ""}> One task at a time</label>`,
    ) +
    panel(
      "My tasks",
      `<form id="addTask"><label>New task<input id="taskName" required maxlength="240"></label><button class="primary">Add task</button></form><p id="progress"></p><progress id="bar" aria-label="Completed tasks"></progress><div id="tasks"></div><dialog id="editDialog" aria-labelledby="editHeading"><form id="editForm"><h2 id="editHeading">Edit task</h2><label>Task name<input id="editName" required maxlength="240" autofocus></label><div class="actions"><button class="primary">Save changes</button><button type="button" id="cancelEdit">Cancel</button></div></form></dialog>`,
    ) +
    panel(
      "Optional focus timer",
      `<div class="fields"><label>Focus minutes<input type="number" min="1" max="180" id="minutes" value="${f.minutes || 25}"></label><label>Break minutes<input type="number" min="1" max="60" id="breakTime" value="${f.breakTime || 5}"></label></div><h3 id="clock"></h3><div class="actions">${button("startTimer", "Start focus")}${button("breakTimer", "Start break")}${button("pauseTimer", "Pause")}</div>`,
    ) +
    panel(
      "I lost track — catch me up",
      pending("Classroom context recovery") +
        button("catch", "Catch me up", "disabled"),
    ) +
    panel(
      "Learning support",
      pending(
        "Lesson segmentation, concept cards, comprehension checks, assignment checklists, personalized suggestions and haptic reminders",
      ),
    )
  );
}
export function bindFocus() {
  let f = read("focus", {}),
    tasks = read("tasks", []),
    timer = read("timer", { remaining: 0, end: 0, mode: "Focus" });
  const persist = () => write("focus", f);
  function draw() {
    document
      .querySelector(".shell")
      .classList.toggle("single-task", Boolean(f.single));
    const done = tasks.filter((t) => t.done).length,
      next = tasks.find((t) => !t.done);
    $("progress").textContent = tasks.length
      ? `${done} of ${tasks.length} completed. ${next ? "Next: " + next.name : "All tasks complete."}`
      : "Add your first task when you are ready.";
    $("bar").max = tasks.length || 1;
    $("bar").value = done;
    $("tasks").innerHTML = tasks
      .map((t, i) =>
        f.single && t !== next
          ? ""
          : `<div class="task" data-index="${i}"><label class="check"><input type="checkbox" data-action="done" ${t.done ? "checked" : ""}>${esc(t.name)}</label><div class="actions"><button data-action="edit">Edit</button><button data-action="up" ${i === 0 ? "disabled" : ""}>Move up</button><button data-action="down" ${i === tasks.length - 1 ? "disabled" : ""}>Move down</button><button data-action="remove">Delete</button></div></div>`,
      )
      .join("");
  }
  on("addTask", "submit", (e) => {
    e.preventDefault();
    const name = $("taskName").value.trim();
    if (!name) return;
    tasks.push({ name, done: false });
    write("tasks", tasks);
    $("taskName").value = "";
    draw();
    notice("Task added.");
  });
  on("tasks", "click", (e) => {
    const action = e.target.dataset.action;
    if (!action) return;
    const i = Number(e.target.closest(".task").dataset.index);
    if (action === "edit") {
      $("editDialog").dataset.index = i;
      $("editName").value = tasks[i].name;
      $("editDialog").showModal();
      return;
    } else if (action === "done") tasks[i].done = e.target.checked;
    else if (action === "remove") tasks.splice(i, 1);
    else {
      const j = i + (action === "up" ? -1 : 1);
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
    }
    write("tasks", tasks);
    draw();
    (
      $("tasks").querySelector(
        `[data-index="${Math.min(i, tasks.length - 1)}"] [data-action="done"]`,
      ) || $("taskName")
    ).focus();
    notice("Task list updated.");
  });
  click("cancelEdit", () => $("editDialog").close());
  on("editForm", "submit", (event) => {
    event.preventDefault();
    const name = $("editName").value.trim();
    if (!name) return;
    const index = Number($("editDialog").dataset.index);
    tasks[index].name = name;
    write("tasks", tasks);
    $("editDialog").close();
    draw();
    $("tasks")
      .querySelector(`[data-index="${index}"] [data-action="edit"]`)
      .focus();
    notice("Task updated.");
  });
  on("objective", "input", (e) => {
    f.objective = e.target.value;
    persist();
  });
  on("single", "change", (e) => {
    f.single = e.target.checked;
    persist();
    draw();
  });
  for (const k of ["minutes", "breakTime"])
    on(k, "change", (e) => {
      if (e.target.reportValidity()) {
        f[k] = Number(e.target.value);
        persist();
      }
    });
  function tick() {
    const ms = timer.end
      ? Math.max(0, timer.end - Date.now())
      : timer.remaining;
    const sec = Math.ceil(ms / 1000);
    $("clock").textContent =
      `${timer.mode} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    $("pauseTimer").disabled = !ms;
    $("pauseTimer").textContent = timer.end ? "Pause" : "Resume";
    if (timer.end && !ms) {
      timer.end = timer.remaining = 0;
      write("timer", timer);
      notice(
        prefs().reminders && timer.mode === "Focus"
          ? "Focus timer finished. Take a break when you are ready."
          : "Timer finished.",
      );
    }
  }
  function start(mode, k) {
    if (!$(k).value || !$(k).reportValidity()) return;
    timer = {
      mode,
      end: Date.now() + Number($(k).value) * 60000,
      remaining: 0,
    };
    write("timer", timer);
    tick();
  }
  click("startTimer", () => start("Focus", "minutes"));
  click("breakTimer", () => start("Break", "breakTime"));
  click("pauseTimer", () => {
    if (timer.end) {
      timer.remaining = Math.max(0, timer.end - Date.now());
      timer.end = 0;
    } else timer.end = Date.now() + timer.remaining;
    write("timer", timer);
    tick();
  });
  draw();
  tick();
  const interval = setInterval(tick, 500);
  return () => clearInterval(interval);
}
