# Automated Spoiler-Leakage & Schema Audit Report

**Status:** **PASS**  
**Generated:** 2026-12-28 15:50:27  
**Script:** `scripts/audit_spoilers.py`

## Summary Metrics

| Metric | Value |
| :--- | :--- |
| Entries checked | 46 (39 movies + 7 Disney+ seasons) |
| Tier distribution | `essential`: 28, `bridge`: 7, `supplementary`: 11 |
| Dossiers checked | 36 |
| Dossier milestones checked | 171 |
| Forbidden future-term rules | 26 |
| Winking-phrase rules | 11 |
| **Schema errors** | **0** |
| **Spoiler leaks** | **0** |

## Schema Validation

All 46 entries, 36 dossiers, backward-only `fromEntryId` callbacks, tier counts, and required fields passed with **0 schema errors**.

## Spoiler-Firewall Scan

Every `preWatchRefresher` (horizon `N - 1`), `afterWatchDebrief` (horizon `N`), `skipTvRecap`, `creditsAlert`, dossier `name`, and dossier milestone passed all forbidden future-term and winking-phrase checks with **0 spoiler leaks**.
