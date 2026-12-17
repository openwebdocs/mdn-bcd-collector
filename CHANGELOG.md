# mdn-bcd-collector Changelog

## v11.0.1

Released December 17, 2026

### Test Changes

#### Added

- api.ContentfulPaint
- api.HTMLModelElement.environmentMapRotation
- api.InteractionContentfulPaint.renderTime
- api.MediaStreamTrackAudioStats.averageVoiceIsolationEffort
- api.MediaStreamTrackAudioStats.maximumVoiceIsolationEffort
- api.MediaStreamTrackAudioStats.minimumVoiceIsolationEffort
- api.MediaStreamTrackAudioStats.resetVoiceIsolationEffort
- api.MediaStreamTrackAudioStats.voiceIsolationEffort
- api.Performance.getContainerTiming
- api.PerformanceContainerTiming.firstContentfulPaint
- api.PerformanceContainerTiming.largestContentfulPaint
- api.PerformanceContainerTiming.largestNewElementPaint
- api.PerformanceContainerTiming.renderTime
- api.PerformanceLongAnimationFrameTiming.renderTime
- api.PerformancePaintTiming.renderTime
- api.PerformanceResourceTiming.workerFinalSourceType
- api.PerformanceResourceTiming.workerMatchedSourceType
- api.PerformanceSoftNavigation.renderTime
- api.TimelineTriggerRange
- api.ToolManager
- api.Window.alwaysOnTopPopup
- api.Window.toolManager
- css.properties.display-visibility
- css.properties.font-synthesis.oblique-only
- css.properties.reading-flow.grid-lanes-flow
- css.properties.reading-flow.grid-lanes-track
- css.properties.reading-flow.grid-lanes-order
- css.properties.text-spacing.normal
- css.properties.text-spacing-trim.normal
- css.properties.word-break.keep-hangul
- css.types.image.image
- javascript.regular_expressions.buffer_boundary_assertion

#### Removed

- api.CSSFontFeatureValuesRule.historicalForms
- api.HTMLMenuElement.label
- api.HTMLMenuElement.type
- api.HTMLMenuItemElement
- api.ModelContext.toolactivated_event
- api.ModelContext.toolcancel_event
- api.ModelContext.registerTool
- api.ModelContext.waitForToolsUntil
- api.PerformanceContainerTiming.firstRenderTime
- api.PerformanceContainerTiming.intersectionRect
- api.PerformanceContainerTiming.lastPaintedElement
- css.properties.background-tbd
- css.at-rules.font-feature-values.historical-forms

#### Changed

- api.HTMLMenuElement

### Commits

