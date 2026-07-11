import { v4 as uuidv4 } from "uuid";

const SESSION_KEY = "phongvu-session-id";

export function getSessionId(): string {
  if (typeof window === "undefined") {
    return ""; // or throw, or return a mock session for SSR
  }

  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = uuidv4();
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}
