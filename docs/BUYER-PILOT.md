# ANIMA: engineering handoff pilot

**First buyer to test:** A small software team that regularly hands a project between engineers. Ask the engineering lead to bring a recent handoff and identify the three questions the next engineer needed answered. Do not claim this buyer segment has been validated.

**What to show:** Visit `/demo`, read the open release blocker, expand REL-208, then disable the source. ANIMA withholds the claim. Restore the source, ask about ship date (still unknown), and download the handoff brief. The live dashboard remains separate.

**What is real today:** The guided demo is application code with no accounts, camera, database, or model calls. It uses fictional records and predefined questions and answers. Source toggles and Markdown export are functional. It does not ingest company records or offer a general-purpose LLM in demo mode.

**What to build before taking real customer data:** One invite-only workspace and one opt-in source import; verified workspace isolation for records, search and exports; access revocation and deletion; plain-language retention policy; auditable source ingestion and support/rollback runbook. Do not require biometrics for a handoff pilot. Validate passkey onboarding and test real service dependencies independently. Do not present demo claims as a production security review.

**Measure the pilot:** Compare time to assemble a handoff with and without ANIMA for the same project. Ask a second engineer to verify citations and flag unsupported answers. Track time, citation correctness, and whether they would pay for another handoff. Sell a narrow, scoped pilot only after the customer can see a clear benefit.

## Verify the sample

Run `npm run dev:web` and visit `http://localhost:3000/demo`; the demo route does not require the API stack. To check evidence and export logic across every combination of enabled sources, run `node --test scripts/test-handoff-demo.mjs` on Node 24.

## Bring-your-own-notes prototype

Go to `/handoff`, import local UTF-8 Markdown or TXT notes or paste one, and filter the exact source lines. Select excerpts and export them with filenames and line numbers. Notes and selections stay in the current browser tab; refreshing clears them. The prototype has no online model, persistence, or multi-user sharing. Its keyword grouping is an aid, not an assessment of truth: conflicting rows remain visible and require a person to resolve them. Use approved, non-sensitive notes first.

**First paid workflow to validate:** For one team and one real project, ask two engineers to assemble the same handoff manually and with this tool. Record minutes spent and have a third teammate check the selected lines against the files. Success criterion to propose, not claim: cut preparation time by one third with no incorrect attributions. Only after that, scope an opt-in shared workspace with authorization, retention, deletion, and tested recovery. Face data is not required for this workflow.

**Run the workspace tests:** `node --test scripts/test-handoff-demo.mjs scripts/test-handoff-workspace.mjs` on Node 24.
