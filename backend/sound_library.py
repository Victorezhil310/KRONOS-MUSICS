"""Reusable Signature Sound Library generator and loader.

Creates a 100% original, royalty-free collection of synthesized WAV one-shots,
percussion hits, metallic FM cowbells, dark brass stabs, risers, sub impacts,
and atmospheric textures in `sound_library/` so both Original Music and Remix
engines share a cohesive, authentic platform sound identity.
"""
from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
import soundfile as sf
from scipy import signal

from backend.config import SIGNATURE_IDENTITY, SOUND_LIBRARY_DIR

LIB_SR = 48000
MANIFEST_PATH = SOUND_LIBRARY_DIR / "manifest.json"
_LOCK = threading.Lock()
_CACHE: Dict[str, np.ndarray] = {}


def _butter(audio: np.ndarray, cutoff: float | tuple, btype: str = "low", sr: int = LIB_SR, order: int = 4) -> np.ndarray:
    nyq = sr * 0.5
    if isinstance(cutoff, tuple):
        norm = (max(cutoff[0] / nyq, 1e-4), min(cutoff[1] / nyq, 0.99))
    else:
        norm = max(min(cutoff / nyq, 0.99), 1e-4)
    sos = signal.butter(order, norm, btype=btype, output="sos")
    return signal.sosfiltfilt(sos, audio, axis=0) if audio.shape[0] > 32 else audio


def _norm(sig: np.ndarray, peak: float = 0.92) -> np.ndarray:
    m = float(np.max(np.abs(sig))) if sig.size else 0.0
    if m < 1e-8:
        return sig.astype(np.float32)
    return (sig * (peak / m)).astype(np.float32)


def _synth_kick(pitch_hz: float, dur: float, drive: float, click_amt: float, rng: np.random.Generator) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Fast exponential pitch sweep from punch transient down to sub body
    f_env = pitch_hz + (pitch_hz * 3.8) * np.exp(-t * 36.0) + (pitch_hz * 0.9) * np.exp(-t * 9.0)
    phase = 2.0 * np.pi * np.cumsum(f_env) / LIB_SR
    amp = np.exp(-t * (6.2 / max(dur, 0.15)))
    body = np.sin(phase) * amp
    # Transient beater click
    click = rng.standard_normal(n) * np.exp(-t * 240.0) * click_amt
    click = _butter(click, (900.0, 5200.0), btype="band")
    out = np.tanh((body * drive) + click)
    # Subtle micro fade-in/out to prevent DC pops
    fi = min(64, n)
    fo = min(512, n)
    out[:fi] *= np.linspace(0.0, 1.0, fi)
    out[-fo:] *= np.linspace(1.0, 0.0, fo)
    return _norm(out, 0.95)


def _synth_snare(dur: float, tone_hz: float, snap: float, dark: bool, rng: np.random.Generator) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    f_env = tone_hz + tone_hz * 1.4 * np.exp(-t * 48.0)
    body = np.sin(2.0 * np.pi * np.cumsum(f_env) / LIB_SR) * np.exp(-t * 24.0)
    noise = rng.standard_normal(n)
    cutoff = (700.0, 6800.0) if dark else (1400.0, 12500.0)
    wires = _butter(noise, cutoff, btype="band") * np.exp(-t * (13.0 if dark else 17.0))
    crack = rng.standard_normal(n) * np.exp(-t * 160.0) * snap * 0.45
    out = np.tanh((body * 0.65 + wires * 0.95 + crack) * 1.35)
    out[-256:] *= np.linspace(1.0, 0.0, 256)
    return _norm(out, 0.92)


def _synth_clap(dur: float, rng: np.random.Generator) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    raw = rng.standard_normal(n)
    filtered = _butter(raw, (850.0, 7500.0), btype="band")
    env = np.zeros(n, dtype=np.float64)
    for offset_ms in (0.0, 9.0, 18.0, 26.0):
        idx = int(LIB_SR * offset_ms / 1000.0)
        if idx < n:
            env[idx:] += np.exp(-np.arange(n - idx) / LIB_SR * 110.0) * 0.55
    tail_idx = int(LIB_SR * 0.022)
    if tail_idx < n:
        env[tail_idx:] += np.exp(-np.arange(n - tail_idx) / LIB_SR * 15.0) * 0.85
    out = np.tanh(filtered * env * 1.4)
    return _norm(out, 0.90)


