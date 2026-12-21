Team 5 – Sprint 1 Individual Contributions Report
Project Name: Subscription Tracking System
Repository: https://github.com/Subscription-Tracking-System/subscription-tracking-system

1. Meriç Nehir Akdeniz
Student ID: 240204007

GitHub Username: mericakdeniz

Role: Scrum Master & Document Lead

Completed Tasks:

Release Management: Recreated the final sprint-1 Tag and Release on the main branch. Verified mandatory GitHub artifacts.

Documentation & Evidence Integration: Integrated all required evidence and links into the final report.

Process Compliance & Quality Control: Documented branch protection strategies and fixed severe PDF/Word formatting glitches.

Agile Alignment: Synchronized the final document with team decisions and standardized currency symbols.

Issue/PR Links:

Sprint 1 Release Tag Release Sprint 1 latest · Subscription-Tracking-System/subscription-tracking-system

2. Berrin Şule Güneş
Student ID: 230201019

GitHub Username: sulegunes7

Role: Product Owner & Requirements Engineer

Completed Tasks:

Backlog Structuring: Added the "Dependencies" column to the product backlog and defined the Estimation Unit.

Requirements Refinement: Revised US-03 acceptance criteria (rounding rules and zero-state behavior).

GitHub Issue Management: Configured priority labels for all Issues.

Evidence Review: Checked consistency between project scope and OpenAPI documentation.

Issue/PR Links:

Issues #1 to #10

3. Ece Koçak
Student ID: 230204009

GitHub Username: eceKocakk

Role: Lead Software Architect

Completed Tasks:

API & Data Synchronization: Updated mock exchange rates within the OpenAPI YAML and the report.

Issue Tracking Sync: Updated related GitHub Issue descriptions to reflect architectural changes.

Architectural Decisions & Auth: Finalized scope, validation, auth stub architecture, and implemented the duplicate-name rule.

Issue/PR Links:

PR #9

PR #21

PR #23

4. Furkan Uğurlu
Student ID: 230204028

GitHub Username: ugurlufurkan

Role: Implementation & Integration Engineer

Completed Tasks:

API Contract & Validation: Revised the OpenAPI 3.1.0 contract to v0.4.0 and validated it in Swagger Editor.

Automated Testing: Implemented OpenAPI validation and wrote 28 automated contract acceptance tests.

CI/CD & Integration: Built the Contract CI GitHub Actions workflow and addressed currency formatting.

Peer Reviews: Conducted thorough reviews of multiple PRs.

Issue/PR Links:

PR #9 (OpenAPI Draft)

PR #27 (Currency Formatting)

5. Mona Hamdane
Student ID: 240204904

GitHub Username: MonaH07

Role: DevOps & CI/CD Infrastructure Engineer

Completed Tasks:

Licensing: Changed the project license from MIT to Apache 2.0 and synced branches.

Repository Infrastructure: Created the GitHub Organization, initial layout, and enforced team permissions.

Git-Flow & Rulesets: Created the develop branch and configured branch rulesets.

CI/CD Auditing: Wrote and tested a GitHub Actions workflow and updated the README.

Issue/PR Links:

PR #12 (CI Workflow)

PR #13 (README Update)

6. Pelin Yüksel
Student ID: 230201064

GitHub Username: pelinyuksel2016-gif

Role: QA & Test Automation Engineer

Completed Tasks:

Test Coverage Analysis: Reviewed the OpenAPI file and existing 28 contract tests.

Test Scenarios: Developed 10 UI test scenarios for TR/EN localization and 6 API test scenarios.

QA Documentation: Authored the "Sprint 1 QA Evidence Validation" report.

Issue/PR Links:

PR #16 (Main QA Plan)

7. Baran Nayman
Student ID: 240201303

GitHub Username: BaranNayman

Role: QA & Test Automation Engineer

Completed Tasks:

Extended UI Testing: Created supplementary test documentation.

Edge Case Coverage: Documented UI-11 to UI-15 scenarios (focusing on 320px reflow, button groups, etc.).

Evidence Tracking: Created a specific test evidence and delivery table.

Issue/PR Links:

PR #19 (Supplementary QA Plan)


---

# Team 5 – Sprint 2 Individual Contributions Summary

**Project Name:** Subscription Tracking System

---

