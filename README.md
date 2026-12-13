# Eventora

Eventora is a responsive event ticket booking application for the Incubyte TDD kata.
Customers can find upcoming events, review a quantity and total, confirm tickets and cancel eligible bookings.
Administrators can create, edit and archive events and add seats. Checkout records a reservation without collecting payment information or charging money.

## Features and API

The [requirements checklist](docs/requirements.md) tracks the 11 routes, business rules,
user journeys and expected evidence.

Send JSON to the following public endpoints.

| Method and path | Body | Response |
| --- | --- | --- |
| POST /api/auth/register | name, email, password | 201 with id, name, email and role. Duplicate email returns 409 |
| POST /api/auth/login | email, password | 200 with token and role. Incorrect credentials return 401 |

Invalid bodies return 400. Use a nonblank name of up to 100 characters, a valid email
and a password of at least 8 characters and at most 72 UTF-8 bytes. Extra keys including
role are rejected. Emails are trimmed and lowercased. Passwords are hashed with bcrypt cost 12.
Use HTTPS outside local development. Treat tokens as secrets. HS256 tokens last one hour.
Protected routes accept a bearer token in the Authorization header and check current database roles.
The middleware tests use private test fixtures. No diagnostic route is exposed by the API.

## Event API

All requests require authentication. Use a MongoDB replica set for transactional edits and
deletion. A standalone local server cannot execute these transactions.

| Method and path | Role | Result |
| --- | --- | --- |
| POST /api/events | Admin | 201 with created event |
| GET /api/events | Any authenticated user | 200 with upcoming events in ascending start and ID order, including sold-out events |
| GET /api/events/search | Any authenticated user | 200 with events matching every supplied filter |
| PUT /api/events/:id | Admin | 200 with updated event. Send all metadata fields and omit availableSeats |
| DELETE /api/events/:id | Admin | 204 without body. Archives the event |
| POST /api/events/:id/add-seats | Admin | 200 with updated event. Send `{"seats":50}` |
| POST /api/events/:id/book | Any authenticated user | 201 with confirmed booking. Send `{"tickets":2}` |

Example creation body

```json
{
  "eventCode": "JAZZ-01",
  "name": "Jazz Night",
  "venue": "Town Hall",
  "category": "Music",
  "startsAt": "2099-04-02T18:00:00+05:30",
  "ticketPrice": 50000,
  "availableSeats": 5
}
```

Use the returned `_id` in paths. Text fields are trimmed and limited to 1–200 characters.
Codes are uppercased. Provide a future ISO timestamp with Z or an offset. Responses use UTC.
Prices are integer INR paise (50000 means INR 500). Prices and initial seats may be zero.
Additions must be positive. Quantities and prices must fit JavaScript safe integers.
Unknown body fields are rejected. Metadata edits cannot replace seat counts.

Errors use an error string in a JSON object. Expect 400 for invalid input, 401 for failed
authentication, 403 for insufficient privileges, 404 for missing or archived IDs and 409
for duplicate codes, seat overflow or protected booking conflicts.

Confirmed bookings block deletion and start-time changes. Other edits remain possible.
Archival keeps the event document, booking references and code reservation. Cancelled
bookings remain intact. Repeating a deletion returns 404. See [design](docs/architecture.md).

### Search filters

Example request path (send your bearer token in the Authorization header)

```http
GET /api/events/search?name=Jazz&venue=Hall&category=Music&startDate=2099-01-01&endDate=2099-04-30&minPrice=0&maxPrice=50000
```

| Optional keys | Matching rules |
| --- | --- |
| name, venue | Case-insensitive literal substring |
| category | Case-insensitive exact match |
| startDate, endDate | Inclusive start-time bounds. YYYY-MM-DD covers the whole UTC day. ISO timestamps require Z or an offset. Encode a plus sign as %2B |
| minPrice, maxPrice | Inclusive nonnegative integer paise. Use digits only. Zero includes free events |

