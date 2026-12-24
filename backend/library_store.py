"""SQLite persistence layer for tracks, captions, and background jobs."""
from __future__ import annotations

import json
import sqlite3
import threading
import time
from pathlib import Path
from typing import Dict, List, Optional

from backend.config import DB_PATH, OUTPUTS_DIR


class LibraryStore:
    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.db_path = db_path
        self._lock = threading.RLock()
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=30.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS tracks (
                    id TEXT PRIMARY KEY,
                    job_id TEXT,
                    mode TEXT NOT NULL,
                    title TEXT NOT NULL,
                    preset_id TEXT NOT NULL,
                    preset_name TEXT NOT NULL,
                    genre TEXT NOT NULL,
                    mood TEXT NOT NULL,
                    duration_seconds REAL NOT NULL,
                    requested_duration_seconds INTEGER NOT NULL,
                    bpm REAL NOT NULL,
                    musical_key TEXT NOT NULL,
                    quality_id TEXT NOT NULL,
                    quality_label TEXT NOT NULL,
                    sample_rate INTEGER NOT NULL,
                    wav_bits INTEGER NOT NULL,
                    mp3_bitrate TEXT NOT NULL,
                    engine_id TEXT NOT NULL,
                    engine_label TEXT NOT NULL,
                    source_name TEXT,
                    variation_index INTEGER NOT NULL DEFAULT 0,
                    variation_label TEXT,
                    wav_path TEXT NOT NULL,
                    mp3_path TEXT NOT NULL,
                    wav_size_bytes INTEGER NOT NULL DEFAULT 0,
                    mp3_size_bytes INTEGER NOT NULL DEFAULT 0,
                    waveform_json TEXT NOT NULL,
                    sections_json TEXT NOT NULL,
                    quality_report_json TEXT NOT NULL,
                    captions_json TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS jobs (
                    id TEXT PRIMARY KEY,
                    mode TEXT NOT NULL,
                    status TEXT NOT NULL,
                    progress REAL NOT NULL DEFAULT 0.0,
                    stage TEXT NOT NULL DEFAULT 'Queued',
                    message TEXT NOT NULL DEFAULT '',
                    error TEXT,
                    params_json TEXT NOT NULL,
                    track_ids_json TEXT NOT NULL DEFAULT '[]',
                    logs_json TEXT NOT NULL DEFAULT '[]',
                    created_at REAL NOT NULL,
                    updated_at REAL NOT NULL
                )
                """
            )
            conn.commit()

    def save_track(self, track: dict) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO tracks (
                    id, job_id, mode, title, preset_id, preset_name, genre, mood,
                    duration_seconds, requested_duration_seconds, bpm, musical_key,
                    quality_id, quality_label, sample_rate, wav_bits, mp3_bitrate,
                    engine_id, engine_label, source_name, variation_index, variation_label,
                    wav_path, mp3_path, wav_size_bytes, mp3_size_bytes,
                    waveform_json, sections_json, quality_report_json, captions_json, created_at
                ) VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?,
                    ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?,
                    ?, ?, ?, ?,
                    ?, ?, ?, ?, ?
                )
                """,
                (
                    track["id"],
                    track.get("job_id"),
                    track["mode"],
                    track["title"],
                    track["preset_id"],
                    track["preset_name"],
                    track["genre"],
                    track["mood"],
                    float(track["duration_seconds"]),
                    int(track["requested_duration_seconds"]),
                    float(track["bpm"]),
                    track["musical_key"],
                    track["quality_id"],
                    track["quality_label"],
                    int(track["sample_rate"]),
                    int(track["wav_bits"]),
                    track["mp3_bitrate"],
                    track["engine_id"],
                    track["engine_label"],
                    track.get("source_name") or "",
                    int(track.get("variation_index", 0)),
                    track.get("variation_label") or "",
                    track["wav_path"],
                    track["mp3_path"],
                    int(track.get("wav_size_bytes", 0)),
                    int(track.get("mp3_size_bytes", 0)),
                    json.dumps(track["waveform"]),
                    json.dumps(track["sections"]),
                    json.dumps(track["quality_report"]),
                    json.dumps(track["captions"]),
                    float(track.get("created_at", time.time())),
                ),
            )
            conn.commit()

    def _row_to_track(self, row: sqlite3.Row, include_paths: bool = False) -> dict:
        d = {
            "id": row["id"],
            "job_id": row["job_id"],
            "mode": row["mode"],
            "title": row["title"],
            "preset_id": row["preset_id"],
            "preset_name": row["preset_name"],
            "genre": row["genre"],
            "mood": row["mood"],
            "duration_seconds": row["duration_seconds"],
            "requested_duration_seconds": row["requested_duration_seconds"],
            "bpm": row["bpm"],
            "musical_key": row["musical_key"],
            "quality_id": row["quality_id"],
            "quality_label": row["quality_label"],
            "sample_rate": row["sample_rate"],
            "wav_bits": row["wav_bits"],
            "mp3_bitrate": row["mp3_bitrate"],
            "engine_id": row["engine_id"],
            "engine_label": row["engine_label"],
            "source_name": row["source_name"],
            "variation_index": row["variation_index"],
            "variation_label": row["variation_label"],
            "wav_size_bytes": row["wav_size_bytes"],
            "mp3_size_bytes": row["mp3_size_bytes"],
            "waveform": json.loads(row["waveform_json"]),
            "sections": json.loads(row["sections_json"]),
            "quality_report": json.loads(row["quality_report_json"]),
            "captions": json.loads(row["captions_json"]),
            "created_at": row["created_at"],
            "stream_url": f"/api/tracks/{row['id']}/stream",
            "download_mp3_url": f"/api/tracks/{row['id']}/download/mp3",
            "download_wav_url": f"/api/tracks/{row['id']}/download/wav",
        }
        if include_paths:
            d["wav_path"] = row["wav_path"]
            d["mp3_path"] = row["mp3_path"]
        return d

    def list_tracks(self, limit: int = 200) -> List[dict]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM tracks ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._row_to_track(r) for r in rows]

    def get_track(self, track_id: str, include_paths: bool = False) -> Optional[dict]:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM tracks WHERE id = ?", (track_id,)).fetchone()
        return self._row_to_track(row, include_paths=include_paths) if row else None

    def get_tracks_by_ids(self, track_ids: List[str], include_paths: bool = False) -> List[dict]:
        if not track_ids:
            return []
        placeholders = ",".join("?" for _ in track_ids)
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                f"SELECT * FROM tracks WHERE id IN ({placeholders}) ORDER BY variation_index ASC",
                tuple(track_ids),
            ).fetchall()
        return [self._row_to_track(r, include_paths=include_paths) for r in rows]

    def delete_track(self, track_id: str) -> bool:
        track = self.get_track(track_id, include_paths=True)
        if not track:
            return False
        for key in ("wav_path", "mp3_path"):
            p = Path(track[key])
            try:
                if p.exists() and OUTPUTS_DIR in p.resolve().parents:
                    p.unlink()
            except Exception:
                pass
        with self._lock, self._connect() as conn:
            conn.execute("DELETE FROM tracks WHERE id = ?", (track_id,))
            conn.commit()
        return True

    def save_job(self, job: dict) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO jobs (
                    id, mode, status, progress, stage, message, error,
                    params_json, track_ids_json, logs_json, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    job["id"],
                    job["mode"],
                    job["status"],
                    float(job.get("progress", 0.0)),
                    job.get("stage", "Queued"),
                    job.get("message", ""),
                    job.get("error"),
                    json.dumps(job.get("params", {})),
                    json.dumps(job.get("track_ids", [])),
                    json.dumps(job.get("logs", [])[-80:]),
                    float(job.get("created_at", time.time())),
                    float(job.get("updated_at", time.time())),
                ),
            )
            conn.commit()

    def _row_to_job(self, row: sqlite3.Row) -> dict:
        return {
            "id": row["id"],
            "mode": row["mode"],
            "status": row["status"],
            "progress": row["progress"],
            "stage": row["stage"],
            "message": row["message"],
            "error": row["error"],
            "params": json.loads(row["params_json"]),
            "track_ids": json.loads(row["track_ids_json"]),
            "logs": json.loads(row["logs_json"]),
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }

    def get_job(self, job_id: str) -> Optional[dict]:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
        return self._row_to_job(row) if row else None

    def list_jobs(self, limit: int = 30) -> List[dict]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._row_to_job(r) for r in rows]


store = LibraryStore()
