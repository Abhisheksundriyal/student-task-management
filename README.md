# Studyflow

By **Abhishek Sundriyal** · [Live demo](https://studyflow-student-tasks.netlify.app)

A student task manager built with Next.js App Router, TypeScript, shadcn/ui and Redux Toolkit. Log in with the same username and password on any device to open your task list. The local version uses SQLite. The live version uses Netlify Blobs.

## Run locally

Use Node.js 24 and npm. On a fresh copy, run `npm ci` in the project directory. The Desktop project already has its dependencies installed.

```sh
cd ~/Desktop/student-task-management
npm run dev
```

Open [Studyflow](http://127.0.0.1:3000). Stop the development server with Ctrl+C. For a production run, stop the development server, run `npm run build`, then `npm start`.

## Accounts

1. Open the [live app](https://studyflow-student-tasks.netlify.app) and select **Sign up**. Choose a unique username and a password of 10 to 128 characters. Keep these in your password manager. This project does not send password reset emails.
2. If you used Studyflow before it had logins, open it in that same browser first. Select **Import my previous tasks from this browser** when logging in or signing up. You can also import from **Settings** while the old browser cookie is still present. The import copies the old list once and keeps tasks that are already in your account.
3. On another device, open the same live URL and select **Log in**. Use the same username and password. Refresh a page that was already open to see changes from another device.
4. To sign out of this browser, open the profile menu or **Settings** and choose **Log out**. Your other devices stay signed in.

New accounts start empty. The reserved `student` account is for a private demonstration. Its password is set separately and is never included in the repository. For a fresh **local** installation, run `npm run seed:student` once to create that account and print a random password. Repeating the command leaves the existing account intact.

## Try it

1. Select **Add task**. Enter a title, choose an existing subject or type a new one, and set the deadline, priority and status.
2. Open **My tasks**. Filter by subject, status or priority, then sort the results. The search shortcut is **⌘ K** on macOS or **Ctrl K** on Windows and Linux.
3. Select a task title to see the notes. Use **Edit task** to change the assignment. Check a row to complete it, or uncheck it to reopen it.
4. View the dashboard totals. **Overdue** includes unfinished tasks with a deadline before today. It can overlap with **In progress**. The chart counts each task once by status, with optional filters on the due date. Weeks run from Monday to Sunday.
5. Select a day on **Calendar** and choose **Add task** to prefill the due date. Use the bell to see unfinished work due today or earlier.
6. To remove a task, choose **Delete** from its row menu or detail page and confirm. Use **Settings** to change the display name and theme.

The 25-minute focus timer supports pause and reset. It stays active during page navigation and resets on a full reload. Reminders appear inside the app.

## Data and configuration

The default SQLite file is `data/tasks.sqlite`. The first database access creates the schema and, by default, adds 20 sample assignments for the local student account. Version 1 databases keep their existing tasks under that account. No database server or API key is needed. The app uses Node's built-in SQLite module and needs write access to the data folder.

The defaults work without an environment file. To create an empty database without sample assignments, put the following values in `.env.local` and restart the server.

```dotenv
DATABASE_PATH=./data/my-tasks.sqlite
SEED_DEMO=false
```

Choose a new filename to preserve the current list. Seeding only runs when a database is first initialized. Display names and theme preferences are local to each browser. Changing the display name leaves the login username unchanged. Local and hosted data are separate.

## Netlify demo

The local server binds to the loopback address. On Netlify, `netlify.toml` sets `TASK_STORAGE=netlify` during the build. The same API uses Netlify Blobs for persistent data. No SQLite files or local environment settings are deployed.

The server stores a salted scrypt password hash per user. Each login issues a separate random session token in an HTTP-only cookie, marked Secure on Netlify. The server stores its SHA-256 digest and an expiry of 30 days. Each task request looks up the session and uses the associated username to select the list. Log out to revoke the current session.

Netlify uses separate stores for accounts, sessions, login limits and account tasks. The original anonymous store is read only during an explicit import. The browser must still have its old cookie to use that option. For public presentations, use sample assignments and keep personal credentials private.

## How the code fits together

| Location | Responsibility |
| --- | --- |
| `src/app` | App Router pages, root layout, Redux provider and styles |
| `src/app/api/auth/[action]` | Signup, login, logout and import endpoints |
| `src/features/auth` | Login and signup form, session navigation |
| `src/lib/auth.ts` | Password checks, session validation and login limits |
| `src/app/api/tasks` | HTTP handlers for the collection and individual tasks |
| `src/components/ui` | shadcn/ui components built on Radix UI |
| `src/components/layout` | Navigation, search, settings and timer |
| `src/features/tasks` | Forms, lists, dashboard, task types, Zod validation and RTK Query endpoints |
| `src/store` | Redux Toolkit store, workspace slice and typed hooks |
| `src/lib/db.ts` | SQLite connection and schema initialization |
| `src/models` | Storage selection, SQLite and Netlify adapters, and sample assignments |
| `tests` | Route, calendar and storage tests with temporary local databases |

When a student submits a task, the form checks it against the shared Zod schema. An RTK Query mutation sends JSON to the corresponding App Router handler. The handler validates the request again before the task model writes to the student's list in SQLite or Netlify Blobs. RTK Query then refreshes the affected views.

## API

| Method | Endpoint | Result |
| --- | --- | --- |
| POST | `/api/auth/signup` | Create an account from `username` and `password` and sign in |
| POST | `/api/auth/login` | Start a new session with the same two fields |
| POST | `/api/auth/logout` | End the current session |
| POST | `/api/auth/import` | Copy this browser's previous list into the signed-in account on Netlify |
| GET | `/api/tasks` | All tasks in the signed-in account |
| POST | `/api/tasks` | Create a task and return it with status 201 |
| GET | `/api/tasks/[id]` | One task |
| PUT | `/api/tasks/[id]` | Replace all editable fields |
| PATCH | `/api/tasks/[id]` | Change one or more fields |
| DELETE | `/api/tasks/[id]` | Delete a task and return status 204 |

Send `application/json` for POST, PUT and PATCH. Use `{}` for logout and import. The task endpoints return 401 without a current session and 404 for a task outside that account. A task creation request looks like this.

```json
{
  "title": "Prepare the optics report",
  "subject": "Physics",
  "description": "Include the ray diagrams.",
  "dueDate": "2027-01-18",
  "priority": "High",
  "status": "In progress"
}
```

Use `High`, `Medium` or `Low` for priority. Status accepts `To do`, `In progress` or `Completed`. Use an empty string for an optional description. Dates use the local calendar in `YYYY-MM-DD` form. The server manages IDs and timestamps.

Invalid JSON returns 400, unknown tasks return 404, unsupported request formats return 415 and invalid fields return 422.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

These tests exercise signup, login, logout, session expiry, cross-account access, task import, task creation, reading, editing, completion, reopening, deletion, input validation, missing records, calendar boundaries and isolation between hosted workspaces. They leave your saved assignments untouched.

## Credits

The interface uses [shadcn/ui](https://ui.shadcn.com), Lucide icons and locally bundled DM Sans. The [shadcn/ui license](src/components/ui/LICENSE.txt) is included. [ECC](https://github.com/affaan-m/ecc) served as a reference for TypeScript, API design and verification. The app runs independently of that repository.
