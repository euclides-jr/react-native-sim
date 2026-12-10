# Contributor references

Check the installed React Native, React Navigation, RNTL, and renderer
versions when investigating behavior. Locate the implementation used by Jest
before changing module resolution or a platform adapter.

Use the [RNTL documentation](https://callstack.github.io/react-native-testing-library/)
for render lifecycle, queries, matchers, and user events. Keep application
tests focused on observable UI behavior. Use the repository's [runtime testing
skill](../.agents/skills/sim-runtime-testing/SKILL.md) when working on scope
lifecycle, virtual time, or platform event delivery.

The [compatibility skill](../.agents/skills/sim-compatibility/SKILL.md) covers
dependency resolution and adapter boundaries. Confirm behavior through a
normal package import and distinguish a successful headless test from native
device behavior.
