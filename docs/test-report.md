# Eventora test report

## Photography and discovery refresh

24 client tests passed including 4a7c037 / ce71d04 for combined navigation,
012806b / 0220de3 for unavailable images and e9a5fcc / 5d74669 for opt-in drafts.
Type checking, lint, formatting and both builds passed when run separately.
An initial Vite cache error and resource pressure interrupted early runs. The harness now
uses a separate cache. Chrome verified decoded photography, white Search text, city
selection and reset, bookings, cancellation and admin actions at 1440 and 390 pixels.
Authentication also passed at 768 and 320. No demo templates were published as part
of this refresh. Screenshots show isolated browser fixtures.

## Illustrated event templates

At 91dfdef all 21 component tests passed. An isolated Chrome run timed out waiting for an updated venue. The repeat passed at 1440 and 390 with additional failure diagnostics and no application changes. Authentication passed at all four widths. The screenshots use isolated fixtures. Six fictional listings were separately added to development Atlas by explicit request.

## Atlas connectivity follow-up

A separate read-only connection using the server configuration returned ping ok 1 and confirmed a replica set. Automatic collection and index creation were disabled. No live write permissions were tested. The Windows adapter lookup now uses .NET network interfaces after two timeouts loading networking cmdlets. All three isolated DNS tests, server type checking and lint passed after the change.

## Final application checks

The application revision is 09dab0b with browser harness 846b11d. Older sections below
record earlier milestones. All database tests used disposable MongoDB replica sets.
No Atlas tests, fixtures or data mutations were used.

- npm test passed six Jest suites with 16 top-level tests including integration wrappers,
  and one Vitest file with 20 tests. The wrappers also execute child Node tests.
- npm run typecheck, npm run lint, npm run format:check and npm run build passed.
  npm audit --omit=dev reported zero known production dependency vulnerabilities.
- node --import tsx e2e/auth.ts passed in Chrome at 1440, 768, 390 and 320 pixels for
  authentication. Admin and customer journeys ran at 1440 and 390. The browser created
  three events, edited metadata, added seats, searched, confirmed two tickets at INR 499.50,
  checked the INR 999 total, cancelled, checked restoration and archived the events.
  The harness asserts no horizontal overflow at capture time. An earlier 8-second navigation
  timeout on login prompted a 30-second allowance and a successful rerun.
- server/tests/lifecycle.ts checks successful login after restarting the API on the same
  database. Integration tests include real transaction rollback and competing requests.
- Run the following from the root with Node 24 to reproduce API integration coverage.

~~~sh
node --import tsx --test --test-concurrency=1 --experimental-test-coverage "--test-coverage-include=server/src/**/*.ts" server/tests/auth.integration.ts server/tests/events.integration.ts server/tests/booking.integration.ts
~~~

Node measured 98.17% lines, 93.16% branches and 98.88% functions across the server
source loaded by those three suites. This excludes unloaded startup code and client code.
No frontend coverage percentage was measured. Browser checks used Chrome emulation,
not physical devices. Live credentials and deployment are outside this evidence.

| Behaviour | Red | Green |
| --- | --- | --- |
| Login role for navigation | 2b28b18 | 5131247 |
| Protected discovery | 150d564 | 4a4aba1 |
| Availability and start cutoff | 2c2d5fd | f700445 |
| Combined filters | 92c809e | 8040ed5 |
| Checkout and receipt | ac7395b | 024c176 |
| History and cancellation | 54d1ac3 | d3484f3 |
| Event creation | b221cd1 | a8b82c9 |
| Edit without replacing seats | 7bd1c0a | b2a384a |
| Seat addition | 60238df | 77879e8 |
| Archival conflict | 142ca6d | 89b75bf |
| Windows DNS fallback | 87f37fe | 763473d |
| Replace stale confirmation | d908cab | 09dab0b |

