#!/usr/bin/env python3
"""
Hourly Apache Spark (with deterministic Python/SQLite fallback) batch processor
for Key Comunicater zero-text typing telemetry.

Architecture (Zero-Loss Authoritative Cloud Ledger -> Spark/Python Aggregate -> Purge Staging):
1. Pull pending pure-numeric session docs from Firestore `telemetryStaging`.
2. Enforce schema/dimension/consistency bounds and replace raw Firebase `authorUid`
   with a one-way salted `participantKey` hash (`p_<24-hex>`) so raw UIDs never enter durable storage.
3. Persist valid sessions into durable Firestore `telemetryLedger/{doc_id}` (and
   rejection codes without free text into `telemetryRejectedLedger/{doc_id}`) BEFORE
   deleting anything from `telemetryStaging`.
4. Synchronize local/CI SQLite (`data/telemetry_research.sqlite`) authoritatively from
   Firestore `telemetryLedger` (+ valid staging docs, minus `--purge-prefix`), so purged/deleted
   rows can never resurrect from a stale SQLite cache while runner restarts recover 100% of prior runs.
5. Compute group statistics via `pyspark.sql.SparkSession` (exact continuous
   `F.percentile(..., 0.5)`) or identical Python fallback (`statistics.median`).
   Ungraded free typing (`conditionMode == "free"` / `scriptId == "free_typing"`) sets `exactMatchRate = 0.0`.
6. Publish only groups meeting BOTH `--min-public-samples` (default 3) AND
   `--min-public-participants` (default 3 distinct anonymous auth tokens) into Firestore
   `telemetryAggregates/{groupId}` and `docs/paper/data/field_telemetry_summary.json`.
7. Delete processed `telemetryStaging` docs ONLY after ledger + aggregates commit.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import sqlite3
import statistics
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PROJECT_ID = "antigravity-soft-web"
DEFAULT_SQLITE = PROJECT_ROOT / "data" / "telemetry_research.sqlite"
DEFAULT_SUMMARY_JSON = PROJECT_ROOT / "docs" / "paper" / "data" / "field_telemetry_summary.json"
FIREBASE_TOOLS_CFG = Path.home() / ".config" / "configstore" / "firebase-tools.json"

ALLOWED_SOURCES = {
    "android_ime_session",
    "android_practice_lab",
    "web_simulator",
    "desktop_simulator",
    "win_ime_session",
}
ALLOWED_LANGUAGES = {"ja", "zh", "mn", "ko"}
ALLOWED_INPUT_METHODS = {
    "cheonjiin",
    "flick_12key",
    "t9_pinyin",
    "cyrillic_35key",
    "dubeolsik_2set",
    "qwerty_native",
}
ALLOWED_CONDITIONS = {
    "basic",
    "prediction",
    "abbreviation",
    "t1_cycle",
    "omit",
    "free",
}
ALLOWED_APP_VERSIONS = {
    "android-0.1.3+4",
    "android-0.1.2+3",
    "0.1.2+3",
    "web-0.2.1",
    "desktop-0.2.1",
    "win-ime-0.1.1",
}
ALLOWED_SCRIPT_IDS = {
    "ja-chat-1", "ja-chat-2", "ja-chat-3",
    "ja-prose-1", "ja-prose-2", "ja-prose-3",
    "ja-acad-1", "ja-acad-2", "ja-acad-3",
    "zh-chat-1", "zh-chat-2", "zh-chat-3",
    "zh-prose-1", "zh-prose-2", "zh-prose-3",
    "zh-acad-1", "zh-acad-2", "zh-acad-3",
    "mn-chat-1", "mn-chat-2", "mn-chat-3",
    "mn-prose-1", "mn-prose-2", "mn-prose-3",
    "mn-acad-1", "mn-acad-2", "mn-acad-3",
    "ja_daily_01", "ja_prose_01", "ja_academic_01",
    "zh_daily_01", "zh_prose_01", "zh_academic_01",
    "mn_daily_01", "mn_prose_01", "mn_academic_01",
    "greeting_basic", "weather_chat", "thank_you", "efficiency_test", "tongue_twister",
    "daily", "challenge", "tech",
    "ja-min-pilot-2", "ja-min-pilot-4", "ja-topic-wa-1",
    "ja-b0-candidate-1", "ja-b0-coda-candidate-1", "ja-phonetic-development-1",
    "practice_ja_0", "practice_ja_1", "practice_ja_2", "practice_ja_3", "practice_ja_4",
    "practice_zh_0", "practice_zh_1", "practice_zh_2", "practice_zh_3", "practice_zh_4",
    "practice_mn_0", "practice_mn_1", "practice_mn_2", "practice_mn_3", "practice_mn_4",
    "practice_ko_0", "practice_ko_1", "practice_ko_2", "practice_ko_3", "practice_ko_4",
    "free_typing", "custom_script",
}


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def get_access_token() -> str:
    """Obtain GCP OAuth2 bearer token from service account JSON or firebase-tools OAuth."""
    sa_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    if sa_json:
        from google.oauth2 import service_account
        import google.auth.transport.requests

        info = json.loads(sa_json)
        creds = service_account.Credentials.from_service_account_info(
            info, scopes=["https://www.googleapis.com/auth/datastore"]
        )
        creds.refresh(google.auth.transport.requests.Request())
        if creds.token:
            return str(creds.token)

    sa_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
    if sa_path and Path(sa_path).is_file():
        from google.oauth2 import service_account
        import google.auth.transport.requests

        creds = service_account.Credentials.from_service_account_file(
            sa_path, scopes=["https://www.googleapis.com/auth/datastore"]
        )
        creds.refresh(google.auth.transport.requests.Request())
        if creds.token:
            return str(creds.token)

    if FIREBASE_TOOLS_CFG.is_file():
        cfg = json.loads(FIREBASE_TOOLS_CFG.read_text(encoding="utf-8"))
        tokens = cfg.get("tokens", {})
        expires_at_ms = int(tokens.get("expires_at") or 0)
        now_ms = int(time.time() * 1000)
        if not tokens.get("access_token") or (expires_at_ms - now_ms) < 120_000:
            fb_cmd = shutil.which("firebase") or shutil.which("firebase.cmd")
            cmd = [fb_cmd, "projects:list"] if fb_cmd else [
                shutil.which("npx") or "npx.cmd",
                "-y",
                "firebase-tools@latest",
                "projects:list",
            ]
            subprocess.run(cmd, check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            cfg = json.loads(FIREBASE_TOOLS_CFG.read_text(encoding="utf-8"))
            tokens = cfg.get("tokens", {})
        if tokens.get("access_token"):
            return str(tokens["access_token"])

    try:
        import google.auth
        import google.auth.transport.requests

        creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/datastore"])
        creds.refresh(google.auth.transport.requests.Request())
        if creds.token:
            return str(creds.token)
    except Exception as exc:
        raise RuntimeError(f"Unable to obtain Firestore admin credentials: {exc}") from exc

    raise RuntimeError("No valid Firestore admin credentials found.")


def firestore_request(
    url: str,
    token: str,
    method: str = "GET",
    body: dict[str, Any] | None = None,
) -> dict[str, Any]:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json; charset=utf-8",
    }
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as err:
        err_body = err.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Firestore {method} {url} -> HTTP {err.code}: {err_body[:400]}") from err


def list_collection_docs(project_id: str, collection: str, token: str) -> list[dict[str, Any]]:
    docs: list[dict[str, Any]] = []
    page_token: str | None = None
    base = (
        f"https://firestore.googleapis.com/v1/projects/{project_id}"
        f"/databases/(default)/documents/{collection}"
    )
    while True:
        url = f"{base}?pageSize=500"
        if page_token:
            url += f"&pageToken={urllib.request.quote(page_token)}"
        res = firestore_request(url, token, method="GET")
        batch = res.get("documents", [])
        docs.extend(batch)
        page_token = res.get("nextPageToken")
        if not page_token:
            break
    return docs


def f_str(fields: dict[str, Any], key: str, default: str = "") -> str:
    node = fields.get(key, {})
    return str(node.get("stringValue", default))


def f_int(fields: dict[str, Any], key: str, default: int = 0) -> int:
    node = fields.get(key, {})
    if "integerValue" in node:
        return int(node["integerValue"])
    if "doubleValue" in node:
        return int(float(node["doubleValue"]))
    return default


def f_bool(fields: dict[str, Any], key: str, default: bool = False) -> bool:
    node = fields.get(key, {})
    return bool(node.get("booleanValue", default))


def f_ts(fields: dict[str, Any], key: str, default: str = "") -> str:
    node = fields.get(key, {})
    return str(node.get("timestampValue", default))


PARTICIPANT_KEY_RE = re.compile(r"^p_[0-9a-f]{24}$")


def is_verified_participant_key(val: str) -> bool:
    return bool(val and PARTICIPANT_KEY_RE.fullmatch(val))


def hash_participant_uid(author_uid: str) -> str:
    digest = hashlib.sha256(
        f"kc-telemetry-participant-v1:{author_uid}".encode("utf-8")
    ).hexdigest()[:24]
    return f"p_{digest}"


def parse_and_validate_staging_doc(
    doc: dict[str, Any], allow_custom_prefix: str = ""
) -> tuple[str, dict[str, Any] | None, str]:
    full_name = str(doc.get("name", ""))
    doc_id = full_name.rsplit("/", 1)[-1]
    fields = doc.get("fields", {})

    source = f_str(fields, "source")
    language = f_str(fields, "language")
    raw_script_id = f_str(fields, "scriptId")
    if allow_custom_prefix and raw_script_id.startswith(allow_custom_prefix):
        script_id = raw_script_id
    else:
        script_id = raw_script_id if raw_script_id in ALLOWED_SCRIPT_IDS else "custom_script"
    input_method = f_str(fields, "inputMethod")
    condition_mode = f_str(fields, "conditionMode")
    author_uid = f_str(fields, "authorUid")
    app_version = f_str(fields, "appVersion")
    created_at = f_ts(fields, "createdAt") or str(doc.get("createTime", utc_now_iso()))

    keystrokes = f_int(fields, "keystrokes")
    output_chars = f_int(fields, "outputChars")
    active_duration_ms = f_int(fields, "activeDurationMs")
    backspace_count = f_int(fields, "backspaceCount")
    candidate_select_count = f_int(fields, "candidateSelectCount")
    tone_cycle_count = f_int(fields, "toneCycleCount")
    distance_mm_tenths = f_int(fields, "distanceMmTenths")
    is_ungraded = condition_mode == "free" or script_id == "free_typing"
    exact_match = 0 if is_ungraded else (1 if f_bool(fields, "exactMatch") else 0)

    if not (1 <= len(author_uid) <= 128):
        return full_name, None, "invalid_author_uid"
    if source not in ALLOWED_SOURCES:
        return full_name, None, "invalid_source"
    if language not in ALLOWED_LANGUAGES:
        return full_name, None, "invalid_language"
    if input_method not in ALLOWED_INPUT_METHODS:
        return full_name, None, "invalid_input_method"
    if condition_mode not in ALLOWED_CONDITIONS:
        return full_name, None, "invalid_condition_mode"
    if app_version not in ALLOWED_APP_VERSIONS:
        return full_name, None, "invalid_app_version"

    valid_nums = (
        1 <= keystrokes <= 100_000
        and 1 <= output_chars <= 100_000
        and 1 <= active_duration_ms <= 36_000_000
        and 0 <= backspace_count <= keystrokes
        and 0 <= candidate_select_count <= keystrokes
        and 0 <= tone_cycle_count <= keystrokes
        and 0 <= distance_mm_tenths <= 10_000_000
    )
    if not valid_nums:
        return full_name, None, "numeric_bounds_violation"

    kspc = keystrokes / max(1, output_chars)
    cpm = output_chars / max(0.001, active_duration_ms / 60_000.0)
    if kspc <= 0 or kspc > 100.0 or cpm <= 0 or cpm > 3_000.0:
        return full_name, None, "kspc_or_cpm_outlier"

    return full_name, {
        "doc_id": doc_id,
        "author_uid": hash_participant_uid(author_uid),
        "source": source,
        "language": language,
        "script_id": script_id,
        "input_method": input_method,
        "condition_mode": condition_mode,
        "keystrokes": keystrokes,
        "output_chars": output_chars,
        "active_duration_ms": active_duration_ms,
        "backspace_count": backspace_count,
        "candidate_select_count": candidate_select_count,
        "tone_cycle_count": tone_cycle_count,
        "distance_mm_tenths": distance_mm_tenths,
        "exact_match": exact_match,
        "app_version": app_version,
        "created_at": created_at,
        "kspc": round(kspc, 6),
        "cpm": round(cpm, 6),
        "ingested_at": utc_now_iso(),
    }, ""


def parse_ledger_doc(doc: dict[str, Any]) -> dict[str, Any] | None:
    full_name = str(doc.get("name", ""))
    doc_id = full_name.rsplit("/", 1)[-1]
    fields = doc.get("fields", {})
    source = f_str(fields, "source")
    language = f_str(fields, "language")
    script_id = f_str(fields, "scriptId")
    input_method = f_str(fields, "inputMethod")
    condition_mode = f_str(fields, "conditionMode")
    app_version = f_str(fields, "appVersion")
    raw_pk = f_str(fields, "participantKey")
    participant_key = raw_pk if is_verified_participant_key(raw_pk) else ""
    created_at = f_str(fields, "createdAtStr") or str(doc.get("createTime", utc_now_iso()))
    ingested_at = f_str(fields, "ingestedAt") or utc_now_iso()
    keystrokes = f_int(fields, "keystrokes")
    output_chars = f_int(fields, "outputChars")
    active_duration_ms = f_int(fields, "activeDurationMs")
    backspace_count = f_int(fields, "backspaceCount")
    candidate_select_count = f_int(fields, "candidateSelectCount")
    tone_cycle_count = f_int(fields, "toneCycleCount")
    distance_mm_tenths = f_int(fields, "distanceMmTenths")
    is_ungraded = condition_mode == "free" or script_id == "free_typing"
    exact_match = 0 if is_ungraded else (1 if f_bool(fields, "exactMatch") else 0)

    if not doc_id or keystrokes < 1 or output_chars < 1 or active_duration_ms < 1:
        return None
    kspc = keystrokes / max(1, output_chars)
    cpm = output_chars / max(0.001, active_duration_ms / 60_000.0)
    return {
        "doc_id": doc_id,
        "author_uid": participant_key,
        "source": source,
        "language": language,
        "script_id": script_id,
        "input_method": input_method,
        "condition_mode": condition_mode,
        "keystrokes": keystrokes,
        "output_chars": output_chars,
        "active_duration_ms": active_duration_ms,
        "backspace_count": backspace_count,
        "candidate_select_count": candidate_select_count,
        "tone_cycle_count": tone_cycle_count,
        "distance_mm_tenths": distance_mm_tenths,
        "exact_match": exact_match,
        "app_version": app_version,
        "created_at": created_at,
        "kspc": round(kspc, 6),
        "cpm": round(cpm, 6),
        "ingested_at": ingested_at,
    }


def init_db(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS telemetry_runs (
          doc_id TEXT PRIMARY KEY,
          author_uid TEXT NOT NULL,
          source TEXT NOT NULL,
          language TEXT NOT NULL,
          script_id TEXT NOT NULL,
          input_method TEXT NOT NULL,
          condition_mode TEXT NOT NULL,
          keystrokes INTEGER NOT NULL,
          output_chars INTEGER NOT NULL,
          active_duration_ms INTEGER NOT NULL,
          backspace_count INTEGER NOT NULL,
          candidate_select_count INTEGER NOT NULL,
          tone_cycle_count INTEGER NOT NULL,
          distance_mm_tenths INTEGER NOT NULL,
          exact_match INTEGER NOT NULL,
          app_version TEXT NOT NULL,
          created_at TEXT NOT NULL,
          kspc REAL NOT NULL,
          cpm REAL NOT NULL,
          ingested_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS telemetry_aggregates (
          group_id TEXT PRIMARY KEY,
          group_key TEXT NOT NULL,
          source TEXT NOT NULL,
          language TEXT NOT NULL,
          input_method TEXT NOT NULL,
          condition_mode TEXT NOT NULL,
          script_id TEXT NOT NULL,
          sample_sessions INTEGER NOT NULL,
          distinct_participants INTEGER NOT NULL DEFAULT 1,
          total_keystrokes INTEGER NOT NULL,
          total_output_chars INTEGER NOT NULL,
          total_duration_ms INTEGER NOT NULL,
          mean_kspc REAL NOT NULL,
          sd_kspc REAL NOT NULL,
          median_kspc REAL NOT NULL,
          mean_cpm REAL NOT NULL,
          sd_cpm REAL NOT NULL,
          backspace_rate REAL NOT NULL,
          candidate_select_rate REAL NOT NULL,
          tone_cycle_rate REAL NOT NULL,
          mean_distance_mm REAL NOT NULL,
          exact_match_rate REAL NOT NULL,
          updated_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS telemetry_job_runs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          run_at TEXT NOT NULL,
          engine TEXT NOT NULL,
          staging_fetched INTEGER NOT NULL,
          staging_inserted INTEGER NOT NULL,
          staging_outliers INTEGER NOT NULL,
          staging_purged INTEGER NOT NULL,
          total_runs_in_db INTEGER NOT NULL,
          groups_count INTEGER NOT NULL
        )
        """
    )
    try:
        conn.execute(
            "ALTER TABLE telemetry_aggregates ADD COLUMN distinct_participants INTEGER NOT NULL DEFAULT 1"
        )
    except sqlite3.OperationalError:
        pass
    conn.commit()


