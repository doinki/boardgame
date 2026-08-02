# Agent Memory Index

- [Runtime verification discipline](feedback_runtime_verification_discipline.md) — non-observation is never a pass; verify at artifact + wire level, probe from a /tmp copy
- [Stopping the live server needs the user](feedback_live_server_stop_requires_user.md) — `kill` gets blocked; ask, and never route around it with a sibling command
- [GameAnvil server ownership](project_gameanvil_server_ownership.md) — 18200+18300 are one process owned by the client dev; tester spawns only for a test run
