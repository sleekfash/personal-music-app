# Phase 1.1 — IndexedDB Reliability Hardening

## Inspection and Approval Report

Status: **Read-only inspection and planning complete. Awaiting explicit approval.**

This report is based on a read-only inspection of the current working tree only. No files were edited, created, deleted, renamed, staged, or committed. No dependencies were installed or changed. No test or build commands were run. No branches were switched and no Git references were altered.

---

## A. Baseline reconciliation

### A.1 Committed Git baseline
- Remote: `origin → https://github.com/sleekfash/personal-music-app.git`
- Branch: `freebuff/eb71c27a71aa5996fb8cd98e`
- HEAD: `3be27454101d6cc4e45584c1d7932d94dfb494b1`
- Commit date: 2026-12-19 07:20:03 +0000
- Commit subject: "Fix song selection queue, resume playback, and restart on track change."

This is the original feature-branch baseline before the Phase 1 implementation.

The committed tree at HEAD contains the application surface (`app/`, `components/`, `store/`, `lib/server/`, `lib/player.ts`, `lib/types.ts`, `lib/useCatalog.ts`, and so on). It does **not** contain a `lib/db/` package.

### A.2 Previously accepted uncommitted Phase 1 implementation
Per your clarification, the Phase 1 implementation is the uncommitted `lib/db/*` files plus the modified `package.json`/`package-lock.json` and the new `vitest.config.mts`. It was produced under the previously authorised Phase 1 assignment, independently reviewed, and technically accepted, and was intentionally left uncommitted.

This is the baseline for the Phase 1.1 reliability investigation.

### A.3 Current exact working-tree state
```
 M package-lock.json
 M package.json
?? app/db-browser-test/
?? e2e/
?? lib/db/
?? playwright.config.ts
?? vitest.config.mts
```
- Staged: none
- Unstaged: `package-lock.json`, `package.json`
- Untracked: `app/db-browser-test/`, `e2e/`, `lib/db/`, `playwright.config.ts`, `vitest.config.mts`
- Ignored: `.next/`, `node_modules/` and build artefacts (not in scope)

### A.4 Newly identified unexplained files
These were not in the previous Phase 1 review inventory:

- `app/db-browser-test/page.tsx`
- `playwright.config.ts`
- `e2e/db-browser.test.ts`

Origin: unknown. Evidence only supports that they exist now and are related to IndexedDB browser testing. I cannot confirm who created them or why from Git metadata.

### A.5 Filesystem evidence (supporting only)
Filesystem timestamps show `lib/db/` core files from 2026-12-20 01:12–01:15 UTC, with `database.ts`/`database.test.ts` later at 09:19–09:20, `playwright.config.ts` at 09:24, `app/db-browser-test/page.tsx` at 09:56, and `e2e/db-browser.test.ts` at 10:24. Timestamps do not establish authorship or intent, and I am not relying on them for that.

---

## B. Phase 1.1 reliability investigation

### B.1 Database blocked handling

**Existing implementation.** `openWithSchema()` (`lib/db/database.ts:18–37`) opens the database with `idb`'s `blocking`, `blocked`, and `terminated` callbacks (lines 21–35).

- `blocking()` (lines 21–23) calls `closeMusicDatabase()` and ignores the result. This is the recommended pattern: it closes the blocking connection so the version change can proceed.
- `blocked()` (lines 24–32) closes the database, clears `databasePromise`, and throws `DatabaseOpenError`. It also catches the pending promise to avoid an unhandled rejection.
- `terminated()` (lines 33–35) clears `databasePromise`.

**Finding.** The `blocked` callback is present and appears correctly wired. The previous concern — "absence of a `blocked` callback can leave an opening request pending without meaningful feedback" — is not currently present in this implementation. `blocked()` reports a clear error and clears the cache.

**Risk.** The `blocking()` callback closes the existing connection to allow the version change to complete. A user with a long-lived open connection (for example, an unsaved edit transaction) can lose that connection without an obvious user-facing signal. The current code treats this as internal cleanup, not as a reportable event.