def clamp01(val: float) -> float:
    return round(max(0.0, min(1.0, val)), 4)


def make_group_id(group_key: str) -> str:
    return hashlib.sha256(group_key.encode("utf-8")).hexdigest()[:32]


def normalize_rows_for_agg(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {**r, "author_uid": str(r.get("author_uid") or "")}
        for r in rows
    ]


def validate_aggregate_row(agg: dict[str, Any]) -> bool:
    dp = int(agg.get("distinctParticipants", -1))
    return (
        1 <= len(agg["groupKey"]) <= 160
        and agg["source"] in ALLOWED_SOURCES
        and agg["language"] in ALLOWED_LANGUAGES
        and agg["inputMethod"] in ALLOWED_INPUT_METHODS
        and agg["conditionMode"] in ALLOWED_CONDITIONS
        and 1 <= agg["sampleSessions"] <= 100_000_000
        and 0 <= dp <= agg["sampleSessions"]
        and 1 <= agg["totalKeystrokes"] <= 1_000_000_000
        and 1 <= agg["totalOutputChars"] <= 1_000_000_000
        and 1 <= agg["totalDurationMs"] <= 100_000_000_000
        and 0.0 <= agg["meanKspc"] <= 1000.0
        and 0.0 <= agg["sdKspc"] <= 1000.0
        and 0.0 <= agg["medianKspc"] <= 1000.0
        and 0.0 <= agg["meanCpm"] <= 10000.0
        and 0.0 <= agg["sdCpm"] <= 10000.0
        and 0.0 <= agg["backspaceRate"] <= 1.0
        and 0.0 <= agg["candidateSelectRate"] <= 1.0
        and 0.0 <= agg["toneCycleRate"] <= 1.0
        and 0.0 <= agg["meanDistanceMm"] <= 1000000.0
        and 0.0 <= agg["exactMatchRate"] <= 1.0
    )


