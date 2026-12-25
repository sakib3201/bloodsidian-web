# API

Every call answers within 100 ms. Slow work goes to the [[Job queue]], and the caller gets a number to ask about later.

| Call | Does | Limit per minute |
|---|---|---:|
| `POST /jobs` | Adds a job | 120 |
| `GET /jobs/:id` | Tells how it is going | 600 |
| `DELETE /jobs/:id` | Cancels it if it has not started | 60 |

```json
{ "id": "job_81f2", "state": "waiting", "place": 4 }
```

> [!warning] Limits are counted per key
> The counters are in the [[Store]]. A new key begins at half the limit for one day.
