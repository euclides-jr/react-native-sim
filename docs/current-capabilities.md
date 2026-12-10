# Current platform capabilities

Baseline revision: `4850f110cbf449b057453f509d2c27accbb74ff9`.

| Surface                | Verified behavior                                                                                            | Boundary                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| RNTL rendering         | One RNTL root, async interaction and cleanup, queries and matchers                                           | Sequential scopes within a Jest environment                                                               |
| Navigation             | Real native-stack routing, focus/blur, parameters, retained form state, and scoped hardware back             | No native screens, transitions, or device gestures                                                        |
| Form and list flows    | Input, submission, async state changes, and FlatList row selection via the RN preset                         | Test-renderer host behavior, without native layout or viewport measurements                               |
| Native module binding  | Both lookup APIs, cached import-time handles, lazy factories, isolated instances, and missing member errors  | The resolver covers selected bare RN imports. Third-party and deep native imports need explicit coverage. |
| Storage and requests   | Session restore, failed responses, retry, cancellation, and ignored late responses in the installed consumer | In-process transport and named native storage factories                                                   |
| Virtual timers         | Explicit advancement, deterministic callback order, and cleanup when a scope closes                          | Host I/O, wall clocks, and RNTL polling use host time                                                     |
| Inbound links          | Initial and runtime URLs route through React Navigation                                                      | Outbound URL opening is outside the contract                                                              |
| Safe area and platform | Preset iOS behavior and provider-supplied initial metrics in the RNTL consumer                               | Runtime inset injection and simulator-selected Android resolution are outside this RNTL path              |
| Package installation   | A temporary installed archive runs public RNTL scope and resolver tests alongside compatibility checks       | Independent-app and device parity claims require further evidence                                         |

App lifecycle, permissions, connectivity, generalized native view state,
measurement, and layout have no device model in this baseline. See the
[platform compatibility contract](compatibility.md) for supported dependency
versions and the [consumer inventory](consumer-compatibility.md) for the
test boundaries.
