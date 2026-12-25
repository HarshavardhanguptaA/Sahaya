/* Run with a local Flask server and Puppeteer available to Node. */
const assert = require("node:assert/strict");
const path = require("node:path");
const puppeteer = require("puppeteer");

async function run() {
  const base = process.env.SAHAYA_TEST_URL || "http://127.0.0.1:5000";
  const browser = await puppeteer.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--disable-background-networking", "--disable-extensions"],
  });
  try {
    const page = await browser.newPage();
    const errors = [],
      external = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("request", (req) => {
      if (/^https?:/.test(req.url()) && !req.url().startsWith(base + "/"))
        external.push(req.url());
    });
    const route = async (p) => {
      await page.goto(base + "/#/" + p);
      await page.waitForFunction(() => document.title.endsWith("| Sahaya AI"));
      await page.waitForSelector("#main h1");
    };
    const value = async (id, text) =>
      page.$eval(
        "#" + id,
        (el, v) => {
          el.value = v;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        },
        text,
      );
    const text = (sel) => page.$eval(sel, (el) => el.textContent);
    const routes = [
      "",
      "how",
      "about",
      "solutions",
      "kit",
      "start",
      ...["hear", "vision", "read", "focus"].map((m) => "solutions/" + m),
      ..."overview classroom hear vision read focus languages tutor materials settings"
        .split(" ")
        .map((m) => "student/" + m),
      ..."overview sessions preferences materials insights devices settings"
        .split(" ")
        .map((m) => "teacher/" + m),
    ];
    for (const width of [1440, 768, 375]) {
      await page.setViewport({ width, height: 900 });
      for (const p of routes) {
        await route(p);
        assert.doesNotMatch(await text("h1"), /Page unavailable/);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "Horizontal overflow: " + width + " " + p,
        );
        assert.equal(await page.$$("h1").then((x) => x.length), 1);
      }
    }
    console.log("27 pages at desktop, tablet and mobile widths");
    await page.setViewport({ width: 1280, height: 800 });
    await route("student/hear");
    await value("captionSize", "28");
    await page.click("#captionContrast");
    await page.reload();
    assert.equal(
      await page.$eval("#caption", (el) => getComputedStyle(el).fontSize),
      "28px",
    );
    await route("student/languages");
    await value("source", "Hindi");
    await value("original", "Lesson draft");
    assert(await page.$eval("#translate", (el) => el.disabled));
    await route("student/tutor");
    await page.click("#prompt1");
    assert(await page.$eval("#question", (el) => Boolean(el.value)));
    await page.click("#clear");
    assert.equal(await page.$eval("#question", (el) => el.value), "");
    await page.click("#menu");
    assert.equal(
      await page.$eval("#menu", (el) => el.getAttribute("aria-expanded")),
      "false",
    );
    await page.click("#menu");
    await route("teacher/sessions");
    await value("lessonTitle", "Learning together");
    await page.click("#start button");
    await value("lesson", "A real local lesson.");
    await page.click("#share button");
    await route("student/classroom");
    await page.click("#join");
    await page.click("#help");
    await page.click("#bookmark");
    await route("teacher/insights");
    assert.match(await text("main"), /Help requested locally/);
    await route("student/materials");
    await value("search", "Learning together");
    assert.match(await text("#matches"), /Bookmark/);
    await route("student/focus");
    await value("taskName", "Read chapter");
    await page.click("#addTask button");
    await value("taskName", "Review notes");
    await page.click("#addTask button");
    await page.click("[data-action=down]");
    await page.click("[data-action=done]");
    await page.click("[data-action=edit]");
    await page.keyboard.press("Escape");
    assert.equal(await page.$eval("#editDialog", (el) => el.open), false);
    await page.click("[data-action=edit]");
    await value("editName", "Edited task");
    await page.click("#editForm button.primary");
    await page.click("#startTimer");
    await page.click("#pauseTimer");
    await page.reload();
    assert.match(await text("#tasks"), /Edited task/);
    assert.match(await text("#progress"), /1 of 2/);
    assert.equal(await text("#pauseTimer"), "Resume");
    await page.click("[data-action=remove]");
    await route("student/settings");
    await value("pref-size", "20");
    await page.click("#pref-motion");
    await page.click("#mode-Reading");
    await page.reload();
    assert.equal(
      await page.$eval("html", (el) => getComputedStyle(el).fontSize),
      "20px",
    );
    assert.equal(
      await page.$eval(".work", (el) => getComputedStyle(el).animationName),
      "none",
    );
    await page.click("#reset");
    await page.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
    assert.equal(
      await page.$eval(".work", (el) => getComputedStyle(el).animationName),
      "none",
    );
    await route("student/vision");
    const upload = async (file) => (await page.$("#file")).uploadFile(file);
    await upload(path.resolve(__dirname, "../server.py"));
    assert(await page.$eval("#ocr", (el) => el.disabled));
    await upload(path.resolve(__dirname, "../images/bottle.jpg"));
    await page.waitForSelector("#detect:enabled");
    await page.click("#detect");
    await page.waitForFunction(
      () =>
        document.querySelector("#objects").textContent.includes("% confidence"),
      { timeout: 90000 },
    );
    const uploadText = async (message) =>
      page.evaluate(async (message) => {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 150;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 640, 150);
        ctx.fillStyle = "black";
        ctx.font = "42px Arial";
        ctx.fillText(message, 25, 80);
        const blob = await new Promise((res) => canvas.toBlob(res));
        const transfer = new DataTransfer();
        transfer.items.add(
          new File([blob], "lesson.png", { type: "image/png" }),
        );
        const input = document.querySelector("#file");
        input.files = transfer.files;
        input.dispatchEvent(new Event("change"));
      }, message);
    await uploadText("");
    await page.waitForSelector("#ocr:enabled");
    await page.click("#ocr");
    await page.waitForFunction(() =>
      document
        .querySelector("#scanStatus")
        .textContent.includes("No text found"),
    );
    assert(await page.$eval("#result3", (el) => el.disabled));
    await uploadText("Classroom learning");
    await page.waitForSelector("#ocr:enabled");
    await page.click("#ocr");
    await page.waitForFunction(() =>
      document
        .querySelector("#ocrText")
        .textContent.includes("Classroom learning"),
    );
    await page.click("#result4");
    await page.click("#result3");
    await page.waitForSelector("#draft");
    assert.equal(
      await page.$eval("#draft", (el) => el.value),
      "Classroom learning",
    );
    await value("draft", "First passage.\nSecond passage.");
    await page.click("#ruler");
    await page.click("#next");
    assert.match(await text("#lineNumber"), /Line 2 of 2/);
    await page.click("#minimal");
    await page.click("#minimal");
    for (const i of [0, 1, 2, 3]) await page.click("#audio" + i);
    await route("student/vision");
    await page.click("#live-ocr");
    await page.waitForFunction(
      () => !document.querySelector("#live-ocr").disabled,
      { timeout: 30000 },
    );
    console.log("Camera scan:", await text("#scanStatus"));
    assert.deepEqual(external, []);
    await page.click("#connect");
    await page.waitForFunction(
      () =>
        !document.querySelector("#device").textContent.includes("Connecting"),
      { timeout: 15000 },
    );
    console.log("Camera preview:", await text("#device"));
    const stream = await page.evaluate(() =>
      fetch("/live-ocr", { method: "OPTIONS" }).then((r) =>
        r.headers.get("X-Sahaya-Camera-Stream"),
      ),
    );
    assert(external.every((url) => url === stream));
    await route("teacher/devices");
    assert.match(await text("h1"), /Hardware Control Center/);
    assert.match(await text("main"), /Recent hardware events/);
    await page.waitForFunction(
      () =>
        !document
          .querySelector("#cameraConfig")
          .textContent.startsWith("Checking"),
    );
    assert.match(await text("#cameraConfig"), /configured/);
    external.length = 0;
    await route("");
    await page.reload();
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.className),
      "skip",
    );
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.id), "main");
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log(
      "Real detection and OCR, transfer, reading, tasks, timer, preferences, sessions, library, keyboard, motion and local assets passed.",
    );
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
