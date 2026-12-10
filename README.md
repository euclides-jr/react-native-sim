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

The RNTL suite runs a standalone Jest project and verifies the platform
integration against the same dependency tree. The integration currently lives
in the repository and uses a resolver scoped to its fixtures. Bring a new
application into scope through an explicit resolver configuration.

- [Jest setup and first test](docs/jest.md)
- [Platform service contract and tested versions](docs/compatibility.md)
- [Module resolution](docs/loading.md)
- [Consumer coverage](docs/consumer-compatibility.md)
- [Implementation plan](docs/implementation-plan.md)