def _synth_hat(dur: float, open_hat: bool, rng: np.random.Generator) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Inharmonic metallic oscillator bank + filtered noise
    ratios = [1.0, 1.342, 1.231, 1.653, 1.952, 2.152]
    metal = np.zeros(n, dtype=np.float64)
    for r in ratios:
        metal += np.sign(np.sin(2.0 * np.pi * (340.0 * r) * t)) * 0.14
    noise = rng.standard_normal(n) * 0.72
    combined = _butter(metal + noise, (5200.0, 16500.0), btype="band")
    decay = 7.5 if open_hat else 46.0
    out = combined * np.exp(-t * decay)
    out[:24] *= np.linspace(0.0, 1.0, 24)
    return _norm(out, 0.85)


def _synth_cowbell(freq_hz: float, dur: float, brightness: float) -> np.ndarray:
    """Original metallic FM cowbell inspired by classic analog drum machines (freshly synthesized)."""
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    # Classic dual inharmonic ratio ~1:1.49 with gentle FM grit
    f1 = freq_hz
    f2 = freq_hz * 1.498
    mod = np.sin(2.0 * np.pi * (freq_hz * 2.41) * t) * (0.25 + brightness * 0.8) * np.exp(-t * 28.0)
    osc1 = signal.square(2.0 * np.pi * f1 * t + mod * 0.6)
    osc2 = signal.square(2.0 * np.pi * f2 * t + mod * 0.4)
    raw = (osc1 * 0.52 + osc2 * 0.48)
    hp = 380.0
    lp = 2400.0 + brightness * 5600.0
    bp = _butter(raw, (hp, min(lp, 14000.0)), btype="band", order=3)
    env = (0.35 * np.exp(-t * 36.0) + 0.65 * np.exp(-t * 10.5))
    out = np.tanh(bp * env * 1.9)
    out[:20] *= np.linspace(0.0, 1.0, 20)
    return _norm(out, 0.90)


def _synth_sub_boom(dur: float = 2.4) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    f_env = 32.0 + 96.0 * np.exp(-t * 5.2)
    phase = 2.0 * np.pi * np.cumsum(f_env) / LIB_SR
    sub = np.sin(phase) * np.exp(-t * 1.55)
    grit = np.tanh(sub * 2.8) * 0.72 + sub * 0.35
    fo = min(4096, n)
    grit[:48] *= np.linspace(0.0, 1.0, 48)
    grit[-fo:] *= np.linspace(1.0, 0.0, fo)
    return _norm(grit, 0.94)


def _synth_riser(dur: float, rng: np.random.Generator) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, 1.0, n, endpoint=False)
    # Rising pitch saw + filtered noise sweep
    f_env = 90.0 * (22.0 ** (t ** 1.4))
    phase = 2.0 * np.pi * np.cumsum(f_env) / LIB_SR
    tone = (signal.sawtooth(phase) * 0.35 + np.sin(phase * 0.5) * 0.35)
    noise = rng.standard_normal(n)
    # Time-varying pseudo-sweep across 3 overlapping bands
    low_n = _butter(noise, (180.0, 1200.0), btype="band") * np.clip(1.0 - t * 1.3, 0.0, 1.0)
    mid_n = _butter(noise, (900.0, 4500.0), btype="band") * np.sin(np.pi * np.clip(t, 0.0, 1.0))
    hi_n = _butter(noise, (3200.0, 14000.0), btype="band") * (t ** 2.0)
    env = (t ** 1.9) * np.where(t > 0.985, (1.0 - t) / 0.015, 1.0)
    out = np.tanh((tone * 0.45 + (low_n + mid_n + hi_n) * 0.85) * env * 1.5)
    return _norm(out, 0.88)


