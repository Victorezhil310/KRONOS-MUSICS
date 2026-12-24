from __future__ import annotations

import os
from pathlib import Path
from typing import Dict, List

APP_NAME = "KRONOS SOUND — Signature Montage Studio"
APP_SHORT_NAME = "KRONOS SOUND"
SIGNATURE_IDENTITY = "KRONOS SIGNATURE"
APP_VERSION = "2.0.0"

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
OUTPUTS_DIR = DATA_DIR / "outputs"
TEMP_DIR = DATA_DIR / "temp"
SOUND_LIBRARY_DIR = ROOT_DIR / "sound_library"
FRONTEND_DIR = ROOT_DIR / "frontend"
DB_PATH = DATA_DIR / "library.db"

for _d in (DATA_DIR, UPLOADS_DIR, OUTPUTS_DIR, TEMP_DIR, SOUND_LIBRARY_DIR):
    _d.mkdir(parents=True, exist_ok=True)

# Strict duration constraints (mandatory)
MIN_DURATION_SECONDS = 60
MAX_DURATION_SECONDS = 300
ALLOWED_DURATIONS: List[int] = [60, 90, 120, 150, 180, 210, 240, 270, 300]
DEFAULT_DURATION_SECONDS = 120
DURATION_TOLERANCE_SECONDS = 0.75  # strict post-export validation

# Upload rules (supports audio + common media containers FFmpeg can extract audio from)
ALLOWED_AUDIO_EXTENSIONS = {
    ".wav", ".mp3", ".mpeg", ".mpg", ".mpga", ".mp2",
    ".flac", ".ogg", ".m4a", ".aac", ".opus", ".webm", ".wma",
    ".mp4", ".mov", ".mkv", ".3gp", ".avi", ".aiff", ".aif", ".amr",
}
MAX_UPLOAD_BYTES = 200 * 1024 * 1024  # 200 MB

# Batch limits
DEFAULT_VARIATIONS = 3
MAX_VARIATIONS = 6

# Speed modes (adjustable by user in both UI & API)
SPEED_MODES: Dict[str, dict] = {
    "ultra_super_slow": {"id": "ultra_super_slow", "label": "Ultra Super Slow", "rate": 0.68, "pitch_st": -6.5, "bpm_mult": 0.68},
    "super_slow": {"id": "super_slow", "label": "Super Slow", "rate": 0.80, "pitch_st": -3.8, "bpm_mult": 0.80},
    "slow": {"id": "slow", "label": "Slow", "rate": 0.90, "pitch_st": -1.8, "bpm_mult": 0.90},
    "normal": {"id": "normal", "label": "Normal", "rate": 1.00, "pitch_st": 0.0, "bpm_mult": 1.00},
    "fast": {"id": "fast", "label": "Fast", "rate": 1.12, "pitch_st": 1.9, "bpm_mult": 1.12},
}
DEFAULT_SPEED_MODE = "normal"

# Default adjustable user mix controls (0..150% scale, reverb 0..100%)
DEFAULT_CONTROLS: Dict[str, object] = {
    "speed_mode": DEFAULT_SPEED_MODE,
    "bass_level": 100,
    "distortion_level": 70,
    "reverb_level": 45,
    "beat_level": 90,
    "fx_level": 80,
}

# Audio quality profiles
QUALITY_PROFILES: Dict[str, dict] = {
    "standard": {
        "id": "standard",
        "label": "Standard",
        "sample_rate": 44100,
        "wav_subtype": "PCM_16",
        "wav_bits": 16,
        "mp3_bitrate": "256k",
        "target_lufs": -11.0,
        "true_peak_db": -1.0,
        "oversample": False,
        "description": "44.1 kHz · 16-bit WAV · 256 kbps MP3 · Clean loudness normalization",
    },
    "high": {
        "id": "high",
        "label": "High",
        "sample_rate": 44100,
        "wav_subtype": "PCM_24",
        "wav_bits": 24,
        "mp3_bitrate": "320k",
        "target_lufs": -9.5,
        "true_peak_db": -0.8,
        "oversample": True,
        "description": "44.1 kHz · 24-bit WAV · 320 kbps MP3 · True-peak limiting & stereo imaging",
    },
    "studio": {
        "id": "studio",
        "label": "Studio",
        "sample_rate": 48000,
        "wav_subtype": "PCM_24",
        "wav_bits": 24,
        "mp3_bitrate": "320k",
        "target_lufs": -8.5,
        "true_peak_db": -0.5,
        "oversample": True,
        "description": "48 kHz · 24-bit WAV · 320 kbps MP3 · Multi-stage mastering, bass mgmt & DC/sub-sonic control",
    },
}
DEFAULT_QUALITY = "studio"

# Optional Neural AI Music Generation Model configuration (honest reporting)
AI_MODEL_CONFIG = {
    "provider": os.getenv("MUSIC_MODEL_PROVIDER", "huggingface"),
    "model_id": os.getenv("MUSIC_MODEL_ID", "facebook/musicgen-small"),
    "enabled": os.getenv("ENABLE_AI_MUSIC_MODEL", "auto").lower(),  # "auto" | "true" | "false"
    "license": "CC-BY-NC 4.0 (Non-Commercial weights — Meta MusicGen)",
    "commercial_safe": False,
    "max_native_window_seconds": 28,
    "continuation_overlap_seconds": 4,
    "min_ram_gb": 8,
    "recommended_vram_gb": 6,
}

# 8-Section Long-Form Musical Arrangement blueprint (ratios sum to 1.0)
SECTION_BLUEPRINT = [
    {"id": "intro", "name": "Intro", "ratio": 0.08, "energy": 0.30},
    {"id": "main_rhythm", "name": "Main Rhythm", "ratio": 0.14, "energy": 0.65},
    {"id": "buildup", "name": "Build-Up", "ratio": 0.10, "energy": 0.78},
    {"id": "drop_1", "name": "Powerful Drop", "ratio": 0.18, "energy": 1.00},
    {"id": "variation", "name": "Variation", "ratio": 0.14, "energy": 0.80},
    {"id": "breakdown", "name": "Breakdown", "ratio": 0.10, "energy": 0.38},
    {"id": "final_drop", "name": "Final Drop", "ratio": 0.18, "energy": 1.08},
    {"id": "outro", "name": "Outro", "ratio": 0.08, "energy": 0.25},
]
