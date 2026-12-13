import { useState, useEffect, useCallback } from "react";
type Session = { token: string; expires: number };
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState("");
  const expire = useCallback(() => {
    setSession(null);
    setNotice("Your session expired. Please sign in again.");
  }, []);
  function login(token: string) {
    try {
      // exp controls UI timing only. Express verifies the signature and permissions.
      const parts = token.split(".");
      if (parts.length !== 3 || !parts[1]) throw new TypeError();
      const { exp } = JSON.parse(
        atob(parts[1].replaceAll("-", "+").replaceAll("_", "/")),
      );
      if (!Number.isSafeInteger(exp)) throw new TypeError();
      if (exp * 1000 <= Date.now()) {
        expire();
        return;
      }
      setNotice("");
      setSession({ token, expires: exp * 1000 });
    } catch {
      setNotice("Invalid server response. Please sign in again.");
    }
  }
  useEffect(() => {
    if (!session) return;
    const check = () => {
      if (Date.now() >= session.expires) expire();
    };
    const timer = window.setTimeout(
      expire,
      Math.max(0, session.expires - Date.now()),
    );
    window.addEventListener("focus", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", check);
    };
  }, [session, expire]);
  return {
    token: session?.token,
    login,
    logout: () => {
      setNotice("");
      setSession(null);
    },
    notice,
  };
}
