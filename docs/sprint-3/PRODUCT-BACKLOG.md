# Sprint 3 Product Backlog
## Subscription Tracking System – Team 5

**Document version:** 1.0  
**Updated:** 13 December 2026  
**Source of truth:** GitHub issues and Sprint 3 SRS v0.7  
**Status:** Working backlog – for team review

This document consolidates the eight Sprint 3 feature areas (US-07–US-14), persistent database work, and validation follow-ups. GitHub issue state is recorded as observed on 13 December 2026. A closed feature issue does not automatically mean that every related MVP follow-up or validation task is complete.

## 1. Sprint 3 feature backlog

| SRS ID | Backlog item | Main tracking issue(s) | Implementation / feature issue | State observed |
|---|---|---|---|---|
| US-07 | Subscription categories and category-based dashboard chart | #66 | #70 (closed) | Feature issue closed; MVP tracking issue open |
| US-08 | Free-trial tracking, trial end information, first paid charge display, avoided-charge wording | #67, #149 | #71 (closed); PR #150 open | Follow-up fix PR open; independent revalidation pending |
| US-09 | Payment calendar, 1/3/7-day email and browser reminders, immediate test notification | #68, #69, #149 | #72 (closed); PR #150 open | Reminder MVP tracking and fix review remain open |
| US-10 | Twelve-month subscription expense forecast | #75 | #73 (closed) | Feature issue closed; MVP tracking issue open |
| US-11 | Monthly budget, 80% WARNING and EXCEEDED state | #79 | #74 (closed) | Implementation issue closed; MVP tracking issue closed |
| US-12 | Non-destructive subscription cancellation scenario simulator | #81 | #76 (closed) | Feature issue closed; MVP tracking issue open |
| US-13 | Rule-based Smart Savings Assistant | #82 | #77 (closed) | Feature issue closed; MVP tracking issue open |
| US-14 | Predefined subscription catalog and one-click form population | #80 | #78 (closed) | Feature issue closed; MVP tracking issue open |

## 2. Database and authentication backlog

| ID | Backlog item | Tracking issue(s) | State observed |
|---|---|---|---|
| S3-DB-01 | Persistent SQLite storage, migrations, and durable data across application restarts | #64 (closed), #65 (open), #89 (closed) | Database design and implementation PR are closed; persistence verification / tracking issue remains open |
| S3-DB-02 | User-scoped subscription data and isolation between accounts | #91, #92 | Implementation PR #92 closed; feature issue #91 remains open |
| S3-AUTH-01 | Registration, sign-in, and authentication-required access to user data | #91, #92 | Implementation PR #92 closed; broader acceptance checks remain open |

## 3. Validation and quality follow-ups

| Priority | Follow-up | Tracking issue(s) | Current status / next action |
|---|---|---|---|
| High | Review and merge Android browser-notification and trial first-charge display fixes | #149, PR #150 | PR #150 is open; obtain review, merge, then re-test Android Chrome and trial display |
| High | Verify scheduled email reminder delivery for 1, 3, and 7 days | #69 | Not verified in the MVP validation; confirm hosting/scheduler capability and test delivery |
| High | Verify database persistence after an application/server restart | #65 | Not independently verified; ensure durable storage is configured, then restart and verify records |
| High | Restore missing Sprint 3 QA evidence to develop before release | #145 | Open; ensure performance test and test report reach develop and rerun the required checks |
| Medium | Verify free-trial cancellation and avoided future charge message | #102 (closed), #113 (open) | Original wording defect was addressed, but cancellation from the edit form requires retest |
| Medium | Expand forecast checks across renewal dates and billing cycles | #75 | Confirm behavior for dates inside and outside the twelve-month window |
| Medium | Complete backend/database automated QA and coverage evidence | #85 | Open; publish current test and coverage results |
| Release | Final Sprint 3 release, contribution evidence, ZIP and Teams submission | #88, #133 | Release and submission checklist remains open; follow issue dependencies |

## 4. Acceptance and validation rules

1. Functional acceptance is based on the acceptance criteria in `docs/sprint-3/SRS.md`, not merely on an issue being closed.
2. The scenario simulator and savings assistant must not modify, pause, or cancel subscriptions automatically.
3. An uncharged free trial must be described as an **avoided future charge**, not as money already saved.
4. The first paid charge date during a free trial must be shown as **First charge**, sourced from the forecast. After the trial, the normal **Renews** label is used.
5. Reminder schedules are for 1, 3, or 7 days before a payment or trial end. The immediate test-notification action is diagnostic and does not replace scheduled delivery.
6. Database persistence after restart remains an acceptance requirement. A hosting plan with ephemeral storage is a deployment limitation, not evidence that the requirement has been met.
7. The twelve-month forecast covers the defined next-twelve-month window. A zero total can be expected when no subscription payment falls inside that window; test multiple billing dates before reporting a defect.
8. PR #150 must remain marked as pending until reviewed and merged; its reported fixes must then be independently retested.

## 5. Current validation snapshot

The Product Owner's `MVP-Validation-Report.md` (13 December 2026) records successful observations for category charting, budget thresholds, scenario simulation, savings suggestions, predefined service selection, a payment-calendar entry, test email receipt, and tested user-data separation. It also records incomplete checks for scheduled email reminders, server-restart persistence, the free-trial cancellation flow, and post-fix notification behavior.

The team clarified that the observed TRY 0.00 forecast was expected because the next Netflix renewal date was outside the displayed twelve-month period. PR #150 reports fixes for Android Chrome notifications and first-charge date display, but those fixes were still awaiting review at the time of this update.

## 6. Release readiness

Sprint 3 should not be described as fully validated until the team has:
- reviewed and merged PR #150 and recorded post-merge retest evidence;
- resolved or explicitly accepted the hosting limitations affecting durable storage and scheduled email reminders;
- restored and verified the missing QA artifacts described in #145;
- completed the remaining database, reminder, and free-trial validation checks; and
- confirmed the contribution and release evidence required by #88 / #133.

**Prepared by:** Product Owner – Team 5  
**Document status:** Working backlog – Pending Team Review
