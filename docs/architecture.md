# Architecture and design decisions

## Customer and administrator journeys

App.tsx selects protected routes. The login response includes the role to choose links.
Express loads the current role for authorization on every protected request. Changing client
state cannot grant privileges. Separate route keys prevent customer filters leaking into administration.

Dashboard.tsx loads upcoming events via events.ts. A changed search cancels the old request
so a late response cannot overwrite newer results. Filters.tsx converts local dates to UTC
bounds and INR to integer paise. Cover.tsx supplies local category photography with a CSS fallback.
Modal.tsx uses a dialog to review quantity and total. Confirmation sends only the ticket
count. The server calculates the charge snapshot in the reservation transaction. No card
data or payment service is involved. History.tsx handles cancellation. Manage.tsx separates
metadata edits from seat increments. Reloading after writes avoids guessing the result of
concurrent actions. A live countdown check disables booking when a listing reaches its start.

On Windows, database.ts can retry a refused SRV lookup through the adapter DNS servers
when Node only has loopback resolvers. This affects the process, leaves Windows settings
unchanged and does not retry invalid credentials. Tests use a separate local replica set.

## Phase 8 browser authentication

BrowserRouter maps /login and /register to a shared AuthForm. The registration endpoint
returns a user record, so a separate sign-in is required. AuthForm validates input, blocks
repeat submissions, limits requests to 15 seconds and aborts pending requests on unmount.
The API client posts relative URLs. Vite supplies the development proxy.

The useSession hook keeps a bearer token in React memory. This avoids persisting it in
localStorage or sessionStorage. Refreshing or closing the page signs the user out. Same-origin
malicious scripts could still act within an active session. An HttpOnly cookie alternative
would require a server-side transport change and CSRF controls. Logout clears local state.
A previously copied token can still be valid until its one-hour expiration.

The browser reads exp to schedule the login redirect and checks on focus. Only Express
verifies the signature and current permissions. The API client sends the bearer token and clears the session on a protected API 401. A login 401 means incorrect credentials.

The UI uses Tailwind utilities and CSS theme tokens, a white form surface, navy typography,
indigo actions and concert photography. At 820px and below only the form is shown.
Fields use visible labels, linked validation errors, native controls and visible focus states.

## Phase 7 personal history and cancellation

Authentication supplies the user ID. History filters by this ID and sorts by bookedAt
and _id descending. The compound index follows this equality and sort order. It adds
write and storage cost. The event virtual populates current display fields, including
archived events, while preserving eventId and the price snapshots on the booking.

In one MongoDB session, findOneAndUpdate matches the booking ID, authenticated owner
and confirmed status. Only a successful transition can restore seats. On a miss, a
lookup scoped to that same owner distinguishes an already-cancelled order from an
unknown one without disclosing another account's bookings.

Each transaction attempt uses one server timestamp for cancelledAt and the strict
startsAt comparison. The event increment requires a live event and enough numeric
headroom for the stored ticket count. A failed match throws to abort the status change.
Concurrent retries re-evaluate the confirmed predicate. If an administrator increases
inventory to the safe integer ceiling, cancellation must wait until capacity permits
the full increment. Neither the caller's role nor a submitted quantity overrides these checks.

## Phase 6 ticket reservation

The event router authenticates the caller and validates the event ID. The booking
controller accepts only tickets. The service waits for the booking model to initialise
before opening a transaction. Each attempt takes a fresh server timestamp. A single
findOneAndUpdate requires a live event, startsAt strictly after that timestamp and
availableSeats at least equal to the requested count. It decrements using $inc and
returns the event's original price. A failed match triggers a same-session lookup
only to distinguish a missing event from a booking conflict.

Both the decrement and the confirmed booking insert use the same session. An unsafe
total or failed insert throws, aborting the transaction. The controller returns 201
after commit. Mongoose can retry transient transaction conflicts, so the callback
performs no external side effects. A new HTTP request is still a separate purchase.
The booking index on eventId and status supports confirmed-booking checks on event
changes. Phase 7 adds cancelledAt on cancellation.

## Phase 5 search and index evaluation

The router passes only validated filters into the shared upcoming-event query. Escaping
regular expression metacharacters keeps text literal. The server controls all query operators.
The time cutoff remains strict even when an inclusive lower bound is supplied.

MongoDB 8.0.12 executionStats on an isolated replica set used 1,000 active events on
consecutive days starting 2090-01-01 UTC, prices 0–999 paise, every tenth event named Jazz
and categorised Music. These are query plan counts, not production latency measurements.

| Filter | Index | Returned | Documents examined | Keys examined | Extra sort |
| --- | --- | ---: | ---: | ---: | --- |
| None | Existing | 1000 | 1000 | 1000 | No |
| Through Jan 10 at midnight | Existing | 10 | 10 | 10 | No |
| Jazz name or Music category, separate queries | Existing | 100 | 1000 | 1000 | No |
| maxPrice 9 | Existing | 10 | 1000 | 1000 | No |
| maxPrice 9 | Trial | 10 | 10 | 11 | Yes |
| maxPrice 899 | Trial | 900 | 900 | 901 | Yes |

