# Queue is stuck

Jobs are waiting and nothing moves. Go from top to bottom.

```mermaid
flowchart TD
    start[Jobs are waiting] --> lease{Oldest lease expired?}
    lease -->|yes| dead[Restart that worker]:::key
    lease -->|no| busy{Both workers busy?}
    busy -->|yes| third[Start a third worker]
    busy -->|no| store[Check the store]
```

- [ ] Look at the oldest lease
- [ ] Restart or add [[Workers]]
- [ ] Check that the [[Job queue]] gets shorter
- [ ] Write down what happened in today's note

> [!danger] Never empty the queue by hand
> The jobs in it are promises to customers. If you must, make a copy first: [[Restore a backup]].
