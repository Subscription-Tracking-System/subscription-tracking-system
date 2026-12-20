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

### 6. Baran Nayman (QA)
- **Sprint 3 Tasks:** Backend test suite and performance test (NFR-PRF-01) ensuring p95 < 500ms with 1,000 subscriptions (`performance.test.ts`, PR #97). Authored the backend test report (`backend-test-report.md`) documenting 99.86% coverage, contract tests, and restore drills.
- **Related PRs/Issues:** PR #162 (Password-reset backend QA tests), PR #152 (Restored missing QA artifacts).

### 7. Mona Hamdane (DevOps)
- **Sprint 3 Tasks:** GitHub Actions CI pipeline setup, Docker configuration, and initial Render deployment environment configuration. Authored `deployment.md` documenting the Render Free tier persistence limitation and deployment freeze strategy (#153).
- **Note:** Final live production verification, deployment commit hash validation, and live URL extraction were completed by the Scrum Master (Meriç) to ensure the submission deadline was met.
- **Related PRs/Issues:** PR #153, CI workflows (`.github/workflows/`).
