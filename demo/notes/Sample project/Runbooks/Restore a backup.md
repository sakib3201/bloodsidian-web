# Restore a backup

Takes about 20 minutes. Practise it once a month.

1. Stop the [[Workers]], so that nothing writes
2. Restore last night's copy of the [[Store]]
3. Compare the number of jobs with the last report
4. Start one worker and watch it for five minutes
5. Start the second one

> [!warning] What gets lost
> Everything since 02:00. The callers still have their job numbers, so ask them to send those jobs again.
