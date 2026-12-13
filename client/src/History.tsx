import { Cover } from "./Cover";
import { useEffect, useState } from "react";
import { Modal, useAction } from "./Modal";
import { type RequestApi, type Listing, dateLabel, money } from "./events";
type Order = {
  _id: string;
  event: Listing | null;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: "confirmed" | "cancelled";
};
export function History({ api, now }: { api: RequestApi; now: number }) {
  const [orders, setOrders] = useState<Order[]>();
  const [selected, select] = useState<Order>();
  const [revision, reload] = useState(0);
  const [failed, setFailed] = useState(false);
  const { busy, run, problem, setProblem } = useAction();
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    api<Order[]>("bookings/me", "GET", undefined, controller.signal)
      .then(setOrders)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [api, revision]);
  function cancel(order: Order) {
    void run(async () => {
      await api("bookings/" + order._id + "/cancel", "POST");
      setOrders((rows) =>
        rows?.map((row) =>
          row._id === order._id ? { ...row, status: "cancelled" } : row,
        ),
      );
      select(undefined);
    });
  }
  return (
    <>
      <h1>My bookings</h1>
      {failed ? (
        <div role="alert">
          History unavailable.{" "}
          <button onClick={() => reload((n) => n + 1)}>Retry</button>
        </div>
      ) : !orders ? (
        <p role="status">Loading bookings...</p>
      ) : !orders.length ? (
        <p>No bookings yet.</p>
      ) : (
        orders.map((row) => (
          <article key={row._id} className="order">
            {row.event && <Cover category={row.event.category} />}
            <div className="order-details">
              <span className={"tag " + row.status}>
                {row.status === "confirmed" ? "Confirmed" : "Cancelled"}
              </span>
              <h2>{row.event?.name ?? "Unavailable event"}</h2>
              {row.event && (
                <p>
                  {dateLabel(row.event.startsAt)} at {row.event.venue}
                </p>
              )}
              <p>Booked {dateLabel(row.bookedAt)}</p>
            </div>
            <div>
              <strong>{money(row.totalPrice)}</strong>
              <p>
                {row.tickets} x {money(row.unitPrice)}
              </p>
            </div>
            {row.status === "confirmed" &&
              row.event &&
              Date.parse(row.event.startsAt) > now && (
                <button
                  className="danger"
                  onClick={() => {
                    setProblem("");
                    select(row);
                  }}
                >
                  Cancel booking
                </button>
              )}
          </article>
        ))
      )}
      {selected && (
        <Modal
          title="Cancel this booking?"
          busy={busy}
          close={() => select(undefined)}
        >
          <p>
            Release {selected.tickets} ticket(s) for {selected.event?.name}?
            This cannot be undone.
          </p>
          {problem && <p role="alert">{problem}</p>}
          <div className="actions">
            <button
              disabled={busy}
              className="quiet"
              onClick={() => select(undefined)}
            >
              Keep booking
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() => cancel(selected)}
            >
              {busy ? "Cancelling..." : "Confirm cancellation"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
