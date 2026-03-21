## Cop Friendly App (E-Seva)

Full-stack web application:
- React (Vite) frontend in `client`
- Node + Express backend in `server`
- Oracle SQL scripts in `database`

### Run backend

1. Copy `server/.env.example` to `server/.env` and fill `PORT`, `JWT_SECRET`, `ORACLE_USER`, `ORACLE_PASSWORD`, `ORACLE_CONNECT_STRING`.
2. From `server`:

```bash
npm install
npm start
```

Backend listens on port `5000`.

### Run frontend

From `client`:

```bash
npm install
npm run dev
```

Vite dev server (port `3000`) proxies `/api` to the backend.

### Setup database (Oracle)

1. Run `database/schema.sql` in your Oracle database user.
2. Insert at least:
   - One `Admin_User` row (with `PasswordHash` created via `bcryptjs`).
   - Optional starter `Police_Station` + `Police_Officer` rows with password hashes.

Once all three are configured, you can:
- Register/login as **Citizen** to file complaints and use SOS.
- Login as **Police** to view complaints and convert to FIR.
- Login as **Admin** to manage stations/officers and view dashboards.