def aggregate_with_pyspark(rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], str]:
    from pyspark.sql import SparkSession
    from pyspark.sql import functions as F

    spark = (
        SparkSession.builder.appName("KeyComunicaterTelemetryHourly")
        .master("local[*]")
        .config("spark.ui.enabled", "false")
        .getOrCreate()
    )
    try:
        df = spark.createDataFrame(normalize_rows_for_agg(rows))
        grouped = (
            df.groupBy("source", "language", "input_method", "condition_mode", "script_id")
            .agg(
                F.count("*").alias("sample_sessions"),
                F.countDistinct(
                    F.when(
                        F.col("author_uid").rlike(r"^p_[0-9a-f]{24}$"),
                        F.col("author_uid"),
                    )
                ).alias("distinct_participants"),
                F.sum("keystrokes").alias("total_keystrokes"),
                F.sum("output_chars").alias("total_output_chars"),
                F.sum("active_duration_ms").alias("total_duration_ms"),
                F.avg("kspc").alias("mean_kspc"),
                F.coalesce(F.stddev_pop("kspc"), F.lit(0.0)).alias("sd_kspc"),
                F.percentile(F.col("kspc"), F.lit(0.5)).alias("median_kspc"),
                F.avg("cpm").alias("mean_cpm"),
                F.coalesce(F.stddev_pop("cpm"), F.lit(0.0)).alias("sd_cpm"),
                F.sum("backspace_count").alias("sum_bs"),
                F.sum("candidate_select_count").alias("sum_cand"),
                F.sum("tone_cycle_count").alias("sum_tone"),
                F.coalesce(
                    F.avg(
                        F.when(
                            F.col("distance_mm_tenths") > 0,
                            F.col("distance_mm_tenths") / F.lit(10.0),
                        )
                    ),
                    F.lit(0.0),
                ).alias("mean_distance_mm"),
                F.avg(F.col("exact_match").cast("double")).alias("exact_match_rate"),
            )
            .collect()
        )
        now = utc_now_iso()
        out: list[dict[str, Any]] = []
        for r in grouped:
            gkey = f"{r['source']}|{r['language']}|{r['input_method']}|{r['condition_mode']}|{r['script_id']}"
            tot_ks = max(1, int(r["total_keystrokes"]))
            is_ungraded = str(r["condition_mode"]) == "free" or str(r["script_id"]) == "free_typing"
            agg = {
                "groupId": make_group_id(gkey),
                "groupKey": gkey,
                "source": str(r["source"]),
                "language": str(r["language"]),
                "inputMethod": str(r["input_method"]),
                "conditionMode": str(r["condition_mode"]),
                "scriptId": str(r["script_id"]),
                "sampleSessions": int(r["sample_sessions"]),
                "distinctParticipants": int(r["distinct_participants"]),
                "totalKeystrokes": int(r["total_keystrokes"]),
                "totalOutputChars": int(r["total_output_chars"]),
                "totalDurationMs": int(r["total_duration_ms"]),
                "meanKspc": round(float(r["mean_kspc"]), 3),
                "sdKspc": round(float(r["sd_kspc"]), 3),
                "medianKspc": round(float(r["median_kspc"]), 3),
                "meanCpm": round(float(r["mean_cpm"]), 2),
                "sdCpm": round(float(r["sd_cpm"]), 2),
                "backspaceRate": clamp01(float(r["sum_bs"]) / tot_ks),
                "candidateSelectRate": clamp01(float(r["sum_cand"]) / tot_ks),
                "toneCycleRate": clamp01(float(r["sum_tone"]) / tot_ks),
                "meanDistanceMm": round(float(r["mean_distance_mm"]), 2),
                "exactMatchRate": 0.0 if is_ungraded else clamp01(float(r["exact_match_rate"])),
                "updatedAt": now,
            }
            if validate_aggregate_row(agg):
                out.append(agg)
        out.sort(key=lambda x: (-x["sampleSessions"], x["groupKey"]))
        return out, "pyspark"
    finally:
        spark.stop()


