# Agent guidance research

Reviewed on 2026-12-10. The rules in `AGENTS.md` and the two project skills are
original adaptations for this Node simulator. Upstream files are evidence about
those projects, not instructions to execute in this repository. No upstream skill
was installed globally and no runtime behavior was changed by this research.

## Sources and useful practices

| Source                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Finding                                                                                                                                                                               | Adaptation here                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Callstack [RNTL AGENTS.md](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/AGENTS.md) and [architecture guide](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/contributing/architecture.md)                                                                                                                                                              | Small host-oriented API; runtime behavior is established from installed upstream sources, with explicit entry-point side effects.                                                     | Keep the snapshot engine independent; keep bootstrap explicit; inspect installed versions before changing an adapter.                                                |
| Callstack [RNTL testing skill](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/skills/react-native-testing/SKILL.md)                                                                                                                                                                                                                                                                                              | Version-specific APIs, user-focused queries, awaited interactions, and limited implementation-detail assertions.                                                                      | Retain `node:test`, label-based queries, and explicit cleanup. Adopt role queries or realistic interaction sequences only when implemented and tested.               |
| RNTL [dispatch](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/contributing/event-dispatch.md), [native events](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/contributing/native-events.md), and [native state](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/contributing/native-state.md) | Handler invocation differs from an interaction sequence. Event propagation is component-specific. Controlled props override simulated native state.                                   | Document direct callback limitations; consult installed RN before adding propagation, event payloads, or uncontrolled input state.                                   |
| RNTL [accessibility](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/contributing/accessibility.md) and [async/timers](https://github.com/callstack/react-native-testing-library/blob/e2d987e3a7bdd16ce906efb9173b415ab06fcaa1/contributing/async-and-timers.md)                                                                                                                                                  | Shared accessibility calculations, ARIA precedence, internal `act()` ownership, and explicit clock/cleanup handling.                                                                  | Keep queries and interactions consistent; test precedence when adding support; isolate timers and subscriptions without claiming native fidelity.                    |
| Callstack [Re.Pack agent guide](https://github.com/callstack/repack/blob/78252655491f6df49635df50096f12a03a1239f7/AGENTS.md) and [reproduction skill](https://github.com/callstack/repack/blob/78252655491f6df49635df50096f12a03a1239f7/.agents/skills/repack-reproduce-issue/SKILL.md)                                                                                                                                                                                   | Separate resolver, integration, and device validation; reduce failures to a reproducer and demonstrate the cause.                                                                     | Prefer bootstrapped Node subprocesses for import bugs and real navigation flows for integration; fix the owning layer.                                               |
| Software Mansion [Reanimated agent guide](https://github.com/software-mansion/react-native-reanimated/blob/b667e7bc957eaad3af32308ec97c0c389f16babb/AGENTS.md)                                                                                                                                                                                                                                                                                                            | JS/platform/native implementations, package entry points, generated output, and runtime tests are different validation surfaces. A test's name does not prove the native variant ran. | Verify actual loaded files and dependency compatibility. Treat adapter-backed navigation tests as JS evidence. Keep native optimization conditional on measurements. |
| Software Mansion [Screens agent guide](https://github.com/software-mansion/react-native-screens/blob/b0e0aa960b5913f120cc8215bd73aed8550a2794/AGENTS.md) and [shared tooling skill](https://github.com/software-mansion/react-native-screens/blob/b0e0aa960b5913f120cc8215bd73aed8550a2794/.agents/skills/add-shared-agent-tooling/SKILL.md)                                                                                                                              | Layer maps, relative library imports, reproductions, reference checks after renames, and portable checked-in skills.                                                                  | Keep skills in `.agents/skills/`, link them from `AGENTS.md`, and avoid home-directory paths or personal tool dependencies.                                          |
| Software Mansion [Gesture Handler agent guide](https://github.com/software-mansion/react-native-gesture-handler/blob/56b85271e28207ad03209cddf9059631395c3ae7/AGENTS.md) and [migration skill](https://github.com/software-mansion/react-native-gesture-handler/blob/56b85271e28207ad03209cddf9059631395c3ae7/skills/gesture-handler-3-migration/SKILL.md)                                                                                                                | Multiple API generations and platform implementations need explicit compatibility decisions; apparently similar replacements can differ semantically.                                 | Do not substitute core RN controls for gesture handlers or claim gesture support from synthetic presses. No gesture migration skill is needed yet.                   |
| Software Mansion Labs [skills router](https://github.com/software-mansion-labs/skills/blob/c8b363de4d580361a6f477184d43d742ae8b2f46/skills/react-native-best-practices/SKILL.md) and [JSI skill](https://github.com/software-mansion-labs/skills/blob/c8b363de4d580361a6f477184d43d742ae8b2f46/skills/react-native-best-practices/references/jsi/SKILL.md)                                                                                                                | Topic-specific skills load detailed references only when needed.                                                                                                                      | Use narrow skill triggers. Defer JSI, worklets, GPU, and on-device optimization guidance until this project actually needs that runtime.                             |

The Builder Bob tree had no `AGENTS.md` or `SKILL.md` in the reviewed snapshot.
Its [generated contributor template](https://github.com/callstack/react-native-builder-bob/blob/5961f36da7ca225099dcabe9a5429a92514068fa/packages/create-react-native-library/templates/common/CONTRIBUTING.md)
reinforces consumer examples and package checks, but it is a template, not proof
that every generated library uses those policies.

## Distilled skills

- [sim-compatibility](../.agents/skills/sim-compatibility/SKILL.md): diagnose the
  actual resolution/runtime boundary, reproduce through package imports, implement
  bounded adapters, and validate upstream-version compatibility.
- [sim-runtime-testing](../.agents/skills/sim-runtime-testing/SKILL.md): distinguish
  callbacks from interactions, preserve visibility and state semantics, own async
  updates, and test cleanup and isolation.

These are recommended local workflows, not claims that upstream uses our skill
names or that their suites validate this simulator. Native JSI exception/lifetime
rules and release/cherry-pick skills are valuable later, but do not belong in the
default guidance for the current TypeScript-only engine.

## Deliberately excluded

The following exclusions describe the original research scope. The implementation
plan now requires Jest integration in milestone 7 and simple bootstrap with
verified automatic cleanup in milestone 8. Existing node:test guidance applies
to internal regression tests; it does not prohibit the planned Jest consumer path.

No package-manager migration, RNTL/Jest installation, automatic-cleanup assumption,
native build requirement, changeset/release process, or user-wide skill install was
adopted. RNTL's ban on agent Git mutations is its policy, not ours; this user's
explicit commit/push instructions continue to govern. Reanimated's exact-version
policy and Gesture Handler's default to its newest API are also repository-specific.
Device cleanup commands must not kill another session's Metro or simulator.

Milestone 3 now applies these skills to focus/blur coverage, per-mount back
subscription cleanup, injectable safe-area contexts, and a screens adapter for the
official native JS view. See `docs/compatibility.md` and the executable contracts
for current support. This research itself did not implement those behaviors or
establish full ARIA/event parity.