Text is trimmed and must contain 1–200 characters. Each key may appear once.
All filters combine with AND. Missing bounds are open. The server always excludes archived
events and starts at or before the current time. Sold-out events remain visible.
Without filters the result matches the upcoming list. Results sort by startsAt then _id
ascending. No matches return HTTP 200 with an empty array. Unknown or repeated keys,
invalid values and inverted ranges return HTTP 400 with `{"error":"Invalid search filters"}`.

### Booking tickets

Use an active future event's _id and send JSON containing only a positive safe integer
ticket count. The server takes userId from the verified identity. A successful response
includes _id, userId, eventId, tickets, unitPrice, totalPrice, bookedAt and status.
Prices are snapshots in paise. No payment is processed.

Invalid bodies or IDs return 400, missing authentication returns 401, and missing or
archived events return 404. A started event, insufficient inventory or unsafe total
returns 409. A failed insert aborts the seat decrement. Use a replica set for booking.
Each POST is a separate order. Avoid blindly retrying a request after losing the response.

## Personal bookings

Both endpoints require a bearer token. Customers and administrators have the same ownership rules.

| Endpoint | Behaviour |
| --- | --- |
| GET /api/bookings/me | 200 with the caller's confirmed and cancelled bookings, newest first. Returns [] when empty |
| POST /api/bookings/:id/cancel | Use the booking _id and no request body. Returns 200 with the cancelled booking and cancelledAt |

History includes the original unitPrice and totalPrice in paise and the current event
name, venue, category, code and start time under event. Archived events remain linked.
History ignores client-supplied user IDs. Cancellation always uses the stored ticket count.
At or after the event start, cancellation is unavailable.

Missing or invalid authentication returns 401. Malformed booking IDs return 400.
Missing and other users' bookings share the same 404 response. Repeated cancellations,
unavailable events and inventory overflow return 409. A database write failure returns
500 and aborts the transaction. No money is transferred.

## Technology stack

The client uses React, TypeScript, Vite, React Router, HTML5, CSS3 and Tailwind.
The server uses Node.js, Express, TypeScript, Mongoose, Zod, jsonwebtoken and bcrypt.
npm workspaces share a lockfile, ESLint and Prettier.

## Architecture and database design

The [design proposal](docs/architecture.md) describes the feature modules, three collections,
inventory transactions, trade-offs and development sequence.

## Prerequisites and installation

The planning environment had Node.js 24.18.0, npm 11.16.0 and Git 2.53.0.windows.1.
Run `npm ci` from the repository root using Node 24 and npm 11. For local API use,
prepare a dedicated MongoDB Atlas development database or a persistent local MongoDB replica set. Transactions require replica set support. For Atlas, use the database username and password, encode special characters in credentials, specify the application database and allow your development IP. Replace all template fields including angle brackets.

## Environment variables

Keep database credentials and signing keys in ignored local environment files.
Copy `server/.env.example` to `server/.env` if absent. Set MONGODB_URI privately to your
development database URI. NODE_ENV defaults to development and PORT defaults to 5000.
Set JWT_SECRET to a private random key of at least 32 characters. To generate a key for
the current PowerShell session without printing it, run the following before starting the server.

```powershell
$env:JWT_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
```

Changing the key invalidates existing tokens. Use a stable secret from private configuration
when tokens need to survive restarts.
The client uses relative /api URLs. Vite forwards them to 127.0.0.1 on port 5000.
If the API port changes, set EVENTORA_API_PORT in the shell that starts Vite.
Production hosting must route /api to Express and use an index.html fallback for client routes.
Never put credentials in VITE variables or AI chats.

## Running the backend and frontend

From the root, run `npm run dev -w server` and `npm run dev -w client` in separate terminals.
Open the URL printed by Vite. With MongoDB connected, a GET to /missing on port 5000
should return HTTP 404 with a JSON error. Ctrl+C requests shutdown.
Run `npm run build` to produce both dist directories and `npm start -w server` for the built API.

## Administrator provisioning