def aggregate_with_python_fallback(rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], str]:
    buckets: dict[tuple[str, str, str, str, str], list[dict[str, Any]]] = {}
    for row in normalize_rows_for_agg(rows):
        key = (
            row["source"],
            row["language"],
            row["input_method"],
            row["condition_mode"],
            row["script_id"],
        )
        buckets.setdefault(key, []).append(row)

    now = utc_now_iso()
    out: list[dict[str, Any]] = []
    for (source, language, input_method, condition_mode, script_id), items in buckets.items():
        gkey = f"{source}|{language}|{input_method}|{condition_mode}|{script_id}"
        kspcs = [float(x["kspc"]) for x in items]
        cpms = [float(x["cpm"]) for x in items]
        tot_ks = sum(int(x["keystrokes"]) for x in items)
        tot_chars = sum(int(x["output_chars"]) for x in items)
        tot_ms = sum(int(x["active_duration_ms"]) for x in items)
        tot_bs = sum(int(x["backspace_count"]) for x in items)
        tot_cand = sum(int(x["candidate_select_count"]) for x in items)
        tot_tone = sum(int(x["tone_cycle_count"]) for x in items)
        pos_dists = [float(x["distance_mm_tenths"]) / 10.0 for x in items if int(x["distance_mm_tenths"]) > 0]
        exacts = [float(x["exact_match"]) for x in items]
        distinct_participants = len(
            {
                str(x["author_uid"])
                for x in items
                if is_verified_participant_key(str(x.get("author_uid") or ""))
            }
        )
        is_ungraded = condition_mode == "free" or script_id == "free_typing"
        denom = max(1, tot_ks)
        agg = {
            "groupId": make_group_id(gkey),
            "groupKey": gkey,
            "source": source,
            "language": language,
            "inputMethod": input_method,
            "conditionMode": condition_mode,
            "scriptId": script_id,
            "sampleSessions": len(items),
            "distinctParticipants": distinct_participants,
            "totalKeystrokes": tot_ks,
            "totalOutputChars": tot_chars,
            "totalDurationMs": tot_ms,
            "meanKspc": round(statistics.mean(kspcs), 3),
            "sdKspc": round(statistics.pstdev(kspcs) if len(kspcs) > 1 else 0.0, 3),
            "medianKspc": round(statistics.median(kspcs), 3),
            "meanCpm": round(statistics.mean(cpms), 2),
            "sdCpm": round(statistics.pstdev(cpms) if len(cpms) > 1 else 0.0, 2),
            "backspaceRate": clamp01(tot_bs / denom),
            "candidateSelectRate": clamp01(tot_cand / denom),
            "toneCycleRate": clamp01(tot_tone / denom),
            "meanDistanceMm": round(statistics.mean(pos_dists), 2) if pos_dists else 0.0,
            "exactMatchRate": 0.0 if is_ungraded else clamp01(statistics.mean(exacts)),
            "updatedAt": now,
        }
        if validate_aggregate_row(agg):
            out.append(agg)
    out.sort(key=lambda x: (-x["sampleSessions"], x["groupKey"]))
    return out, "python-sqlite-fallback"