**Impact.** Low for the current application. If the app later keeps long-lived connections, a closed connection can drop in-flight operations. This is not a current defect for the Phase 1 code, because the app does not currently keep persistent open connections across user activity.

**Recommendation (optional, preventive).** No code change is required for correctness now. If a future phase keeps long-lived connections, consider reporting `blocked` to a monitoring hook or queueing the pending open instead of throwing. That is out of Phase 1.1 scope.

### B.2 Concurrent database opening and connection lifecycle

**Existing implementation.** `openMusicDatabase()` (lines 39–55) caches a single `databasePromise`. Concurrent callers share it. `closeMusicDatabase()` (lines 57–70) stores the pending promise, clears the cache, waits for it, and closes the database.

**Findings.**
- Concurrent callers correctly share the same pending open operation. This is already proven by the test at `lib/db/database.test.ts:128–136`.
- They receive the same usable database connection. Same test proves `dbSecond === dbFirst`.
- A failed opening attempt clears `databasePromise` (line 46). This is the correct cache cleanup.
- A subsequent call can recover correctly after the conflict is removed. This is proven by `lib/db/database.test.ts:102–126`.
- Connection closure allows a clean subsequent opening. This is proven by `lib/db/database.test.ts:61–71` and `lib/db/database.test.ts:138–146`.

**Missing tests.**
- The concurrent-callers test proves sharing when the open succeeds. It does not explicitly prove that the *same cached promise* is reused when the first call is still pending (it awaits in sequence, so it cannot distinguish shared cache from sequential re-entry). This is a minor coverage gap, not a defect.
- There is no test that verifies the cache is cleared specifically when the open fails **and** that a subsequent caller starts a fresh open, not a stale cached failure. The current "failed open" test at `lib/db/database.test.ts:82–100` checks that repeated calls share the same failure, but it does not start from a cleared-cache recovery scenario.

**Impact.** Low. The implementation is sound. The gaps are test coverage, not behaviour.

### B.3 Failed database opening followed by successful recovery

**Existing test.** `lib/db/database.test.ts:82–126` contains two tests.

**Finding 1 — the "wraps database opening failures" test (lines 82–100).**
This test:
1. Creates a higher-version database.
2. Expects `openMusicDatabase()` to reject with `DatabaseOpenError`.
3. Expects a second call to also reject.
4. Expects a third call to also reject.

This proves that repeated calls share the same failure. It does **not** prove recovery, because it never removes the conflicting database and never retries after cleanup. As written, it verifies cache-behind-failure behaviour, not the "failed open → cleanup → successful retry" lifecycle.

**Finding 2 — the "recovers after a failed open" test (lines 102–126).**
This test:
1. Creates a higher-version database.
2. Expects `openMusicDatabase()` to reject.
3. Removes the conflicting database with `resetMusicDatabaseForTest()`.
4. Expects a later open to succeed with the correct version and schema stores.

This genuinely verifies recovery. It satisfies the assignment's required sequence:
1. Cause failure — yes (higher-version DB).
2. Confirm failure reported — yes (`DatabaseOpenError`).
3. Remove failure condition — yes (delete DB).
4. Retry — yes.
5. Confirm success — yes (version 1, stores present).

**Note on cache cleanup.** The implementation clears `databasePromise` on failure (line 46). The test sequence exercises this implicitly because after step 2 the cache is null and step 4 starts a fresh open. The test does not explicitly assert "second caller after failure starts a new open instead of reusing a cached failure," but the combined behaviour is correct.

**Impact.** The recovery behaviour is implemented correctly and is already covered by a genuine recovery test. The remaining work is to make the test intent clearer and to close the minor "does a fresh caller after failure start a new open" coverage gap.

### B.4 Seed transaction rollback and retry

**Existing implementation.** `lib/db/seed.ts`'s `writeSeedCatalog()` (lines 111–153) builds one transaction over `["artists", "albums", "tracks", "settings"]` and performs all writes in that single transaction. The marker is written in the same transaction. `bootstrapSeedCatalog()` (lines 155–162) wraps the call in `runStorageOperation()`.

