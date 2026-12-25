---
status: decided
date: 2026-11-12
---

# Why Postgres

**The queue lives in the database that we already run.**

```mermaid
quadrantChart
    title What we looked at
    x-axis Easy to run --> Hard to run
    y-axis Slow --> Fast
    Postgres: [0.2, 0.55]
    Redis: [0.5, 0.85]
    Kafka: [0.9, 0.9]
    Files on disk: [0.15, 0.15]
```

The [[Job queue]] sees about 1,100 jobs a day. It needs locks and backups more than speed, and the [[Store]] has both.

We look at this again when we reach 100,000 jobs a day.
