const listings: [string, string, string, string, number, number][] = [
  ["ECHO", "Echo After Dark", "Music", "The Signal Room, Pune", 799, 120],
  ["FORM", "Form & Field", "Conference", "Foundry Hall, Bengaluru", 1200, 180],
  ["DAWN", "Sunrise Ridge Walk", "Outdoors", "Hill Gate, Mumbai", 350, 30],
  ["TASTE", "The Sunday Table", "Food", "Citrus Yard, Goa", 950, 40],
  ["REEL", "Cinema Under Stars", "Film", "Rooftop Studio, Chennai", 450, 80],
  ["INK", "Print Club", "Art", "Paper Works, Kochi", 600, 24],
  [
    "DEMO-MARINE",
    "Marine Drive Live (Demo)",
    "Music",
    "NCPA, Mumbai",
    1499,
    220,
  ],
  [
    "DEMO-STACK",
    "Stack Summit (Demo)",
    "Conference",
    "Convention Hall, Whitefield, Bengaluru",
    1999,
    320,
  ],
  ["DEMO-LAUGH", "Metro Mic (Demo)", "Comedy", "Lodhi Studio, Delhi", 599, 90],
  [
    "DEMO-SPICE",
    "Spice Lane Festival (Demo)",
    "Food",
    "Deccan Courtyard, Hyderabad",
    399,
    450,
  ],
  [
    "DEMO-BAY",
    "Bay Screen Nights (Demo)",
    "Film",
    "Seaside Terrace, Chennai",
    549,
    100,
  ],
  [
    "DEMO-MILE",
    "Morning Mile (Demo)",
    "Sports",
    "Civic Track, Mumbai",
    299,
    160,
  ],
];
export const templates = listings.map(
  ([eventCode, name, category, venue, price, seats], index) => ({
    eventCode,
    name,
    category,
    venue,
    ticketPrice: price * 100,
    availableSeats: seats,
    days: 14 + index * 7,
  }),
);
export function draftFor(code: string) {
  const template = templates.find((t) => t.eventCode === code);
  if (!template) return;
  const start = new Date();
  start.setDate(start.getDate() + template.days);
  start.setHours(
    ["DAWN", "DEMO-MILE"].includes(code) ? 6 : code === "DEMO-STACK" ? 9 : 18,
    30,
    0,
    0,
  );
  return { ...template, startsAt: start.toISOString() };
}