Commit 1d62fd2 adds regression coverage for retries, expiration and checkout conflicts.
See [architecture](architecture.md) for implementation details and the [README](../README.md)
for the manual walkthrough and captures.

## Interview review

1. **Why keep the role in the client?** It controls navigation. The server checks the
   current database role independently so a modified browser cannot authorize a write.
2. **How can two customers request the last seat?** Both can read an available seat.
   The conditional decrement checks availability at write time, so only one can take it.
3. **Why wrap booking in a transaction?** A failed booking insert must undo the seat
   decrement. The rollback tests force a write failure and check inventory afterwards.
4. **Why store the unit price?** An administrator can change future prices. Historical
   totals must reflect what the customer confirmed at reservation time.
5. **What prevents double restoration?** Cancellation matches the owner and confirmed
   status before restoring seats in the same transaction. A repeat cannot match again.

## Phase 8 frontend authentication at 65f9626

| Behaviour | Red | Green |
| --- | --- | --- |
| Protected navigation and labeled login | 942a5d8 | 7e9ea48 |
| Local credential validation | 3f7d7d0 | 4094488 |
| Pending and rejected login | cf359d1 | 0a1c373 |
| In-memory login and logout | 8b6f37f | 1a46518 |
| Registration and duplicate email | 2fec204 | 5b8f0b7 |
| Expired token and timeout redirect | 45c78ce | 4ce7f7b |
| Password visibility | 3bb8e80 | 9b387fb |
| Chrome registration through Vite | 83e11c3 | deb73c7 |
| Offline and malformed responses | 643bd1b | 57aee87 |
| Abort pending request on unmount | 66f2b03 | 88a63dd |

The initial Chrome registration received 404 before proxy integration. The final
`node --import tsx e2e/auth.ts` run passed at 1440x900, 768x1024, 390x844 and 320x640
in headless Chrome using real Express routes and a temporary MongoDB replica set.
It checked anonymous redirection, first two Tab stops, horizontal overflow, registration
(201), login (200), logout, a second login and reload. These are viewport checks,
not a physical-device or screen-reader audit. Empty forms were captured before typing.

The full workspace run passed 10 Vitest tests, 14 Jest tests in five suites, type
checking, lint, formatting checks and both builds. Vitest uses controlled fetch responses
and a simulated clock for expiry. No frontend coverage percentage was measured.

## Phase 7 history and cancellation at e928289

| Behaviour | Red | Green |
| --- | --- | --- |
| Authenticated history isolation and order | 7d79450 | c58d5b5 |
| Event metadata with price snapshots | efe8365 | 7997f12 |
| Owner cancellation, exact restoration and retained history | 0a5bbff | 18ef86e |
| Concurrent and repeated requests | ecf84df | 6722230 |
| Database rejection rollback | 66ee947 | 8339e72 |
| Start boundary | fbd1058 | 00e214b |
| Inventory overflow | 0302050 | bf04e2b |

Each Red run showed one failed case. The initial history and cancellation failures
were missing route responses. The race exposed multiple cancellation winners. After
the fix, ten simultaneous HTTP requests for one two-ticket booking produced one 200
and nine 409 responses. A further retry returned 409. Five seats remained and the
winning timestamp was preserved.

On MongoDB 8.0.12, an isolated events collection validator rejected restoration from
three seats to five. Red left the order cancelled. Green returned 500 with the booking
confirmed, cancelledAt null and three seats left. Removing the validator allowed retry.
Only the cutoff test fixed the clock, checking 1 ms before, exactly at and after start.
History retained 12345 paise per ticket and 24690 total after repricing to 90000.

All 18 native booking tests passed after refactoring. npm test passed 14 Jest tests
across five suites including the booking wrapper, plus one Vitest test. Type checking,
lint, format checks and both builds passed. Native booking coverage measured 98.75%
lines, 94.68% branches and 100% functions using the Phase 6 coverage command below.

## Phase 6 ticket booking at 5efb0f2