### 1. Meriç Nehir Akdeniz (Scrum Master)
- **Role:** Scrum Master & Agile Process Coach
- **Sprint 2 Tasks:** Created and assigned Sprint 2 tracking issues (#29-#34). Managed the Project Board, reviewed and merged pull requests, documented branch protection constraints, updated the contributions ledger, and coordinated the final `sprint-2` release.
- **Related Artifacts:** 
  - PR #42 (Sprint 2 Contributions Skeleton)
  - Issue #29 (SRS Tracking), Issue #30 (QA Tracking), Issue #31 (NFR Tracking), Issue #32 (Arch Tracking), Issue #33 (UI Tracking), Issue #34 (DevOps Tracking).

### 2. Ece Koçak (Lead Architect)
- **Role:** Lead Software Architect and Technical Lead
- **Sprint 2 Tasks:** Created C4 Architecture Models (Level 1-3), UML Class and Sequence Diagrams. Verified tech stack and error check order (Language -> Token -> Body).
- **Related Artifacts:** 
  - Issue #32 (Create C4 Models)
  - PR #43 (Sprint 2 C4 models and UML diagrams)

### 3. Berrin Şule Güneş (Product Owner)
- **Role:** Product Owner and Requirements Engineer
- **Sprint 2 Tasks:** Wrote the Software Requirements Specification (SRS) incorporating NFRs, refined the Product Backlog, and conducted the UI/UX Figma Review against acceptance criteria.
- **Related Artifacts:** 
  - Issue #29 (Write SRS & Refine Backlog)
  - PR #48 (Sprint 2 SRS draft)
  - Issue #49 (Backlog Refinement Summary)
  - PR #50 (Figma review notes)

### 4. Furkan Uğurlu (Implementation)
- **Role:** Implementation and Integration Engineer
- **Sprint 2 Tasks:** Created User-Flow diagrams, developed the interactive Figma prototype (72 screens for TR/EN desktop/mobile), created the UI-API integration map, and scaffolded the frontend/backend.
- **Related Artifacts:** 
  - Issue #33 (Create Figma Prototypes & User Flows)
  - PR #38 (User-flow diagrams and interactive prototype)
  - PR #39 (UI to API integration map and architect consultation)
  - PR #40 (Scaffold backend and frontend)

### 5. Pelin Yüksel (QA)
- **Role:** Quality Assurance and Test Automation Engineer
- **Sprint 2 Tasks:** Defined measurable Quality Measures & Metrics, executed 19 QA tests on the Figma/HTML prototype, identified 3 defects, and documented the Figma QA review.
- **Related Artifacts:** 
  - Issue #30 (Define Quality Measures)
  - PR #51 (Define QA quality measures)
  - PR #52 (Figma QA review and evidence)
  - Issues #53, #54, #55 (Reported UI/Accessibility bugs)

### 6. Baran Nayman (QA)
- **Role:** Quality Assurance and Test Automation Engineer
- **Sprint 2 Tasks:** Defined Quality NFRs (Security, Usability, Performance, etc.) and created the Test Automation Roadmap based on Ece's sequence diagrams.
- **Related Artifacts:** 
  - Issue #31 (Define Quality NFRs & Prep Test Automation)
  - PR #46 (Test automation roadmap and quality NFRs)

### 7. Mona Hamdane (DevOps)
- **Role:** DevOps and CI/CD Infrastructure Engineer
- **Sprint 2 Tasks:** Monitored and verified the CI/CD pipelines (App CI and Contract CI) across all Sprint 2 PRs. Merged approved PRs to `develop` and `main`. Provided infrastructure feedback on NFRs.
- **Related Artifacts:** 
  - Issue #34 (Update CI/CD Pipeline)
  - PR Merges (#46, #48, #50, #51, #52)

## Sprint 4

### Pelin Yüksel (QA)

- Independently reproduced and reviewed the notification and accessibility fixes in #173–176, #185 and #186 for #163. Reported #182 and #183.
- Prepared [the draft E2E report](docs/final/e2e-test-report.md), Sprint 4 traceability, opt-in regression checks and [selected evidence](docs/final/evidence/167/README.md) for #167 in #184. Verified 277 Vitest cases and 57 Chromium checks on the six-PR local candidate.
- Investigated cross-tab recovery, classified inconclusive axe results and prepared physical Android test steps. Device verification and release acceptance remain pending.

- On 18 December verified develop 07e5d12 after #178 and #189. Both builds, 277 frontend tests and 57 smoke checks passed. Recorded 152 incomplete contrast observations and reproduced duplicate requests on 8/10 account switches in [the integrated evidence](docs/final/evidence/167/07e5d12/README.md). Kept #167 on HOLD.
- Independently [approved #188](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/188#pullrequestreview-6414904482) after bilingual retry and toast checks. Automated desktop keyboard and focus checks are separate from manual assistive-technology verification.

- Integrated bilingual browser regressions into E2E smoke and prepared a separate [failing #160 command](docs/final/regression-drafts/README.md). Documented native Chrome zoom overflow at 400%.
- Completed the [contrast follow-up](docs/final/evidence/167/contrast-samples-07e5d12.csv), reported #193 and prepared isolated #160/#193 retests, coverage reporting and a [single-command QA evidence workflow](docs/final/handover.md). Documented the partial Narrator observation and requested a scope decision or another verifier.
- On 19 December independently [approved #194](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/194#pullrequestreview-6423322752) and [approved #195](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/195#pullrequestreview-6423323146). Verified 16 reflow combinations, forecast table semantics, cross-tab IndexedDB commit order and retry behavior. The [local pair](docs/final/evidence/167/dec19/README.md) passed 286 frontend tests and 59 smoke checks.
- Corrected the race harness to accept either winning tab while checking exact per-account requests. Preserved the original timeouts and demonstrated duplicate detection in 7/10 baseline trials and zero duplicates in 10 corrected candidate trials.
- Ran the [full workflow on pre-integration develop](docs/final/evidence/167/dec19-develop/README.md), reconciled coverage and RTM evidence, verified package hashes and [compared Render assets](docs/final/evidence/167/dec19-audit/README.md). Retained the release hold for #160, #193 and manual acceptance.

---

## Sprint 3 – MVP, CI/CD & QA Contributions

---

### 1. Meriç Nehir Akdeniz (Scrum Master)
- **Sprint 3 Tasks:** Project board management, PR reviews, coordination of merge sequencing, and final release packaging. Took over the final deployment verification, live URL identification, and submission evidence collection due to DevOps unavailability during the final hours.
- **Managed QA Bugs:** Supervised the resolution of P1 (#154 -> fixed in #157), auth session bug (#146 -> fixed in #147), and safely deferred P2/P3 bugs (#160, #161, #155, #156) to Sprint 4 to protect the release deadline.
- **Related PRs/Issues:** Release PR #133 (merged into main), PR #145, PR #158, #159 (Docs restoration), Tag: `sprint-3`, and complete submission evidence package.

### 2. Ece Koçak (Lead Architect)
- **Sprint 3 Tasks:** Architecture updates for ERD and state machine diagrams (#99), alignment with contract v0.6.1 (#105) and v0.7.0 (#143). Reviewed 14 PRs including architecture, frontend, and backend implementations.
- **Related PRs/Issues:** PR #143, PR #99, PR #105. Conducted architecture-side QA follow-up which led to the restoration of missing backend QA artifacts (#145).
- **PR Reviews:** #61, #87, #89, #90, #92, #93, #94, #97, #98, #101, #144, #151, #152, #162.

### 3. Berrin Şule Güneş (Product Owner)
- **Sprint 3 Tasks:** Authored the Product Owner MVP Validation Report, validating core workflows including budget thresholds, authentication, data isolation, restart behavior, and subscription management.
- **Related PRs/Issues:** MVP Validation Report (`docs/sprint-3/MVP-Validation-Report.md`, Commit: `bc98ec8`).

### 4. Furkan Uğurlu (Implementation)
- **Sprint 3 Tasks:** Full-stack MVP integration (#57 -> PR #61). Implemented persistent DB & migrations (#64, #65), email/browser reminders (#69), local accounts (#91), forgot password (#138 -> PR #139), and UI refresh (#108 -> PR #109). 
- **Additional Implementations:** Bottom sheet/context menus (#120), Settings/shortcuts (#122), Installable PWA/PDF (#124), Cancelled sub final payment (#116), Glass interactions (#118), Excel export (#130), Currency note (#134), E2E smoke CI (#126).
- **Bug Fixes:** #53, #54, #55 (Sprint 2 carryover), #102, #113, #140, #141, and QA bugs (#95, #104, #110, #111, #132, #137, #103).
- **Reviews:** PR #133 and PR #143.
- **Related:** #139, #147, #150, #157, #144, #158, #159, #152.

### 5. Pelin Yüksel (QA)
- **Sprint 3 Tasks:** Frontend unit, component, and integration testing using Vitest and React Testing Library. Verified EN/TR localization, currency handling, responsive design, accessibility, and cross-device testing. 
- **QA Artifacts:** Prepared comprehensive QA evidence packages, screenshots, and updated `TEST_REPORT.md` / `FRONTEND_RTM.md`.
- **Verification:** Independently verified the critical P1 notification fix (#157) and identified remaining edge-case bugs (#154, #155, #156, #160, #161). Final results: 252/252 frontend tests, 57/57 E2E, 97.50% line coverage.

### 6. Baran Nayman (Backend / DB QA)
- **Sprint 4 Tasks:** Produced the formal Automated Integration Test Report (`docs/final/integration-test-report.md`, PR #180) on release candidate `98093f347c820b0c231f297715200a120cc7fc19` (348/348 backend tests, coverage 98.14/95.20/96.93/99.75, performance p95 30.3/31.6 ms). Updated the backend test report (`docs/sprint-3/backend-test-report.md`, PR #196) with final Sprint 4 counts, Docker persistence evidence, and CI links. Added password-reset backend QA tests earlier in Sprint 4 follow-up (#162).
- **Verification:** Independently reviewed by Ece Koçak and Berrin Şule Güneş; CI checks green.
- **!!!Process / Metadata Note (Sprint 4):** Several commits/PR descriptions authored by Baran Nayman retained unedited AI-assistant co-author metadata/trailers and generation notes (Claude Code/Codex), despite prior team instructions to clean them. This introduced an AI tool entry in GitHub contributor metadata. Git history was not rewritten in order to preserve verified SHAs and QA evidence; all technical work was independently verified and has no functional or security impact.

### 7. Mona Hamdane (DevOps)
- **Sprint 3 Tasks:** GitHub Actions CI pipeline setup, Docker configuration, and initial Render deployment environment configuration. Authored `deployment.md` documenting the Render Free tier persistence limitation and deployment freeze strategy (#153).
- **Note:** Final live production verification, deployment commit hash validation, and live URL extraction were completed by the Scrum Master (Meriç) to ensure the submission deadline was met.
- **Related PRs/Issues:** PR #153, CI workflows (`.github/workflows/`).