def run_aggregation(rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], str]:
    if not rows:
        return [], "none"
    try:
        return aggregate_with_pyspark(rows)
    except Exception as exc:
        print(f"[spark-fallback] {type(exc).__name__}: {exc}", file=sys.stderr)
        return aggregate_with_python_fallback(rows)


def commit_batch_writes(project_id: str, token: str, writes: list[dict[str, Any]]) -> None:
    if not writes:
        return
    url = (
        f"https://firestore.googleapis.com/v1/projects/{project_id}"
        "/databases/(default)/documents:commit"
    )
    chunk_size = 400
    for idx in range(0, len(writes), chunk_size):
        chunk = writes[idx : idx + chunk_size]
        firestore_request(url, token, method="POST", body={"writes": chunk})


def build_ledger_write(project_id: str, row: dict[str, Any]) -> dict[str, Any]:
    doc_name = f"projects/{project_id}/databases/(default)/documents/telemetryLedger/{row['doc_id']}"
    return {
        "update": {
            "name": doc_name,
            "fields": {
                "participantKey": {"stringValue": str(row["author_uid"])},
                "source": {"stringValue": row["source"]},
                "language": {"stringValue": row["language"]},
                "scriptId": {"stringValue": row["script_id"]},
                "inputMethod": {"stringValue": row["input_method"]},
                "conditionMode": {"stringValue": row["condition_mode"]},
                "keystrokes": {"integerValue": str(row["keystrokes"])},
                "outputChars": {"integerValue": str(row["output_chars"])},
                "activeDurationMs": {"integerValue": str(row["active_duration_ms"])},
                "backspaceCount": {"integerValue": str(row["backspace_count"])},
                "candidateSelectCount": {"integerValue": str(row["candidate_select_count"])},
                "toneCycleCount": {"integerValue": str(row["tone_cycle_count"])},
                "distanceMmTenths": {"integerValue": str(row["distance_mm_tenths"])},
                "exactMatch": {"booleanValue": bool(row["exact_match"])},
                "appVersion": {"stringValue": row["app_version"]},
                "createdAtStr": {"stringValue": row["created_at"]},
                "ingestedAt": {"stringValue": row["ingested_at"]},
            },
        },
        "updateTransforms": [
            {
                "fieldPath": "storedAt",
                "setToServerValue": "REQUEST_TIME",
            }
        ],
    }


