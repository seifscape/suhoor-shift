// Anonymous counting. Nothing here identifies a person; sessionStorage only stops one tab counting twice.
import type { EventKind } from "@/lib/store";

export function currentRef() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("ref");
    if (fromUrl) sessionStorage.setItem("ref", fromUrl);
    return sessionStorage.getItem("ref") ?? "";
  } catch {
    return "";
  }
}

export function track(kind: EventKind, once: string = kind) {
  try {
    const ref = currentRef();
    if (sessionStorage.getItem(`seen:${once}`)) return;
    sessionStorage.setItem(`seen:${once}`, "1");
    void fetch("/api/events", { method: "POST", body: JSON.stringify({ kind, ref }), keepalive: true }).catch(() => {});
  } catch {
    // Storage blocked: skip counting.
  }
}
