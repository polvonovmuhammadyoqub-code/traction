import { apiRequest } from "@/services/api";

export type PushState = "on" | "off" | "denied" | "install" | "unsupported";

const supported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

/** On iPhone, notifications work only after the app is added to the Home Screen. */
export async function pushState(): Promise<PushState> {
  if (!supported())
    return /iPhone|iPad/.test(navigator.userAgent) ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return "unsupported";
  return (await registration.pushManager.getSubscription()) ? "on" : "off";
}

function bytes(key: string) {
  const text = atob(key.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}

export async function enablePush() {
  // Safari allows this question only straight after a tap, so it comes first.
  if ((await Notification.requestPermission()) !== "granted")
    throw Error("Brauzer bildirishnomaga ruxsat bermadi.");
  const { key } = await apiRequest<{ key: string }>("/push");
  const { pushManager } = await navigator.serviceWorker.ready;
  // The server key changes together with JWT_SECRET. An old subscription would stay silent.
  await (await pushManager.getSubscription())?.unsubscribe();
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: bytes(key),
  });
  const { endpoint, keys } = subscription.toJSON();
  try {
    await apiRequest("/push", {
      method: "POST",
      body: JSON.stringify({ endpoint, keys }),
    });
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  await apiRequest("/push/test", { method: "POST" });
}

export async function disablePush() {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await apiRequest("/push/remove", {
    method: "POST",
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  });
  await subscription.unsubscribe();
}