- build(deps-dev): bump eslint-plugin-jsdoc from 65.8.5 to 65.8.6 in the dev group ([#3585](https://github.com/openwebdocs/mdn-bcd-collector/pull/3585))
- build(deps): bump @mdn/browser-compat-data from 8.1.13 to 8.1.14 in the data group ([#3584](https://github.com/openwebdocs/mdn-bcd-collector/pull/3584))
- Add two non-standard PerformanceResourceTiming properties ([#3583](https://github.com/openwebdocs/mdn-bcd-collector/pull/3583))
- build(deps-dev): bump puppeteer from 26.2.0 to 26.3.0 in the dev group ([#3582](https://github.com/openwebdocs/mdn-bcd-collector/pull/3582))
- build(deps-dev): bump the data group with 2 updates ([#3579](https://github.com/openwebdocs/mdn-bcd-collector/pull/3579))
- build(deps-dev): bump eslint-plugin-jsdoc from 65.8.4 to 65.8.5 in the dev group ([#3580](https://github.com/openwebdocs/mdn-bcd-collector/pull/3580))
- build(deps-dev): bump the dev group with 4 updates ([#3578](https://github.com/openwebdocs/mdn-bcd-collector/pull/3578))
- build(deps): bump the dev group with 4 updates ([#3577](https://github.com/openwebdocs/mdn-bcd-collector/pull/3577))
- feat(custom): add regexp buffer boundary assertion test ([#3575](https://github.com/openwebdocs/mdn-bcd-collector/pull/3575))
- build(deps): bump the dev group across 1 directory with 10 updates ([#3576](https://github.com/openwebdocs/mdn-bcd-collector/pull/3576))
- build(deps-dev): bump the dev group with 2 updates ([#3573](https://github.com/openwebdocs/mdn-bcd-collector/pull/3573))
- build(deps): bump @mdn/browser-compat-data from 8.1.12 to 8.1.13 in the data group ([#3572](https://github.com/openwebdocs/mdn-bcd-collector/pull/3572))
- Add lists of common flags for Chrome, Firefox, Safari ([#3561](https://github.com/openwebdocs/mdn-bcd-collector/pull/3561))
- build(deps): bump protobufjs from 7.6.5 to 7.6.6 ([#3571](https://github.com/openwebdocs/mdn-bcd-collector/pull/3571))
- test(css): cover `image()` function ([#3569](https://github.com/openwebdocs/mdn-bcd-collector/pull/3569))
- build(deps-dev): bump puppeteer from 26.0.0 to 26.1.0 in the dev group ([#3570](https://github.com/openwebdocs/mdn-bcd-collector/pull/3570))
- build(deps-dev): bump minimatch from 11.0.11 to 11.0.12 in the dev group ([#3568](https://github.com/openwebdocs/mdn-bcd-collector/pull/3568))
- build(deps-dev): bump the data group with 2 updates ([#3567](https://github.com/openwebdocs/mdn-bcd-collector/pull/3567))
- build(deps): bump the dev group with 6 updates ([#3566](https://github.com/openwebdocs/mdn-bcd-collector/pull/3566))
- Remove non-standard html menu/menuitem ([#3565](https://github.com/openwebdocs/mdn-bcd-collector/pull/3565))
- build(deps-dev): bump eslint-plugin-jsdoc from 65.7.0 to 65.7.3 in the dev group ([#3564](https://github.com/openwebdocs/mdn-bcd-collector/pull/3564))
- build(deps): bump actions/setup-node from 7.1.0 to 7.2.0 ([#3563](https://github.com/openwebdocs/mdn-bcd-collector/pull/3563))
- build(deps-dev): bump eslint-plugin-jsdoc from 65.6.3 to 65.7.0 in the dev group ([#3562](https://github.com/openwebdocs/mdn-bcd-collector/pull/3562))

### Statistics

- Total BCD keys: 21477
- Testable BCD keys: 17542 (81.68%)
- Testable BCD keys not in Collector: 1993 (11.36%)
- Total Collector keys: 17689
- Collector keys in BCD: 15549 (87.90%)
- Collector keys not in BCD: 2140 (12.10%)

## v11.0.0

Released December 3, 2026

### Notable Changes

You can now collect compatibility data for features behind flags. To do this, you can enter them in the form in the front-end, enable the flag in the browser you are collecting compat for, and the results files will contain the information. The `update-bcd` script can now also pick up the information from the new results files and BCD will be updated accordingly (assuming a few things, like only updating BCD when there is no default or preview support already).

### Test Changes

#### Added

- api.XRFisheyeLayer
- api.XRMediaBinding.createFisheyeLayer
- css.properties.environment.x
- css.properties.environment.y
- css.properties.environment.z
- css.properties.environment-rotate.x
- css.properties.environment-rotate.y
- css.properties.environment-rotate.z

#### Removed

- api.PerformanceEntry.id
- api.PushManager.hasPermission
- api.PushManager.register
- api.PushManager.registrations
- api.PushManager.unregister
- css.selectors.overscroll-backdrop

### Commits

- Update BCD script: Implement updates for flag-specific support statements ([#3559](https://github.com/openwebdocs/mdn-bcd-collector/pull/3559))
- Add support for collecting flag data ([#3406](https://github.com/openwebdocs/mdn-bcd-collector/pull/3406))
- build(deps-dev): bump the data group with 2 updates ([#3558](https://github.com/openwebdocs/mdn-bcd-collector/pull/3558))
- build(deps): bump @mdn/browser-compat-data from 8.1.11 to 8.1.12 in the data group ([#3557](https://github.com/openwebdocs/mdn-bcd-collector/pull/3557))
- build(deps-dev): bump the dev group with 4 updates ([#3556](https://github.com/openwebdocs/mdn-bcd-collector/pull/3556))
- build(deps): bump fast-xml-parser from 5.12.0 to 5.12.1 ([#3555](https://github.com/openwebdocs/mdn-bcd-collector/pull/3555))
- build(deps-dev): bump the dev group with 3 updates ([#3554](https://github.com/openwebdocs/mdn-bcd-collector/pull/3554))
- build(deps-dev): bump cross-spawn from 7.0.6 to 7.1.2 ([#3551](https://github.com/openwebdocs/mdn-bcd-collector/pull/3551))
- build(deps-dev): bump minimatch from 11.0.9 to 11.0.10 in the dev group ([#3550](https://github.com/openwebdocs/mdn-bcd-collector/pull/3550))
- build(deps-dev): bump @webref/css from 8.8.0 to 8.8.1 in the data group ([#3548](https://github.com/openwebdocs/mdn-bcd-collector/pull/3548))
- build(deps-dev): bump the dev group with 4 updates ([#3549](https://github.com/openwebdocs/mdn-bcd-collector/pull/3549))
- Remove non-standard & irrelevant PushManager methods ([#3547](https://github.com/openwebdocs/mdn-bcd-collector/pull/3547))

### Statistics

- Total BCD keys: 21346
- Testable BCD keys: 17414 (81.58%)
- Testable BCD keys not in Collector: 1941 (11.15%)
- Total Collector keys: 17689
- Collector keys in BCD: 15473 (87.47%)
- Collector keys not in BCD: 2216 (12.53%)

## Older Versions

- [v10.x](./changelog/v10.md)
- [v9.x](./changelog/v9.md)
- [v8.x](./changelog/v8.md)
- [v7.x](./changelog/v7.md)
- [v6.x](./changelog/v6.md)
- [v5.x](./changelog/v5.md)
- [v4.x](./changelog/v4.md)
- [v3.x](./changelog/v3.md)
- [v2.x](./changelog/v2.md)
- [v1.x](./changelog/v1.md)
