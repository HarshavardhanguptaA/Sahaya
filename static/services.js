import { read, write } from "./shared.js";
export async function scan(mode, file, signal) {
  const upload = mode !== "live-ocr";
  const body = new FormData();
  if (upload) body.append("image", file);
  const r = await fetch(
    "/" + mode,
    upload ? { method: "POST", body, signal } : { signal, cache: "no-store" },
  );
  const data = await r
    .json()
    .catch(() => ({ error: "Local vision service unavailable." }));
  if (!r.ok || data.error)
    throw Error(data.error || "Local vision service unavailable.");
  return data;
}

export async function cameraStream(signal) {
  const response = await fetch("/live-ocr", {
    method: "OPTIONS",
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw Error("Camera configuration is unavailable.");
  return response.headers.get("X-Sahaya-Camera-Stream");
}

export function deviceEvent(device, state) {
  const event = { device, state, time: Date.now() };
  write("deviceEvents", [event, ...read("deviceEvents", [])].slice(0, 20));
}

export async function backendAvailable() {
  try {
    const response = await fetch("/detect", {
      method: "OPTIONS",
      cache: "no-store",
    });
    return response.ok && response.headers.get("Allow")?.includes("POST");
  } catch {
    return false;
  }
}
