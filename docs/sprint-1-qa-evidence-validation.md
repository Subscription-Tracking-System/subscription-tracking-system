# Sprint 1 Closure – QA Evidence Validation

Review date: 2 November 2026. This is a documentation and evidence review, not final release approval.

## 1. Purpose and Sprint 1 Scope

This document consolidates Sprint 1 QA evidence for the Subscription Tracking System: documentation, the OpenAPI contract, automated contract checks, test planning, and CI references. It distinguishes source artifacts, previously recorded results, and evidence that remains unverified.

Sprint 1 contains no implemented frontend, backend, or deployed API. No actual UI or API runtime tests have been performed. The authentication and exchange-rate stubs are documented boundaries, not implemented services. Planned behavior and schema-valid examples do not prove working CRUD, authentication, persistence, duplicate detection, localization, or currency calculations.

No tests were rerun and no CI runs were triggered for this closure review. Remote PR state and CI conclusions were not independently verified.

## 2. Evidence Inventory

| Evidence | Source | Review Status and Limit |
|---|---|---|
| Sprint foundation and first-release scope | [README](../README.md) | Reviewed; explicitly excludes an implemented application. Validation instructions end after environment creation and an unclosed code block. |
| API contract | [OpenAPI](../api/openapi.yaml) | Reviewed; OpenAPI 3.1.0, contract version 0.4.0; describes six operations. |
| Contract acceptance checks | [Test suite](../tests/test_contract.py) | Reviewed; 28 test methods, with additional inputs exercised through subtests; not 28 runtime API tests. |
| Contract validator | [Validation script](../scripts/validate_contract.py) | Reviewed; validates structure, references, schemas, documented examples, and selected consistency rules. |
| QA coverage and API plans | [Coverage analysis](test-coverage-analysis.md) | Reviewed; separates contract validation from six unexecuted runtime scenarios. Some coverage-table wording understates existing listing/detail example checks and the DELETE 204 check. |
| US-04 planning | [UI layout plan](us-04-ui-layout-test-plan.md) | Reviewed; 10 scenarios, all Planned – Not Executed. |
| Integration rules and deterministic calculation data | [Integration handoff](sprint-1/integration-handoff.md), [fixture](../api/examples/monthly-summary.json) | Documented mock rates and expected totals; not proof of executed calculation code. |
| Scope alignment and review decisions | [Scope reconciliation](sprint-1/scope-reconciliation.md) | Reviewed; records proposed changes and pending team decisions. |
| Historical validation and publication records | [Furkan contribution](sprint-1/furkan-contribution.md) | Contains dated local results and historical commit/CI links; remote conclusions not reverified here. |
| CI configuration | [Contract CI](../.github/workflows/contract.yml) | Reviewed; configuration exists, but its presence does not prove a successful run. |
| Submission Document Sections 2.4 and 3 | QA owner-supplied references | Current revision unavailable for independent review; resolutions are attributed to the QA owner. |

## 3. Contract Validation Results

The contribution record reports the following local results on **30 October 2026**:

| Check | Previously Recorded Result | Verification in This Review |
|---|---|---|
| OpenAPI validation | Valid OpenAPI 3.1.0 | Source reviewed; not rerun |
| Operations | 6 | Operation set is asserted in the test suite |
| Component schemas | 12 | Historical result; no fresh validation output collected |
| Documented example checks | 29 | Historical result; no fresh validation output collected |
| Contract acceptance suite | 28 passing tests | 28 test methods present; historical pass result not rerun |

The recorded commands are:

```sh
python scripts/validate_contract.py --report artifacts/contract-validation.json
python -m unittest discover -s tests -v
```

The suite checks supported currencies/cycles/statuses, required fields, invalid prices and names, offset-aware dates, PATCH constraints, dashboard schema constraints, and prohibited client-supplied fields. Negative mutations check duplicate YAML keys, unresolved references, invalid examples, problem/HTTP status consistency, and the absence of a response body for HTTP 204.

Listing and detail response examples are covered by general example validation. DELETE has a specific contract-level 204 body check. Neither establishes actual endpoint behavior. A valid dashboard example also does not prove that a backend computes its total correctly.

The local `artifacts/contract-validation.json` file is absent at review time. CI is configured to generate it, but has no artifact-upload step. Historical results therefore remain documented records rather than a newly reproduced result or an attached downloadable report in this review.

## 4. US-04 QA Test Planning

