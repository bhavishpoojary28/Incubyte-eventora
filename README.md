# Eventora

Eventora is a planned event ticket booking application for the Incubyte TDD kata.
Customers will discover upcoming events, book tickets and cancel eligible bookings.
Administrators will manage events and inventory.

**Phase 2 provides a runnable foundation.** The client displays an Eventora heading.
The API connects to MongoDB and returns JSON for unknown routes. Domain features are pending.

## Features and API

The [requirements checklist](docs/requirements.md) tracks the 11 routes, business rules,
user journeys and expected evidence. All application features are pending.

## Technology stack

The client uses React, TypeScript, Vite, React Router, HTML5, CSS3 and Tailwind.
The server uses Node.js, Express, TypeScript, Mongoose and Zod. JWT and bcrypt are planned.
npm workspaces share a lockfile, ESLint and Prettier.

## Architecture and database design

The [design proposal](docs/architecture.md) describes the feature modules, three collections,
inventory transactions, trade-offs and development sequence.

## Prerequisites and installation

The planning environment had Node.js 24.18.0, npm 11.16.0 and Git 2.53.0.windows.1.
Run `npm ci` from the repository root using Node 24 and npm 11. For local API use,
prepare a dedicated MongoDB Atlas development database or a persistent local MongoDB instance.

## Environment variables

Keep database credentials and signing keys in ignored local environment files.
Copy `server/.env.example` to `server/.env` if absent. Set MONGODB_URI privately to your
development database URI. NODE_ENV defaults to development and PORT defaults to 5000.
The client needs no configuration yet. Its example reserves a public API URL for later.
Never put credentials in VITE variables or AI chats.

## Running the backend and frontend

From the root, run `npm run dev -w server` and `npm run dev -w client` in separate terminals.
Open the URL printed by Vite. With MongoDB connected, a GET to /missing on port 5000
should return HTTP 404 with a JSON error. Ctrl+C requests shutdown.
Run `npm run build` to produce both dist directories and `npm start -w server` for the built API.

## Administrator provisioning

A separate provisioning script is planned. Public registration will only create customers.

## Testing and results

Run `npm test` for Jest, Supertest, Vitest and React Testing Library. The lifecycle test
launches a temporary single-node MongoDB 8.0.12 replica set and may download the binary
on first use. It supplies its own local URI. No Atlas account is needed for tests.
Use `npm run typecheck`, `npm run lint` and `npm run format:check` for static checks.
See the [Phase 2 results](docs/test-report.md). Playwright journeys are pending.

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

Pending a working application.

## Known limitations

Atlas connectivity, persistent records, transaction rollback and signal delivery remain unverified.

## My AI Usage

OpenAI Codex reviewed the assessment, inspected the environment, compared requirements,
drafted the design and checklist, and prepared the initial Git repository and documentation.
In Phase 2 Codex configured both workspaces, wrote and ran tests, implemented startup and
shutdown, and moved the driver lifecycle check to a child Node process after a Jest handshake failure.
This work identified decisions to test later, including cancellation races and price changes.

The author's personal reflection is pending. The root `prompts/` directory is reserved for
complete original histories or public share links. No conversation evidence has been added yet.
