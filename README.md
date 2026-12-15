# Sanilvo Construction

React and Vite frontend with an Express API and MySQL. The public source includes the website, project tracking, staff dashboard and review moderation. It starts with an empty database. Staff accounts, local uploads, customer records and private configuration are intentionally absent.

## Local development

Use Node.js 20 or later and a fresh MySQL instance. Import `backend/database/schema.sql` with a database administrator. This file creates and selects `sanilvo_db`. Create a dedicated local database user for that database with read, write and table creation rights. The customer review table is created on first use.

In the backend directory run these commands in PowerShell.

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Put the generated value in JWT_SECRET in backend/.env and fill in DB_USER and DB_PASSWORD. Keep the file private. Use a private terminal for the next step. Replace the email example with the administrator's organisation email. Save the one-time output in a password manager.

```powershell
npm run create-admin -- administrator@sanilvo.lk
npm run dev
```

Open a separate terminal in the frontend directory.

```powershell
npm ci
npm run dev
```

Open http://localhost:5173. The development proxy sends API calls to port 5000. Run `npm run build` inside frontend to check the production bundle. For a separately hosted frontend, VITE_API_URL should contain only the public API origin. Values in frontend code are visible to visitors.

## Publishing

Keep database exports, uploads, account lists and real configuration outside Git. Check the staged diff before each push. Use distinct credentials for each environment. This repository contains source code only. Hosting the full application also requires the backend and MySQL.