Only trusted database operators should run this local command. Confirm the target database
in server/.env first. Use a new email and a strong unique password. An existing account
will never be promoted or overwritten. From the root in PowerShell run the following.

```powershell
$env:ADMIN_NAME = Read-Host 'Administrator name'
$env:ADMIN_EMAIL = Read-Host 'Administrator email'
$password = Read-Host 'New administrator password' -AsSecureString
try {
  $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
  npm.cmd run admin:create -w server
} finally {
  Remove-Item Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL, Env:ADMIN_NAME -ErrorAction SilentlyContinue
  $password.Dispose()
}
```

The password briefly exists in the process environment. Use a trusted machine.
Keep admin variables out of files, command arguments and source control.

## Testing and results

Run `npm test` for Jest, Supertest, Vitest and React Testing Library. The lifecycle test
launches a temporary single-node MongoDB 8.0.12 replica set and may download the binary
on first use. It supplies its own local URI. No Atlas account is needed for tests.
Use `npm run typecheck`, `npm run lint` and `npm run format:check` for static checks.
See the [test report](docs/test-report.md). Run `node --import tsx e2e/auth.ts`
from the root with Google Chrome installed to check authentication, administration, discovery, checkout and cancellation. This launches
an isolated replica set, Express and Vite and saves screenshots in playwright-report.
No running development services or private environment files are needed for this test.

### Browser sessions

Open /register to create a customer and /login to sign in. An empty database has no events.
On a dedicated development database, provision an administrator using the instructions above.
In Manage events (/admin), create a future event with a price in rupees and two seats.
See the optional fictional event instructions below to populate a dedicated development database.
Sign in as a customer in a separate tab. In Discover (/account), search by venue and book both seats.
Check the receipt and sold-out state, then cancel from My bookings (/bookings).
The cancelled entry remains visible. Return to Discover to check both seats are available again.
The token lives in React memory for the current page. Signing out, refreshing or closing
the tab clears it. Expiration returns the user to sign-in. See [session design](docs/architecture.md).

### Optional fictional listings

Starting Eventora never publishes a template. Check the intended development database before creating records.
Sign in as an administrator, open Manage events, choose New event and select a template ending in (Demo).
Review the future date in local time, venue, price and capacity. Keep the demo label so visitors can
distinguish fictional listings. Click Create event once for each desired listing. Closing the form discards it.
This sends POST /api/events. Existing codes, including archived codes, fail with HTTP 409.
No template action updates an existing record.

| Fictional example | City | Category | INR | Seats |
| --- | --- | --- | ---: | ---: |
| Marine Drive Live | Mumbai | Music | 1,499 | 220 |
| Stack Summit | Bengaluru | Conference | 1,999 | 320 |
| Metro Mic | Delhi | Comedy | 599 | 90 |
| Spice Lane Festival | Hyderabad | Food | 399 | 450 |
| Bay Screen Nights | Chennai | Film | 549 | 100 |
| Morning Mile | Mumbai | Sports | 299 | 160 |

City selection uses the venue text. Include the city in each venue. For other cities choose All cities
and type the city under More filters. Category shortcuts use exact category names.
[Photography and licence](docs/photos.md) are documented separately. Posters are illustrative and selected
by category. No uploads, third-party requests or schema changes are required.

### Red-Green-Refactor workflow

1. **Red** Write one focused test. Run it and confirm it fails because the behaviour is missing.
   Resolve setup errors first. Commit the failing test separately with a `test` prefix.
2. **Green** Implement the smallest correct change. Run the focused test and relevant suite.
   Commit the passing implementation separately with a `feat` or `fix` prefix.
3. **Refactor** Improve the design when useful. Rerun regression tests and commit meaningful
   refactoring separately. Keep the original history intact.

Before each commit, inspect the working tree and staged diff. Stage only related files.
For assisted commits, credit each tool after two empty lines and verify the stored message.
Record real test outcomes against the checklist IDs as work progresses.

## Screenshots