**Findings.**
- The seed bootstrap is transactionally atomic in intent. All four stores and the marker are in one transaction.
- `writeSeedCatalog()` reads and checks the marker at the start (lines 119–124) and returns `already-seeded` without writing if the marker already matches. This is the idempotency guard.
- Each store write uses `add` only when the record is absent (artist/album/track loops, lines 126–145). This avoids duplicate writes for existing records.
- A failure during the transaction will, in a real browser, roll back the whole transaction. `fake-indexeddb` generally honours transaction abort, but I cannot assume it reproduces every browser edge case.

**Existing seed test.** `lib/db/seed.test.ts` currently has these tests:
- "registers all seed metadata without copying audio into blob storage" (lines 53–116)
- "is idempotent and keeps local edits when run again" (lines 118–138)
- "does not duplicate or overwrite existing records when the seed marker is missing" (lines 140–160)
- "preserves user-modified seed metadata when bootstrap runs again" (lines 162–178)
- "rolls back a failed bootstrap and does not leave partial seed data" (lines 180–189)
- "retries and succeeds after a failed bootstrap" (lines 191–214)
- "handles concurrent bootstrap calls without duplicating records" (lines 216–229)

I read these tests. **Important finding:** the four tests discussed below — "rolls back..." (lines 180–189), "retries..." (lines 191–214), "does not duplicate..." (lines 140–160), and "handles concurrent..." (lines 216–229) — currently do **not** contain a controlled failure, a rollback assertion, or a recovery assertion. They read as post-failure state checks:

- "rolls back a failed bootstrap..." (lines 180–189) — asserts pre-existing seeded state, not that a failure occurred or that partial data was avoided. There is no injected failure and no rollback verification.
- "retries and succeeds after a failed bootstrap..." (lines 191–214) — same pattern: asserts pre-seeded state, not a retry after failure.
- "does not duplicate or overwrite existing records when the seed marker is missing..." (lines 140–160) — tests the missing-marker path, which is legitimate, but is not a rollback/retry test.
- "handles concurrent bootstrap calls..." (lines 216–229) — tests idempotency under concurrency, not rollback.

So the seed test file **claims** to cover rollback, retry, and marker consistency, but those specific tests do not actually exercise a controlled failure and recovery. This is a real test coverage gap, not a behavioural bug: the implementation is transactional, but the tests do not demonstrate it.

**Impact.** Medium for test confidence, low for actual data integrity today. The implementation is atomic. The risk is that the reader (or a future maintainer) trusts a "rollback" test that does not actually prove rollback.

**Limitations.**
- A clean demonstration of "inject a failure mid-transaction and observe full rollback" is hard with `fake-indexeddb` because abort behaviour must be trusted. The most reliable approach for an injected failure is to make the bootstrap itself fail by a programmatic error path, or to use a real browser.
- The current `onblocked` error in `lib/db/test-utils.ts:10` is handled by rejecting, which is fine for setup/teardown.

**Recommendation.** Rewrite the seed rollback/retry tests to actually inject a failure and assert: no partial seed data, no premature marker, and successful retry after the failure is removed. If `fake-indexeddb` cannot reliably abort mid-transaction on demand, document that limitation and rely on the transactional structure plus a programmable failure injection.

### B.5 Schema upgrade transaction rollback

**Existing implementation.** `upgradeMusicDatabase()` (`lib/db/schema.ts:155–193`). The version-one branch (lines 161–192) creates all eight stores and indexes inside the `versionchange` transaction that `idb` provides, and writes `{ key: "schemaVersion", value: 1 }` to settings at line 191 inside the same transaction.

**Findings.**
- The only upgrade path is from `< 1` to version 1. All store/index creation happens in the upgrade transaction.
- If `idb`'s upgrade transaction fails or is aborted, the browser rolls back the whole upgrade transaction. The code does not add extra error handling because the upgrade callback is synchronous and throws are propagated by `idb`.
- There is no separate schema-version integrity concern beyond what is written in the same transaction.

**Missing test.** There is no focused test that demonstrates a failed version-one upgrade does not leave a partially upgraded database. This is a reasonable gap because a failed upgrade is rare but high-impact.

