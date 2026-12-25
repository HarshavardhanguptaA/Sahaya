import {
  $,
  button,
  panel,
  click,
  on,
  read,
  write,
  notice,
  copy,
  speak,
  saveMaterial,
} from "./shared.js";
import { scan, cameraStream, deviceEvent } from "./services.js";
export function visionPage() {
  return (
    '<div class="duo">' +
    panel(
      "Image upload",
      '<label>Choose an image<input id="file" type="file" accept="image/*"></label><img id="preview" class="preview" hidden alt="Selected classroom image"><div class="actions">' +
        button("detect", "Detect objects", "disabled") +
        button("ocr", "Scan text", "disabled") +
        "</div>",
    ) +
    panel(
      "ESP32-CAM",
      '<p id="device" role="status">Camera connection unverified.</p><img class="preview" id="camera" hidden alt="Live classroom camera"><div class="actions">' +
        button("connect", "Open camera preview") +
        button("live-ocr", "Scan camera text") +
        "</div>",
    ) +
    "</div>" +
    panel(
      "Detected objects",
      '<div id="objects" aria-live="polite">Upload an image and select Detect objects.</div>',
    ) +
    panel(
      "Extracted text",
      '<p id="scanStatus" role="status">Choose an image or scan the camera.</p><div class="reading" id="ocrText"></div><div class="actions">' +
        [
          "Read aloud",
          "Stop audio",
          "Copy text",
          "Send to ReadAssist",
          "Save document",
        ]
          .map((v, i) => button("result" + i, v, "disabled"))
          .join("") +
        "</div>",
    )
  );
}
export function bindVision() {
  let url = "",
    file = null,
    busy = false,
    timer = 0;
  const controller = new AbortController();
  const sync = () => {
    for (const k of ["detect", "ocr"]) $(k).disabled = busy || !file;
    $("file").disabled = busy;
    $("live-ocr").disabled = busy;
    for (let i = 0; i < 5; i++)
      $("result" + i).disabled = !$("ocrText").textContent;
  };
  function clear() {
    file = null;
    if (url) URL.revokeObjectURL(url);
    url = "";
    $("preview").hidden = true;
    $("preview").removeAttribute("src");
    $("ocrText").textContent = "";
    $("objects").textContent = "No detection results.";
    sync();
  }
  on("file", "change", async (e) => {
    clear();
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/"))
      return notice("Choose a valid image file.");
    url = URL.createObjectURL(f);
    const src = url;
    $("preview").src = url;
    try {
      await $("preview").decode();
      if (src !== url || controller.signal.aborted) return;
      file = f;
      $("preview").hidden = false;
      $("scanStatus").textContent = "Image ready.";
    } catch {
      if (src === url && !controller.signal.aborted)
        notice("This image could not be opened.");
    }
    if (!controller.signal.aborted) sync();
  });
  const closeCamera = (msg) => {
    clearTimeout(timer);
    $("camera").removeAttribute("src");
    $("camera").hidden = true;
    $("device").textContent = msg;
    $("connect").textContent = "Open camera preview";
  };
  click("connect", async () => {
    if ($("camera").hasAttribute("src")) return closeCamera("Preview closed.");
    $("device").textContent = "Connecting to classroom camera…";
    $("connect").disabled = true;
    try {
      const stream = await cameraStream(controller.signal);
      if (controller.signal.aborted) return;
      if (!stream) return closeCamera("Camera preview is unconfigured.");
      $("connect").textContent = "Close preview";
      $("camera").hidden = false;
      $("camera").src = stream;
      timer = setTimeout(() => {
        if (!$("camera").naturalWidth) {
          deviceEvent("Camera preview", "No frames received");
          closeCamera(
            "No camera frames received. Check power and local Wi-Fi.",
          );
        } else {
          deviceEvent("Camera preview", "Frames received");
          $("device").textContent = "Preview received camera frames.";
        }
      }, 10000);
    } catch {
      if (!controller.signal.aborted)
        closeCamera("Camera configuration is unavailable.");
    } finally {
      if (!controller.signal.aborted) $("connect").disabled = false;
    }
  });
  on("camera", "error", () => {
    if ($("camera").hasAttribute("src")) {
      deviceEvent("Camera preview", "Connection failed");
      closeCamera("Camera unavailable. Check power and local Wi-Fi.");
    }
  });
  on("camera", "load", () => {
    if ($("camera").naturalWidth && timer) {
      clearTimeout(timer);
      timer = 0;
      deviceEvent("Camera preview", "Frames received");
      $("device").textContent = "Camera preview received.";
    }
  });
  for (const mode of ["detect", "ocr", "live-ocr"])
    click(mode, async () => {
      busy = true;
      sync();
      const out = mode === "detect" ? $("objects") : $("scanStatus");
      if (mode !== "detect") $("ocrText").textContent = "";
      sync();
      out.textContent = "Processing…";
      out.setAttribute("aria-busy", "true");
      try {
        const data = await scan(mode, file, controller.signal);
        if (mode === "detect")
          out.textContent =
            data.detections
              .map((d) => d.object + " · " + d.confidence + "% confidence")
              .join("  |  ") || "No objects detected.";
        else {
          $("ocrText").textContent = data.text;
          out.textContent =
            data.message +
            (data.text
              ? data.oled_sent
                ? " · Sent to OLED."
                : " · OLED delivery unconfirmed."
              : "");
          if (data.text) {
            write("ocr", data.text);
            write("lastOled", { time: Date.now(), sent: data.oled_sent });
            deviceEvent(
              "OLED",
              data.oled_sent ? "Serial write sent" : "Delivery unconfirmed",
            );
          }
          if (mode === "live-ocr") {
            write("lastCapture", Date.now());
            deviceEvent("Camera capture", "Image processed");
          }
          if (mode === "live-ocr")
            $("device").textContent = "Camera capture received.";
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        out.textContent = "Unable to complete scan. " + err.message;
        if (mode === "live-ocr") {
          $("device").textContent = "Camera scan unavailable.";
          deviceEvent("Camera capture", err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          busy = false;
          out.removeAttribute("aria-busy");
          sync();
        }
      }
    });
  const result = () => $("ocrText").textContent;
  click("result0", () => speak(result()));
  click("result1", () => window.speechSynthesis?.cancel());
  click("result2", () => copy(result()));
  click("result3", () => {
    write("draft", result());
    location.hash = "/student/read";
  });
  click("result4", () => saveMaterial("", result(), "OCR"));
  return () => {
    controller.abort();
    clearTimeout(timer);
    if (url) URL.revokeObjectURL(url);
    $("camera")?.removeAttribute("src");
  };
}
