# Phase 2 foundation verification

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