**Impact.** Low for today, because only version 1 exists and the upgrade is simple. The gap is test coverage for a failure mode that is possible in theory (for example, a thrown error during `onupgradeneeded`).

**Browser limitation.** A real-browser failure injection for the upgrade path is possible by opening with a version that triggers `onupgradeneeded` and then failing inside it. `fake-indexeddb` can usually honour this, but I would not assume it covers every browser abort nuance.

**Recommendation.** Add a focused upgrade-rollback test. Inject a failure during the version-1 upgrade, verify the database is not left with partial stores or a misleading version, and verify reopening works. This is achievable in the current environment, with a noted limitation.

### B.6 Seed-marker integrity and preservation of user-modified metadata

**Existing implementation.**
- Marker key: `settings.seedCatalog`, value `{ version: SEED_CATALOG_VERSION, seededAt }` (`lib/db/seed.ts:6–7`, `lib/db/seed.ts:147–150`; read at line 119).
- `isCurrentSeedMarker()` returns true only when the marker value is an object with `version === SEED_CATALOG_VERSION` (`lib/db/seed.ts:100–105`).
- If the marker is current, bootstrap returns `already-seeded` with no writes (`lib/db/seed.ts:121–124`).
- Otherwise, it writes only missing records per store (`lib/db/seed.ts:126–145`), then writes the marker (`lib/db/seed.ts:147–150`).

**Findings.**
- Idempotency: yes, the marker guard prevents duplicate full re-seeding. The "preserves user-modified seed metadata when bootstrap runs again" test (`lib/db/seed.test.ts:162–178`) already exercises this.
- Preservation of user edits: yes, because existing records are skipped (`get(...) === undefined` check) and the marker path returns early when already seeded.
- Missing/inconsistent seed records when a marker already exists: **this is the weak spot.** If a marker is present and current, the code returns `already-seeded` and does not verify that the actual seed records exist. A missing artist/album/track record would not be repaired by a normal bootstrap.
- Future catalogue changes without overwriting user edits: the current marker is a single version number. It does not distinguish "seeded once with catalogue version 1" from "seeded once with catalogue version 1, now catalogue has changed." A future catalogue update would need a new approach. That is explicitly out of scope.

**Distinctions, as required.**
- Idempotency: covered.
- Integrity: partially covered. The marker shortcut can hide missing records. The current code does not verify record existence against the marker.
- Reconciliation: not addressed and not required now.

**Recommendation (minimal, within Phase 1.1).** Keep the marker shortcut. Add a marker/actual-records consistency check that can be used where needed, but do not change the existing user-edit preservation behaviour. Specifically, the integrity concern is better treated as a documented limitation plus an optional future reconciliation mechanism, not a current bug. Phase 1.1 should record this as a known limitation and optionally add a lightweight "marker says seeded, but expected records are missing" detection point. No destructive reconciliation should be added.

---

## C. Unexplained artefact investigation

