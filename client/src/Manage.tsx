import { Cover } from "./Cover";
import { templates, draftFor } from "./templates";
import { useState, type FormEvent } from "react";
import { type Listing, type RequestApi } from "./events";
import { Modal, useAction } from "./Modal";
import { paise } from "./Filters";
type Edit =
  | { kind: "create"; item?: undefined }
  | { kind: "edit" | "seats" | "delete"; item: Listing };
function localTime(s: string) {
  const date = new Date(s);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function AdminActions({
  item,
  api,
  refresh,
}: {
  item: Listing;
  api: RequestApi;
  refresh: (message: string) => void;
}) {
  const [edit, setEdit] = useState<Edit>();
  return (
    <div className="actions">
      <button onClick={() => setEdit({ kind: "edit", item })}>Edit</button>
      <button onClick={() => setEdit({ kind: "seats", item })}>
        Add seats
      </button>
      <button
        className="danger"
        onClick={() => setEdit({ kind: "delete", item })}
      >
        Delete
      </button>
      {edit && (
        <Editor
          edit={edit}
          api={api}
          close={() => setEdit(undefined)}
          done={(message) => {
            setEdit(undefined);
            refresh(message);
          }}
        />
      )}
    </div>
  );
}
export function Manage({
  api,
  refresh,
}: {
  api: RequestApi;
  refresh: (message: string) => void;
}) {
  const [edit, setEdit] = useState<Edit>();

  return (
    <>
      <button
        onClick={() => {
          setEdit({ kind: "create" });
        }}
      >
        New event
      </button>

      {edit && (
        <Editor
          edit={edit}
          api={api}
          close={() => setEdit(undefined)}
          done={(message) => {
            setEdit(undefined);
            refresh(message);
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
  const [draft, setDraft] = useState<ReturnType<typeof draftFor>>();
  const item = edit.item;
  const initial = item ?? draft;
  const [category, setCategory] = useState(item?.category ?? "");
  const { busy, run, problem } = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (k: string) => String(data.get(k)).trim();
    void run(async () => {
      if (edit.kind === "delete") {
        await api("events/" + edit.item._id, "DELETE");
        done("Event deleted.");
        return;
      }
      if (edit.kind === "seats") {
        await api("events/" + edit.item._id + "/add-seats", "POST", {
          seats: Number(value("extra")),
        });
        done("Seats added.");
        return;
      }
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
      if (item) {
        await api("events/" + item._id, "PUT", {
          ...body,
          startsAt:
            value("start") === localTime(item.startsAt)
              ? new Date(item.startsAt).toISOString()
              : body.startsAt,
        });
        done("Event updated.");
        return;
      }
      await api("events", "POST", {
        ...body,
        availableSeats: Number(value("seats")),
      });
      done("Event created.");
    });
  }
  return (
    <Modal
      title={
        edit.kind === "delete"
          ? "Delete event?"
          : edit.kind === "seats"
            ? "Add seats"
            : item
              ? "Edit event"
              : "New event"
      }
      close={close}
      busy={busy}
    >
      <form onSubmit={submit}>
        {edit.kind === "delete" ? (
          <p>
            Remove {edit.item.name} from discovery? Booking history will remain
            available.
          </p>
        ) : edit.kind === "seats" ? (
          <label>
            Additional seats
            <input type="number" name="extra" min="1" required />
          </label>
        ) : (
          <>
            {!item && (
              <label>
                Event template
                <select
                  value={draft?.eventCode ?? ""}
                  onChange={(e) => {
                    const next = draftFor(e.target.value);
                    setDraft(next);
                    setCategory(next?.category ?? "");
                  }}
                >
                  <option value="">Blank event</option>
                  {templates.map((t) => (
                    <option key={t.eventCode} value={t.eventCode}>
                      {t.category} / {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {draft?.eventCode.startsWith("DEMO-") && (
              <small>
                Fictional listing. Create event will publish it to this
                database.
              </small>
            )}
            {category && (
              <div role="img" aria-label={category + " poster"}>
                <Cover category={category} />
              </div>
            )}
            <fieldset
              className="event-fields"
              key={draft?.eventCode ?? "custom"}
            >
              <label>
                Event name
                <input
                  name="name"
                  defaultValue={initial?.name}
                  required
                  maxLength={200}
                />
              </label>
              <label>
                Event code
                <input
                  name="code"
                  defaultValue={initial?.eventCode}
                  required
                  maxLength={200}
                />
              </label>
              <label>
                Venue
                <input
                  name="venue"
                  defaultValue={initial?.venue}
                  required
                  maxLength={200}
                />
              </label>
              <label>
                Category
                <input
                  name="category"
                  onChange={(e) => setCategory(e.target.value)}
                  defaultValue={initial?.category}
                  required
                  maxLength={200}
                />
              </label>
              <label>
                Local start
                <input
                  type="datetime-local"
                  name="start"
                  defaultValue={initial ? localTime(initial.startsAt) : ""}
                  required
                />
              </label>
              <label>
                Price (INR)
                <input
                  name="price"
                  defaultValue={
                    initial ? (initial.ticketPrice / 100).toFixed(2) : ""
                  }
                  inputMode="decimal"
                  required
                />
              </label>
              {!item && (
                <label>
                  Initial seats
                  <input
                    type="number"
                    min="0"
                    name="seats"
                    defaultValue={draft?.availableSeats}
                    required
                  />
                </label>
              )}
            </fieldset>
          </>
        )}
        {problem && <p role="alert">{problem}</p>}
        <button disabled={busy}>
          {busy
            ? "Saving..."
            : edit.kind === "delete"
              ? "Confirm deletion"
              : edit.kind === "seats"
                ? "Confirm addition"
                : item
                  ? "Save changes"
                  : "Create event"}
        </button>
      </form>
    </Modal>
  );
}