def build_rejected_write(project_id: str, doc_id: str, reason: str, doc: dict[str, Any]) -> dict[str, Any]:
    fields = doc.get("fields", {})
    doc_name = f"projects/{project_id}/databases/(default)/documents/telemetryRejectedLedger/{doc_id}"
    return {
        "update": {
            "name": doc_name,
            "fields": {
                "reason": {"stringValue": reason[:64]},
                "source": {"stringValue": f_str(fields, "source")[:40]},
                "language": {"stringValue": f_str(fields, "language")[:16]},
                "rejectedAtStr": {"stringValue": utc_now_iso()},
            },
        },
        "updateTransforms": [
            {
                "fieldPath": "storedAt",
                "setToServerValue": "REQUEST_TIME",
            }
        ],
    }


def build_aggregate_write(project_id: str, agg: dict[str, Any]) -> dict[str, Any]:
    doc_name = (
        f"projects/{project_id}/databases/(default)/documents/telemetryAggregates/{agg['groupId']}"
    )
    return {
        "update": {
            "name": doc_name,
            "fields": {
                "groupKey": {"stringValue": agg["groupKey"]},
                "source": {"stringValue": agg["source"]},
                "language": {"stringValue": agg["language"]},
                "inputMethod": {"stringValue": agg["inputMethod"]},
                "conditionMode": {"stringValue": agg["conditionMode"]},
                "scriptId": {"stringValue": agg["scriptId"]},
                "sampleSessions": {"integerValue": str(agg["sampleSessions"])},
                "distinctParticipants": {"integerValue": str(agg["distinctParticipants"])},
                "totalKeystrokes": {"integerValue": str(agg["totalKeystrokes"])},
                "totalOutputChars": {"integerValue": str(agg["totalOutputChars"])},
                "totalDurationMs": {"integerValue": str(agg["totalDurationMs"])},
                "meanKspc": {"doubleValue": float(agg["meanKspc"])},
                "sdKspc": {"doubleValue": float(agg["sdKspc"])},
                "medianKspc": {"doubleValue": float(agg["medianKspc"])},
                "meanCpm": {"doubleValue": float(agg["meanCpm"])},
                "sdCpm": {"doubleValue": float(agg["sdCpm"])},
                "backspaceRate": {"doubleValue": float(agg["backspaceRate"])},
                "candidateSelectRate": {"doubleValue": float(agg["candidateSelectRate"])},
                "toneCycleRate": {"doubleValue": float(agg["toneCycleRate"])},
                "meanDistanceMm": {"doubleValue": float(agg["meanDistanceMm"])},
                "exactMatchRate": {"doubleValue": float(agg["exactMatchRate"])},
            },
        },
        "updateTransforms": [
            {
                "fieldPath": "updatedAt",
                "setToServerValue": "REQUEST_TIME",
            }
        ],
    }


