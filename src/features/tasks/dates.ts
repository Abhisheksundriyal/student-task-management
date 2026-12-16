// Deadlines are local calendar days. Timestamps are stored separately in UTC.
export function dateKey(day = new Date()): string {
  return [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0"),
  ].join("-");
}

export function localDate(key: string): Date {
  return new Date(key + "T12:00:00");
}

export function shiftDate(key: string, offset: number): string {
  const day = localDate(key);
  day.setDate(day.getDate() + offset);
  return dateKey(day);
}

export function formatted(
  key: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
): string {
  return localDate(key).toLocaleDateString("en-US", options);
}

export function relativeDate(key: string, today: string): string {
  if (key === today) return "Today";
  if (key === shiftDate(today, 1)) return "Tomorrow";
  if (key === shiftDate(today, -1)) return "Yesterday";
  return formatted(key, {
    month: "short",
    day: "numeric",
    year: key.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}

export function inPeriod(date: string, today: string, period: string): boolean {
  if (period === "This month") return date.slice(0, 7) === today.slice(0, 7);
  if (period === "This week") {
    const monday = shiftDate(today, -((localDate(today).getDay() + 6) % 7));
    return date >= monday && date <= shiftDate(monday, 6);
  }
  return true;
}
