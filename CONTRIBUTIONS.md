Team 5 
---

Sprint 1 Individual Contributions Report

---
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

---

## Sprint 3 – MVP, CI/CD & QA Contributions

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

### 6. Baran Nayman (QA)
- **Sprint 3 Tasks:** Backend test suite and performance test (NFR-PRF-01) ensuring p95 < 500ms with 1,000 subscriptions (`performance.test.ts`, PR #97). Authored the backend test report (`backend-test-report.md`) documenting 99.86% coverage, contract tests, and restore drills.
- **Related PRs/Issues:** PR #162 (Password-reset backend QA tests), PR #152 (Restored missing QA artifacts).

### 7. Mona Hamdane (DevOps)
- **Sprint 3 Tasks:** GitHub Actions CI pipeline setup, Docker configuration, and initial Render deployment environment configuration. Authored `deployment.md` documenting the Render Free tier persistence limitation and deployment freeze strategy (#153).
- **Note:** Final live production verification, deployment commit hash validation, and live URL extraction were completed by the Scrum Master (Meriç) to ensure the submission deadline was met.
- **Related PRs/Issues:** PR #153, CI workflows (`.github/workflows/`).

---

## Sprint 4 – Final Submission (MVP, Docker, SonarQube & QA Evidence)

### 1. Meriç Nehir Akdeniz (Scrum Master & Release Owner)
- **Release & Process Management:** Managed Sprint 4 project board, issue tracking (#165, #170), PR review/merge sequencing (#173–#201), conflict resolution in `CONTRIBUTIONS.md` (#184), and enforcement of the 21 December code freeze.
- **Release-Owner Decisions:** Recorded formal limitation decisions for #184 (152 axe Category C unverified; Narrator PARTIAL / NOT VERIFIED; local Redmi 13C USB evidence supplemental only / staging Android NOT VERIFIED; staging password-reset PASS per Mona; production live reset limitation; #188 deferred post-release P3).
- **Submission Packaging:** Reconciled `SUBMISSION_INFO.txt`, release notes, final release tag `v1.0.0` (main target SHA `55500332c67d94c6d6825eabedbc6d36e24e7edb`), `CONTRIBUTIONS.md`, final ZIP, GitHub Release assets, and Microsoft Teams submission.
- **Integrity & Disclosure:** Enforced repository-history integrity (no rebase/force-push so verified RC/staging/main SHAs and QA reports remained valid) and factually disclosed the AI-assistant commit-metadata issue attributable to a team member’s unedited commits without impacting delivered functionality.

### 2. Ece Koçak (Lead Architect)
- **Architecture Documentation:** Updated `docs/architecture/architecture.md` for Sprint 4 (PR #197, merged), including confirmed Q4/Q5 PO decisions, #160 cross-tab IndexedDB/Web Lock model, #193/#194 header reflow, sqlite3/npm audit notes, and Sprint 4 changes list.
- **Traceability:** Created the traceability table (`docs/architecture/traceability.md`, PR #198, merged) mapping SRS → OpenAPI operations → architecture sections → tests; linked in #168.
- **Consistency & Reviews:** Verified architecture diagrams against `develop` code; reviewed PRs #172, #180, #190, #191, #192, #196, #144, #151, #152, #162 and SonarCloud findings (#165).
- **Jury Defense Preparation:** Authored 16-question architectural defense Q&A updated to the final state (prepared for the jury defense / retained locally and linked in the defense pack).
- **Earlier QA Follow-up:** Identified missing backend QA artifacts on develop (#145), leading to restoration PRs (#152/#162).

### 3. Berrin Şule Güneş (Product Owner)
- **PO Documentation:** Authored/updated the PO release checklist (#190) and Sprint 4 MVP validation addendum + jury demo script (#191) on `main`.
- **QA & Accessibility Disposition:** Reviewed the final QA report (#184), evaluated accessibility limitations (152 axe Category C unverified, Narrator PARTIAL / NOT VERIFIED, physical Android NOT VERIFIED / local Redmi supplemental only, staging password-reset PASS, #188 deferred post-release P3), and confirmed #193 keyboard focus-order acceptance.
- **SonarCloud & Audit Governance:** Verified `.github/workflows/sonarcloud.yml` and `sonar-project.properties` on `main`, flagged missing `docs/final/sonarqube-report.md` on `main`, requested final Sonar metrics/dispositions on #165, and audited final submission artifacts (#165/#170) for tag wording, release-notes path consistency, `docs/final/evidence/167/` inclusion, and release-asset/Teams evidence.
- **Formal Sign-off:** Recorded PO scope sign-off on final release PR #200 with accepted limitations and tracked remaining evidence gates.

### 4. Furkan Uğurlu (Implementation & Integration)
- **Sprint 4 Defect Fixes:**
  - #155 late notification error → PR #173
  - #156 dismissed permission prompt → PR #174
  - #160 duplicate reminder across tabs → PR #175 (Web Locks) + PR #195 (IndexedDB shared marks for account switch)
  - #161 mobile success-message contrast → PR #176
  - #182 Quick Start Saved contrast → PR #185
  - #183 invalid ARIA dialog role → PR #186
  - #193 320 px / 400% zoom header reflow + screen-reader forecast table wrapper → PR #194
- **CI, Security & Tooling:** Implemented Compose clean-clone smoke CI (PR #177), test/build dependency updates clearing Dependabot alerts and adopting Vitest 5 / Vite 8 with 0 npm audit vulnerabilities (PR #178), SonarCloud integration support (#181), and E2E budget-dialog wait stabilization (PR #189).
- **Earlier Sprint 4 / Prep Work:** Auth session fix (#146 → PR #147), migration v4 documentation (#144), restoration of main-only Sprint 1/2 docs before release promotions (PR #158, #159), and review of PRs #133, #143, #192, #197, #198.
- **Closures:** Confirmed #193 logical focus order and #163 closure. Implemented #188/#187 singular Quick Start wording (approved, deferred post-release P3 to preserve verified RC SHA).

### 5. Pelin Yüksel (Frontend QA & Test Automation)
- **E2E & Regression Evidence:** Authored Sprint 4 Automated E2E Test Report and frontend regression evidence (PR #184, merged): 286/286 Vitest, 59/59 E2E smoke, 8/8 EN/TR functional checks, 92.63% V8 line coverage (88.83% statements, 85.85% branches, 89.31% functions), 16/16 empty and populated reflow views, 10/10 account-switch checks, 5/5 same-account controls, 3/3 instrumented switches.
- **Independent QA:** Independently approved fixes #173–#176, #185, #186, #188, #194, #195; reported #182, #183, #193; verified #154, #155, #156, #160, #161 closures.
- **Accessibility & Evidence Packaging:** Mapped 152 axe incomplete observations (Category C unverified), recorded 182 contrast samples meeting 4.5:1 (min 4.6385:1), documented Narrator PARTIAL / NOT VERIFIED and local Redmi 13C USB supplemental evidence; packaged `docs/final/evidence/167/`.
- **Closures:** Finalized #163 and #167; coordinated staging vs local evidence and recorded accepted freeze limitations.

### 6. Baran Nayman (Backend / DB QA)
- **Release-Candidate Verification:** Ran final RC suite on develop at `98093f347c820b0c231f297715200a120cc7fc19` (19 Dec, Vitest 5.1.2): `npm ci` 0 vulnerabilities; `npm test` 26/26 file runs, 348/348 tests on memory + SQLite; coverage 98.14% statements / 95.20% branches / 96.93% functions / 99.75% lines; `npm run build` exit 0; NFR-PRF-01 p95 30.3 ms (memory) and 31.6 ms (SQLite) against 500 ms limit.
- **Formal Reports:**
  - PR #180: Automated Integration Test Report (`docs/final/integration-test-report.md`) separating historical `main` (`07731e7`), `develop` (`07e5d12`), and RC (`98093f3`); includes test environment, per-folder coverage, contract tests, error cases, regression table, performance, Docker persistence, known limits, evidence and acceptance checklist.
  - PR #196: Updated `docs/sprint-3/backend-test-report.md` section 11 with final Sprint 4 counts, coverage, performance, regression status and CI evidence; clarified that 11 new tests were added on 13 December (Sprint 3).
- **Docker & CI Evidence:** Provided RC Docker persistence proof via Compose smoke run 38 (app container restart, `docker compose down/up` volume retained) and App CI run 224 Docker job; recorded CI links/artifacts (App CI #224 backend 197 KB / frontend 290 KB, Contract CI #432, E2E smoke #144).
- **Regression & Merge Compatibility:** Confirmed #155, #156, #160, #161 and #193 fixes on RC (frontend-only, no `src/backend` delta since `07e5d12`); verified combined merge compatibility of #188, #194, #195 (348/348, build OK). Earlier Sprint 4 follow-ups: PR #162 password-reset QA tests and PR #152 restored performance test/report.
- **Process / Metadata Disclosure:** Some Sprint 4 commits/PR descriptions authored by Baran retained unedited AI-assistant co-author trailers/generation notes (Claude Code/Codex) despite prior team warnings, causing an AI tool entry in GitHub contributor metadata. All his technical work above was independently reviewed and verified by Ece Koçak, Berrin Şule Güneş, Pelin Yüksel and the release owner. Git history was intentionally not rewritten to preserve verified SHAs and QA evidence; this metadata/process issue has no functional, security or data-integrity impact.

### 7. Mona Hamdane (DevOps & CI/CD)
- **SonarCloud Integration:** Implemented SonarCloud static analysis via PR #181 (`sonar-project.properties`, `.github/workflows/sonarcloud.yml`, LCOV path normalization, secretless OIDC authentication).
- **Deployment & Jury Documentation:** Authored Sprint 4 deployment report and jury quick-start guide (PR #192: `RUN.md`, `docs/final/deployment.md`), documenting single-command Docker (`docker compose up --build`), Mailpit fallback, Brevo SMTP limitations, JWT secret behavior and Render Free ephemeral storage limitation.
- **Staging Deployment & Verification:** Provisioned isolated staging deployment (`https://sts-sprint4-staging.onrender.com`, SHA `8c75825818afccaabfd2094bbb6c0728ca6c6c02`, deployment ID `dep-dcjvi5ifngtc73f7r8og`) while keeping production untouched and auto-deploy OFF; completed local Docker verification (13/13 checks including SQLite persistence across restart/recreation, Mailpit password recovery, DB integrity ok); completed staging password-reset verification PASS via real Brevo email on 20 Dec 2026 (email received, reset link valid, new-password login succeeded, old password rejected).
- **Final Main Static Analysis:** Ran final SonarCloud analysis on `main` (`55500332c67d94c6d6825eabedbc6d36e24e7edb`) and authored `docs/final/sonarqube-report.md` (#165): Quality Gate FAILED (non-blocking disposition), Overall coverage 85.8%, New Code coverage 40.28% (required 80%), Bugs 6, Vulnerabilities 6, Code smells 21, Security C, Reliability D, Maintainability A, Technical debt 207 min (3h27m, ratio 0.1%), Overall duplication 7.9% / New Code 0.0%, Security hotspots 0, New issues 0; documented reconciliation with earlier PR #200 result and post-release remediation priorities.
- **Earlier Work:** PR #153 Render Free persistence documentation and CI workflow maintenance.