**All 10 scenarios are Planned – Not Executed.** Frontend implementation is awaited. No observed Pass/Fail results, screenshots, or verified browser behavior are claimed.

| ID | Planned Coverage | Status |
|---|---|---|
| UI-01 | Long Turkish text in cards | Planned – Not Executed |
| UI-02 | Long English text in cards | Planned – Not Executed |
| UI-03 | Long Turkish button labels | Planned – Not Executed |
| UI-04 | Long English button labels | Planned – Not Executed |
| UI-05 | Desktop layout at 1366 × 768 | Planned – Not Executed |
| UI-06 | Tablet layout at 768 × 1024 | Planned – Not Executed |
| UI-07 | Mobile layout at 390 × 844 and narrow-layout reflow at 200% desktop browser zoom; record resulting CSS viewport/browser | Planned – Not Executed |
| UI-08 | TR/EN layout consistency | Planned – Not Executed |
| UI-09 | Turkish İ/ı, Ş/ş, Ğ/ğ and locale-aware CSS uppercase without corruption or overflow | Planned – Not Executed |
| UI-10 | Long unbroken strings in cards/buttons and appropriate overflow-wrap behavior | Planned – Not Executed |

The detailed plan supplies expected outcomes and future evidence collection. Proposed viewport sizes are test choices, not independently established product requirements. UI-07 distinguishes browser zoom from mobile pinch zoom.

## 5. Planned API Runtime Test Scenarios

**All six scenarios are Planned – Not Executed.** They are separate from the 28 existing contract tests. Future execution needs a running backend, a documented authentication stub, isolated test data, and agreed mock rates. Use valid Bearer authentication except for API-05; use otherwise valid inputs so each negative scenario isolates its intended failure.

| ID | Planned Request and Condition | Expected Result | Status |
|---|---|---|---|
| API-01 | POST /subscriptions with valid fields, a unique name, and an accepted offset-aware renewal date | 201; Subscription with id and ACTIVE status, matching inputs, and Location header; no error code | Planned – Not Executed |
| API-02 | POST /subscriptions with price -0.01 and otherwise valid fields | 400; problem code INVALID_INPUT | Planned – Not Executed |
| API-03 | GET /subscriptions/{id} using a valid-form ID absent from test data | 404; problem code SUBSCRIPTION_NOT_FOUND | Planned – Not Executed |
| API-04 | POST /subscriptions with exactly the same name as an existing subscription owned by the same user | 409; problem code DUPLICATE_SUBSCRIPTION | Planned – Not Executed |
| API-05 | GET /subscriptions without Authorization | 401; problem code UNAUTHORIZED and a Bearer challenge | Planned – Not Executed |
| API-06 | GET /dashboard/summary?baseCurrency=TRY for only two ACTIVE records: USD 15.99 MONTHLY and TRY 1200 YEARLY; USD/TRY = 35 | 200; totalMonthlyExpense 659.65, baseCurrency TRY, activeSubscriptionsCount 2; no error code | Planned – Not Executed |

API-06's expected arithmetic is `(15.99 × 35) + (1200 / 12) = 659.65 TRY`. PAUSED and CANCELLED records do not contribute. This is an expected-value calculation, not an observed runtime result.

For API-02 through API-05, expect `application/problem+json` and a body status matching the HTTP status. The expected codes match current OpenAPI response examples and the integration handoff. Unsupported currency uses INVALID_CURRENCY, which is distinct from API-02's negative-price INVALID_INPUT. The generic Problem.code schema permits nonempty strings; it does not enforce these exact values by enum. Exact code agreement with the current Submission Document remains unverified because that revision is unavailable.

## 6. Resolved Decisions and Open Items

| Decision | Status | Evidence and Qualification |
|---|---|---|
| Exchange Rates | **Resolved in the submission document** — Section 2.4 | Recorded from the QA owner's reference, not independently verified against the current submission revision. Handoff/fixture rates are TRY = 1, USD = 35, EUR = 40 TRY per unit. OpenAPI describes fixed rates and USD/TRY = 35 but omits a complete table; available values do not conflict. |
| Duplicate Name | **Resolved in the submission document** — Section 3 | Recorded from the QA owner's reference. OpenAPI specifies per-user uniqueness, HTTP 409, and DUPLICATE_SUBSCRIPTION, but not case/whitespace normalization. Exact submission rules and agreement remain unverified. |
| Renewal Date | **Open — clarification required** | Offset-aware date-time format is defined; acceptance of past renewal dates is not. Coordinate the policy with the Product Owner and architect. |
| HTTP 500 | **Open — clarification required** | No server-error response/code is defined; Problem.status currently allows only 400, 401, 404, 409. Any update requires contract-owner coordination. |

