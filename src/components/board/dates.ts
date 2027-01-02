import { useSyncExternalStore } from "react";

const pad = (n: number) => String(n).padStart(2, "0");
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const never = () => () => {};

/** Today as YYYY-MM-DD where the person is. Null while rendering on the server, which can't know. */
export const useToday = () => useSyncExternalStore(never, localToday, () => null);

/** "5 Jan", with the year only when it isn't this year. */
export function dueLabel(date: string, today: string | null) {
  const [y, m, d] = date.split("-").map(Number);
  const sameYear = today?.startsWith(date.slice(0, 4)) ?? true;
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}
