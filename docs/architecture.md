# Headless platform architecture

React Native Sim supplies deterministic platform services for applications tested
with React Native Testing Library. Applications keep their normal component,
provider, and navigation code. The headless suite executes React Native
JavaScript with Jest's React Native preset.

| Responsibility                                                 | Owner                                               |
| -------------------------------------------------------------- | --------------------------------------------------- |
| Test execution and module transforms                           | Jest and the React Native preset                    |
| React reconciliation and host tree                             | React and test-renderer                             |
| Rendering, unmounting, queries, assertions, and UI interaction | RNTL v14                                            |
| Routes, navigation state, and focus                            | React Navigation                                    |
| Native modules, virtual time, hardware back, and inbound URLs  | React Native Sim                                    |
| HTTP interception                                              | An application test transport or a tool such as MSW |
| Native view state, measurement, and layout                     | Future platform work                                |
| Native execution                                               | Physical devices and emulators                      |

## Integration path

The public package root exports `withSimulation`. A test configures the
public `/rntl/resolver` factory, imports RNTL's `pure` entry, and renders inside
the scope. Its virtual device retains platform resources until RNTL unmount
and cleanup complete. RNTL creates the single React render root.

The resolver delegates ordinary requests to the standard RN resolver. Bare
React Native imports in the Jest project share a facade that preserves RN's
exports and supplies four bindings. Two package-qualified native lookup
paths share those bindings. React Native's internal relative imports retain
preset behavior. See [module resolution](loading.md) for the exact paths
and the native emitter boundary.

## State and lifecycle

Each `SimulationScope` creates a `VirtualDevice` with its own native registry,
virtual scheduler, back handlers, and inbound URL subscriptions.
`AsyncLocalStorage` propagates scope identity
across application promises. Native factories instantiate lazily. Cached
module handles look up the instance in the active scope on each call.
Applications own their stores and JavaScript module cache behavior.

The global scheduling wrappers route application timers to the active scope
and preserve host scheduling outside it. RNTL loads before the wrappers so
its internal host polling can keep using real timers. Tests advance the app
clock explicitly. The scope has a single active RNTL lifetime per module
environment, and close discards pending timers, subscriptions, and native
instances.

The device initializes its services from simulation options. Native factories
instantiate on first lookup. Adapters resolve the active device on each
operation. RNTL finishes cleanup before the scope disposes the device, and
retained controls reject further operations after disposal. The roadmap adds
observable application, display, and other platform state through their
respective services.

## Standalone dependencies

The explicit `/standalone`, `/engine`, `/register`, and older Jest entry
points still support the standalone runtime. Root Node and simulator Jest
tests exercise those contracts, and the packed consumer retains Node and
Jest loader probes for them. The packed consumer's application-flow tests
use the public RNTL scope and resolver. Changes to package entry points,
shared scheduling, or native adapters need coverage through both paths
while those standalone contracts remain available.
