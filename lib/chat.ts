import Papa from "papaparse";

export type Message = { date: string; user: string; message: string };

export const MAX_MESSAGES = 3000;

export function parseChat(csv: string): Message[] {
  const { data, meta } = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });
  const missing = ["Date", "User", "Message"].filter((c) => !meta.fields?.includes(c));
  if (missing.length) {
    throw new Error(`카카오톡 CSV 형식이 아닙니다. 없는 컬럼: ${missing.join(", ")}`);
  }
  const messages = data
    .filter((r) => r.Date && r.User && r.Message)
    .map((r) => ({ date: r.Date, user: r.User, message: r.Message }));
  if (!messages.length) throw new Error("분석할 메시지가 없습니다.");
  return messages;
}

export function getStats(messages: Message[]) {
  const users = new Map<string, number>();
  const days = new Map<string, number>();
  for (const { date, user } of messages) {
    users.set(user, (users.get(user) ?? 0) + 1);
    const day = date.slice(0, 10);
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  const daily = [...days].sort(([a], [b]) => a.localeCompare(b));
  return {
    messageCount: messages.length,
    userCount: users.size,
    from: daily[0][0],
    to: daily[daily.length - 1][0],
    topUsers: [...users].sort((a, b) => b[1] - a[1]).slice(0, 5),
    daily,
  };
}
