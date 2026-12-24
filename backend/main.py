"""FastAPI Server for KRONOS SOUND — Signature Montage Music & Caption Generator."""
from __future__ import annotations

import io
import json
import re
import uuid
import zipfile
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.config import (
    ALLOWED_AUDIO_EXTENSIONS,
    ALLOWED_DURATIONS,
    APP_NAME,
    APP_VERSION,
    DEFAULT_CONTROLS,
    DEFAULT_DURATION_SECONDS,
    DEFAULT_QUALITY,
    DEFAULT_VARIATIONS,
    FRONTEND_DIR,
    MAX_DURATION_SECONDS,
    MAX_UPLOAD_BYTES,
    MAX_VARIATIONS,
    MIN_DURATION_SECONDS,
    QUALITY_PROFILES,
    SIGNATURE_IDENTITY,
    SPEED_MODES,
    UPLOADS_DIR,
)
from backend.job_manager import job_manager
from backend.library_store import store
from backend.presets import get_preset, list_presets
from backend.sound_library import ensure_sound_library
from backend.system_check import get_system_status


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure reusable original Signature Sound Library exists on startup
    ensure_sound_library()
    yield


app = FastAPI(title=APP_NAME, version=APP_VERSION, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _validate_duration(seconds: int) -> int:
    s = int(seconds)
    if s < MIN_DURATION_SECONDS or s > MAX_DURATION_SECONDS:
        raise HTTPException(
            status_code=400,
            detail=f"Duration must be between {MIN_DURATION_SECONDS}s (1 min) and {MAX_DURATION_SECONDS}s (5 min).",
        )
    # Snap strictly to allowed 30s steps so requirement #3 is always enforced
    if s not in ALLOWED_DURATIONS:
        nearest = min(ALLOWED_DURATIONS, key=lambda x: abs(x - s))
        s = nearest
    return s


def _validate_quality(quality_id: str) -> str:
    q = (quality_id or DEFAULT_QUALITY).strip().lower()
    if q not in QUALITY_PROFILES:
        raise HTTPException(status_code=400, detail=f"Invalid quality setting '{q}'.")
    return q


def _validate_variations(n: int) -> int:
    v = int(n)
    if v < 1 or v > MAX_VARIATIONS:
        raise HTTPException(status_code=400, detail=f"Variations must be between 1 and {MAX_VARIATIONS}.")
    return v


def _safe_filename(name: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_\- ]+", "", name).strip().replace(" ", "_")
    return cleaned[:64] or "kronos_track"


class OriginalGenerateRequest(BaseModel):
    preset_id: str = Field(default="phonk_mashup_og")
    auto_direction: bool = Field(default=True)
    duration_seconds: int = Field(default=DEFAULT_DURATION_SECONDS)
    variations: int = Field(default=DEFAULT_VARIATIONS)
    quality_id: str = Field(default=DEFAULT_QUALITY)
    speed_mode: str = Field(default="normal")
    bass_level: float = Field(default=100.0, ge=0.0, le=150.0)
    distortion_level: float = Field(default=70.0, ge=0.0, le=150.0)
    reverb_level: float = Field(default=45.0, ge=0.0, le=100.0)
    beat_level: float = Field(default=90.0, ge=0.0, le=150.0)
    fx_level: float = Field(default=80.0, ge=0.0, le=150.0)


@app.get("/api/config")
def api_config():
    return {
        "app_name": APP_NAME,
        "signature_identity": SIGNATURE_IDENTITY,
        "version": APP_VERSION,
        "min_duration_seconds": MIN_DURATION_SECONDS,
        "max_duration_seconds": MAX_DURATION_SECONDS,
        "allowed_durations": ALLOWED_DURATIONS,
        "default_duration_seconds": DEFAULT_DURATION_SECONDS,
        "default_variations": DEFAULT_VARIATIONS,
        "max_variations": MAX_VARIATIONS,
        "default_quality": DEFAULT_QUALITY,
        "quality_profiles": list(QUALITY_PROFILES.values()),
        "speed_modes": list(SPEED_MODES.values()),
        "default_controls": DEFAULT_CONTROLS,
        "presets": list_presets(),
        "system": get_system_status(),
    }


@app.get("/api/system/status")
def api_system_status():
    return get_system_status()


@app.get("/api/presets")
def api_presets():
    return {"presets": list_presets()}


@app.get("/api/sound-library")
def api_sound_library():
    return ensure_sound_library()


@app.post("/api/generate/original")
def api_generate_original(req: OriginalGenerateRequest):
    duration_s = _validate_duration(req.duration_seconds)
    quality_id = _validate_quality(req.quality_id)
    variations = _validate_variations(req.variations)
    preset = get_preset(req.preset_id)
    controls = {
        "speed_mode": req.speed_mode if req.speed_mode in SPEED_MODES else "normal",
        "bass_level": req.bass_level,
        "distortion_level": req.distortion_level,
        "reverb_level": req.reverb_level,
        "beat_level": req.beat_level,
        "fx_level": req.fx_level,
    }
    job = job_manager.submit_original_job(
        preset_id=preset["id"],
        auto_direction=req.auto_direction,
        duration_seconds=duration_s,
        variations=variations,
        quality_id=quality_id,
        controls=controls,
    )
    return {"job": job}


@app.post("/api/generate/remix")
async def api_generate_remix(
    file: Optional[UploadFile] = File(default=None),
    files: Optional[List[UploadFile]] = File(default=None),
    preset_id: str = Form("phonk_mashup_og"),
    duration_seconds: int = Form(DEFAULT_DURATION_SECONDS),
    variations: int = Form(DEFAULT_VARIATIONS),
    quality_id: str = Form(DEFAULT_QUALITY),
    speed_mode: str = Form("auto"),
    bass_level: float = Form(100.0),
    distortion_level: float = Form(70.0),
    reverb_level: float = Form(45.0),
    beat_level: float = Form(90.0),
    fx_level: float = Form(80.0),
):
    duration_s = _validate_duration(duration_seconds)
    q_id = _validate_quality(quality_id)
    n_var = _validate_variations(variations)
    preset = get_preset(preset_id)

    uploads: List[UploadFile] = []
    if files:
        uploads.extend([f for f in files if f and f.filename])
    elif file and file.filename:
        uploads.append(file)
    if not uploads:
        raise HTTPException(status_code=400, detail="Please upload at least one audio file.")
    if len(uploads) > 6:
        raise HTTPException(status_code=400, detail="Maximum 6 song parts can be mashed up at once.")

    saved_paths: List[Path] = []
    names: List[str] = []
    for up in uploads:
        orig_name = Path(up.filename or "upload.wav").name
        ext = Path(orig_name).suffix.lower()
        if ext not in ALLOWED_AUDIO_EXTENSIONS:
            for p in saved_paths:
                p.unlink(missing_ok=True)
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file format '{ext}'. Supported: {', '.join(sorted(ALLOWED_AUDIO_EXTENSIONS))}",
            )
        save_path = UPLOADS_DIR / f"up_{uuid.uuid4().hex[:12]}{ext}"
        total_bytes = 0
        try:
            with save_path.open("wb") as out_f:
                while True:
                    chunk = await up.read(1024 * 1024)
                    if not chunk:
                        break
                    total_bytes += len(chunk)
                    if total_bytes > MAX_UPLOAD_BYTES:
                        out_f.close()
                        save_path.unlink(missing_ok=True)
                        for p in saved_paths:
                            p.unlink(missing_ok=True)
                        raise HTTPException(status_code=413, detail="Uploaded file exceeds 200 MB limit.")
                    out_f.write(chunk)
        except HTTPException:
            raise
        except Exception as exc:
            save_path.unlink(missing_ok=True)
            for p in saved_paths:
                p.unlink(missing_ok=True)
            raise HTTPException(status_code=500, detail=f"Failed to save upload: {exc}")

        if total_bytes < 512:
            save_path.unlink(missing_ok=True)
            for p in saved_paths:
                p.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail=f"Uploaded audio file '{orig_name}' appears to be empty.")
        saved_paths.append(save_path)
        names.append(orig_name)

    combined_name = names[0] if len(names) == 1 else f"{names[0]} + {len(names) - 1} more"
    controls = {
        "speed_mode": speed_mode if (speed_mode == "auto" or speed_mode in SPEED_MODES) else "auto",
        "bass_level": max(0.0, min(150.0, float(bass_level))),
        "distortion_level": max(0.0, min(150.0, float(distortion_level))),
        "reverb_level": max(0.0, min(100.0, float(reverb_level))),
        "beat_level": max(0.0, min(150.0, float(beat_level))),
        "fx_level": max(0.0, min(150.0, float(fx_level))),
    }
    job = job_manager.submit_remix_job(
        upload_paths=saved_paths,
        source_name=combined_name,
        preset_id=preset["id"],
        duration_seconds=duration_s,
        variations=n_var,
        quality_id=q_id,
        controls=controls,
    )
    return {"job": job}


