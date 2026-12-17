// Formatting helpers shared by the screens.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const toDate = (value: string | Date | null | undefined) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  // "YYYY-MM-DD" (DATE columns) and "YYYY-MM-DD HH:MM:SS" (DATETIME, dateStrings) from MariaDB
  const normalised = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value.replace(" ", "T");
  const date = new Date(normalised);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** 20 Nov 2026 */
export function formatDate(value: string | Date | null | undefined) {
  const d = toDate(value);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
}

/** Jan 2022 */
export function formatMonth(value: string | null | undefined) {
  const d = toDate(value);
  return d ? `${MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
}

/** today, 9:40 AM · 20 Nov, 9:40 AM */
export function formatChecked(value: string | Date | null | undefined) {
  const d = toDate(value);
  if (!d) return "";
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? `today, ${time}` : `${d.getDate()} ${MONTHS[d.getMonth()]}, ${time}`;
}

export function dateRange(start: string | null, end: string | null, current?: number | boolean) {
  const a = formatMonth(start);
  const b = current ? "Present" : formatMonth(end);
  if (!a && !b) return "";
  return `${a || "?"} – ${b || "?"}`;
}

export function fileSize(bytes: number | null | undefined) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function initials(name: string | null | undefined) {
  return (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export const firstName = (name: string | null | undefined) => (name || "").trim().split(/\s+/)[0] || "";

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
  FLUENT: "Fluent",
  NATIVE: "Native"
};
export const levelLabel = (value: string | null | undefined) => (value ? LEVEL_LABELS[value] || value : "");

export const GENDERS = [
  ["MALE", "Male"],
  ["FEMALE", "Female"],
  ["OTHER", "Other"],
  ["PREFER_NOT_TO_SAY", "Prefer not to say"]
] as const;

export const AVAILABILITY = [
  ["IMMEDIATE", "Immediately"],
  ["WITHIN_15_DAYS", "Within 15 days"],
  ["WITHIN_30_DAYS", "Within 30 days"],
  ["WITHIN_60_DAYS", "Within 60 days"],
  ["NOT_LOOKING", "Not looking right now"]
] as const;

export const years = (value: string | number | null | undefined) => {
  if (value === null || value === undefined || value === "") return "";
  const n = Number(value);
  return `${n % 1 === 0 ? n.toFixed(0) : n} ${n === 1 || n < 1 ? "yr" : "yrs"}`;
};

/** 30 Nov */
export function formatDayMonth(value: string | Date | null | undefined) {
  const d = toDate(value);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]}` : "";
}

/** 11:00 AM from "11:00" */
export function formatClock(time: string | null | undefined) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

/** "today", "tomorrow", "in 3 days", "2 days ago" from a whole number of days. */
export function daysPhrase(days: number | null | undefined) {
  if (days === null || days === undefined) return "";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
}

/** Posted today / Posted 1 day ago / Posted 5 days ago */
export function postedPhrase(days: number | null | undefined) {
  if (days === null || days === undefined) return "";
  if (days <= 0) return "Posted today";
  return `Posted ${days} day${days === 1 ? "" : "s"} ago`;
}

/** 5m ago, 2h ago, Yesterday, 1 Nov — the age comes from the server clock. */
export function relativeTime(n: { age_minutes: number; is_today: boolean; is_yesterday: boolean; created_at: string }) {
  if (n.age_minutes < 1) return "just now";
  if (n.age_minutes < 60) return `${n.age_minutes}m ago`;
  if (n.is_today) return `${Math.floor(n.age_minutes / 60)}h ago`;
  if (n.is_yesterday) return "Yesterday";
  return formatDayMonth(n.created_at);
}

/** "27 Nov, 11:00 AM" from an interview. */
export function interviewText(date: string, time: string | null) {
  return `${formatDayMonth(date)}${time ? `, ${formatClock(time)}` : ""}`;
}

/** The statuses of the tracker: API value, label in the Figma screens. */
export const APPLICATION_STATUSES = [
  ["APPLIED", "Applied"],
  ["UNDER_REVIEW", "Under Review"],
  ["SHORTLISTED", "Shortlisted"],
  ["INTERVIEW", "Interview"],
  ["REJECTED", "Rejected"],
  ["OFFERED", "Accepted"],
  ["WITHDRAWN", "Withdrawn"]
] as const;
export const statusLabel = (status: string) => APPLICATION_STATUSES.find(([v]) => v === status)?.[1] || status;
