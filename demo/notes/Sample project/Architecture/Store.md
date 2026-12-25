# Store

One Postgres holds the jobs, the results and the counters. [[Why Postgres]] tells how we chose it.

```sql
select id, payload
from jobs
where state = 'waiting' or leased_until < now()
order by created_at
limit 1
for update skip locked;
```

`skip locked` is the whole trick: two [[Workers]] can ask at the same moment and never get the same job.

Backups run every night at 02:00. [[Restore a backup]] says how to use one.
