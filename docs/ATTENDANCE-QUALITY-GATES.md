# Attendance pilot quality gate — 22 Dec 2026

This is a product engineering checkpoint for the attendance implementation, not a licensing or appraisal score.

## Verified on the isolated candidate

- Both npm lockfiles installed successfully with clean `npm ci`.
- Frontend production build passed.
- Lint completed with zero errors and one pre-existing hook dependency warning.
- Sixteen non-database tests passed, including explicit consent, single-template matching, withdrawal confirmation and ownership, and random local demo credentials.
- Both runtime dependency audits reported zero known vulnerabilities at the time of the check. This does not mean there are no security defects.
- A Chromium 390px synthetic student walkthrough verified cancellation and confirmation of template removal using a mocked API. Real face-api model weights also loaded, and a blank test frame returned zero matches.

## Hold before live student use

- Full database integration suite did not pass in this environment: the temporary MongoDB process stopped at startup (exit 100) before the API tests could execute. Run the new CI workflow on a standard Linux runner; do not substitute mocked tests for that result.
- Check that concurrent withdrawal and verification cannot restore derived profile information or retain a newly accepted scan unexpectedly. Atomic cancellation of an in-progress scan remains open.
- Test real opt-in check-ins and manual attendance on an institution-approved dataset with appropriate consent, access restrictions, and retention. Measure false acceptance, false rejection, and check-in speed; do not claim accuracy based on synthetic vectors or a blank image.
- The API hosting project still needs a separate, verified attendance deployment. Do not repurpose the existing ANIMA production settings.

No live data, production settings, repository visibility, or appraisal configuration were changed.
