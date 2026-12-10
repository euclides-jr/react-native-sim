# React Native Sim

A headless platform layer for React Native Testing Library v14. Use RNTL to
render and unmount React trees, query elements, dispatch interactions, and
assert UI behavior. React Native Sim supplies scoped native modules, virtual
timers, hardware back, and inbound URLs. Applications use real React
Navigation with the standard React Native Jest preset.

## Run the integration

Use Node 22.24+ or Node 24.24+.

```sh
npm ci
npm run test:rntl
npm run check
```

Import `withSimulation` from the package root and configure Jest with
`react-native-sim-prototype/rntl/resolver`. The packed consumer exercises these
entries in a separate installation. The existing standalone renderer is
available through the explicit `react-native-sim-prototype/standalone` entry.

- [Jest setup and first test](docs/jest.md)
- [Platform service contract and tested versions](docs/compatibility.md)
- [Module resolution](docs/loading.md)
- [Consumer coverage](docs/consumer-compatibility.md)
- [Architecture](docs/architecture.md)
- [Current capabilities](docs/current-capabilities.md)
- [Implementation roadmap and milestone index](docs/implementation-plan.md#milestone-index)
