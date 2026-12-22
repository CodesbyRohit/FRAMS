# FRAMS — Facial Recognition Attendance Management System

FRAMS is a supervised attendance tool for college labs. Faculty select the student who is checking in. With the student's agreement, the camera compares their face to that student's enrolled template, not the whole roster. Anyone can use faculty manual check-in instead. Inconclusive scans are not automatically counted as present.

## Run locally

Use Node.js 24 and an isolated MongoDB database containing synthetic data only. Copy `server/.env.example` to `server/.env`, set `MONGO_URI` and a unique `JWT_SECRET`, then run:

```sh
npm ci
npm --prefix server ci
npm run dev:full
```

Open http://localhost:5173. For an isolated local synthetic demo, create a MongoDB database named `frams_demo`, set `FRAMS_SEED_DEMO=true` in `server/.env`, and run `npm --prefix server run seed:demo` before starting the server. It prints newly generated credentials once and never resets existing accounts. Keep those credentials private. Production rejects demo mode; all API starts reject unchanged historical demo credentials.

The attendance CI workflow installs both lockfiles, checks runtime dependencies for high/critical advisories, lints, builds, and runs the complete synthetic test suite on a clean Ubuntu runner. It does not connect to a real attendance database.

## Checks and limits

- `npm test` runs unit tests and Express integration tests using an isolated test MongoDB.
- `npm run build` produces the Vite frontend. The API needs its own Node and MongoDB runtime.
- New enrollments require consent and submit only a template, not a raw photo. This change does not erase historical photos in an existing database.
- Students can withdraw enrollment from their dashboard without deleting their account or past attendance. Already-running scans are not transactionally cancelled; this remains a pilot gate.
- Browser blink and movement checks are usability signals, not proof of liveness. A descriptor is sensitive biometric data, not an anonymous identifier.
- Before any live student pilot: verify institutional approval and voluntary opt-out, implement scoped roster access, verify withdrawal and concurrent scans against MongoDB, and settle historical attendance retention and legacy-photo deletion, and measure matching errors and check-in time under real conditions. Do not use this prototype for unattended access control.

## Dependency maintenance

The legacy face-api.js model runtime pins an outdated node-fetch 2.x release. The lockfile uses an explicit 2.x security override (2.7.0); no model weights or matching thresholds were changed. Keep the override covered by a real model-load smoke test before a release. A green dependency audit is not proof of biometric accuracy or application security.