| Behaviour | Red | Green |
| --- | --- | --- |
| Confirmed booking, identity and seat reduction | 233f282 | 05e00e2 |
| Strict positive integer input | 2765434 | ad65639 |
| Historical price and total | 3a373e6 | a81a2ec |
| Last-seat contention | c3bc724 | 0936a20 |
| Started event rejection | 288bd85 | 74fd3d3 |
| Database insert failure rollback | 53327d7 | 40ea694 |
| Unsafe total rollback | b485b92 | 1363d7a |

Each Red run observed one failed case. Regression commit 3dd9679 fixed the clock
for the exact start test and expanded coverage of invalid IDs, excessive quantities,
free tickets, archival and whole-order races. The database was real throughout.

Supertest sent parallel authenticated requests to Express backed by a temporary
MongoDB 8.0.12 single-node replica set. For five seats, twelve single-ticket requests
gave five 201 responses, seven 409 responses and zero seats. Stored booking IDs matched
the successful responses. Six two-ticket requests gave two confirmations, four conflicts
and one seat left. The archive race checked that only one operation could succeed.

A temporary MongoDB collection validator rejected the insert after the decrement.
Before transaction support the inventory assertion failed. Afterward HTTP 500 left
five seats and no bookings. Removing the validator allowed a two-ticket booking.
These tests cover local contention and rollback, not distributed failover or client retries.

All 11 native cases passed. npm test passed 14 Jest tests across 5 suites (including
the booking wrapper) and 1 Vitest test. Type checks, lint, formatting checks and both
builds passed. Booking-only coverage was 100% lines, 91.23% branches and 100% functions.

```powershell
node --import tsx --test --experimental-test-coverage "--test-coverage-include=server/src/bookings/*.ts" server/tests/booking.integration.ts
```

## Phase 5 search at 947a161

| Behaviour | Red | Green |
| --- | --- | --- |
| Protected upcoming search with stable ties | db480f7 | 081f37a |
| Literal name matching and validation | 8afd8fe | c0cc490 |
| Venue fragments | b283fa1 | b2d2da8 |
| Exact category | acbf420 | 434a75b |
| Integer price range | 7ee9f21 | 4298341 |
| UTC days and offset timestamps | 0cf34e4 | ec5a378 |

Each Red execution had one failing case. The combined AND and strict key regression
cases passed on first execution (db5f7b0). All 17 native event tests passed after extracting
shared range construction. This includes eight new search tests. Run them together with
`node --import tsx --test server/tests/events.integration.ts`.

The workspace run passed 13 Jest tests including the event wrapper and one Vitest test.
Type checking, lint, formatting checks and both production builds passed.
The event-only coverage command below measured 100% lines, 95% branches and 100% functions
in Phase 5. See [index experiments](architecture.md) for synthetic query plan results.

## Phase 4 events at c7b3b9d

| Behaviour | Red | Green |
| --- | --- | --- |
| EVT1 creation and UTC conversion | aa03e31 | bc27da2 |
| AUTH3 protected writes | 53e116e | 09f3e67 |
| EVT1 strict inputs | 6f2f34a | 5fa3a7d |
| EVT1 duplicate code and index | 6fdb981 | dc23294 |
| EVT2 upcoming list | adf4fdb | 0d0504b |
| EVT4 metadata edit and inventory preservation | 7d3bb3c | c92352f |
| INV1 concurrent increments and validation | 542b31d | 84c6d45 |
| EVT5 archive and history | 69def0e | 3fd4908 |
| EVT4 and EVT5 confirmed booking protection | 82914d4 | 591c917 |

Each Red run detected one failed case. Assertions within a case run sequentially until
failure. Some missing mutation routes first failed on the expected customer 403.
The isolated replica suite passed all nine cases after service extraction. Tests use
signed fixture identities, seeded booking records and a direct concurrent seat decrement.
No real booking endpoint or Atlas instance was involved.

