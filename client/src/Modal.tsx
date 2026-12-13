import { useEffect, useRef, useState, type ReactNode } from "react";
import { dateLabel, money, type Listing, type RequestApi } from "./events";
export function Modal({
  title,
  close,
  children,
  busy,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    if (node.showModal) node.showModal();
    else node.open = true;
    return () => node.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="modal-heading">
        <h2 id="modal-title">{title}</h2>
        <button
          type="button"
          aria-label="Close"
          disabled={busy}
          className="quiet"
          onClick={close}
        >
          X
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      await action();
    } catch (e) {
      setProblem(
        e instanceof Error && e.constructor === Error
          ? e.message
          : "Connection interrupted. Check the latest records before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { busy, problem, run, setProblem };
}
export type Actions = {
  api: RequestApi;
  close: () => void;
  refresh: () => void;
};
export function Checkout({
  item,
  api,
  close,
  refresh,
}: Actions & { item: Listing }) {
  const [quantity, setQuantity] = useState("1");
  const [review, setReview] = useState(false);
  const [receipt, setReceipt] = useState<{
    _id: string;
    totalPrice: number;
    tickets: number;
  }>();
  const { busy, problem, run, setProblem } = useAction();
  const tickets = Number(quantity);
  function next() {
    if (
      !Number.isSafeInteger(tickets) ||
      tickets < 1 ||
      tickets > item.availableSeats ||
      !Number.isSafeInteger(item.ticketPrice * tickets)
    ) {
      setProblem(
        "Choose between 1 and " +
          item.availableSeats +
          " tickets within the price limit.",
      );
      return;
    }
    setProblem("");
    setReview(true);
  }
  function confirm() {
    void run(async () => {
      const order = await api<NonNullable<typeof receipt>>(
        "events/" + item._id + "/book",
        "POST",
        { tickets },
      );
      setReceipt(order);
      refresh();
    });
  }
  return (
    <Modal
      title={
        receipt
          ? "Booking confirmed"
          : review
            ? "Review your booking"
            : "Choose tickets"
      }
      close={close}
      busy={busy}
    >
      <h3>{item.name}</h3>
      <p>
        {dateLabel(item.startsAt)} at {item.venue}
      </p>
      {receipt ? (
        <>
          <p>Booking reference: {receipt._id}</p>
          <p>
            {receipt.tickets} tickets / {money(receipt.totalPrice)}
          </p>
          <button onClick={close}>Done</button>
        </>
      ) : (
        <>
          {review ? (
            <p>
              {tickets} x {money(item.ticketPrice)}
            </p>
          ) : (
            <label>
              Tickets
              <input
                type="number"
                value={quantity}
                min={1}
                max={item.availableSeats}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </label>
          )}
          <p className="total">
            Total{" "}
            <strong>
              {Number.isSafeInteger(tickets) &&
              tickets > 0 &&
              Number.isSafeInteger(tickets * item.ticketPrice)
                ? money(tickets * item.ticketPrice)
                : "-"}
            </strong>
          </p>
          <p>
            No payment required. Availability and price are confirmed when you
            book.
          </p>
          {problem && <p role="alert">{problem}</p>}
          <div className="actions">
            {review && (
              <button
                className="quiet"
                disabled={busy}
                onClick={() => setReview(false)}
              >
                Edit tickets
              </button>
            )}
            <button disabled={busy} onClick={review ? confirm : next}>
              {busy
                ? "Booking..."
                : review
                  ? "Confirm booking"
                  : "Review booking"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
