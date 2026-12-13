export const templates = [
  ["ECHO", "Echo After Dark", "Music", "The Signal Room, Pune", 799, 120],
  ["FORM", "Form & Field", "Conference", "Foundry Hall, Bengaluru", 1200, 180],
  ["DAWN", "Sunrise Ridge Walk", "Outdoors", "Hill Gate, Mumbai", 350, 30],
  ["TASTE", "The Sunday Table", "Food", "Citrus Yard, Goa", 950, 40],
  ["REEL", "Cinema Under Stars", "Film", "Rooftop Studio, Chennai", 450, 80],
  ["INK", "Print Club", "Art", "Paper Works, Kochi", 600, 24],
].map(([eventCode, name, category, venue, price, seats], index) => ({
  eventCode: String(eventCode),
  name: String(name),
  category: String(category),
  venue: String(venue),
  ticketPrice: Number(price) * 100,
  availableSeats: Number(seats),
  days: 14 + index * 7,
}));
export function draftFor(code: string) {
  const template = templates.find((t) => t.eventCode === code);
  if (!template) return;
  const start = new Date();
  start.setDate(start.getDate() + template.days);
  start.setHours(code === "DAWN" ? 6 : 18, 30, 0, 0);
  return { ...template, startsAt: start.toISOString() };
}
