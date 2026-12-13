# Eventora

Eventora is a planned event ticket booking application for the Incubyte TDD kata.
Customers will discover upcoming events, book tickets and cancel eligible bookings.
Administrators will manage events and inventory.

**Phase 1 covers planning and repository setup.** There is no runnable application yet.

## Features and API

The [requirements checklist](docs/requirements.md) tracks the 11 routes, business rules,
user journeys and expected evidence. All application features are pending.

## Technology stack

Planned client tools include React, TypeScript, Vite, React Router, HTML5, CSS3 and Tailwind.
The server will use Node.js, Express, TypeScript, MongoDB Atlas, Mongoose, JWT, bcrypt and Zod.
We plan to use npm workspaces, ESLint and Prettier.

## Architecture and database design

The [design proposal](docs/architecture.md) describes the feature modules, three collections,
inventory transactions, trade-offs and development sequence.

## Prerequisites and installation

The planning environment had Node.js 24.18.0, npm 11.16.0 and Git 2.53.0.windows.1.
These are observed versions. Dependency compatibility and installation steps are pending.

## Environment variables

Keep database credentials and signing keys in ignored local environment files.
Only placeholder values belong in a future `.env.example`. Never paste secrets into AI chats.

## Running the backend and frontend

Startup commands will be documented after both packages exist and the commands have been run.

## Administrator provisioning

A separate provisioning script is planned. Public registration will only create customers.

## Testing and results

Planned tools include Jest, Supertest, Vitest, React Testing Library and Playwright.
No application tests have been written or run. Coverage and a test report are pending.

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

Database connectivity, transaction support and development tooling remain unverified.

## My AI Usage

OpenAI Codex reviewed the assessment, inspected the environment, compared requirements,
drafted the design and checklist, and prepared the initial Git repository and documentation.
This work identified decisions to test later, including cancellation races and price changes.

The author's personal reflection is pending. The root `prompts/` directory is reserved for
complete original histories or public share links. No conversation evidence has been added yet.
