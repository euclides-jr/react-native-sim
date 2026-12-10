# Packaged consumer fixture

This fixture exercises an installed simulator archive with its own npm lockfile.
It includes session restoration, sign-in success and failure, retry and
cancellation, catalog and detail navigation, and inbound deep links. Service
tests use a controlled transport and named native storage factories.

Run `npm run test:consumer` from the repository root. The command creates a
temporary consumer, installs the packed archive, verifies its public imports,
type-checks the fixture, and runs its Node and Jest checks. The temporary
installation is removed at the end of the run.

For tests using RNTL v14, see the [Jest setup](../../docs/jest.md) and
[consumer coverage](../../docs/consumer-compatibility.md).
