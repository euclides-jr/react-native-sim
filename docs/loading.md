# Public package and application loading

## Public entry points

| Import                                  | Purpose                                                                                                                    |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| react-native-sim-prototype              | Node mount/createSimulator and public SimulationOptions, NativeModuleFactory, Engine, View, and LoaderConfiguration types. |
| react-native-sim-prototype/engine       | React-independent MemoryEngine and snapshot/query types.                                                                   |
| react-native-sim-prototype/register     | Explicit Node loader and scheduling bootstrap.                                                                             |
| react-native-sim-prototype/jest         | Jest preset.                                                                                                               |
| react-native-sim-prototype/jest/runtime | Jest configure/render, wrappers, overrides, and tracked cleanup.                                                           |

Internal library imports remain relative. Legacy src subpaths remain available
for compatibility, but consumer setup no longer uses them. The private 0.0.0
package ships TypeScript sources; the supported execution paths transform them
through tsx on Node or the supplied Jest transformer. It is not a precompiled
JavaScript distribution or a registry release.

React 19.1.0 and React Native 0.80.2 are peer requirements. Navigation, screens,
and safe-area packages are optional peers at the tested versions; applications
using them install their own copies. The simulator owns test-renderer 1.1.0 and
the pinned Jest/Babel integration dependencies. Node and Jest consumer checks
verify the runtime shares the application's React instance.

For Jest, keep the setup described in [the Jest contract](jest.md). For Node,
register before importing the application:

```sh
node --import tsx --import react-native-sim-prototype/register --test test/*.test.tsx
```

Node tests import mount/createSimulator from the package root and close mounts
explicitly. Jest tests use the Jest runtime entry for automatic cleanup. Neither
entry silently selects the other runner's lifetime or bootstrap behavior.

## Loader configuration

An optional react-native-sim.config.cjs at the application root configures both
loaders. Node uses the working directory at bootstrap; Jest uses the project's
rootDir. Configure before application imports; configuration is not a per-mount
or hot-reload API.

```js
/** @type {import('react-native-sim-prototype').LoaderConfiguration} */
module.exports = {
  aliases: { "@app": "./app" },
  assets: [".png"],
};
```

Aliases match the exact name or a slash-delimited suffix, with the longest match
first. Targets are relative to the application root and must stay inside it.
They are literal prefix mappings, not tsconfig/Babel regex or wildcard rules.
Mirror them in TypeScript paths if application source uses them during type
checking; runtime configuration does not modify the compiler or Metro config.
The three native adapter package mappings retain priority over aliases.

## Resolution precedence

For extensionless local files inside the application root, excluding node_modules,
try the selected .ios or .android suffix, then .native, then the generic file. At each level, try .tsx, .ts, .jsx,
.js, .mjs, and .cjs in that order. Try matching files before directory index files.
Explicit extensions remain exact; importing platform.ts selects that file rather
than platform.ios.ts. Tests include conflicting iOS/native/generic candidates.

Both loaders add the react-native package export condition while retaining the
runner's ordinary import/require conditions. Package-defined export ordering and
subpath restrictions remain authoritative. A string react-native entry is also
selected for legacy packages without exports after their ordinary entry resolves.
Object entry maps and unresolvable ordinary entries are unsupported. This is a
bounded resolver, not complete Metro package-resolution parity.

The default profile is iOS. Set `REACT_NATIVE_SIM_PLATFORM=android` before
starting Node or Jest to select Android for that run. Node's tsx loader handles
application TS/TSX; Jest uses the existing explicit Babel 7 configuration and
dependency transform allowlist. Flow, arbitrary Babel plugins, and automatic
transformation of every native dependency remain unsupported.

## Assets and failures

Configured local .png, .jpg, .jpeg, .gif, and .webp files load as
`{ uri: "file:///absolute/path/to/asset" }` descriptors in ESM and CommonJS. No
decoding, dimensions, density selection, pixel rendering, or SVG transform is
provided. Unconfigured image imports fail with configuration guidance. Bundled
navigation icons retain their existing bounded fixture handling.

Unknown configuration fields fail. Aliases cannot traverse outside their target.
Unsupported RN deep imports still fail; missing imports retain the request,
importer, iOS profile, configuration location, and underlying resolver error.
Package export restrictions are never bypassed to find a native file.

## Artifact validation

`npm run test:consumer` packs the allowlisted library files into an npm archive,
copies the consumer and its checked-in lockfile to a fresh temporary directory
outside the checkout, and installs that archive. npm updates the copied lockfile
for the archive dependency; the repository lockfiles are not edited by the test.
It then runs consumer type checks, Node loading checks, and all Jest projects.
The temporary installation is removed afterward. No package is published.

The installation check compares React resolution from the app and installed API;
the loading checks cover public exports, platform precedence, aliases, conditional
exports, legacy native entries, assets, and unsupported paths. C01, C02, and C06
are positive loading regressions. C04 and C05 have separate positive query
regressions. The packed consumer verifies the public FlatList export on both
profiles and exercises catalog navigation in Jest (C03).
See the [consumer compatibility inventory](consumer-compatibility.md).
