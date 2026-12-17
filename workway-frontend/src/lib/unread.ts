// Unread notification count for the sidebar badge and the top-bar bell.
// It refreshes every minute, when the tab gets focus again, and whenever a screen calls notifyChanged().
import { useEffect, useState } from "react";
import { notificationsApi } from "../api/services";

const EVENT = "workway:notifications-changed";

export const notifyChanged = () => window.dispatchEvent(new Event(EVENT));

export function useUnreadCount(enabled: boolean) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const load = () => {
      notificationsApi.unread().then((n) => alive && setCount(n)).catch(() => undefined);
    };
    load();
    const timer = window.setInterval(load, 60_000);
    window.addEventListener(EVENT, load);
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener(EVENT, load);
      window.removeEventListener("focus", load);
    };
  }, [enabled]);

  return count;
}
