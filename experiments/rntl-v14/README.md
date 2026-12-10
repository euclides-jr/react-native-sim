# RNTL platform integration

This directory contains the repository's Jest integration for RNTL v14 and
React Native Sim. RNTL owns the render root and its lifecycle. The simulation
scope supplies native module factories, virtual timers, hardware back, and
inbound URLs.

```sh
npm ci
npm run test:rntl
npm run check
```

The `minimal` Jest project is the integration reference. Its resolver keeps
React Native component exports and delegates dependency resolution to the
standard RN preset. Application fixtures receive the four platform bindings
defined in [platform.ts](../../src/rntl/platform.ts). The packed consumer uses
the same public package and resolver entries.

- [Setup and first test](../../docs/jest.md)
- [Tested versions and platform contracts](../../docs/compatibility.md)
- [Module resolution](../../docs/loading.md)
- [Consumer coverage](../../docs/consumer-compatibility.md)
