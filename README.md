# Huntboard

Huntboard is a single-user MERN application for managing a job search. It keeps a role, the original posting, interview notes and the next follow-up date together. A candidate can see what needs attention today without maintaining a separate calendar or spreadsheet.

[Download the interactive demo](https://github.com/shivashankar-collab/Huntboard-MERN/raw/refs/heads/main/docs/Huntboard-Demo.html) · [Run the full application](#run-the-full-application) · [View test runs](https://github.com/shivashankar-collab/Huntboard-MERN/actions/workflows/test.yml)

Open the downloaded HTML file in your browser. It uses sample data and resets when you reload.

![Huntboard showing 12 fictional jobs in Saved, Applied, Interview and Offer](docs/board.png)

## Try it

1. Select **Add job**. Enter a company and job title, set a follow-up date and save.
2. Drag the card from **Saved** to **Applied**, or choose the stage in its three-dot menu. Select the title to edit the record.
3. Open **Follow-ups** to see reminders in date order. The badge counts active jobs due today or earlier. **Done** clears the date and keeps the application.
4. Search by role, company, location or notes. Combine filters for stage, work mode and job type. Switch between the board and list without losing those filters.
5. Archive a closed application and restore it later. Permanent deletion asks for confirmation. **Export** downloads a CSV of all jobs, including the archive.

[Edit form](docs/edit.png) · [Follow-ups](docs/follow-ups.png) · [Mobile board](docs/mobile.png)

### Run the full application

Use Node.js 22.13 or newer, npm, and a MongoDB server. Development and testing used Node.js 24 and MongoDB 7. The commands below run from the repository root.

```sh
npm ci
docker compose up -d mongo
npm run seed
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite proxies requests under `/api` to Express on port 4000. Stop the development servers with Ctrl+C. Run `docker compose down` to stop the local database and keep its named volume.

- **Already have MongoDB?** Skip Docker. A local server listening at `mongodb://127.0.0.1:27017/huntboard` needs no further configuration.
- **Custom connection?** Copy `.env.example` to `.env` and set `MONGODB_URI` to a connection string including a database name. Set `PORT` if 4000 is occupied. Keep credentials out of Git. Restart both development processes after changing configuration.
- **Start empty?** Skip `npm run seed`. Seeding inserts twelve fictional records only when the collection is empty. Run one seed process at a time. Example company links are illustrative and do not indicate open vacancies.

To serve the optimized React build and API from one Express process, start MongoDB, stop any development server and run the following commands.

```sh
npm run build
npm start
```

Open [http://127.0.0.1:4000](http://127.0.0.1:4000). The API is also available at [http://127.0.0.1:4000/api/applications](http://127.0.0.1:4000/api/applications).

### Standalone demonstration

The [prebuilt demo](docs/Huntboard-Demo.html) works offline. To build it from source after `npm ci`, run `npm run demo` and open `demo/index.html` directly in a browser. This single-file build uses the same React views with fictional data held in memory. Reloading resets it. The normal development and production builds always use the Express API and MongoDB.

## Architecture

| Area | Responsibilities |
| --- | --- |
| `client/src/App.jsx` and `components/` | React 19 views, dialogs, board actions and loading, error and empty states |
| `client/src/jobs.js` and `jobApi.js` | Search, sorting, due dates, CSV formatting and the Fetch client |
| `shared/application.js` | Zod validation, allowed stages, field limits, defaults and local calendar dates |
| `server/app.js` | Express 5 routes, input checks, conditional writes and JSON errors |
| `server/database.js` and `index.js` | Native MongoDB driver, index setup, startup and shutdown |
| `tests/` | Node test runner, Supertest, isolated MongoDB and Playwright browser workflows |

Vite bundles the frontend. Inter, Lucide and Simple Icons ship locally. The sample company marks identify fictional examples. Other companies get an initial. See the [third-party notices](docs/THIRD-PARTY-NOTICES.txt) for the packaged demo.

### How a move is saved

The card menu and drag handler call the same React action. It sends the new stage and current version to Express. The server validates the request and matches both the MongoDB object ID and version in one atomic update. It increments the version and returns the updated document. React replaces the card after the server accepts the change.

This protects a record when two tabs are open. A stale update or deletion returns HTTP 412. Reload to get the latest record before retrying. A deleted record returns 404. A follow-up is a calendar day stored as `YYYY-MM-DD`. Creation and modification times are UTC instants.

### HTTP API

| Method | Path | Success |
| --- | --- | --- |
| GET | `/api/applications` | 200 with all records, most recently updated first |
| GET | `/api/applications/:id` | 200 with a record and its quoted ETag |
| POST | `/api/applications` | 201 with a record, Location and ETag |
| PATCH | `/api/applications/:id` | 200 with the updated record and next ETag |
| DELETE | `/api/applications/:id` | 204 with no body |

POST and PATCH use `Content-Type: application/json`. POST requires only `company` and `role`. A sample request body follows.

```json
{
  "company": "Orchard Labs",
  "role": "Backend Engineer",
  "stage": "Applied",
  "mode": "Hybrid",
  "location": "Bengaluru",
  "followUp": "2027-01-07"
}
```

Send the current ETag as `If-Match: "1"` for the first edit or delete. Use the returned version for subsequent writes. PATCH accepts a nonempty subset of editable fields, for example `{"archived":true}`. Empty strings clear optional text and dates. The server rejects unknown properties, invalid dates and links outside HTTP(S).

Errors have an `error` message and optional `fields` map. Status codes include 400 for malformed input, 404 for a missing record, 412 for a stale revision, 413 for a large body, 415 for a wrong content type, 422 for validation, 428 for a missing revision and 503 for database errors.

## Tests and debugging

```sh
npm run lint
npm test
npx playwright install chromium --only-shell
npm run test:e2e
```

The integration and browser suites launch a separate real MongoDB process through `mongodb-memory-server-core`. The first run downloads a MongoDB binary. If downloads are restricted, set `MONGOMS_SYSTEM_BINARY` to a compatible local `mongod` executable. Set `CHROMIUM_PATH` to use an existing Chromium executable. Browser tests build the app and start a dedicated server on port 4183. The GitHub Actions workflow runs lint, both suites and the demo build.

- **12 API and unit tests** cover the complete record lifecycle, seed safety, revision conflicts, database outages, input validation, local dates, search, archive separation and CSV escaping.
- **5 browser tests** exercise edits and reloads, drag-and-drop, downloads, mobile filtering, failed request recovery and conflicting tabs.
- **Additional manual checks** included restarting Express against the same database, seeding twice, inspecting desktop and mobile screenshots and opening the demo offline. The demo build originally aliased a generic API module name that conflicted with a Zod import. Renaming the module to `jobApi.js` fixed the build.

## AI development experience

OpenAI Codex assisted with implementation and test authoring. The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) version 2.3.9 assisted with code understanding and debugging. The VS Code window could not start reliably in the build environment, so the installed extension's local indexer ran directly against committed snapshots. The activities below used its route, symbol and import data. No Code0 chat or agent session was used.

| Activity | How Code0 helped | Independent check and result |
| --- | --- | --- |
| API coverage | Its first route inventory listed five handlers, including a single-record GET. | Checked the Express mount prefix and added a Supertest case that reads the ETag, edits with it and checks the stored revision in MongoDB. |
| Validation consistency | The import graph linked the job form, Express handlers and sample generator to the same schema. | Compared form and API parsing for whitespace, an invalid leap day and an unsafe URL. The tests enforce consistent acceptance and rejection. |
| React integration | A partial build showed two unresolved imports in the entry point, for the app and stylesheet. A later graph also showed four UI modules using the job helpers. | Completed the missing modules, built with Vite and tested combined filters and follow-up ordering. The subsequent index reported zero unresolved imports. |
| Database test isolation | The graph showed the server, seed command and test helper sharing the connection function. | Reviewed how the test URI is supplied, ran tests with an unreachable default URI and checked the test database name. Extracted the seed function and verified that a second run leaves records intact. |
| Browser test debugging | The symbol index located the card and form components when a Notes selector matched nine elements. | Inspected the rendered labels and Playwright trace, then targeted the exact Notes textbox. The test checks that a stale tab cannot overwrite a saved note. |

The [local index summary](docs/code0-index.json) includes the five snapshot IDs, counts and final route and import entries. These indexes describe source structure. MongoDB behavior and browser interactions were verified by running the application.

## Scope and limitations

- This is a local, single-user tool. The server binds to loopback and has no account system. Keep it private when using real application data. Public multi-user hosting would need authentication and per-user access control.
- The client loads the complete collection and filters it in memory. This suits an individual job search. Larger collections would benefit from server-side queries and pagination.
- Follow-ups appear inside the app. There are no background emails, push notifications or automatic job imports.
- A conflicting edit requires reloading and re-entering the draft. Changes in another tab do not stream live.