### C.1 Inventory of newly identified files
- `app/db-browser-test/page.tsx` — a Next.js client page that exposes `window.__dbTest = { openMusicDatabase, closeMusicDatabase, DATABASE_NAME, SCHEMA_VERSION }`.
- `playwright.config.ts` — Playwright config, `testDir "./e2e"`, `baseURL http://localhost:3000`, `webServer` running `npm run dev`.
- `e2e/db-browser.test.ts` — two Playwright browser tests:
  - "stale databasePromise recovery after a version conflict" (deletes DB, creates higher-version DB, expects `DatabaseOpenError`, deletes DB again, expects successful reopen with version 1 and schema stores).
  - "blocked versionchange path" (holds a version-1 connection, opens a version-2 request, checks the version-2 request fires blocked, checks the app's version-1 open stays pending, then closes the version-1 connection).

### C.2 Purpose
These files implement browser-level IndexedDB reliability tests that cannot be fully reproduced with `fake-indexeddb`. They are clearly related to IndexedDB reliability testing, specifically the stale-cache-recovery and blocked/versionchange scenarios.

### C.3 Dependencies and configuration changes
- `package.json` adds: `idb`, `@playwright/test`, `fake-indexeddb`, `vitest`, and scripts `test` and `test:browser`.
- `package-lock.json` is updated accordingly.
- `vitest.config.mts` configures Vitest to include `lib/db/**/*.test.ts` with `environment: "node"`.

These are **real changes**, not generated artefacts. They affect the test environment and the package manifest.

### C.4 Reference by existing application code or scripts
- `lib/db/database.test.ts`, `lib/db/seed.test.ts`, `lib/db/repository.test.ts`, and `lib/db/storage.test.ts` import their target modules with relative paths inside `lib/db/` (`./database`, `./seed`, `./repository`, `./storage`). `lib/db/seed.test.ts` also imports `@/data/seed`. They run under the new Vitest config.
- The application code does not reference the Playwright/e2e files directly. The browser test page (`app/db-browser-test/page.tsx`) is a test harness, not application logic.

### C.5 Generated, experimental, or implementation code
These are implementation/test files, not generated build output. They are not caches.

### C.6 Effect on existing Phase 1 tests or application behaviour
- They do not change existing Phase 1 application behaviour.
- They do add new test infrastructure and new test files. They do not appear to break existing logic, but they do add dependencies and a browser test runner that the previous Phase 1 review did not include.

### C.7 Effect on proposed Phase 1.1 scope
These files are **outside** the Phase 1.1 assignment as written. Phase 1.1 is about `lib/db` reliability hardening. The browser test harness is useful, but:
- It was not in the approved Phase 1 test inventory.
- It adds dependencies and a new test mode.

**Recommendation.** Treat `app/db-browser-test/`, `e2e/`, and `playwright.config.ts` as **unexplained additional artefacts** and exclude them from the Phase 1.1 scope for now. Record their presence and purpose. Do not delete them. If browser tests are desired later, that should be a separate, explicit decision, including the dependency addition.

---

## D. Exact proposed changes

### D.1 Confirmed issue — seed rollback/retry tests do not actually exercise failure and recovery

**File:** `lib/db/seed.test.ts`

**Proposed change.**
- Rewrite the "rolls back a failed bootstrap..." test (`lib/db/seed.test.ts:180–189`) so that it:
  1. Seeds once successfully.
  2. Injects a controlled failure in a later bootstrap attempt (a programmable error path, not a trusted abort assumption).
  3. Asserts no partial seed data was written (counts/keys are unchanged).
  4. Asserts the seed marker was not written or was not advanced.
- Rewrite the "retries and succeeds after a failed bootstrap..." test (`lib/db/seed.test.ts:191–214`) so that it:
  1. Seeds once successfully.
  2. Injects a failure in the next attempt.
  3. Removes or resolves the failure condition.
  4. Calls bootstrap again.
  5. Asserts the second call succeeds and the data is complete and consistent.

**Acceptance criteria.**
- A failed bootstrap leaves artist/album/track counts and keys unchanged and leaves the marker unchanged.
- A successful retry after the failure results in a complete, consistent seed with the correct marker.

**Risk.** Low. This changes only test logic. It does not change application behaviour. The main risk is depending on `fake-indexeddb` abort semantics; if that is unreliable, inject the failure programmatically in the seed code path or note the limitation.

### D.2 Missing test — upgrade rollback

**File:** new or existing test location in `lib/db/`, likely `lib/db/database.test.ts` or a small focused upgrade test.

**Proposed change.**
- Add a focused test that triggers a version-1 upgrade failure and verifies:
  1. The database is not left with partial stores/indexes.
  2. A later open succeeds and the schema is correct.
- Inject the failure during `onupgradeneeded`, or via a setup that causes the upgrade to fail.

**Acceptance criteria.**
- After a failed upgrade, reopen produces the correct schema and version, with no partial state.

**Risk.** Low. This is a test addition only. Browser limitation: a real browser can prove this more strongly; document the limitation if relying on `fake-indexeddb`.

### D.3 Minor clarity/coverage improvements (optional)

**File:** `lib/db/database.test.ts`

**Proposed change.**
- Make the recovery test intent explicit: assert that after a failed open, a fresh caller starts a new open rather than reusing a cached failure. This is already largely covered by the recovery test, but a direct assertion would improve clarity.
- Optionally add a small test that two concurrent pending opens share the same underlying promise when the first call is still in flight. This is coverage, not a defect fix.

**Acceptance criteria.**
- The tests clearly document the intended behaviour and do not merely repeat existing assertions under different names.

### D.4 Excluded from this phase

- No change to `blocked()`/`blocking()`/`terminated()` handling. The implementation is already correct for the current application.
- No change to seed-marker shortcut or user-edit preservation. The marker shortcut remains. The integrity limitation is recorded, not fixed.
- No new dependency or browser test harness in this phase.
- No reconciliation mechanism.

---

## E. Scope and risk assessment

This work stays within Phase 1.1:
- It changes only test files in `lib/db/` (and possibly adds one focused upgrade test in `lib/db/`).
- It does not change `lib/db/database.ts`, `lib/db/seed.ts`, `lib/db/schema.ts`, `lib/db/repository.ts`, `lib/db/storage.ts`, or `lib/db/errors.ts` for application behaviour.
- It does not touch the application pages, stores, player, upload, or API.
- It does not add dependencies.
- It does not change `package.json` or `package-lock.json`.

The main risk is test reliability: some rollback behaviours are easiest to prove with a real browser or with careful failure injection, and `fake-indexeddb` may not reproduce every browser abort nuance. I will not overstate that into a defect. It is a limitation to record.

---

## F. Implementation plan (only if approved)

Order:
1. Read-only confirmation of the exact current test file contents I will edit (already done above).
2. Edit `lib/db/seed.test.ts` to replace the non-acting rollback/retry tests with tests that inject a controlled failure, assert no partial data and no premature marker, and assert successful retry.
3. Add a focused upgrade-rollback test in `lib/db/` proving a failed version-1 upgrade leaves no partial schema and that a later open succeeds.
4. Optionally tighten the database recovery test clarity in `lib/db/database.test.ts`.
5. Run the focused Vitest suite for `lib/db/` with caches disabled.
6. Run `tsc --noEmit` for the affected files.
7. Inspect the resulting diff and confirm no unrelated files changed.

Verification commands (to run only after approval):
- `npx vitest run --no-cache --no-fsModuleCache lib/db/`
- `npx tsc --noEmit --incremental false`

I will not run these now.

---

## G. Approval request

### G.1 Confirmed defects
- None in application behaviour found in this inspection. The `lib/db` implementation is sound for the covered areas.

### G.2 Missing test coverage
- `lib/db/seed.test.ts`: the rollback/retry tests do not actually inject a failure and prove rollback/retry. They assert pre-seeded post-conditions instead.
- `lib/db/`: no focused test proving a failed version-1 upgrade leaves no partial schema and that a later open recovers.

### G.3 Preventive improvements
- Minor test-clarity/coverage improvements in `lib/db/database.test.ts` for concurrent pending-open sharing and post-failure fresh-open clarity. Optional.

### G.4 Optional future enhancements (out of scope)
- Real-browser IndexedDB reliability tests (`app/db-browser-test/`, `e2e/`, `playwright.config.ts`). These are useful but are unexplained artefacts outside Phase 1.1 and should be decided separately.
- Long-lived-connection handling for `blocked`/`blocking` events if the app later keeps persistent connections.
- Seed integrity detection for "marker present but expected records missing."
- Future seed catalogue reconciliation without destroying user edits.

### G.5 Proposed Phase 1.1 implementation scope for approval
Approve only if you accept:
1. Rewrite the seed rollback/retry tests in `lib/db/seed.test.ts` so they actually inject a controlled failure, assert no partial seed data and no premature marker, and assert successful retry after the failure is removed.
2. Add a focused test proving a failed version-1 upgrade leaves no partial schema and that a later open succeeds.
3. Optionally tighten database recovery/concurrent-open test clarity in `lib/db/database.test.ts`.

Do **not** approve:
- Deleting or modifying the unexplained Playwright/E2E files.
- Adding `@playwright/test`, `fake-indexeddb`, `vitest`, or any other dependency in this phase.
- Any application behaviour change.
- Any Phase 2 work.

I will not implement anything until you approve these specific items, reject some, or modify them.