Keep (deletedAt, startsAt, _id) for ordering and date ranges. The trial index
(deletedAt, ticketPrice, startsAt, _id) was forced with hint only in the temporary database.
Consider it if narrow price filters dominate. Broad ranges save little and require sorting,
and another index costs storage and write work. Literal substring searches still scan candidates.
For frequent exact categories consider a normalised category key before startsAt in a separate
index. Preserve the existing index for queries without a category. Revisit with real usage.

## Phase 4 implementation

The current server places auth and events directly under server/src. Event routes validate
HTTP input and call service functions. The application mounts authentication before the
event router. Only mutations require administrator privileges.

MongoDB indexes the unique ObjectId automatically. The unique eventCode index covers
archived documents too. The compound index on deletedAt, startsAt and _id aligns with
the active-event filter, time range and deterministic order. No query benchmark was run.

PUT sets validated metadata only. The separate seat operation increments the current count
atomically with a safe-integer ceiling. Neither operation writes a stale inventory snapshot.
Deletion and editing read the current event inside a transaction. Before archiving or changing
the start time, the service checks bookings by ObjectId eventId and confirmed status in the
same session. The booking transaction also writes the same event document so
concurrent changes conflict and can be retried. A booking insert alone would bypass that
coordination. Archived events retain their IDs and codes. Booking history references the
event, so editable descriptive fields are not historical snapshots.

## Structure and request flow

Use one repository with npm workspaces and strict TypeScript. The packages are
`client/` and `server/`, with browser journeys in `e2e/`. A single Express application
keeps the transaction boundary local and avoids managing separate services.

- The React client groups pages, components, hooks and API calls by feature. React Router
  controls navigation. The server independently enforces every permission.
- The server groups routes, validation, controllers, services and Mongoose models under
  `server/src/{auth,events,bookings}/`. Shared configuration, middleware and
  error handling live outside the modules. Add a data access layer only if queries need reuse.
- `app.ts` builds Express for Supertest. `server.ts` connects to MongoDB and starts listening.
- A protected request passes through JWT verification, role checks and Zod validation.
  The controller passes validated data and identity to a service independent of Express.
  The service applies business rules and calls Mongoose. The controller returns JSON.
  Central error handling translates failures into consistent, safe responses.

## Persistent data

| Collection | Fields and constraints |
| --- | --- |
| users | ObjectId, name, trimmed lowercase email with unique index, passwordHash, customer or admin role, timestamps |
| events | ObjectId, trimmed uppercase eventCode with unique index, name, venue, category, startsAt, ticketPrice, availableSeats, deletedAt, timestamps |
| bookings | ObjectId, userId, eventId, tickets, unitPrice, totalPrice, bookedAt, confirmed or cancelled status, cancelledAt |

Each booking references one user and one event. Separate booking records support user history
without growing an array on the event. Optional description and image URL can wait for UI design.

## Decisions for ambiguous cases

These are project proposals where the assessment leaves details open.

- Use INR and integer paise for API prices and price filters. A price of 50000 means INR 500.
  Allow free events and zero initial seats. Reject negative values and unsafe integer totals.
- Require timestamps with an explicit offset, store UTC and show the viewer's local time with
  a zone label. Use server time. At the exact start, exclude the event and reject booking and cancellation.
- Combine filters with AND. Match literal name and venue fragments without regard to case,
  use exact normalised categories and inclusive price and timestamp bounds. Reject inverted ranges.
- Keep event codes unique even after archival. Map duplicate index errors on create and update
  to a clear conflict response. An application-only lookup can race with another write.
- Block deletion and start-time changes while confirmed bookings exist. Otherwise archive
  on deletion so cancelled bookings retain their event reference. The trade-off is retained data.
- Set seats on creation. Reject direct inventory replacement through PUT. Allow only positive
  integer additions through the dedicated route so a stale edit cannot overwrite a booking.
- Public signup creates customers only. Provision admins through a controlled local script.
  Keep secrets outside Git. Decide token transport and logout behaviour before authentication work.

## Inventory and consistency

For BK1, validate a positive integer and start a MongoDB transaction. In one conditional write,
decrement seats only on an upcoming, unarchived event with sufficient inventory. Use the price
from that operation to save a confirmed booking and its original total in the same session.
Commit before reporting success. Abort both writes if persistence fails.

For BK4, conditionally transition only the owner's confirmed booking to cancelled and increment
the matching event's seats by the stored quantity in the same transaction. Require the event
to be unstarted at the inventory write. Abort if either condition fails. A repeated request
cannot claim the same confirmed booking twice.

Deletion and rescheduling must check confirmed bookings and update the event within one
transaction. Competing bookings also write the event, so a write conflict must trigger
re-evaluation on retry. Test these races with isolated MongoDB replica-set data and deterministic
time boundaries. Mock-only tests cannot establish database rollback or concurrency behaviour.

## Sequence

1. Plan the repository and evidence requirements.
2. Set up workspaces, tooling, lockfile and test runners.
3. Establish application startup, configuration and isolated database tests.
4. Build authentication and admin permissions, then event management and search.
5. Implement booking and cancellation with transaction and race tests for each behaviour.
6. Build customer and admin interfaces with component tests.
7. Exercise browser journeys, review responsiveness and verify submission evidence.
