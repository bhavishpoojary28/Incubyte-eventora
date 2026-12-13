export type Listing = {
  _id: string;
  eventCode: string;
  name: string;
  category: string;
  venue: string;
  startsAt: string;
  availableSeats: number;
  ticketPrice: number;
};
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(n / 100);
export const dateLabel = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
export type RequestApi = <T>(
  path: string,
  method?: string,
  body?: unknown,
  signal?: AbortSignal,
) => Promise<T>;
export function client(token: string, expire: () => void): RequestApi {
  return async (path, method = "GET", body, signal) => {
    const timeout = AbortSignal.timeout(15000);
    const response = await fetch("/api/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
    });
    if (response.status === 401) expire();
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok)
      throw new Error(data?.error || "Request failed. Please try again.");
    return data;
  };
}
