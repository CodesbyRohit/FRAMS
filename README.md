# FRAMS — Facial Recognition Attendance Management System

FRAMS is a supervised attendance tool for college labs. Faculty select the student who is checking in. With the student's agreement, the camera compares their face to that student's enrolled template, not the whole roster. Anyone can use faculty manual check-in instead. Inconclusive scans are not automatically counted as present.

## Run locally

Use Node.js 24 and an isolated MongoDB database containing synthetic data only. Copy `server/.env.example` to `server/.env`, set `MONGO_URI` and a unique `JWT_SECRET`, then run:

```sh
npm ci
npm --prefix server ci
npm run dev:full
```

Open http://localhost:5173. For a local synthetic demo only, use the sample database seed workflow in `server/.env.example`. Never enable demo seeding in production. A server running against a database with unchanged demo passwords and seeding disabled refuses startup.

## Checks and limits

- `npm test` runs unit tests and Express integration tests using an isolated test MongoDB.
- `npm run build` produces the Vite frontend. The API needs its own Node and MongoDB runtime.
- New enrollments require consent and submit only a template, not a raw photo. This change does not erase historical photos in an existing database.
- Browser blink and movement checks are usability signals, not proof of liveness. A descriptor is sensitive biometric data, not an anonymous identifier.
- Before any live student pilot: verify institutional approval and voluntary opt-out, implement scoped roster access and template withdrawal without account deletion, settle retention and legacy-photo deletion, and measure matching errors and check-in time under real conditions. Do not use this prototype for unattended access control.
