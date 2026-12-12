# [#128] Independent Chrome smoke and transition retest

Draft for the existing [issue #128](https://github.com/Subscription-Tracking-System/subscription-tracking-system/issues/128).

## Results

- The failed CI check on `develop` at `8e6a50d` was the final check for unexpected console or page errors. The GitHub issue records the viewport-size abort. [Develop CI step](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47918723829/job/146975612219#step:9:1)
- The unmodified smoke script passed 57/57 locally on both `8e6a50d` and PR #129 at `2ad28f1`, using production builds, fresh SQLite databases and installed Chrome 158.0.8127.108 on Windows. [Develop log](8e6a50d/smoke.log) · [PR log](2ad28f1/smoke.log)
- The targeted resize check started Dashboard → Subscriptions with keyboard navigation, resized the viewport immediately, and listened for Chrome page errors. The expected result is no unexpected error. Develop emitted `Transition was skipped. skipTransition() called` once in 24 attempts. The candidate emitted no such error in 24 attempts. These counts cover EN/TR and desktop/mobile viewport contexts. [Develop trace](8e6a50d/targeted-results.json) · [PR trace](2ad28f1/targeted-results.json)
- PR #129 handles rejections from `ready` and `updateCallbackDone` alongside the existing `finished` handling. The PR smoke job passed. The post-merge smoke result on `develop` is still pending. [PR diff](https://github.com/Subscription-Tracking-System/subscription-tracking-system/pull/129/files) · [PR CI step](https://github.com/Subscription-Tracking-System/subscription-tracking-system/actions/runs/47933777540/job/147028859037#step:9:1)