def _synth_impact(dur: float, rng: np.random.Generator) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    f_env = 34.0 + 180.0 * np.exp(-t * 14.0)
    sub = np.sin(2.0 * np.pi * np.cumsum(f_env) / LIB_SR) * np.exp(-t * 2.1)
    slam = _butter(rng.standard_normal(n), (80.0, 3600.0), btype="band") * np.exp(-t * 5.2)
    metal = np.sin(2.0 * np.pi * 195.0 * t) * np.sin(2.0 * np.pi * 311.0 * t) * np.exp(-t * 3.8) * 0.3
    out = np.tanh((sub * 1.2 + slam * 0.9 + metal) * 1.6)
    out[:24] *= np.linspace(0.0, 1.0, 24)
    out[-2048:] *= np.linspace(1.0, 0.0, 2048)
    return _norm(out, 0.95)


def _synth_perc_brazilian(pitch_hz: float, dur: float, rng: np.random.Generator) -> np.ndarray:
    """Original punchy baile-inspired rim/tambo hit."""
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    f_env = pitch_hz + pitch_hz * 2.5 * np.exp(-t * 58.0)
    body = np.sin(2.0 * np.pi * np.cumsum(f_env) / LIB_SR) * np.exp(-t * 22.0)
    wood = _butter(rng.standard_normal(n), (650.0, 4200.0), btype="band") * np.exp(-t * 48.0) * 0.65
    out = np.tanh((body * 1.15 + wood) * 1.8)
    return _norm(out, 0.90)


