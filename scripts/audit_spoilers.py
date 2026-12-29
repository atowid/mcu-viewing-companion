#!/usr/bin/env python3
"""Automated schema and spoiler-leakage audit for the MCU Viewing Companion dataset."""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "src" / "data"
REPORT_PATH = ROOT / "docs" / "SPOILER_AUDIT.md"

PHASE_FILES = [f"phase{i}.json" for i in range(1, 7)]
VALID_TIERS = {"essential", "bridge", "supplementary"}
VALID_TYPES = {"movie", "tv"}
VALID_CREDITS_TIMINGS = {
    "opening",
    "pre-credits",
    "mid-credits",
    "post-credits",
    "audio-only",
    "re-release",
}
VALID_DOSSIER_CATEGORIES = {"character", "artifact", "organization", "concept"}

# (min_release_index, regex_pattern, description)
FORBIDDEN_FUTURE_TERMS: list[tuple[int, str, str]] = [
    (6, r"\bthanos\b", "Thanos"),
    (8, r"\binfinity stones?\b", "Infinity Stone(s)"),
    (9, r"\bwinter soldier\b", "Winter Soldier"),
    (
        9,
        r"hydra.{0,40}s\.h\.i\.e\.l\.d\.|s\.h\.i\.e\.l\.d\..{0,40}hydra|infiltrat\w*.{0,25}s\.h\.i\.e\.l\.d\.",
        "HYDRA inside S.H.I.E.L.D.",
    ),
    (10, r"\bpower stone\b|\breality stone\b", "Power Stone / Reality Stone"),
    (
        11,
        r"\bmind stone\b|\bspace stone\b|\binfinity gauntlet\b|\bwakanda\b",
        "Mind Stone / Space Stone / Infinity Gauntlet / Wakanda",
    ),
    (12, r"\bquantum realm\b", "Quantum Realm"),
    (13, r"\bsokovia accords\b", "Sokovia Accords"),
    (14, r"\btime stone\b|\bmultiverse\b", "Time Stone / Multiverse"),
    (19, r"\bsoul stone\b|\bthe snap\b", "Soul Stone / The Snap"),
    (22, r"\bthe blip\b|\btime heist\b|\bsmart hulk\b", "The Blip / Time Heist / Smart Hulk"),
    (23, r"\bearth-616\b", "Earth-616"),
    (24, r"\bdarkhold\b|\bscarlet witch\b", "Darkhold / Scarlet Witch"),
    (
        26,
        r"\btime variance authority\b|\btva\b|\bsacred timeline\b|\bhe who remains\b|\balioth\b",
        "TVA / Sacred Timeline / He Who Remains / Alioth",
    ),
    (28, r"\bwenwu\b|\bshang-chi\b", "Wenwu / Shang-Chi"),
    (29, r"\btiamut\b|\bcelestial island\b", "Tiamut / Celestial Island"),
    (32, r"\bincursions?\b|\billuminati\b|\bearth-838\b", "Incursion / Illuminati / Earth-838"),
    (33, r"\bquantum bands?\b", "Quantum Band(s)"),
    (36, r"\bkang\b", "Kang"),
    (39, r"\bgod loki\b|\byggdrasil\b", "God Loki / Yggdrasil"),
    (41, r"\banchor being\b|\bearth-10005\b", "Anchor Being / Earth-10005"),
    (42, r"\bthe leader\b|\badamantium\b|\bred hulk\b", "The Leader / Adamantium / Red Hulk"),
    (43, r"\bsentry\b|\bwatchtower\b", "Sentry / Watchtower"),
    (
        44,
        r"\bearth-828\b|\bgalactus\b|\bfranklin richards\b|\bdoctor doom\b|\bvictor von doom\b",
        "Earth-828 / Galactus / Franklin Richards / Doctor Doom",
    ),
    (45, r"\bjean grey\b|\bsavage hulk\b", "Jean Grey / Savage Hulk"),
    (
        46,
        r"\bbattleworld\b|\bgod emperor doom\b|\bworld heart\b|\bearth-1438\b|\bjames rogers\b",
        "Battleworld / God Emperor Doom / World Heart / Earth-1438 / James Rogers",
    ),
]

