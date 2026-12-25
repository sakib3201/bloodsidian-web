---
status: decided
date: 2026-11-20
---

# Why at least once

**We run every job at least once, and make each job safe to repeat.**

| Promise | What can go wrong | Cost |
|---|---|---|
| At most once | Jobs get lost | Low |
| At least once | Jobs run twice | Low, if repeating is safe |
| Exactly once | Hard to get right between two systems | High |

Losing an invoice is worse than writing the same one twice. So a worker that dies gives its job back through [[Leases]], and the [[Job queue]] hands it to the next one.
