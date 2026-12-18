<h1 align="center">
  <img src="docs/images/pulsewatch.png" alt="PulseWatch" width="100%">
</h1>

<p align="center">
  Monitor HTTP endpoints, trace outages, and publish a status page for your users.
</p>

<p align="center">
  <a href="https://pulsewatchv1.vercel.app/">Website</a> &nbsp;·&nbsp;
  <a href="#inside-an-incident">Incident walkthrough</a> &nbsp;·&nbsp;
  <a href="#run-locally">Local setup</a> &nbsp;·&nbsp;
  <a href="#how-it-works">Architecture</a>
</p>

![Seven days of checks for the demo API, with response times and an uptime strip showing one interval with failures](docs/images/monitor.png)

**Two of 8,069 checks failed** in the week shown above. That brought uptime down to 99.98% and turned one interval amber. The service stayed operational because PulseWatch opens an incident only after **three consecutive failures**.

Select a monitor to switch between 24 hours, 7 days, and 30 days. Select an uptime bar to see exactly how many checks passed in that interval. Gray means there were no checks.

## Inside an incident

The demo monitor below expected HTTP `200–399` and began receiving `403`. A few requests succeeded, but each was followed by another failure. The incident stayed open until the last two checks both returned `200`.

![Expanded incident timeline showing intermittent HTTP 403 failures followed by two consecutive HTTP 200 responses and recovery](docs/images/incident.png)

The incident log puts open outages first. Filter by monitor or status, search the recorded cause, and expand a timeline to inspect the last ten checks. Select the service name to return to its charts.

**What visitors see.** Each account can publish one page at `/status/[slug]`. You choose the services. Visitors see their names, current status, 30 days of availability, and incident times. The public API omits target URLs, account details, and internal errors. The page refreshes every 30 seconds.

## Run locally

Use Node.js 22, npm, and Docker Compose. Run these commands from a fresh clone.

```sh
git clone https://github.com/L3NNX/Pulsewatch.git
cd Pulsewatch
npm install
npm ci --prefix backend
npm ci --prefix frontend
docker compose up -d --wait postgres
```

Create **`backend/.env`** with the following values. The bundled [Compose file](docker-compose.yml) maps PostgreSQL to **5433** on the host. If you use [`.env.example`](.env.example), update both database URLs.

```dotenv
DATABASE_URL=postgresql://pulsewatch:pulsewatch_secret@localhost:5433/pulsewatch?schema=public
DIRECT_URL=postgresql://pulsewatch:pulsewatch_secret@localhost:5433/pulsewatch?schema=public
JWT_SECRET=replace-with-the-generated-value
```

Generate a signing secret and paste the output into `JWT_SECRET`.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Initialize the empty local database and start the API and web app together.

```sh
cd backend
npx prisma migrate deploy
cd ..
npm run dev
```

### Try the demo

On first startup, the API seeds a demo account and sample checks. The screenshots above show an instance that has been collecting data for several days.

1. Open [localhost:3000/login](http://localhost:3000/login) and sign in with `demo@pulsewatch.dev` and `demo123456`.
2. Select **Public API Gateway** and run **Check now**. Look for the result under **Recent checks**.
3. Open the [sample status page](http://localhost:3000/status/demo) in a private window to see the visitor view.

[Create your own account](http://localhost:3000/register) to customize a status page. The shared demo’s profile and publishing settings are read-only.

## How it works

```mermaid
flowchart LR
    UI["Next.js dashboard"] --> API["Express API"]
    Public["Public status page"] --> API
    API -->|"Prisma"| DB[("PostgreSQL")]
    Scheduler["Scheduler"] -->|"Due monitors"| Probe["HTTP probe"]
    Scheduler -->|"Read monitors"| DB
    Probe -->|"Record results"| DB
    Probe -->|"GET or HEAD"| Target["Monitored service"]
    classDef app fill:#171e19,color:#fff,stroke:#171e19
    classDef core fill:#ffe17c,color:#171e19,stroke:#171e19
    classDef external fill:#f8f9fa,color:#171e19,stroke:#87938b
    class UI,Public app
    class API,Scheduler,Probe core
    class Target,DB external
```

The [scheduler](backend/src/server.ts) scans for due monitors every minute. Each account can configure up to ten monitors with a minimum interval of 60 seconds. The default and demo intervals are five minutes.

At midnight UTC the backend keeps today's and yesterday's individual checks and combines older checks into hourly totals for the 7-day and 30-day charts. It discards summaries older than 30 days at that cutoff. Incident history stays intact. Startup also runs the same cleanup to catch up after downtime.

| Component | Implementation |
| --- | --- |
| [Probe execution](backend/src/services/probeService.ts) | Checks the response against the configured timeout and HTTP status range. A database transaction records the result and updates the monitor and incident. |
| [History](backend/src/services/monitorHistory.ts) | PostgreSQL groups checks into hourly, six-hour, or daily intervals. Uptime is the fraction of recorded checks that passed. |
| [Incident log](backend/src/routes/incidentRoutes.ts) | Authenticated queries scope results to the monitor owner and paginate ten incidents at a time. |
| [Public reports](backend/src/services/statusPageService.ts) | The API caches daily counts for 30 seconds and checks publication and service selection on every request. |

The frontend uses Next.js 15, React 19, TanStack Query, Recharts, and Tailwind CSS. Both applications use TypeScript.

### Development checks

| Command or URL | Purpose |
| --- | --- |
| `npm test` | Run the backend Vitest suite |
| `npm run build` | Compile the Express API and build the Next.js app |
| [localhost:5000/health](http://localhost:5000/health) | Check whether the API process is running |
| [localhost:5000/ready](http://localhost:5000/ready) | Check the database connection |

### Current limits

- Run one API instance. Checks stop when the process sleeps, and multiple instances can schedule duplicate checks.
- The scheduler runs inside Express. You can leave Redis stopped during local development.
- Notification delivery and AI-generated incident summaries are unfinished. The alert channel screen uses sample data.
- The seed routine creates a shared demo login. Review [the seed code](backend/src/lib/dbInit.ts) before exposing an instance to other users.
