# Eventora test report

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
