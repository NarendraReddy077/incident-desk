# IncidentDesk
An incident tracker: report a service problem, move it through a controlled lifecycle and see how long resolution takes.

## Features
- Report incidents with service and severity
- Lifecycle: open → acknowledged → resolved → open (reopen); other moves are rejected
- Status history stored for each incident
- Filter by status, counts and mean time to resolve
- Validation on client and server, consistent JSON errors

## Tech stack
MongoDB (Mongoose), Express, React (Vite), Node.js 20+

## Architecture
React UI → `/api` (Vite proxy) → Express routes → Mongoose model → MongoDB

| Method | Route | Purpose |
|---|---|---|
| GET | /api/incidents?status= | List (latest 100) |
| GET | /api/stats | Counts and mean resolve time |
| POST | /api/incidents | Create |
| PATCH | /api/incidents/:id/status | Change status |
| DELETE | /api/incidents/:id | Delete |

## Setup and run
Needs Node.js 20+ and MongoDB (local or Atlas).

    cd server && npm install && cp .env.example .env   # set MONGO_URI
    npm run dev
    # second terminal
    cd client && npm install && npm run dev            # http://localhost:5173

## Testing
`cd server && npm test` runs API tests on an in-memory MongoDB (downloaded on first run).

## Screenshots
![Dashboard](docs/dashboard_updated.png)

![Filtered by resolved](docs/filtered_updated.png)

## Known limitations
- No authentication, so anyone with access can change or delete data
- No pagination (latest 100 only) and no live updates
- Mean time to resolve uses the latest resolution of reopened incidents, measured from creation
- No automated UI tests

## AI development experience
The initial code, tests and README were generated with an AI assistant (Claude). My Code0 work is recorded below.

### Understand the application
- Prompt: Trace how a status change flows from the button to MongoDB.
- How Code0 helped: It traced the flow from the button in App.jsx through api.js and the Express route to the MongoDB update, including how stale concurrent changes are blocked.
- Verification: I compared the trace with App.jsx, api.js and app.js, and watched the PATCH request and reloads in the browser's Network tab. I also noted that it omitted the 400 response for malformed IDs.
- Outcome: I understand the status update path and its error cases. No code changes were needed.

### Test edge cases
- Prompt: Find edge cases in the status route that the tests miss.
- How Code0 helped: It found untested cases: reopening, bad or missing IDs on PATCH, invalid status values, concurrent updates and an unexpected stored status.
- Verification: I added tests for reopening, IDs and status values, and ran npm test (5 passed).
- Outcome: Added two tests and a guard for unexpected stored statuses. The concurrency conflict and that guard are still untested.

### Add a feature
- Prompt: Show each incident's status history in the UI.
- How Code0 helped: It proposed a plan, and after my approval edited App.jsx and styles.css to show each status change with its time.
- Verification: Its own build check did not finish (first run from the wrong folder, retry declined), so I ran the build myself, reviewed the diff and tested the timeline in the browser.
- Outcome: The status history now appears on each incident card.