![Desktop event discovery](docs/screenshots/discover1440.png)

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Access | [Sign in](docs/screenshots/login-desktop.png) | [Register](docs/screenshots/register-mobile.png) |
| Events | [Discover](docs/screenshots/discover1440.png) | [Discover](docs/screenshots/discover390.png) |
| Checkout | [Review](docs/screenshots/checkout1440.png) | [Review](docs/screenshots/checkout390.png) |
| History | [Bookings](docs/screenshots/history1440.png) | [Bookings](docs/screenshots/history390.png) |
| Administration | [Manage](docs/screenshots/admin1440.png) | [Manage](docs/screenshots/admin390.png) |

## Known limitations

Atlas authentication and replica set support were verified with read-only ping and hello commands. The isolated restart test keeps
MongoDB running while Express reconnects. It does not simulate host failure or OS signal delivery.
Inventory can change before confirmation. The receipt shows the server's committed price.
After an interrupted confirmation, check My bookings before retrying because separate requests
can create separate reservations. The application uses INR and browser-local calendar dates.

## My AI Usage

I used ChatGPT to review the assessment, plan the phases and prepare the master prompt and OpenAI Codex for implementation, testing and documentation. Codex helped draft this reflection from my feedback.

Codex reviewed the assessment, inspected the environment, compared requirements,
drafted the design and checklist, and prepared the initial Git repository and documentation.
In Phase 2 Codex configured both workspaces, wrote and ran tests, implemented startup and
shutdown, and moved the driver lifecycle check to a child Node process after a Jest handshake failure.
In Phase 8 Codex wrote interaction tests, drew the ticket illustration in SVG, implemented
React forms and session handling, and checked the live API flow in isolated Chrome sessions.
In Phase 7 Codex implemented history and cancellation, tested ownership and concurrent
requests, and forced MongoDB to reject a seat update to verify cancellation rollback.
In Phase 6 Codex implemented booking, tested simultaneous HTTP requests and forced MongoDB
insert rejection on an isolated replica set to verify rollback.
In Phase 5 Codex added and tested search filters and compared MongoDB execution plans
on synthetic data. The price index experiment informed the decision to keep the existing indexes.
In Phase 4 Codex wrote event integration tests, implemented the event API and refactored
database operations into a service. The inventory test simulates a booking decrement.
In Phase 3 Codex wrote and ran authentication tests, implemented account creation, login,
JWT checks and administrator provisioning, then consolidated the shared account creation logic.

Codex also implemented the dashboards, filters, checkout, booking history and administrator dialogs,
ran browser journeys and reviewed the captures. The review found duplicate feedback after consecutive
admin actions. A failing test reproduced it and a shared confirmation state fixed it.
Codex also investigated DNS resolution and added an isolated persistence check.

### Personal reflection

I found the step-by-step explanations useful, especially when checking how JWT protects the API.
I asked Codex to show me where Eventora enforces authentication. The most useful example was
following a request from the browser to an administrator-only route. The browser sends a bearer
token, Express verifies it, and the server reads the user's current role from MongoDB before
allowing an event change. That example helped me distinguish a missing or expired token (401)
from a signed-in customer trying to change an event (403).

I also asked for evidence that two customers cannot buy the last seat. Codex ran competing
requests against an isolated MongoDB replica set and checked rollback after a failed booking.
For a rule like this, I wanted to see what happened to the stored seat count as well as the
response each customer received.

### Conversation evidence

The [ChatGPT conversation](prompts/ChatGPT-Incubyte-Job-Inquiry.pdf) contains all 50 pages of the supplied PDF. Personal details, private connection information and local paths have been redacted.

The [Codex transcript](prompts/Codex-Eventora-Transcript.txt) includes 120 saved messages followed by a separately labelled continuation copied from the visible conversation through the transcript request. The local session file ends before that continuation, so full coverage remains unverified. The [original pasted master prompt](prompts/Codex-Master-Prompt.txt) is included separately.
"# Incubyte-eventora" 
