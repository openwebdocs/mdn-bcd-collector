# mdn-bcd-collector Changelog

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
