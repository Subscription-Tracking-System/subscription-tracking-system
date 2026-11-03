# US-04 – Test Evidence and Delivery Table

> For scenario definitions, see [`us-04-ui-layout-test-plan.md`](./us-04-ui-layout-test-plan.md)

## 1. Sprint Closure Evidence List

- [ ] Screenshot for each scenario/screen combination (TR and EN separately)
- [ ] "Before/after" screenshots for any defects found
- [ ] Short screen recording (GIF/MP4) for the language switch scenario (UI-08)
- [ ] Test result table (Pass/Fail/Blocked) with execution date and tester name
- [ ] Test environment details: browser + version, device/emulator, operating system, application build/commit
- [ ] Bug issues opened and their links (GitHub Issues)
- [ ] Retest evidence after fixes
- [ ] Rationale for scenarios that were descoped or deferred
- [ ] Final version of the test plan document (in the repository)
- [ ] Short summary for sprint review (how many scenarios, how many passed, open risks)

Suggested screenshot file naming: `evidence/UI-01_V1_TR.png`

## 2. Delivery Table

Status values: `Not Run` / `Pass` / `Fail` / `Blocked` / `Retest`

| Test ID | Scenario | Screen | Language | Expected result | Actual result | Status | Evidence | Issue # | Owner | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UI-01 | Card title, long text | 360×640 | TR | No overflow/truncation | | Not Run | | | | |
| UI-01 | Card title, long text | 360×640 | EN | No overflow/truncation | | Not Run | | | | |
| UI-04 | Button label, long text | 390×844 | TR | Label stays inside button | | Not Run | | | | |
| UI-04 | Button label, long text | 390×844 | EN | Label stays inside button | | Not Run | | | | |
| UI-06 | Long word without spaces | 360×640 | TR/EN | No overflow, no horizontal scroll | | Not Run | | | | |
| UI-08 | Language switch | All | TR↔EN | Layout and focus preserved | | Not Run | | | | |
| … | | | | | | | | | | |

> Full matrix: UI-01…UI-15 × applicable screens × TR/EN. Rows will be expanded once the application is ready.

## 3. Sprint Summary (to be filled at closure)

| Metric | Value |
|---|---|
| Total scenarios | |
| Pass | |
| Fail | |
| Blocked | |
| Not Run | |
| Open bugs | |
| Open risks | |

## 4. GitHub Project Board / Issues Status Check

| Issue # | Title | Type (test/verification) | Assignee | Board status | Notes |
|---|---|---|---|---|---|
| | US-04 | | | | |
| | | | | | |

_This table will be filled in after reviewing the board and issues._