def _synth_brass_stab(freq_hz: float, dur: float) -> np.ndarray:
    n = int(LIB_SR * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    detunes = (-0.011, -0.004, 0.0, 0.005, 0.012)
    sig = np.zeros(n, dtype=np.float64)
    for d in detunes:
        f = freq_hz * (1.0 + d)
        sig += signal.sawtooth(2.0 * np.pi * f * t) / len(detunes)
    # Add sub octave weight
    sig += signal.sawtooth(2.0 * np.pi * (freq_hz * 0.5) * t) * 0.28
    # Classic dark horn filter envelope
    lp_bright = _butter(sig, 2600.0, btype="low")
    lp_dark = _butter(sig, 580.0, btype="low")
    morph = np.exp(-t * 3.2)
    filtered = lp_bright * morph + lp_dark * (1.0 - morph)
    env = (1.0 - np.exp(-t * 42.0)) * np.exp(-t * 2.0)
    out = np.tanh(filtered * env * 1.7)
    out[-1024:] *= np.linspace(1.0, 0.0, 1024)
    return _norm(out, 0.88)


def _synth_texture_bed(dur: float, rng: np.random.Generator) -> np.ndarray:
    """Subtle analog tape/warehouse dark air texture."""
    n = int(LIB_SR * dur)
    noise = rng.standard_normal(n)
    dark_air = _butter(noise, (160.0, 2600.0), btype="band") * 0.45
    # Occasional micro vinyl crackle impulses
    crackle = np.zeros(n, dtype=np.float64)
    hits = rng.integers(0, n, size=int(dur * 18))
    crackle[hits] = rng.uniform(-0.8, 0.8, size=len(hits))
    crackle = _butter(crackle, 2400.0, btype="high") * 0.35
    out = dark_air + crackle
    return _norm(out, 0.65)


def ensure_sound_library(force: bool = False) -> dict:
    """Generate and persist the reusable Signature Sound Library if missing."""
    with _LOCK:
        if MANIFEST_PATH.exists() and not force:
            try:
                manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
                if manifest.get("assets") and all((SOUND_LIBRARY_DIR / a["file"]).exists() for a in manifest["assets"]):
                    return manifest
            except Exception:
                pass

        SOUND_LIBRARY_DIR.mkdir(parents=True, exist_ok=True)
        rng = np.random.default_rng(20261224)

        specs = [
            ("kick_kronos_sub", "kick", "Kronos Sub Kick", lambda: _synth_kick(48.0, 0.48, 2.3, 0.65, rng)),
            ("kick_aggressive", "kick", "Aggressive Punch Kick", lambda: _synth_kick(58.0, 0.36, 3.8, 0.95, rng)),
            ("kick_baile", "kick", "Syncopated Baile Kick", lambda: _synth_kick(64.0, 0.30, 3.4, 0.85, rng)),
            ("kick_deep_slow", "kick", "Colossal Slow Kick", lambda: _synth_kick(42.0, 0.62, 2.6, 0.45, rng)),
            ("snare_dark", "snare", "Dark Phonk Snare", lambda: _synth_snare(0.28, 175.0, 0.85, True, rng)),
            ("snare_razor", "snare", "Razor Montage Snare", lambda: _synth_snare(0.22, 220.0, 1.25, False, rng)),
            ("clap_warehouse", "clap", "Warehouse Layer Clap", lambda: _synth_clap(0.32, rng)),
            ("hat_closed_tight", "hat", "Tight Metallic Hat", lambda: _synth_hat(0.085, False, rng)),
            ("hat_open_sizzle", "hat", "Open Sizzle Hat", lambda: _synth_hat(0.38, True, rng)),
            ("perc_baile_rim", "perc", "Baile Wood Rim", lambda: _synth_perc_brazilian(240.0, 0.16, rng)),
            ("perc_baile_tambo", "perc", "Baile Low Tambo", lambda: _synth_perc_brazilian(118.0, 0.24, rng)),
            ("cowbell_c5", "cowbell", "Kronos FM Bell C5", lambda: _synth_cowbell(523.25, 0.34, 0.72)),
            ("cowbell_d5_dark", "cowbell", "Dark FM Bell D5", lambda: _synth_cowbell(587.33, 0.38, 0.42)),
            ("cowbell_f5_bright", "cowbell", "Razor FM Bell F5", lambda: _synth_cowbell(698.46, 0.32, 0.94)),
            ("brass_stab_c2", "brass", "Cinematic Sub-Brass C2", lambda: _synth_brass_stab(65.41, 1.45)),
            ("brass_stab_d2", "brass", "Cinematic Sub-Brass D2", lambda: _synth_brass_stab(73.42, 1.45)),
            ("sub_boom_impact", "fx", "Seismic Sub Boom", lambda: _synth_sub_boom(2.6)),
            ("cinematic_impact", "fx", "Trailer War Impact", lambda: _synth_impact(2.4, rng)),
            ("tension_riser_4s", "fx", "Tension Riser Sweep", lambda: _synth_riser(4.0, rng)),
            ("dark_tape_bed", "texture", "Dark Tape Air Bed", lambda: _synth_texture_bed(6.0, rng)),
        ]

        assets: List[dict] = []
        for asset_id, category, label, builder in specs:
            audio = builder()
            fname = f"{asset_id}.wav"
            fpath = SOUND_LIBRARY_DIR / fname
            sf.write(str(fpath), audio, LIB_SR, subtype="PCM_24")
            assets.append({
                "id": asset_id,
                "category": category,
                "label": label,
                "file": fname,
                "sample_rate": LIB_SR,
                "bit_depth": 24,
                "duration_seconds": round(len(audio) / LIB_SR, 3),
                "license": "Original Platform Asset — Royalty-Free (Synthesized In-House)",
                "origin": "procedural_synthesis",
            })

        manifest = {
            "library_name": f"{SIGNATURE_IDENTITY} Sound Library",
            "version": "1.0.0",
            "license": "100% Original In-House Synthesized Assets — Royalty-Free, No Third-Party Samples",
            "sample_rate": LIB_SR,
            "bit_depth": 24,
            "total_assets": len(assets),
            "assets": assets,
        }
        MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        _CACHE.clear()
        return manifest


def load_sample(asset_id: str, target_sr: int = 48000) -> np.ndarray:
    """Load a reusable mono sample from the Signature Sound Library at `target_sr`."""
    key = f"{asset_id}@{target_sr}"
    if key in _CACHE:
        return _CACHE[key]
    ensure_sound_library()
    path = SOUND_LIBRARY_DIR / f"{asset_id}.wav"
    if not path.exists():
        raise FileNotFoundError(f"Sound library asset not found: {asset_id}")
    data, sr = sf.read(str(path), dtype="float32", always_2d=False)
    if data.ndim > 1:
        data = np.mean(data, axis=1)
    if sr != target_sr:
        try:
            import soxr
            data = soxr.resample(data, sr, target_sr, quality="HQ").astype(np.float32)
        except Exception:
            gcd = int(np.gcd(sr, target_sr))
            data = signal.resample_poly(data, target_sr // gcd, sr // gcd).astype(np.float32)
    _CACHE[key] = data
    return data