The previously reviewed Team 5 PDF did not contain Section 2.4; it cannot independently substantiate the newer section reference. Documentation resolution does not prove implementation. No changes to the API contract or other decision records are made by this closure document.

The scope-reconciliation record also leaves team approval, story-ID alignment, the repository/report license difference, authentication-stub issuance details, and remote branch rules pending. Its older pending entries for rates/name rules must be distinguished from the QA owner's later submission-resolution references. Final agreement and approval records are not independently confirmed here.

## 7. Pull Request, Commit and CI Evidence

| Evidence | Reference | Verification Status |
|---|---|---|
| QA refinement commit | [1ad0df6](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/1ad0df6) — docs: refine Sprint 1 QA scenarios and resolved decisions | Commit created and push to feature/test-coverage-analysis completed in the preceding QA work; not a test/CI success claim. |
| QA Pull Request | [PR #16](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/16) | Reference supplied by the QA owner. Current base/head, inclusion of 1ad0df6, review, merge state, and CI results are not independently verified. |
| QA PR checks | [PR #16 checks](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/16/checks) | **Unverified — no successful CI conclusion claimed.** Record run URL, tested SHA, event, date, and job conclusion after verification. |
| Historical implementation/validation commit | [e9aa412](https://github.com/Subscription-Tracking-System/subscription-tracking-system/commit/e9aa4124d9fa785e28eb6c017846109f3df2f68f) | Referenced by the contribution record; distinct from the later QA commit. |
| Historical push CI | [Run 41124168569](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/41124168569) | Contribution record reports success for e9aa412; not independently reverified and not evidence for 1ad0df6. |
| Historical PR CI | [Run 41124370566](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/41124370566) | Contribution record reports success for e9aa412; not independently reverified and not evidence for PR #16. |

Contract CI is configured for pull requests, pushes to main/develop/feature branches, and manual dispatch. Its job installs pinned validation dependencies under Python 3.12, validates the contract, then runs unittest. A configured trigger, a push, or an existing PR does not prove the job ran or passed. Green checks would not replace peer review or approval to merge.

## 8. Sprint Closure QA Checklist

Checked items mean the artifact or documented distinction was confirmed, not that application functionality passed.

- [x] Sprint scope separates project foundation from an implemented product.
- [x] OpenAPI, validator, and 28 contract test methods are present and reviewed.
- [x] Historical contract results are attributed to the dated contribution record.
- [x] US-04 includes 10 scenarios, all Planned – Not Executed.
- [x] Six runtime API scenarios are documented separately and not executed.
- [x] Exchange Rate and Duplicate Name are recorded as submission-resolved with verification limitations.
- [x] Renewal Date and HTTP 500 remain open.
- [x] QA commit 1ad0df6 and owner-supplied PR #16 are referenced.
- [ ] Verify the current Submission Document revision, Sections 2.4/3, and exact error-code agreement.
- [ ] Verify PR #16 base/head and inclusion of the QA commit; record peer-review status.
- [ ] Verify CI for the relevant QA commit/PR and attach the run URL, tested SHA, and conclusion.
- [ ] Provide reproducible current contract-run evidence and an accessible report/log; no fresh run is attached here.
- [ ] Confirm owners and follow-up for open decisions and outstanding scope-reconciliation approvals.
- [ ] Confirm the assessed Sprint 1 release/tag includes the intended QA artifacts.
- [ ] Obtain the team's final closure/release approval after evidence review.

UI/runtime execution is intentionally deferred until implementation exists; it is not an unfulfilled claim of completed Sprint 1 testing. Later execution must produce real results and screenshots/request-response evidence rather than relabeling plans as passes.

## 9. Conclusion

Sprint 1 provides reviewable API-contract validation infrastructure, historical validation records, and QA plans for 10 UI and six runtime API scenarios. This review does not certify a working application or successful current CI. Frontend/backend are absent, and actual UI/API runtime testing has not occurred.

The QA closure evidence package is prepared for team review with explicit limitations. Independent submission-document checks, PR/CI verification, open-item follow-up, and release inclusion remain outstanding; final Sprint closure approval is not asserted.
