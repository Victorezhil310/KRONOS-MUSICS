"""Background job execution manager with real progress updates."""
from __future__ import annotations

import random
import threading
import time
import traceback
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Dict, List, Optional

from backend.caption_generator import generate_caption_pack
from backend.config import OUTPUTS_DIR, QUALITY_PROFILES
from backend.library_store import store
from backend.original_engine import generate_original_track
from backend.presets import PRESET_ORDER, get_preset
from backend.quality_engine import master_and_export
from backend.remix_engine import analyze_audio, decode_uploaded_audio, generate_remix_track


class JobManager:
    def __init__(self, max_workers: int = 2) -> None:
        self._pool = ThreadPoolExecutor(max_workers=max_workers, thread_name_prefix="kronos_job")
        self._lock = threading.RLock()
        self._live_jobs: Dict[str, dict] = {}

    def _update(
        self,
        job_id: str,
        *,
        status: Optional[str] = None,
        progress: Optional[float] = None,
        stage: Optional[str] = None,
        message: Optional[str] = None,
        error: Optional[str] = None,
        log: Optional[str] = None,
        track_id: Optional[str] = None,
    ) -> dict:
        with self._lock:
            job = self._live_jobs.get(job_id) or store.get_job(job_id)
            if not job:
                raise KeyError(f"Unknown job: {job_id}")
            if status is not None:
                job["status"] = status
            if progress is not None:
                job["progress"] = round(float(max(0.0, min(100.0, progress))), 1)
            if stage is not None:
                job["stage"] = stage
            if message is not None:
                job["message"] = message
            if error is not None:
                job["error"] = error
            if log:
                ts = time.strftime("%H:%M:%S")
                job.setdefault("logs", []).append(f"[{ts}] {log}")
                job["logs"] = job["logs"][-80:]
            if track_id and track_id not in job.setdefault("track_ids", []):
                job["track_ids"].append(track_id)
            job["updated_at"] = time.time()
            self._live_jobs[job_id] = job
            store.save_job(job)
            return dict(job)

    def get_job(self, job_id: str) -> Optional[dict]:
        with self._lock:
            live = self._live_jobs.get(job_id)
            if live:
                return dict(live)
        return store.get_job(job_id)

    def submit_original_job(
        self,
        *,
        preset_id: str,
        auto_direction: bool,
        duration_seconds: int,
        variations: int,
        quality_id: str,
        controls: Optional[dict] = None,
    ) -> dict:
        job_id = f"job_{uuid.uuid4().hex[:12]}"
        now = time.time()
        job = {
            "id": job_id,
            "mode": "original",
            "status": "queued",
            "progress": 0.0,
            "stage": "Queued",
            "message": "Preparing original composition pipeline...",
            "error": None,
            "params": {
                "preset_id": preset_id,
                "auto_direction": bool(auto_direction),
                "duration_seconds": int(duration_seconds),
                "variations": int(variations),
                "quality_id": quality_id,
                "controls": controls or {},
            },
            "track_ids": [],
            "logs": [f"[{time.strftime('%H:%M:%S')}] Original Music job queued ({variations} variation(s), {duration_seconds}s, {quality_id})."],
            "created_at": now,
            "updated_at": now,
        }
        with self._lock:
            self._live_jobs[job_id] = job
            store.save_job(job)

        self._pool.submit(self._run_original_job, job_id)
        return dict(job)

    def submit_remix_job(
        self,
        *,
        upload_paths: List[Path],
        source_name: str,
        preset_id: str,
        duration_seconds: int,
        variations: int,
        quality_id: str,
        controls: Optional[dict] = None,
    ) -> dict:
        job_id = f"job_{uuid.uuid4().hex[:12]}"
        now = time.time()
        job = {
            "id": job_id,
            "mode": "remix",
            "status": "queued",
            "progress": 0.0,
            "stage": "Queued",
            "message": f"Preparing remix pipeline for '{source_name}'...",
            "error": None,
            "params": {
                "source_name": source_name,
                "preset_id": preset_id,
                "duration_seconds": int(duration_seconds),
                "variations": int(variations),
                "quality_id": quality_id,
                "controls": controls or {},
            },
            "track_ids": [],
            "logs": [f"[{time.strftime('%H:%M:%S')}] Remix job queued for '{source_name}' ({len(upload_paths)} part(s), {variations} version(s), {duration_seconds}s, {quality_id})."],
            "created_at": now,
            "updated_at": now,
        }
        with self._lock:
            self._live_jobs[job_id] = job
            store.save_job(job)

        self._pool.submit(self._run_remix_job, job_id, upload_paths)
        return dict(job)

    def _run_original_job(self, job_id: str) -> None:
        try:
            job = self.get_job(job_id)
            params = job["params"]
            duration_s = int(params["duration_seconds"])
            variations = int(params["variations"])
            quality_id = params["quality_id"]
            quality_label = QUALITY_PROFILES.get(quality_id, QUALITY_PROFILES["studio"])["label"]
            auto_dir = bool(params["auto_direction"])
            base_preset_id = params["preset_id"]

            self._update(
                job_id,
                status="running",
                progress=3.0,
                stage="Selecting Direction",
                message="Configuring musical direction and checking AI model status...",
                log="Initializing Signature Sound Library & arrangement blueprint.",
            )

            # Build distinct preset list across variations if Auto Creative Direction is enabled
            if auto_dir:
                chosen_ids = [base_preset_id] if base_preset_id in PRESET_ORDER else ["original_signature"]
                pool = [p for p in PRESET_ORDER if p not in chosen_ids]
                random.shuffle(pool)
                chosen_ids.extend(pool[: max(0, variations - 1)])
            else:
                chosen_ids = [base_preset_id] * variations

            for idx in range(variations):
                preset = get_preset(chosen_ids[idx])
                track_id = f"trk_{uuid.uuid4().hex[:12]}"
                base_p = (idx / max(variations, 1)) * 96.0 + 4.0
                span_p = 96.0 / max(variations, 1)

                def _cb(local_frac: float, stg: str, msg: str) -> None:
                    self._update(
                        job_id,
                        progress=base_p + local_frac * span_p * 0.86,
                        stage=f"[{idx + 1}/{variations}] {stg}",
                        message=f"{preset['name']}: {msg}",
                    )

                self._update(
                    job_id,
                    progress=base_p + 1.0,
                    stage=f"[{idx + 1}/{variations}] Composing",
                    message=f"Creating {preset['name']} ({duration_s}s)...",
                    log=f"Starting variation {idx + 1}/{variations} — Preset: {preset['name']}.",
                )

                gen = generate_original_track(
                    track_id=track_id,
                    preset=preset,
                    duration_seconds=duration_s,
                    variation_index=idx,
                    prefer_ai_model=True,
                    controls=params.get("controls"),
                    progress_cb=_cb,
                )

                _cb(0.90, "Mastering & Export", f"Running {quality_label} mastering pipeline (WAV + MP3)...")
                wav_path = OUTPUTS_DIR / f"{track_id}.wav"
                mp3_path = OUTPUTS_DIR / f"{track_id}.mp3"

                report, waveform = master_and_export(
                    audio=gen["audio"],
                    src_sr=int(gen["sr"]),
                    requested_duration_seconds=duration_s,
                    quality_id=quality_id,
                    stereo_width=float(preset["dsp"]["stereo_width"]),
                    wav_out_path=wav_path,
                    mp3_out_path=mp3_path,
                    source_report=None,
                )

                captions = generate_caption_pack(
                    track_id=track_id,
                    preset=preset,
                    bpm=gen["bpm"],
                    musical_key=gen["musical_key"],
                    duration_seconds=report["duration_seconds"],
                    mode="original",
                    variation_index=idx,
                    variation_label=gen["variation_label"],
                    engine_label=gen["engine_label"],
                    quality_label=quality_label,
                    copyright_note=gen.get("copyright_note", ""),
                )

                track_doc = {
                    "id": track_id,
                    "job_id": job_id,
                    "mode": "original",
                    "title": captions["title"],
                    "preset_id": preset["id"],
                    "preset_name": preset["name"],
                    "genre": preset["genre"],
                    "mood": preset["mood"],
                    "duration_seconds": report["duration_seconds"],
                    "requested_duration_seconds": duration_s,
                    "bpm": gen["bpm"],
                    "musical_key": gen["musical_key"],
                    "quality_id": quality_id,
                    "quality_label": quality_label,
                    "sample_rate": report["sample_rate"],
                    "wav_bits": report["wav_bits"],
                    "mp3_bitrate": report["mp3_bitrate"],
                    "engine_id": gen["engine_id"],
                    "engine_label": gen["engine_label"],
                    "source_name": "",
                    "variation_index": idx,
                    "variation_label": gen["variation_label"],
                    "wav_path": str(wav_path),
                    "mp3_path": str(mp3_path),
                    "wav_size_bytes": wav_path.stat().st_size if wav_path.exists() else 0,
                    "mp3_size_bytes": mp3_path.stat().st_size if mp3_path.exists() else 0,
                    "waveform": waveform,
                    "sections": gen["sections"],
                    "quality_report": report,
                    "captions": captions,
                    "created_at": time.time(),
                }
                store.save_track(track_doc)
                self._update(
                    job_id,
                    progress=base_p + span_p * 0.98,
                    track_id=track_id,
                    log=(
                        f"Completed '{captions['title']}' — {report['duration_seconds']:.1f}s verified, "
                        f"{gen['bpm']:.0f} BPM, {report['integrated_lufs']:.1f} LUFS, "
                        f"{report['wav_bits']}-bit WAV + {report['mp3_bitrate']} MP3."
                    ),
                )

            self._update(
                job_id,
                status="completed",
                progress=100.0,
                stage="Completed",
                message=f"Generated {variations} full-length track(s) with English caption packs!",
                log="Job completed successfully.",
            )
        except Exception as exc:
            traceback.print_exc()
            self._update(
                job_id,
                status="failed",
                stage="Failed",
                message=f"Generation failed: {exc}",
                error=str(exc),
                log=f"ERROR: {type(exc).__name__}: {exc}",
            )

    def _run_remix_job(self, job_id: str, upload_paths: List[Path]) -> None:
        try:
            from backend.arrangement import crossfade_concat
            job = self.get_job(job_id)
            params = job["params"]
            source_name = params["source_name"]
            duration_s = int(params["duration_seconds"])
            variations = int(params["variations"])
            quality_id = params["quality_id"]
            quality_label = QUALITY_PROFILES.get(quality_id, QUALITY_PROFILES["studio"])["label"]
            base_preset = get_preset(params["preset_id"])

            self._update(
                job_id,
                status="running",
                progress=4.0,
                stage="Decoding Upload",
                message=f"Decoding {len(upload_paths)} uploaded part(s) with FFmpeg...",
                log=f"Decoding uploaded audio: {source_name}",
            )

            parts = []
            sr = 48000
            source_report = None
            for p_idx, up_path in enumerate(upload_paths):
                dec, dsr, srep = decode_uploaded_audio(up_path)
                parts.append(dec)
                sr = dsr
                if source_report is None:
                    source_report = srep

            if len(parts) == 1:
                decoded_audio = parts[0]
            else:
                decoded_audio = crossfade_concat(parts, fade_samples=int(2.2 * sr))

            self._update(
                job_id,
                progress=12.0,
                stage="Analyzing Audio",
                message="Detecting BPM, musical key, and energy structure with Librosa...",
                log=(
                    f"Source quality: {source_report['source_quality_tier']} "
                    f"({source_report['source_sample_rate']} Hz, peak {source_report['source_peak_dbfs']} dBFS)."
                ),
            )
            analysis = analyze_audio(decoded_audio, sr)
            self._update(
                job_id,
                progress=18.0,
                message=f"Detected {analysis['bpm']:.0f} BPM · Key {analysis['musical_key']} · {analysis['duration_seconds']:.1f}s source.",
                log=f"Analysis: {analysis['bpm']:.1f} BPM, key {analysis['musical_key']}, duration {analysis['duration_seconds']:.1f}s.",
            )

            for idx in range(variations):
                track_id = f"trk_{uuid.uuid4().hex[:12]}"
                base_p = 18.0 + (idx / max(variations, 1)) * 80.0
                span_p = 80.0 / max(variations, 1)

                def _cb(local_frac: float, stg: str, msg: str) -> None:
                    self._update(
                        job_id,
                        progress=base_p + local_frac * span_p * 0.85,
                        stage=f"[{idx + 1}/{variations}] {stg}",
                        message=msg,
                    )

                self._update(
                    job_id,
                    progress=base_p + 1.0,
                    stage=f"[{idx + 1}/{variations}] Remixing",
                    message=f"Building remix version {idx + 1}/{variations} ({base_preset['name']})...",
                    log=f"Starting remix version {idx + 1}/{variations}.",
                )

                rem = generate_remix_track(
                    track_id=track_id,
                    decoded_audio=decoded_audio,
                    sr=sr,
                    analysis=analysis,
                    source_report=source_report,
                    preset=base_preset,
                    duration_seconds=duration_s,
                    variation_index=idx,
                    source_name=source_name,
                    controls=params.get("controls"),
                    progress_cb=_cb,
                )

                _cb(0.90, "Mastering & Export", f"Mastering version {idx + 1} in {quality_label} quality...")
                wav_path = OUTPUTS_DIR / f"{track_id}.wav"
                mp3_path = OUTPUTS_DIR / f"{track_id}.mp3"

                report, waveform = master_and_export(
                    audio=rem["audio"],
                    src_sr=int(rem["sr"]),
                    requested_duration_seconds=duration_s,
                    quality_id=quality_id,
                    stereo_width=float(rem.get("stereo_width", base_preset["dsp"]["stereo_width"])),
                    wav_out_path=wav_path,
                    mp3_out_path=mp3_path,
                    source_report=source_report,
                )

                captions = generate_caption_pack(
                    track_id=track_id,
                    preset=base_preset,
                    bpm=rem["bpm"],
                    musical_key=rem["musical_key"],
                    duration_seconds=report["duration_seconds"],
                    mode="remix",
                    variation_index=idx,
                    variation_label=rem["variation_label"],
                    engine_label=rem["engine_label"],
                    quality_label=quality_label,
                    source_name=source_name,
                    copyright_note=rem.get("copyright_note", ""),
                )

                track_doc = {
                    "id": track_id,
                    "job_id": job_id,
                    "mode": "remix",
                    "title": captions["title"],
                    "preset_id": base_preset["id"],
                    "preset_name": base_preset["name"],
                    "genre": base_preset["genre"],
                    "mood": base_preset["mood"],
                    "duration_seconds": report["duration_seconds"],
                    "requested_duration_seconds": duration_s,
                    "bpm": rem["bpm"],
                    "musical_key": rem["musical_key"],
                    "quality_id": quality_id,
                    "quality_label": quality_label,
                    "sample_rate": report["sample_rate"],
                    "wav_bits": report["wav_bits"],
                    "mp3_bitrate": report["mp3_bitrate"],
                    "engine_id": rem["engine_id"],
                    "engine_label": rem["engine_label"],
                    "source_name": source_name,
                    "variation_index": idx,
                    "variation_label": rem["variation_label"],
                    "wav_path": str(wav_path),
                    "mp3_path": str(mp3_path),
                    "wav_size_bytes": wav_path.stat().st_size if wav_path.exists() else 0,
                    "mp3_size_bytes": mp3_path.stat().st_size if mp3_path.exists() else 0,
                    "waveform": waveform,
                    "sections": rem["sections"],
                    "quality_report": report,
                    "captions": captions,
                    "created_at": time.time(),
                }
                store.save_track(track_doc)
                self._update(
                    job_id,
                    progress=base_p + span_p * 0.98,
                    track_id=track_id,
                    log=(
                        f"Completed remix '{captions['title']}' ({rem['variation_label']}) — "
                        f"{report['duration_seconds']:.1f}s verified, {report['integrated_lufs']:.1f} LUFS."
                    ),
                )

            self._update(
                job_id,
                status="completed",
                progress=100.0,
                stage="Completed",
                message=f"Created {variations} full-length remix version(s) with English caption packs!",
                log="Remix job completed successfully.",
            )
        except Exception as exc:
            traceback.print_exc()
            self._update(
                job_id,
                status="failed",
                stage="Failed",
                message=f"Remix failed: {exc}",
                error=str(exc),
                log=f"ERROR: {type(exc).__name__}: {exc}",
            )
        finally:
            for up_path in upload_paths:
                try:
                    if up_path.exists():
                        up_path.unlink()
                except Exception:
                    pass


job_manager = JobManager(max_workers=1)
