# White Light — partial candidate / review gates

Base: published source 53d3b5c294c32e7c28f0179314117f1a1c69303b, About Draft #12. Production Pages: 1031b68fd241c3caac05b607cbf81783295d81d7. Stack the White Light draft on the About branch; do not merge or deploy.

## Implemented for review

- Homepage-only editorial About anchor, using the existing Friends endpoint motif. Real anchor and no-script route retained; 44px minimum height; mobile reversed ink; existing navigation effects.
- Home-only passive wheel and touch intent listener, bottom-at-start requirement, quiet-gap burst tracking, delta-mode separation, reversal/zoom/control/nested-scroll exclusions, settling before native anchor navigation, visibility and history guards. Thresholds are deliberately provisional, not physical-device calibrated.
- Offline three-grade generator using existing sharp and immutable light v9 originals. Adjusts low-frequency neutral highlights, preserves high-frequency residual before encoding, limits channel headroom, records sizes and hashes. Dark assets unchanged. No preview grade selected or enabled in the default build.

## Local preview procedure (not yet executed)

Read AGENTS.md and README.md; inspect `/Users/lee/myblog`, preserve all author changes and ignored media. Use a separate worktree or otherwise preserve the local checkout. Do not deploy.

```sh
node tools/grade-white-light.cjs /tmp/btc-white-light
STUDIO_WHITE_LIGHT=gentle STUDIO_WHITE_LIGHT_DIR=/tmp/btc-white-light npm run build
STUDIO_WHITE_LIGHT=pure STUDIO_WHITE_LIGHT_DIR=/tmp/btc-white-light npm run build
STUDIO_WHITE_LIGHT=gallery STUDIO_WHITE_LIGHT_DIR=/tmp/btc-white-light npm run build
```

Capture each build separately along with unmodified v9 at identical viewport, language, theme and ambient animation time. Inspect actual decoded output and texture crops, compare neutral background and halo chroma, clipping, grain and byte size; recalibrate the generator if necessary. Promote only the chosen pair as new versioned assets after review; retain published hashes and originals. A default build currently uses v9.

## Remaining gates (not passed)

- Actual image grading, visual comparisons, selected committed WebP pair, physical trackpad/mouse/touch tests and recording, Safari/WebKit, Chromium full-site regression, responsive/localization/keyboard/no-JS/reduced-motion, performance measurements, npm build/content/loading/security, local ignored-media verification.
- Review wheel quiet interval and thresholds on physical hardware, including repeated bursts at the bottom, momentum and history restoration. No claim of hardware-calibrated gesture behavior.
- Verify production hash compatibility and all unchanged dark resources before any future deployment.

The connector session could read/write remote source, but its isolated execution environment could not resolve github.com for git clone and had no access to the author's Mac project directory. This is a partial implementation, not a release candidate.

## Deterministic source-level checks

25 mocked event-state cases passed against the updated JavaScript in an isolated V8 runtime. Re-run with `node --test tools/white-light-intent.test.cjs`. These tests are not browser, hardware, or full-site validation.

## Published home copy reconciliation

The production repository at `1031b68f` contains a home introduction different from the template at the published About source. Production says “UESTC microelectronic & engineering” and “这里记录我的技术博文、摄影作品和一些项目笔记”. Carry those exact two lines back into the template to avoid silently reverting the public homepage during a full build. The second line now has an English dictionary entry; the production core lacked that entry. The author's original spelling on the first line is intentionally preserved. Confirm against the local author's working copy before release; full output comparison remains required.
