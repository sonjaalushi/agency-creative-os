# ADR 0006 · Stable IDs and immutable published versions
Status: accepted

| Option | Verdict |
|---|---|
| **Approved entries never change (trigger); edits are new draft rows with `supersedes_id`; publish snapshots approved entries into `foundation_versions` (UPDATE/DELETE/TRUNCATE blocked)** | ✅ Downstream modules can cite entry IDs forever |
| Mutable entries + history table | ✗ Rejected: IDs drift, history easy to bypass |