@app.get("/api/jobs/{job_id}")
def api_get_job(job_id: str):
    job = job_manager.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    tracks = store.get_tracks_by_ids(job.get("track_ids", []))
    return {"job": job, "tracks": tracks}


@app.get("/api/jobs")
def api_list_jobs(limit: int = Query(default=20, ge=1, le=100)):
    return {"jobs": store.list_jobs(limit=limit)}


@app.get("/api/tracks")
def api_list_tracks(limit: int = Query(default=200, ge=1, le=500)):
    tracks = store.list_tracks(limit=limit)
    return {"tracks": tracks, "count": len(tracks)}


@app.get("/api/tracks/download-all")
def api_download_all(fmt: str = Query(default="mp3")):
    fmt_l = fmt.lower()
    if fmt_l not in ("mp3", "wav", "both"):
        raise HTTPException(status_code=400, detail="fmt must be mp3, wav, or both.")
    tracks = store.list_tracks(limit=50)
    if not tracks:
        raise HTTPException(status_code=404, detail="No tracks available in library.")

    # Load full paths
    full_tracks = [store.get_track(t["id"], include_paths=True) for t in tracks]
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_STORED) as zf:
        for tr in full_tracks:
            if not tr or not tr["quality_report"].get("duration_verified", False):
                continue
            base = f"{_safe_filename(tr['title'])}_{int(round(tr['duration_seconds']))}s"
            if fmt_l in ("mp3", "both") and Path(tr["mp3_path"]).exists():
                zf.write(tr["mp3_path"], arcname=f"{base}/{base}.mp3")
            if fmt_l in ("wav", "both") and Path(tr["wav_path"]).exists():
                zf.write(tr["wav_path"], arcname=f"{base}/{base}.wav")
            zf.writestr(f"{base}/captions.txt", tr["captions"]["copy_all"])
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="KRONOS_SOUND_PACK_{fmt_l}.zip"'},
    )


