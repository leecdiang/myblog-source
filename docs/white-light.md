# White Light

White Light follows the published About source `53d3b5c294c32e7c28f0179314117f1a1c69303b` and is reviewed in Draft PR #13. The reference Pages tree is `1031b68fd241c3caac05b607cbf81783295d81d7`.

## Atmosphere and local comparison

The default light wallpaper is Pure White v1. It lifts the neutral low-frequency field with separate landscape and portrait strengths. It keeps the original framing, localized halo color, and the original pixel-level residual before encoding. The two original v9 images and the two dark v2 images are the inputs and remain available at their existing paths. Existing CSS and JS hashes referenced by the published Pages tree remain available as well.

Build four complete static sites into separate output directories for visual comparison. Save or move each generated `public/` output before the next build. Use the same local media and source tree for all four builds.

```sh
node tools/grade-white-light.cjs /tmp/btc-white-light
STUDIO_WHITE_LIGHT=original npm run build
STUDIO_WHITE_LIGHT=gentle STUDIO_WHITE_LIGHT_DIR=/tmp/btc-white-light npm run build
STUDIO_WHITE_LIGHT=pure STUDIO_WHITE_LIGHT_DIR=/tmp/btc-white-light npm run build
STUDIO_WHITE_LIGHT=gallery STUDIO_WHITE_LIGHT_DIR=/tmp/btc-white-light npm run build
```

Without those environment variables the build selects the committed Pure White pair. Variant selection happens at build time. The site serves the same navigation and theme behavior on every port.

## Home navigation

The About link uses an editorial rule and endpoint and remains an ordinary anchor when JavaScript is off. Wheel intent requires a fresh downward burst beginning at the page bottom. Three ordinary pixel-wheel detents can qualify. A wheel burst that brought the reader to the bottom must end before another can qualify. Touch intent requires an upward swipe beginning at a settled bottom. A fresh upward wheel gesture, or a downward touch swipe, at the settled top of a gesture-opened About uses browser Back. The wheel burst that scrolls the reader back to the top only scrolls. Both directions wait for rebound to settle, and a regular About link leaves the top edge available for ordinary scrolling.

Run the deterministic event model with `node --test tools/white-light-intent.test.cjs`. For physical verification, browse to the bottom with one long trackpad stroke, wait for it to settle, then make a deliberate second downward stroke. Return in browser history and try a light stroke, an upward stroke, a sideways system gesture, and pinch zoom. On touch, try a second upward swipe from the bottom and let the rubber-band animation settle. Check that About opens at its introduction.

## Pure White zoom acceptance

Pure White v1 is the selected default. Chromium 148 checked 164 layout cases across both themes and both languages. The matrix covered effective viewport sizes for 80%–400% desktop zoom, narrow and landscape screens, and 200% navigation text. Each entry retained its full hit area. The arrow and label stayed within the link without intersecting each other or a neighboring entry.

Chromium also passed 69 interaction checks for hover, visible keyboard focus, and simulated pinch zoom up to 4×. The three destinations are About, Articles and Photography. The desktop percentages are effective layout viewports. Native Safari zoom remains a separate device check.

## Full-tree verification

The Pages tree also contains photography routes and stable media that are outside the tracked White Light source baseline. Build with the author's approved local photography and article media when comparing the whole site. Confirm the gallery's published album routes and image bytes before any future release. This branch is for draft review.

## Semantic controls — source refinement candidate

The author selected representational line icons (person, document, camera), superseding the editorial rule/dot on the home About anchor. All three home links keep their paths and ordinary anchor behavior, no trailing arrows or static underlines, a stable text label and a minimum 44 px target. The About class remains the edge-navigation hook. A shared server-rendered glyph macro distinguishes curated off-site references from internal navigation. Paper, artifact, project, museum attribution and footer GitHub links use the same external-arrow shape; archive-category navigation and mailto links no longer carry misleading external arrows. The museum's artwork callouts, Friends rule, source article prose, search surfaces and scientific data are preserved.

Utility controls use transparent resting surfaces and line feedback. The reading-width pressed state is indicated via an underline, research pause/play and gallery-close glyphs retain visible labels, and the copy button retains its existing copy/status logic with line-icon masks. The default Pure White grade, ambient assets, gesture state machine and renderer remain unchanged. This source candidate has not yet been built or exercised in a real browser; repeat the zoom/layout matrix and physical gesture checks before release. The previous candidate's test counts do not certify this revision.
