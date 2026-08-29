# Arabic Delivery Collections

This project is a unified **Next.js frontend and backend**. The browser UI uses the Next App Router, and the typed tRPC API is served by the Next route handler at `/api/trpc/[trpc]`. Authentication is local and uses signed, HTTP-only `app_session_id` cookies.

## Multi-user local authentication

Passwords are stored as salted **scrypt hashes** and are never returned by the API or displayed in the admin panel. The environment account in `.env` is the bootstrap administrator. On its first successful login, it is created or upgraded in the `users` table with a password hash.

Copy `.env.example` to `.env`, then configure the bootstrap account:

```bash
cp .env.example .env
```

| Setting | Development default |
|---|---|
| `LOCAL_AUTH_USERNAME` | `admin` |
| `LOCAL_AUTH_PASSWORD` | `admin123` |
| `LOCAL_AUTH_NAME` | `مدير النظام` |
| `LOCAL_AUTH_ROLE` | `admin` |

Change `LOCAL_AUTH_PASSWORD` and `JWT_SECRET` before using the app outside local development. After the bootstrap administrator signs in, open the **إدارة المستخدمين** route to create additional users, edit usernames, names, and email addresses, reset passwords, choose whether they are regular users or administrators, and promote or demote existing users. Administrators can also delete users; deleting a user removes their account memberships and typing-status records through the database cascade. The system prevents the last administrator from being demoted or deleted and prevents an administrator from removing their own final administrator access.

New users sign in at `/login` with the username and temporary password created by an administrator. Administrators can then link users to delivery accounts using their username. Legacy local identifiers are still accepted for account linking.

## Database migration

The new username and password-hash columns are included in `drizzle/0004_greedy_grandmaster.sql`. Apply the migration to the TiDB database before using multi-user accounts:

```bash
DATABASE_URL="<your TiDB connection string>" pnpm db:push
```

The existing `users`, memberships, and delivery data remain compatible because the new credential fields are nullable for old records.

## Run

```bash
pnpm install
pnpm dev
```

Protected routes are `/`, `/entry`, and `/delivery/[id]`. Regular users see a compact seven-row collection grid with driver names, requested amounts, and collected amounts for the selected month. Administrators see two additional sidebar routes: `/admin/users` for creating users, linking accounts, and changing roles, and `/reports` for daily, monthly, and all-time performance reports grouped by delivery driver. Each report shows delivery count, order amount, collected amount, remaining amount, and collection rate. The reports page provides interactive bar charts plus CSV and standalone SVG chart exports.

## Deploy to Vercel

Import the repository into Vercel, keep the default Next.js build settings, and add the variables from `.env.example` under **Project Settings → Environment Variables**. Vercel will build the frontend and deploy `/api/trpc/[trpc]` as the serverless backend automatically.

Set `NODE_ENV=production`, use a strong `JWT_SECRET`, replace the development local password, and configure the TiDB Serverless TLS `DATABASE_URL`. The old Manus OAuth variables are not required.

## Checks

```bash
pnpm check
pnpm test
pnpm build
```
