import { Cover } from "./Cover";
import { Manage, AdminActions } from "./Manage";
import { History } from "./History";
import { Checkout } from "./Modal";
import { Filters } from "./Filters";
import { useEffect, useMemo, useState } from "react";
import { NavLink as Link, useLocation } from "react-router-dom";
import { Brand } from "./ui";
import { client, money, dateLabel, type Listing } from "./events";
type Props = {
  token: string;
  admin: boolean;
  expire: () => void;
  logout: () => void;
};
export function Dashboard({ token, admin, expire, logout }: Props) {
  const [selected, select] = useState<Listing>();
  const [notice, setNotice] = useState("");
  const api = useMemo(() => client(token, expire), [token, expire]);
  const { pathname } = useLocation();
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");
  const [revision, reload] = useState(0);
  const [rows, setRows] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (pathname === "/bookings") return;
    const abort = new AbortController();
    setLoading(true);
    setError("");
    api<Listing[]>(
      query ? "events/search?" + query : "events",
      "GET",
      undefined,
      abort.signal,
    )
      .then((data) => {
        if (!abort.signal.aborted) setRows(data);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError("Events could not be loaded.");
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [api, query, revision, pathname]);
  const visible = city
    ? rows.filter((item) =>
        item.venue.toLowerCase().includes(city.toLowerCase()),
      )
    : rows;
  return (
    <div className="workspace">
      <header>
        <div className="wrap">
          <Brand />
          <nav>
            <Link to="/account">Discover</Link>
            <Link to="/bookings">My bookings</Link>
            {admin && <Link to="/admin">Manage events</Link>}
          </nav>
          <button onClick={logout}>Log out</button>
        </div>
        {pathname === "/account" && (
          <div className="wrap discovery">
            <Filters
              apply={(q, c) => {
                setCity(c);
                setQuery(q);
                reload((n) => n + 1);
              }}
            />
          </div>
        )}
      </header>
      <main className="wrap">
        {pathname === "/bookings" ? (
          <History api={api} now={now} />
        ) : (
          <>
            {pathname === "/admin" ? (
              <h1>Manage events</h1>
            ) : (
              <>
                <div className="spotlight">
                  <span>Eventora Live</span>
                  <h1>Discover events</h1>
                  <p>Find your next night out{city ? " in " + city : ""}.</p>
                </div>
                {!loading && !error && (
                  <div className="result-heading">
                    <h2>{query ? "Search results" : "Coming up"}</h2>
                    <span>
                      {visible.length}{" "}
                      {visible.length === 1 ? "event" : "events"}
                    </span>
                  </div>
                )}
              </>
            )}
            {pathname === "/admin" ? (
              <Manage
                api={api}
                refresh={(message) => {
                  setNotice(message);
                  reload((n) => n + 1);
                }}
              />
            ) : null}
            {notice && <p role="status">{notice}</p>}
            {loading ? (
              <p role="status">Loading events...</p>
            ) : error ? (
              <div role="alert">
                {error}
                <button onClick={() => reload((n) => n + 1)}>Retry</button>
              </div>
            ) : !visible.length ? (
              <p>No events found.</p>
            ) : (
              <div className="cards">
                {visible.map((item) => {
                  const started = Date.parse(item.startsAt) <= now;
                  return (
                    <article key={item._id}>
                      <Cover category={item.category} />
                      <div className="info">
                        <time dateTime={item.startsAt}>
                          {dateLabel(item.startsAt)}
                        </time>
                        <h2>{item.name}</h2>
                        <p>{item.venue}</p>
                        <p
                          className={item.availableSeats <= 10 ? "limited" : ""}
                        >
                          {item.availableSeats} seats left
                        </p>
                        <footer>
                          <strong>{money(item.ticketPrice)}</strong>
                          {pathname === "/admin" ? (
                            <AdminActions
                              item={item}
                              api={api}
                              refresh={(message) => {
                                setNotice(message);
                                reload((n) => n + 1);
                              }}
                            />
                          ) : (
                            <button
                              onClick={() => select(item)}
                              disabled={started || !item.availableSeats}
                            >
                              {started
                                ? "Started"
                                : item.availableSeats
                                  ? "Book"
                                  : "Sold out"}
                            </button>
                          )}
                        </footer>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            {selected && (
              <Checkout
                item={selected}
                api={api}
                close={() => select(undefined)}
                refresh={() => reload((n) => n + 1)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
