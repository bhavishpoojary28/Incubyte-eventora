import { useState, type FormEvent } from "react";
import { type Listing, type RequestApi } from "./events";
import { Modal, useAction } from "./Modal";
import { paise } from "./Filters";
type Edit = { kind: "create"; item?: undefined };
export function Manage({
  api,
  refresh,
}: {
  api: RequestApi;
  refresh: () => void;
}) {
  const [edit, setEdit] = useState<Edit>();
  const [notice, setNotice] = useState("");
  return (
    <>
      <button
        onClick={() => {
          setNotice("");
          setEdit({ kind: "create" });
        }}
      >
        New event
      </button>
      {notice && <p role="status">{notice}</p>}
      {edit && (
        <Editor
          edit={edit}
          api={api}
          close={() => setEdit(undefined)}
          done={(message) => {
            setEdit(undefined);
            setNotice(message);
            refresh();
          }}
        />
      )}
    </>
  );
}
function Editor({
  edit,
  api,
  close,
  done,
}: {
  edit: Edit;
  api: RequestApi;
  close: () => void;
  done: (s: string) => void;
}) {
  const { busy, run, problem } = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (k: string) => String(data.get(k)).trim();
    void run(async () => {
      const ticketPrice = paise(value("price"));
      if (!Number.isSafeInteger(ticketPrice))
        throw new Error("Enter a price with up to two decimals.");
      const body = {
        name: value("name"),
        venue: value("venue"),
        category: value("category"),
        eventCode: value("code"),
        ticketPrice,
        startsAt: new Date(value("start")).toISOString(),
      };
      if (Date.parse(body.startsAt) <= Date.now())
        throw new Error("Choose a future start.");
      await api("events", "POST", {
        ...body,
        availableSeats: Number(value("seats")),
      });
      done("Event created.");
    });
  }
  return (
    <Modal title="New event" close={close} busy={busy}>
      <form onSubmit={submit}>
        <label>
          Event name
          <input name="name" required maxLength={200} />
        </label>
        <label>
          Event code
          <input name="code" required maxLength={200} />
        </label>
        <label>
          Venue
          <input name="venue" required maxLength={200} />
        </label>
        <label>
          Category
          <input name="category" required maxLength={200} />
        </label>
        <label>
          Local start
          <input type="datetime-local" name="start" required />
        </label>
        <label>
          Price (INR)
          <input name="price" inputMode="decimal" required />
        </label>
        <label>
          Initial seats
          <input type="number" min="0" name="seats" required />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button disabled={busy}>{busy ? "Saving..." : "Create event"}</button>
      </form>
    </Modal>
  );
}
