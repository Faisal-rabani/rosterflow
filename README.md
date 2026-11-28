# RosterFlow

The monorepo contains a public Next.js landing page in `frontend/` and a separate Express API in `backend/`. The landing page uses a fictional roster excerpt with an interactive coverage-gap view. The API provides health and sample roster endpoints as well as a PostgreSQL-backed workspace and MCP endpoint.

## Local development

Use Node.js 24 and npm. Install dependencies from the repository root.

```sh
npm install
npm run dev
```

Open http://localhost:3000 and select **View sample roster**. Switch between **Monthly roster** and **Coverage gaps**, or select the highlighted Sunday cell.

Run the backend separately with `npm run dev:api`. Its health endpoint is http://localhost:4000/health. Set the `PORT` environment variable to override the backend port.

Run `npm run build` to build both workspaces.

To enable the footer email link, set `ROSTERFLOW_CONTACT_EMAIL` in `frontend/.env.local` to the public project contact address.

## Operations demo

Run both development servers, then open **Open workspace** on the landing page. The public demo uses a fictional 30-person workforce. Generate a roster with Sunday leave enabled, then filter to coverage gaps. Generate again with leave off to compare results.

The Next.js roster route uses `ROSTERFLOW_API_URL` (default `http://127.0.0.1:4000`). Demo access is public and roster results are generated on demand without a database.


## Persistent manager workspace

Set DATABASE_URL and DIRECT_URL in backend/.env. Set ROSTERFLOW_MANAGER_EMAIL
and ROSTERFLOW_MANAGER_PASSWORD to your chosen login. The password must be at
least 12 characters. From backend/, run:

```sh
npx prisma migrate deploy --schema prisma/schema.prisma
node --env-file=.env prisma/create-manager.ts
```

If the Supabase direct host is unavailable on your network, use the Session
pooler on port 5432 for DIRECT_URL as well. For a hosted database, use a
dedicated database or private schema for RosterFlow and confirm the database
user can run the migration. After creating the manager, remove the bootstrap
password from .env. PostgreSQL stores only the password hash.

In frontend/.env.local set ROSTERFLOW_WEB_ORIGIN to the exact site origin you
open. Run both dev servers. Use /login to enter the manager workspace.
The public sample dashboard is still available without signing in.

### Claude Code MCP

After applying the Prisma migrations, sign in and open Claude integration in
the manager workspace. Create a read-only token or enable draft saving.
Use the displayed HTTP configuration in Claude Code and set ROSTERFLOW_MCP_TOKEN
in the terminal that launches it. Use the deployed API HTTPS address as the
MCP endpoint. Tokens are scoped to the manager's organization, expire after
seven days, and can be revoked. The server stores their hashes only.

The token authorizes RosterFlow tools. It is not an Anthropic API key. This
setup is for Claude Code with a custom Authorization header. Claude.ai web
connector support requires a separate OAuth integration.

To load the optional fictional workforce into the default demo organization,
run node --env-file=.env prisma/seed.ts from backend/ after the migration.

New users can create a private manager workspace at /signup. Sign-up does
not use the failed-login counter. Five failed sign-ins lock that email for
five minutes. Five additional failures after the lock expires trigger a
ten-minute lock. A successful sign-in clears the counter.

## Deploy on Render

The root render.yaml defines separate Render web services for the Next.js
frontend and Express API, using the existing Supabase PostgreSQL database.
Both services build from the repository root so npm can use the workspace lockfile.

1. Push the source repository to a Git provider connected to Render.
2. In Render, create a Blueprint from that repository.
3. Set DATABASE_URL and DIRECT_URL on the API service. Keep both pointed at
   the same RosterFlow schema. If the Supabase direct host is unreachable from
   Render, use the Supabase Session pooler on port 5432 for DIRECT_URL.
4. Set ROSTERFLOW_API_URL on the frontend service to the API service's full
   HTTPS URL. Use the actual hostname shown in Render, including any suffix.
5. Deploy. The API runs Prisma migrations before starting. The frontend uses
   its Render HTTPS URL for secure session cookies and form origin checks.
   Set ROSTERFLOW_WEB_ORIGIN explicitly if you add a custom domain.

Check the API /health endpoint, then test signup, sign-in and roster generation
on the frontend. The Blueprint uses free compute. Free services can sleep
when idle, so wait for both services to start before testing.

### Static landing page on Render

To serve the public landing page through Render's CDN, create a separate
**Static Site** from the main branch. Leave Root Directory empty.

- Build Command: npm ci --include=dev && npm run build:landing
- Publish Directory: landing/out
- Environment: NEXT_PUBLIC_WORKSPACE_URL is the public HTTPS origin of the
  Next.js Web Service that serves signup, sign-in, and the dashboard.

The static build shares the existing landing UI and assets. It links **Open
workspace** to the Next.js Web Service. Use that service's public origin for
NEXT_PUBLIC_WORKSPACE_URL. The Express API URL belongs in ROSTERFLOW_API_URL
on the Next.js Web Service.