WINKING_PATTERNS: list[tuple[str, str]] = [
    (r"\bwill be huge later\b", "winking phrase: 'will be huge later'"),
    (r"\bkeep an eye on\b", "winking phrase: 'keep an eye on'"),
    (r"\bforeshadow\w*\b", "winking phrase: 'foreshadow*'"),
    (r"\bpays? off later\b", "winking phrase: 'pay(s) off later'"),
    (r"\blater revealed\b", "winking phrase: 'later revealed'"),
    (r"\beventually becomes\b", "winking phrase: 'eventually becomes'"),
    (r"\bin a future movie\b", "winking phrase: 'in a future movie'"),
    (r"\bin later movies\b", "winking phrase: 'in later movies'"),
    (r"\bsets up\b", "winking phrase: 'sets up'"),
    (r"\bbridges into\b", "winking phrase: 'bridges into'"),
    (r"\bleads directly into\b", "winking phrase: 'leads directly into'"),
]

REQUIRED_ENTRY_FIELDS = [
    "id",
    "releaseIndex",
    "movieNumber",
    "tvSeason",
    "title",
    "type",
    "phase",
    "releaseDate",
    "chronologicalPlacement",
    "chronologicalOrder",
    "tier",
    "runtimeOrEpisodes",
    "keyCast",
    "preWatchRefresher",
    "creditsAlert",
    "afterWatchDebrief",
]

REQUIRED_DEBRIEF_FIELDS = [
    "headlineTakeaways",
    "callbacksToPrevious",
    "newConceptsIntroduced",
    "creditsBreakdown",
    "openQuestionsAtThisPoint",
]


def load_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def scan_text(
    text: str,
    horizon: int,
    location: str,
    leaks: list[str],
    skip_title_match: bool = False,
) -> None:
    if not text:
        return
    for min_idx, pattern, desc in FORBIDDEN_FUTURE_TERMS:
        if horizon < min_idx:
            match = re.search(pattern, text, flags=re.IGNORECASE)
            if match:
                snippet = match.group(0)
                if skip_title_match:
                    continue
                leaks.append(
                    f"[FUTURE TERM] {location} (horizon={horizon} < min={min_idx}): "
                    f"matched `{snippet}` ({desc})"
                )
    for pattern, desc in WINKING_PATTERNS:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            leaks.append(
                f"[WINKING PHRASE] {location}: matched `{match.group(0)}` ({desc})"
            )


def flatten_debrief_fields(entry: dict[str, Any]) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    debrief = entry.get("afterWatchDebrief", {})
    for i, item in enumerate(debrief.get("headlineTakeaways", []), 1):
        out.append((f"afterWatchDebrief.headlineTakeaways[{i}]", str(item)))
    for i, item in enumerate(debrief.get("callbacksToPrevious", []), 1):
        out.append((f"afterWatchDebrief.callbacksToPrevious[{i}]", str(item.get("connectionText", ""))))
    for i, item in enumerate(debrief.get("newConceptsIntroduced", []), 1):
        out.append((f"afterWatchDebrief.newConceptsIntroduced[{i}].term", str(item.get("term", ""))))
        out.append((f"afterWatchDebrief.newConceptsIntroduced[{i}].explanation", str(item.get("explanation", ""))))
    for i, item in enumerate(debrief.get("creditsBreakdown", []), 1):
        out.append((f"afterWatchDebrief.creditsBreakdown[{i}].label", str(item.get("label", ""))))
        out.append((f"afterWatchDebrief.creditsBreakdown[{i}].summary", str(item.get("summary", ""))))
        out.append((f"afterWatchDebrief.creditsBreakdown[{i}].significance", str(item.get("significance", ""))))
    for i, item in enumerate(debrief.get("openQuestionsAtThisPoint", []), 1):
        out.append((f"afterWatchDebrief.openQuestionsAtThisPoint[{i}]", str(item)))
    return out