At the root, npm test passed 13 Jest tests across 4 suites and 1 Vitest test. The event
suite is one Jest wrapper around nine native tests. Typecheck, lint, format:check and
both production builds passed. The following command measured 100% lines, 93.48%
branches and 100% functions for server/src/events only.

```powershell
node --import tsx --test --experimental-test-coverage "--test-coverage-include=server/src/events/*.ts" server/tests/events.integration.ts
```

## Phase 3 authentication at 7675164

The following Red and Green commits were recorded after running the relevant tests.

| Behaviour | Red | Green |
| --- | --- | --- |
| AUTH1 registration, bcrypt storage and safe response | 6ad70ca | 059efac |
| Normalised email conflicts | 92accb8 | f14df48 |
| Registration input boundaries | c55eaaa | 6d78d70 |
| Public role injection | 8cad532 | 5171400 |
| AUTH2 rejected credentials | 943a795 | 2f9720a |
| Successful login and signed token | 3a6a8ab | 0bc113f |
| AUTH3 bearer guard on test routes | 1c32931 | 2e3e830 |
| Current administrator role | e58fc6a | 0670db6 |
| Signing key configuration | 70e6206 | 184505e |
| Create-only provisioning | 2e0a1a1 | 2b3f6a6 |

The first failing assertion in a grouped case stops that case. Each Green run exercised
all assertions. The auth suite uses generated fixture credentials and a temporary replica set.
No Atlas data or real administrator accounts were used.

- npm test passed 12 Jest tests across 3 suites and 1 Vitest test. One Jest test wraps
  9 native Node authentication tests in server/tests/auth.integration.ts.
- npm run typecheck, npm run lint, npm run format:check and npm run build passed.
- npm audit --omit=dev returned zero findings. The install reported 18 moderate development findings.
- Native Node coverage for server/src/auth only measured 98.81% lines, 91.15% branches
  and 98.21% functions. This excludes app.ts, startup configuration and client code.

Reproduce the scoped measurement from the repository root.

```powershell
node --import tsx --test --experimental-test-coverage "--test-coverage-include=server/src/auth/*.ts" server/tests/auth.integration.ts
```

## Phase 2 foundation verification

Windows, Node 24.18.0, npm 11.16.0. Results cover the foundation at 6130fd9.

| Check | Observed result |
| --- | --- |
| npm install | Installed workspaces. Subsequent npm ci --dry-run --offline validated the lockfile without reinstalling |
| npm test at Red (fa326ba) | Jest 9 failed and 1 passed. Vitest 1 failed. Defaults, validation, JSON response, connection and accessible landmark were missing |
| npm test at Green | Jest 10 passed across config and runtime tests. Vitest 1 passed in App.test.tsx |
| npm run typecheck | Both workspaces passed |
| npm run lint | Passed with zero warnings |
| npm run format:check | Matched files passed. Original prompts and documentation excluded |
| npm run build | Server TypeScript emitted successfully and Vite built 41 modules |
| npm test -w server -- --coverage --coverageReporters=text | 10 passed. Statements 32.69%, branches 50%, functions 36.36%, lines 32.65% |
| npm audit --omit=dev | Zero findings |

Jest measured app.ts and config.ts at 100% lines. The driver handshake failed inside Jest
but succeeded in Node. The lifecycle test therefore runs tests/lifecycle.ts in a separate
Node process against a temporary replica set. It checks listening, connection, replica
membership and resource closure. Jest did not collect child coverage for runtime.ts.
The server.ts signal handlers and forced timeout were not exercised. Frontend coverage
was not measured. This report excludes domain behaviour and end-to-end journeys.

The initial audit found 18 moderate and 2 critical findings. Upgrading the MongoDB test
dependency cleared the critical findings. The full audit still reported 18 moderate
development findings through minimatch after npm audit fix. Recheck before submission.
npm also flagged pending install-script approvals for esbuild and @parcel/watcher.