def insert_run_sqlite(conn: sqlite3.Connection, row: dict[str, Any]) -> int:
    cur = conn.execute(
        """
        INSERT OR IGNORE INTO telemetry_runs (
          doc_id, author_uid, source, language, script_id, input_method, condition_mode,
          keystrokes, output_chars, active_duration_ms, backspace_count,
          candidate_select_count, tone_cycle_count, distance_mm_tenths, exact_match,
          app_version, created_at, kspc, cpm, ingested_at
        ) VALUES (
          :doc_id, :author_uid, :source, :language, :script_id, :input_method, :condition_mode,
          :keystrokes, :output_chars, :active_duration_ms, :backspace_count,
          :candidate_select_count, :tone_cycle_count, :distance_mm_tenths, :exact_match,
          :app_version, :created_at, :kspc, :cpm, :ingested_at
        )
        """,
        row,
    )
    return cur.rowcount


def main() -> int:
    parser = argparse.ArgumentParser(description="Key Comunicater hourly Spark telemetry processor")
    parser.add_argument("--project", default=DEFAULT_PROJECT_ID)
    parser.add_argument("--sqlite-path", type=Path, default=DEFAULT_SQLITE)
    parser.add_argument("--summary-json", type=Path, default=DEFAULT_SUMMARY_JSON)
    parser.add_argument("--min-public-samples", type=int, default=3)
    parser.add_argument("--min-public-participants", type=int, default=3)
    parser.add_argument("--allow-script-prefix", default="")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--keep-staging", action="store_true")
    parser.add_argument(
        "--purge-prefix",
        default="",
        help="Remove synthetic script_id/doc_id prefix from SQLite, ledgers, summary JSON, and telemetryAggregates.",
    )
    args = parser.parse_args()
    if args.min_public_samples < 3 or args.min_public_participants < 3:
        raise ValueError("--min-public-samples and --min-public-participants must be >= 3")

    token = get_access_token()
    args.sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    args.summary_json.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(str(args.sqlite_path))
    conn.row_factory = sqlite3.Row
    init_db(conn)

    # 1. Pull pending staging docs and classify valid vs outlier/rejected
    staging_docs = list_collection_docs(args.project, "telemetryStaging", token)
    parsed_valid: list[dict[str, Any]] = []
    rejected_items: list[tuple[str, str, dict[str, Any]]] = []
    purge_names: list[str] = []

    for doc in staging_docs:
        full_name, row, reason = parse_and_validate_staging_doc(
            doc, allow_custom_prefix=args.allow_script_prefix
        )
        if full_name:
            purge_names.append(full_name)
        if row is None:
            doc_id = full_name.rsplit("/", 1)[-1]
            rejected_items.append((doc_id, reason or "unknown_invalid", doc))
        else:
            parsed_valid.append(row)

    # 2. Authoritative Cloud Ledger sync (reconcile SQLite strictly from telemetryLedger + staging)
    purge_prefix = args.purge_prefix

    def matches_purge(script_id: str, doc_id: str) -> bool:
        return bool(purge_prefix) and (
            script_id.startswith(purge_prefix) or doc_id.startswith(purge_prefix)
        )

    ledger_docs = list_collection_docs(args.project, "telemetryLedger", token)
    reconciled_rows: dict[str, dict[str, Any]] = {}
    for ldoc in ledger_docs:
        lrow = parse_ledger_doc(ldoc)
        if lrow is not None:
            reconciled_rows[lrow["doc_id"]] = lrow

    authoritative_map: dict[str, dict[str, Any]] = {
        did: r
        for did, r in reconciled_rows.items()
        if not matches_purge(str(r["script_id"]), str(did))
    }
    inserted = 0
    for row in parsed_valid:
        if matches_purge(str(row["script_id"]), str(row["doc_id"])):
            continue
        if row["doc_id"] not in reconciled_rows:
            inserted += 1
        authoritative_map[row["doc_id"]] = row

    if not args.dry_run:
        ledger_writes = [
            build_ledger_write(args.project, r)
            for r in parsed_valid
            if r["doc_id"] not in reconciled_rows
            and not matches_purge(str(r["script_id"]), str(r["doc_id"]))
        ]
        rejected_writes = [
            build_rejected_write(args.project, did, reason, doc)
            for did, reason, doc in rejected_items
            if not matches_purge(f_str(doc.get("fields", {}), "scriptId"), did)
        ]
        commit_batch_writes(args.project, token, ledger_writes)
        commit_batch_writes(args.project, token, rejected_writes)

        if purge_prefix:
            ledger_deletes = [
                {"delete": str(d["name"])}
                for d in ledger_docs
                if matches_purge(
                    f_str(d.get("fields", {}), "scriptId"),
                    str(d.get("name", "")).rsplit("/", 1)[-1],
                )
            ]
            commit_batch_writes(args.project, token, ledger_deletes)

            rej_docs = list_collection_docs(args.project, "telemetryRejectedLedger", token)
            rej_deletes = [
                {"delete": str(d["name"])}
                for d in rej_docs
                if str(d.get("name", "")).rsplit("/", 1)[-1].startswith(purge_prefix)
            ]
            commit_batch_writes(args.project, token, rej_deletes)

        # Replace SQLite runs strictly from authoritative Cloud Ledger + current valid staging
        # so rows purged from telemetryLedger can never resurrect from a stale SQLite cache.
        conn.execute("DELETE FROM telemetry_runs")
        for r in authoritative_map.values():
            insert_run_sqlite(conn, r)
        conn.commit()
        all_rows = [dict(r) for r in conn.execute("SELECT * FROM telemetry_runs").fetchall()]
    else:
        all_rows = list(authoritative_map.values())

    all_aggregates, engine = run_aggregation(all_rows)
    public_aggregates = [
        a
        for a in all_aggregates
        if a["sampleSessions"] >= args.min_public_samples
        and a.get("distinctParticipants", 1) >= args.min_public_participants
    ]

    if not args.dry_run:
        conn.execute("DELETE FROM telemetry_aggregates")
        for agg in all_aggregates:
            conn.execute(
                """
                INSERT INTO telemetry_aggregates (
                  group_id, group_key, source, language, input_method, condition_mode, script_id,
                  sample_sessions, distinct_participants, total_keystrokes, total_output_chars, total_duration_ms,
                  mean_kspc, sd_kspc, median_kspc, mean_cpm, sd_cpm,
                  backspace_rate, candidate_select_rate, tone_cycle_rate,
                  mean_distance_mm, exact_match_rate, updated_at
                ) VALUES (
                  :groupId, :groupKey, :source, :language, :inputMethod, :conditionMode, :scriptId,
                  :sampleSessions, :distinctParticipants, :totalKeystrokes, :totalOutputChars, :totalDurationMs,
                  :meanKspc, :sdKspc, :medianKspc, :meanCpm, :sdCpm,
                  :backspaceRate, :candidateSelectRate, :toneCycleRate,
                  :meanDistanceMm, :exactMatchRate, :updatedAt
                )
                """,
                agg,
            )

        existing_aggs = list_collection_docs(args.project, "telemetryAggregates", token)
        desired_pub_ids = {a["groupId"] for a in public_aggregates}
        stale_deletes = [
            {"delete": str(d["name"])}
            for d in existing_aggs
            if str(d.get("name", "")).rsplit("/", 1)[-1] not in desired_pub_ids
        ]
        agg_writes = [build_aggregate_write(args.project, agg) for agg in public_aggregates]
        commit_batch_writes(args.project, token, agg_writes + stale_deletes)

        # Purge telemetryStaging ONLY after ledger + aggregates commits succeeded
        purged_count = 0
        if not args.keep_staging and purge_names:
            delete_writes = [{"delete": name} for name in purge_names]
            commit_batch_writes(args.project, token, delete_writes)
            purged_count = len(delete_writes)

        conn.execute(
            """
            INSERT INTO telemetry_job_runs (
              run_at, engine, staging_fetched, staging_inserted, staging_outliers,
              staging_purged, total_runs_in_db, groups_count
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                utc_now_iso(),
                engine,
                len(staging_docs),
                inserted,
                len(rejected_items),
                purged_count,
                len(all_rows),
                len(public_aggregates),
            ),
        )
        conn.commit()

        summary_payload = {
            "generatedAt": utc_now_iso(),
            "engine": engine,
            "minPublicSamples": args.min_public_samples,
            "minPublicParticipants": args.min_public_participants,
            "stagingFetched": len(staging_docs),
            "stagingInserted": inserted,
            "stagingOutliers": len(rejected_items),
            "stagingPurged": purged_count,
            "totalSessions": len(all_rows),
            "groupsCount": len(public_aggregates),
            "groups": public_aggregates,
        }
        args.summary_json.write_text(
            json.dumps(summary_payload, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    else:
        purged_count = 0

    conn.close()
    result = {
        "engine": engine,
        "dryRun": args.dry_run,
        "stagingFetched": len(staging_docs),
        "stagingInserted": inserted,
        "stagingOutliers": len(rejected_items),
        "stagingPurged": purged_count,
        "totalRunsInDb": len(all_rows),
        "allGroupsCount": len(all_aggregates),
        "publicGroupsCount": len(public_aggregates),
        "summaryJson": str(args.summary_json),
        "sqlitePath": str(args.sqlite_path),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