@app.get("/api/tracks/{track_id}")
def api_get_track(track_id: str):
    track = store.get_track(track_id)
    if not track:
        raise HTTPException(status_code=404, detail="Track not found.")
    return {"track": track}


@app.delete("/api/tracks/{track_id}")
def api_delete_track(track_id: str):
    deleted = store.delete_track(track_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Track not found.")
    return {"deleted": True, "id": track_id}


@app.get("/api/tracks/{track_id}/stream")
def api_stream_track(track_id: str, request: Request):
    """Serve audio with HTTP Range support so waveform scrubbing & seeking are instant."""
    track = store.get_track(track_id, include_paths=True)
    if not track:
        raise HTTPException(status_code=404, detail="Track not found.")
    mp3_path = Path(track["mp3_path"])
    wav_path = Path(track["wav_path"])
    if mp3_path.exists() and mp3_path.stat().st_size > 1024:
        file_path = mp3_path
        media_type = "audio/mpeg"
    elif wav_path.exists():
        file_path = wav_path
        media_type = "audio/wav"
    else:
        raise HTTPException(status_code=404, detail="Audio file missing on disk.")

    file_size = file_path.stat().st_size
    range_header = request.headers.get("range")
    if range_header:
        m = re.match(r"bytes=(\d+)-(\d*)", range_header)
        if m:
            start = int(m.group(1))
            end = int(m.group(2)) if m.group(2) else file_size - 1
            start = min(start, file_size - 1)
            end = min(end, file_size - 1)
            length = end - start + 1

            def _iter_file():
                with file_path.open("rb") as fh:
                    fh.seek(start)
                    remaining = length
                    while remaining > 0:
                        data = fh.read(min(65536, remaining))
                        if not data:
                            break
                        remaining -= len(data)
                        yield data

            return StreamingResponse(
                _iter_file(),
                status_code=206,
                media_type=media_type,
                headers={
                    "Content-Range": f"bytes {start}-{end}/{file_size}",
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(length),
                },
            )

    return FileResponse(
        path=str(file_path),
        media_type=media_type,
        headers={"Accept-Ranges": "bytes"},
    )


@app.get("/api/tracks/{track_id}/download/{fmt}")
def api_download_track(track_id: str, fmt: str):
    track = store.get_track(track_id, include_paths=True)
    if not track:
        raise HTTPException(status_code=404, detail="Track not found.")
    fmt_l = fmt.lower()
    if fmt_l == "mp3":
        path = Path(track["mp3_path"])
        media = "audio/mpeg"
        ext = "mp3"
    elif fmt_l == "wav":
        path = Path(track["wav_path"])
        media = "audio/wav"
        ext = "wav"
    else:
        raise HTTPException(status_code=400, detail="Format must be 'mp3' or 'wav'.")

    if not path.exists():
        raise HTTPException(status_code=404, detail=f"{ext.upper()} export not found.")

    if not track["quality_report"].get("duration_verified", False):
        raise HTTPException(status_code=422, detail="Track failed duration verification and cannot be downloaded.")

    fname = f"{_safe_filename(track['title'])}_{int(round(track['duration_seconds']))}s_{track['quality_id']}.{ext}"
    return FileResponse(path=str(path), media_type=media, filename=fname)


# Serve static frontend assets
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/", response_class=HTMLResponse)
def serve_index():
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        return HTMLResponse("<h1>Frontend not built yet.</h1>", status_code=503)
    return HTMLResponse(index_path.read_text(encoding="utf-8"))
