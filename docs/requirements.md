# Eventora requirements and evidence

Source A is the Incubyte Event Ticket Booking System assessment. Page numbers refer to the PDF.
Source M is the project master prompt. Evidence is planned unless linked. Check an item only after
adding the implementation path and actual test, commit or deliverable reference.

## API and business rules (A pp. 1-2)

All event and booking routes require authentication. Admin permissions are enforced on the server.

| ID | Route or scope | Acceptance criteria and evidence |
| --- | --- | --- |
| AUTH1 | POST /api/auth/register | Registration succeeds for valid input and rejects invalid or duplicate users |
| AUTH2 | POST /api/auth/login | Correct credentials return a token and incorrect credentials fail |
| AUTH3 | Protected routes | Exercise missing, invalid and expired tokens and customer access to each admin operation |
| EVT1 | POST /api/events | Admin creates an event with unique ID, code, name, venue, category, start date and time, price and available seats |
| EVT2 | GET /api/events | Return all upcoming events, including sold-out events. Test the start boundary |
| EVT3 | GET /api/events/search | Test name, venue, category, date range and price range individually and together |
| EVT4 | PUT /api/events/:id | Admin updates details. Reject duplicate codes on both create and update with a clear error and unchanged data |
| EVT5 | DELETE /api/events/:id | Admin removes an event from discovery. Test history preservation and active bookings |
| INV1 | POST /api/events/:id/add-seats | Admin adds exactly the requested seats using `{"seats":50}`. Reject invalid quantities |
| BK1 | POST /api/events/:id/book | Accept `{"tickets":2}` and decrement exactly two seats. Reject non-integers, values below one, excess quantities and started events with clear errors and unchanged inventory |
| BK2 | Booking persistence | Verify owner, event, quantity, original total, timestamp and confirmed or cancelled status after reload and price changes |
| BK3 | GET /api/bookings/me | Two-user test verifies each sees only their own history |
| BK4 | POST /api/bookings/:id/cancel | Only the owner before start can cancel once. Verify cancelled status, exact restoration and rejection of repeats |

## Application and engineering checklist

Phase 8 evidence for registration, sign-in and the authentication portion of M5 and M6
is in client/src/App.test.tsx and e2e/auth.ts. See the [browser results](test-report.md).
Dashboard.tsx, Filters.tsx, Modal.tsx, History.tsx and Manage.tsx implement UI1-4.
See e2e/journeys.ts and the [screenshots](../README.md#screenshots). DB1 is covered by
server/tests/lifecycle.ts at 7637612 with MongoDB running across Express restarts.
Live Atlas authentication passed a separate read-only connectivity check. See the [final checks](test-report.md)
for ENG1, M3, M5 and M6. Accessibility evidence covers labels, keyboard use and layout checks only.

Phase 4 evidence for EVT1, EVT2, EVT4, EVT5, INV1 and event permissions under AUTH3
is in server/src/events and server/tests/events.integration.ts. Phase 5 adds EVT3 and search
authentication in the same files. See the [Red and Green commit pairs](test-report.md).
Phase 6 implements BK1, BK2 and authentication for booking in server/src/bookings.
See server/tests/booking.integration.ts for transaction and inventory evidence.
Phase 7 implements BK3 and BK4 in server/src/bookings. The two-identity history,
price snapshot, owner, cutoff, contention and rollback tests are in
server/tests/booking.integration.ts. See [Phase 7 evidence](test-report.md).

- [x] DB1 (A p. 1) Run the REST API against persistent storage and verify records survive restart.
- [x] UI1 (A p. 2) React SPA using HTML5, CSS3 and Tailwind. Review responsive layouts, visual quality and usability.
- [x] UI2 (A p. 2) Exercise registration, login, upcoming dashboard, search and filters.
- [x] UI3 (A p. 2) Select quantity and book. Disable sold-out and started events. Show My Bookings and eligible cancellation controls.
- [x] UI4 (A p. 2) Exercise admin creation, updates, deletion and seat additions.
- [x] ENG1 (A pp. 2-3) Review readable names, cohesive responsibilities, helpful comments, frequent descriptive commits, test-first history and meaningful coverage.

## Additional project commitments (M)

- [x] M1 Strict TypeScript, dependencies, lockfile, lint, formatting and builds for both packages. See root tsconfig.json, package-lock.json, commits 2cc8879 and 1f54a8d and [Phase 2 checks](test-report.md).
- [x] M2 Verified normalised unique emails, bcrypt hashes, safe responses, JWT expiry, Zod validation, blocked role injection and separate admin provisioning. See server/src/auth, server/tests/auth.integration.ts and [Phase 3 results](test-report.md). AUTH1 and AUTH2 pass. AUTH3 is exercised in event and booking integration tests.
- [x] M3 Verify database code uniqueness, UTC dates, integer minor units, unit price snapshots and combined search boundaries.
- [x] M4 Isolated replica-set tests cover last-seat contention, failed booking rollback, cancellation rollback and concurrent cancellation. See server/tests/booking.integration.ts and Phase 6–7 test results.
- [x] M5 Test logout, protected navigation, confirmations, loading, errors, empty states, accessibility and mobile through desktop layouts.
- [x] M6 Run independent backend, component and end-to-end tests. Record commands, actual results and coverage. Verify separate Red, Green and meaningful refactor commits.

## Submission review (A pp. 3-4)

- [ ] SUB1 Confirm original work, a fresh repository and first commit after receipt. Reuse of an earlier kata or copied code risks rejection.
- [x] SUB2 Verify each assisted commit credits the actual tools after two empty lines. For Codex use `Co-authored-by: OpenAI Codex <AI@users.noreply.github.com>`.
- [ ] SUB3 Include every session in root `prompts/` as original exports or public share links. If a tool cannot save or export, include a complete verbatim copy and name the tool. Only redact credentials, personal information and local paths. Edited or summarised history risks rejection.
- [ ] SUB4 Check README overview, local setup and startup for both packages, final screenshots, and exact heading `My AI Usage` with tools, use and personal reflection. Prepare to discuss AI assistance.
- [x] SUB5 Include a test report backed by real executions.
- [ ] SUB6 After explicit approval, provide a public GitHub link or commit all intended files, create a bundle with `git bundle create <your-full-name>.bundle --all`, verify with `git bundle verify <your-full-name>.bundle` and upload via the assessment channel. Replace the filename placeholder first. The PDF shows an upload placeholder.

Optional extra credit is a live deployment link. Deployment requires separate approval.