def main() -> int:
    schema_errors: list[str] = []
    leaks: list[str] = []
    entries: list[dict[str, Any]] = []

    for filename in PHASE_FILES:
        path = DATA_DIR / filename
        if not path.exists():
            schema_errors.append(f"Missing data file: {filename}")
            continue
        phase_items = load_json(path)
        if not isinstance(phase_items, list):
            schema_errors.append(f"{filename}: root must be a JSON array")
            continue
        entries.extend(phase_items)

    dossiers_path = DATA_DIR / "dossiers.json"
    dossiers: list[dict[str, Any]] = []
    if not dossiers_path.exists():
        schema_errors.append("Missing data file: dossiers.json")
    else:
        raw_dossiers = load_json(dossiers_path)
        if not isinstance(raw_dossiers, list):
            schema_errors.append("dossiers.json: root must be a JSON array")
        else:
            dossiers = raw_dossiers

    # Check total count & uniqueness
    if len(entries) != 46:
        schema_errors.append(f"Expected 46 entries, found {len(entries)}")

    seen_ids: dict[str, dict[str, Any]] = {}
    seen_release_idx: dict[int, dict[str, Any]] = {}
    seen_chrono_order: set[int] = set()
    tier_counts = {"essential": 0, "bridge": 0, "supplementary": 0}
    type_counts = {"movie": 0, "tv": 0}

    for entry in entries:
        label = entry.get("id", "<missing-id>")
        for field in REQUIRED_ENTRY_FIELDS:
            if field not in entry:
                schema_errors.append(f"Entry `{label}` missing field `{field}`")

        eid = entry.get("id")
        if eid in seen_ids:
            schema_errors.append(f"Duplicate entry id: `{eid}`")
        else:
            seen_ids[eid] = entry

        ridx = entry.get("releaseIndex")
        if not isinstance(ridx, int) or not (1 <= ridx <= 46):
            schema_errors.append(f"Entry `{label}` has invalid releaseIndex: {ridx!r}")
        elif ridx in seen_release_idx:
            schema_errors.append(f"Duplicate releaseIndex {ridx}: `{label}`")
        else:
            seen_release_idx[ridx] = entry

        cidx = entry.get("chronologicalOrder")
        if not isinstance(cidx, int) or not (1 <= cidx <= 46):
            schema_errors.append(f"Entry `{label}` has invalid chronologicalOrder: {cidx!r}")
        elif cidx in seen_chrono_order:
            schema_errors.append(f"Duplicate chronologicalOrder {cidx}: `{label}`")
        else:
            seen_chrono_order.add(cidx)

        etype = entry.get("type")
        if etype not in VALID_TYPES:
            schema_errors.append(f"Entry `{label}` has invalid type: {etype!r}")
        else:
            type_counts[etype] += 1
            if etype == "movie" and not isinstance(entry.get("movieNumber"), int):
                schema_errors.append(f"Movie `{label}` must have integer movieNumber")
            if etype == "tv":
                if not entry.get("tvSeason"):
                    schema_errors.append(f"TV entry `{label}` must have non-empty tvSeason")
                if not str(entry.get("skipTvRecap", "")).strip():
                    schema_errors.append(f"TV entry `{label}` missing skipTvRecap")

        tier = entry.get("tier")
        if tier not in VALID_TIERS:
            schema_errors.append(f"Entry `{label}` has invalid tier: {tier!r}")
        else:
            tier_counts[tier] += 1

        refresher = entry.get("preWatchRefresher")
        if not isinstance(refresher, list) or not (2 <= len(refresher) <= 4):
            schema_errors.append(
                f"Entry `{label}` preWatchRefresher must have 2-4 items (found {len(refresher) if isinstance(refresher, list) else 'non-list'})"
            )

        if not isinstance(entry.get("keyCast"), list) or len(entry["keyCast"]) == 0:
            schema_errors.append(f"Entry `{label}` must have non-empty keyCast")

        debrief = entry.get("afterWatchDebrief")
        if not isinstance(debrief, dict):
            schema_errors.append(f"Entry `{label}` missing afterWatchDebrief object")
            continue

        for df in REQUIRED_DEBRIEF_FIELDS:
            if df not in debrief:
                schema_errors.append(f"Entry `{label}` afterWatchDebrief missing `{df}`")

        takeaways = debrief.get("headlineTakeaways", [])
        if not isinstance(takeaways, list) or not (4 <= len(takeaways) <= 6):
            schema_errors.append(
                f"Entry `{label}` headlineTakeaways must have 4-6 items (found {len(takeaways) if isinstance(takeaways, list) else 'non-list'})"
            )

        for sc in debrief.get("creditsBreakdown", []):
            if sc.get("timing") not in VALID_CREDITS_TIMINGS:
                schema_errors.append(
                    f"Entry `{label}` invalid creditsBreakdown timing: {sc.get('timing')!r}"
                )

    if set(seen_release_idx.keys()) != set(range(1, 47)):
        schema_errors.append("releaseIndex values are not contiguous 1..46")
    if seen_chrono_order != set(range(1, 47)):
        schema_errors.append("chronologicalOrder values are not contiguous 1..46")
    if type_counts != {"movie": 39, "tv": 7}:
        schema_errors.append(f"Expected 39 movies + 7 tv, got {type_counts}")
    if tier_counts != {"essential": 28, "bridge": 7, "supplementary": 11}:
        schema_errors.append(
            f"Expected tier counts essential=28, bridge=7, supplementary=11, got {tier_counts}"
        )

    # Validate backward-only callback references & scan entry text
    for entry in sorted(entries, key=lambda e: e.get("releaseIndex", 0)):
        eid = entry.get("id", "<unknown>")
        ridx = entry.get("releaseIndex", 0)
        debrief = entry.get("afterWatchDebrief", {})

        for cb in debrief.get("callbacksToPrevious", []):
            from_id = cb.get("fromEntryId")
            if from_id not in seen_ids:
                schema_errors.append(f"Entry `{eid}` callback references unknown fromEntryId `{from_id}`")
            elif seen_ids[from_id]["releaseIndex"] >= ridx:
                schema_errors.append(
                    f"Entry `{eid}` (#{ridx}) has non-backward callback to `{from_id}` (#{seen_ids[from_id]['releaseIndex']})"
                )

        # preWatchRefresher must only know entries < ridx
        for i, bullet in enumerate(entry.get("preWatchRefresher", []), 1):
            scan_text(str(bullet), ridx - 1, f"entry:{eid} (#{ridx}) preWatchRefresher[{i}]", leaks)

        # creditsAlert & skipTvRecap & debrief fields obey horizon <= ridx
        scan_text(str(entry.get("creditsAlert", "")), ridx, f"entry:{eid} (#{ridx}) creditsAlert", leaks)
        if entry.get("skipTvRecap"):
            scan_text(str(entry.get("skipTvRecap", "")), ridx, f"entry:{eid} (#{ridx}) skipTvRecap", leaks)
        for field_name, text in flatten_debrief_fields(entry):
            scan_text(text, ridx, f"entry:{eid} (#{ridx}) {field_name}", leaks)

    # Validate dossiers & scan dossier names + milestones
    seen_dossier_ids: set[str] = set()
    total_milestones = 0
    for dossier in dossiers:
        did = dossier.get("id", "<missing>")
        if did in seen_dossier_ids:
            schema_errors.append(f"Duplicate dossier id: `{did}`")
        seen_dossier_ids.add(did)

        cat = dossier.get("category")
        if cat not in VALID_DOSSIER_CATEGORIES:
            schema_errors.append(f"Dossier `{did}` invalid category: {cat!r}")

        first_idx = dossier.get("firstAppearanceReleaseIndex")
        milestones = dossier.get("milestones", [])
        if not isinstance(milestones, list) or len(milestones) == 0:
            schema_errors.append(f"Dossier `{did}` must have non-empty milestones")
            continue

        if first_idx != milestones[0].get("unlockedAtReleaseIndex"):
            schema_errors.append(
                f"Dossier `{did}` firstAppearanceReleaseIndex ({first_idx}) != milestones[0].unlockedAtReleaseIndex ({milestones[0].get('unlockedAtReleaseIndex')})"
            )

        scan_text(str(dossier.get("name", "")), first_idx, f"dossier:{did} name", leaks)

        prev_idx = 0
        for mi, ms in enumerate(milestones, 1):
            total_milestones += 1
            midx = ms.get("unlockedAtReleaseIndex")
            meid = ms.get("entryId")
            if not isinstance(midx, int) or midx <= prev_idx:
                schema_errors.append(
                    f"Dossier `{did}` milestone[{mi}] unlockedAtReleaseIndex ({midx}) must strictly increase past {prev_idx}"
                )
            prev_idx = midx if isinstance(midx, int) else prev_idx
            expected = seen_release_idx.get(midx)
            if not expected or expected.get("id") != meid:
                schema_errors.append(
                    f"Dossier `{did}` milestone[{mi}] entryId `{meid}` does not match releaseIndex #{midx} (`{expected.get('id') if expected else None}`)"
                )
            scan_text(
                str(ms.get("title", "")),
                midx,
                f"dossier:{did} milestone[{mi}] (#{midx}) title",
                leaks,
            )
            scan_text(
                str(ms.get("summary", "")),
                midx,
                f"dossier:{did} milestone[{mi}] (#{midx}) summary",
                leaks,
            )

    # Write docs/SPOILER_AUDIT.md
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    status = "PASS" if (not schema_errors and not leaks) else "FAIL"
    lines = [
        "# Automated Spoiler-Leakage & Schema Audit Report",
        "",
        f"**Status:** **{status}**  ",
        f"**Generated:** {timestamp}  ",
        "**Script:** `scripts/audit_spoilers.py`",
        "",
        "## Summary Metrics",
        "",
        "| Metric | Value |",
        "| :--- | :--- |",
        f"| Entries checked | {len(entries)} ({type_counts['movie']} movies + {type_counts['tv']} Disney+ seasons) |",
        f"| Tier distribution | `essential`: {tier_counts['essential']}, `bridge`: {tier_counts['bridge']}, `supplementary`: {tier_counts['supplementary']} |",
        f"| Dossiers checked | {len(dossiers)} |",
        f"| Dossier milestones checked | {total_milestones} |",
        f"| Forbidden future-term rules | {len(FORBIDDEN_FUTURE_TERMS)} |",
        f"| Winking-phrase rules | {len(WINKING_PATTERNS)} |",
        f"| **Schema errors** | **{len(schema_errors)}** |",
        f"| **Spoiler leaks** | **{len(leaks)}** |",
        "",
    ]

    if schema_errors:
        lines.extend(["## Schema Errors", ""])
        for err in schema_errors:
            lines.append(f"- {err}")
        lines.append("")
    else:
        lines.extend(["## Schema Validation", "", "All 46 entries, 36 dossiers, backward-only `fromEntryId` callbacks, tier counts, and required fields passed with **0 schema errors**.", ""])

    if leaks:
        lines.extend(["## Spoiler Leaks / Winking Phrases Detected", ""])
        for leak in leaks:
            lines.append(f"- {leak}")
        lines.append("")
    else:
        lines.extend(["## Spoiler-Firewall Scan", "", "Every `preWatchRefresher` (horizon `N - 1`), `afterWatchDebrief` (horizon `N`), `skipTvRecap`, `creditsAlert`, dossier `name`, and dossier milestone passed all forbidden future-term and winking-phrase checks with **0 spoiler leaks**.", ""])

    REPORT_PATH.write_text("\n".join(lines), encoding="utf-8")

    print(f"Audit {status}: {len(schema_errors)} schema errors, {len(leaks)} spoiler leaks")
    if schema_errors:
        for err in schema_errors:
            print("  SCHEMA:", err)
    if leaks:
        for leak in leaks:
            print("  LEAK:", leak)
    return 0 if (not schema_errors and not leaks) else 1


if __name__ == "__main__":
    sys.exit(main())
