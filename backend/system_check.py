"""Hardware, audio library, FFmpeg, source separation, and AI model diagnostics.

Honesty rule: Never report DSP synthesis or missing packages as an active
neural AI music-generation model. Always expose exact runtime status and
model licensing details.
"""
from __future__ import annotations

import importlib
import os
import platform
import shutil
import subprocess
from functools import lru_cache
from typing import Dict, Optional

from backend.config import AI_MODEL_CONFIG


def find_ffmpeg() -> Optional[str]:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def find_ffprobe() -> Optional[str]:
    return shutil.which("ffprobe")


def _try_import(name: str) -> Dict[str, object]:
    try:
        mod = importlib.import_module(name)
        return {
            "available": True,
            "version": getattr(mod, "__version__", "installed"),
            "error": None,
        }
    except Exception as exc:
        return {
            "available": False,
            "version": None,
            "error": f"{type(exc).__name__}: {exc}",
        }


def _check_ffmpeg_version(exe: Optional[str]) -> Optional[str]:
    if not exe:
        return None
    try:
        proc = subprocess.run(
            [exe, "-version"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        first = (proc.stdout or "").splitlines()[0:1]
        return first[0].strip() if first else "available"
    except Exception:
        return None


def _get_memory_gb() -> Optional[float]:
    try:
        if platform.system() == "Windows":
            import ctypes

            class MEMORYSTATUSEX(ctypes.Structure):
                _fields_ = [
                    ("dwLength", ctypes.c_ulong),
                    ("dwMemoryLoad", ctypes.c_ulong),
                    ("ullTotalPhys", ctypes.c_ulonglong),
                    ("ullAvailPhys", ctypes.c_ulonglong),
                    ("ullTotalPageFile", ctypes.c_ulonglong),
                    ("ullAvailPageFile", ctypes.c_ulonglong),
                    ("ullTotalVirtual", ctypes.c_ulonglong),
                    ("ullAvailVirtual", ctypes.c_ulonglong),
                    ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
                ]

            stat = MEMORYSTATUSEX()
            stat.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat))
            return round(stat.ullTotalPhys / (1024 ** 3), 1)
        with open("/proc/meminfo", "r", encoding="utf-8") as fh:
            for line in fh:
                if line.startswith("MemTotal:"):
                    kb = int(line.split()[1])
                    return round(kb / (1024 ** 2), 1)
    except Exception:
        return None
    return None


@lru_cache(maxsize=1)
def get_system_status() -> dict:
    ffmpeg_path = find_ffmpeg()
    ffprobe_path = find_ffprobe()

    deps = {
        "numpy": _try_import("numpy"),
        "scipy": _try_import("scipy"),
        "soundfile": _try_import("soundfile"),
        "librosa": _try_import("librosa"),
        "pedalboard": _try_import("pedalboard"),
        "pyloudnorm": _try_import("pyloudnorm"),
        "soxr": _try_import("soxr"),
        "demucs": _try_import("demucs"),
        "torch": _try_import("torch"),
        "transformers": _try_import("transformers"),
        "audiocraft": _try_import("audiocraft"),
    }

    gpu_info = {
        "cuda_available": False,
        "device_name": None,
        "vram_gb": None,
    }
    if deps["torch"]["available"]:
        try:
            import torch

            if torch.cuda.is_available():
                props = torch.cuda.get_device_properties(0)
                gpu_info = {
                    "cuda_available": True,
                    "device_name": props.name,
                    "vram_gb": round(props.total_memory / (1024 ** 3), 1),
                }
        except Exception:
            pass

    # Evaluate neural AI music generation model readiness honestly
    ai_reasons = []
    ai_available = False
    ai_enabled_flag = AI_MODEL_CONFIG["enabled"]

    if ai_enabled_flag == "false":
        ai_reasons.append("Disabled via ENABLE_AI_MUSIC_MODEL=false.")
    elif not deps["torch"]["available"]:
        ai_reasons.append("PyTorch is not installed.")
    elif not deps["transformers"]["available"] and not deps["audiocraft"]["available"]:
        err = deps["transformers"]["error"] or deps["audiocraft"]["error"]
        ai_reasons.append(f"Neither compatible `transformers` nor `audiocraft` could be imported ({err}).")
    else:
        # Check if model weights are actually cached locally
        hf_cache = os.getenv(
            "HF_HOME",
            os.path.join(os.path.expanduser("~"), ".cache", "huggingface", "hub"),
        )
        slug = "models--" + AI_MODEL_CONFIG["model_id"].replace("/", "--")
        model_cached = os.path.isdir(os.path.join(hf_cache, slug))
        if not model_cached and ai_enabled_flag != "true":
            ai_reasons.append(
                f"Model weights `{AI_MODEL_CONFIG['model_id']}` are not cached locally. "
                "Set ENABLE_AI_MUSIC_MODEL=true to allow downloading (note license below)."
            )
        else:
            ai_available = True

    if not gpu_info["cuda_available"]:
        ai_reasons.append(
            "CUDA GPU acceleration unavailable in current PyTorch build (CPU inference would be very slow for 60–300s neural audio)."
        )

    # Check disk space
    try:
        disk = shutil.disk_usage(os.getcwd())
        disk_free_gb = round(disk.free / (1024 ** 3), 1)
    except Exception:
        disk_free_gb = None

    return {
        "platform": platform.platform(),
        "python": platform.python_version(),
        "cpu_cores": os.cpu_count() or 1,
        "ram_gb": _get_memory_gb(),
        "disk_free_gb": disk_free_gb,
        "gpu": gpu_info,
        "ffmpeg": {
            "available": ffmpeg_path is not None,
            "path": ffmpeg_path,
            "version": _check_ffmpeg_version(ffmpeg_path),
            "ffprobe_available": ffprobe_path is not None,
        },
        "dependencies": deps,
        "stem_separation": {
            "engine": "demucs" if deps["demucs"]["available"] else "harmonic_percussive_fallback",
            "demucs_available": bool(deps["demucs"]["available"]),
            "status": (
                "Demucs neural stem separation ready."
                if deps["demucs"]["available"]
                else "Demucs is not installed. Mode A uses genuine Librosa harmonic/percussive & multiband stem separation plus Pedalboard DSP."
            ),
        },
        "ai_music_model": {
            "available": ai_available,
            "model_id": AI_MODEL_CONFIG["model_id"],
            "provider": AI_MODEL_CONFIG["provider"],
            "license": AI_MODEL_CONFIG["license"],
            "commercial_safe": AI_MODEL_CONFIG["commercial_safe"],
            "status": "ready" if ai_available else "unavailable",
            "reasons": ai_reasons,
            "fallback_engine": "signature_synth_engine",
            "fallback_notice": (
                "Original Music mode uses the KRONOS Procedural Signature Synth & 8-Section Arrangement Engine "
                "(100% original synthesized multi-track stems + reusable royalty-free sound library). "
                "It does NOT pretend DSP synthesis is a neural AI model."
            ),
        },
    }


def clear_system_status_cache() -> None:
    get_system_status.cache_clear()
