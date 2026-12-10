# Milestone 0 validation baseline

Revision `4850f110cbf449b057453f509d2c27accbb74ff9`, measured on Linux x86-64
with Node 26.15.0, npm 11.21.3, a four-CPU cgroup quota, and a 32 GiB memory
limit. The [compatibility contract](compatibility.md) lists the locked
React, React Native, RNTL, and navigation versions.

| Command                                      | Outcome                                                                                      |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `npm ci`                                     | Passed. Installed 843 packages from the lockfile.                                            |
| `npm run check`                              | Passed lint, formatting, type checking, and 107 tests.                                       |
| `npm run test:consumer`                      | Passed separately. Seven Node loader/package tests and 15 Jest tests across four projects.   |
| `npm run test:rntl`                          | Passed separately three times. Eleven tests across four suites and three projects each time. |
| `npm run test:engine`                        | Passed all three standalone engine tests.                                                    |
| `REACT_NATIVE_SIM_PLATFORM=android npm test` | Passed all 54 Node tests. This run covers the existing standalone Android profile.           |

The full check includes 54 root Node tests, 20 simulator Jest contracts,
22 packed consumer tests, and 11 repository RNTL tests. The standalone reruns
overlap those counts. The lockfile install emitted dependency deprecation
warnings and npm's install-script coverage notice for `@parcel/watcher` and
`esbuild`. No test failures were observed. Node 22 and 24 remain in the CI
matrix and were outside this local measurement.

## RNTL performance

Timing starts after dependency installation and an initial full check.
Run `npm run test:rntl` three times sequentially with Bash's `time`, with
no competing repository jobs and Jest's cache left in place. Command time
includes npm startup, experiment type checking, and Jest. The Jest column
comes from its suite summary. Both intervals are wall-clock seconds.

| Run    | Command (s) | Jest (s) | Tests passed |
| ------ | ----------: | -------: | -----------: |
| 1      |       5.642 |    1.963 |           11 |
| 2      |       6.130 |    2.834 |           11 |
| 3      |       5.432 |    2.109 |           11 |
| Median |       5.642 |    2.109 |           11 |

This measures the repository's RNTL suite, including the native-preset
control and simulator-preset probes. It is an initial warm-cache reference
for future regressions. It measures neither device rendering nor the cold
installation and transform costs of a new consumer.
