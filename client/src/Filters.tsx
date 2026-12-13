import { useRef, useState, type FormEvent } from "react";
export function paise(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return NaN;
  const [whole, fraction = ""] = value.split(".");
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(n) ? n : NaN;
}
export function Filters({
  apply,
}: {
  apply: (s: string, city: string) => void;
}) {
  const [error, setError] = useState("");
  const category = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState("");
  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const query = new URLSearchParams();
    for (const [key, raw] of new FormData(e.currentTarget)) {
      const value = String(raw).trim();
      if (!value) continue;
      if (key.endsWith("Price")) {
        const amount = paise(value);
        if (!Number.isSafeInteger(amount))
          return setError("Enter prices with up to two decimals.");
        query.set(key, String(amount));
      } else if (key.endsWith("Date")) {
        query.set(
          key,
          new Date(
            value + (key === "startDate" ? "T00:00:00" : "T23:59:59.999"),
          ).toISOString(),
        );
      } else query.set(key, value);
    }
    if (
      Number(query.get("minPrice")) > Number(query.get("maxPrice")) &&
      query.has("maxPrice")
    )
      return setError("Minimum price exceeds maximum.");
    if (
      query.has("startDate") &&
      query.has("endDate") &&
      query.get("startDate")! > query.get("endDate")!
    )
      return setError("Choose an end date on or after the start.");
    setError("");
    const city = String(new FormData(e.currentTarget).get("city") ?? "");
    query.delete("city");
    if (city && !query.has("venue")) query.set("venue", city);
    setActive(query.get("category") ?? "");
    apply(query.toString(), city);
  }
  return (
    <form
      className="filters"
      onSubmit={search}
      onReset={() => {
        setError("");
        setActive("");
        apply("", "");
      }}
    >
      <div className="searchline">
        <select
          aria-label="City"
          name="city"
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="">All cities</option>
          {[
            "Mumbai",
            "Bengaluru",
            "Delhi",
            "Hyderabad",
            "Chennai",
            "Pune",
            "Goa",
            "Kochi",
          ].map((city) => (
            <option key={city}>{city}</option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Event name"
          name="name"
          placeholder="Search for events"
          maxLength={200}
        />
        <button>Search</button>
        <button type="reset" className="quiet">
          Clear filters
        </button>
      </div>
      <div className="genres" role="group" aria-label="Browse categories">
        {[
          "",
          "Music",
          "Conference",
          "Comedy",
          "Food",
          "Film",
          "Art",
          "Sports",
          "Outdoors",
        ].map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={active.toLowerCase() === k.toLowerCase()}
            onClick={(e) => {
              if (category.current) category.current.value = k;
              e.currentTarget.form?.requestSubmit();
            }}
          >
            {k || "All events"}
          </button>
        ))}
      </div>
      <details>
        <summary>More filters</summary>
        <div className="range">
          <label>
            Venue
            <input name="venue" placeholder="Any venue" maxLength={200} />
          </label>
          <label>
            Category
            <input
              ref={category}
              name="category"
              placeholder="Any category"
              maxLength={200}
            />
          </label>
          <label>
            From
            <input type="date" name="startDate" />
          </label>
          <label>
            To
            <input type="date" name="endDate" />
          </label>
          <label>
            Min price (INR)
            <input name="minPrice" inputMode="decimal" placeholder="0" />
          </label>
          <label>
            Max price (INR)
            <input name="maxPrice" inputMode="decimal" placeholder="Any" />
          </label>
        </div>
      </details>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
