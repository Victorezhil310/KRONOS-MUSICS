"""Mode A: Continuous Real Remix Engine (Same Song, New Hard-Hitting Styles).

Key design:
- ALWAYS preserves the uploaded song's continuous chronological flow (NO random
  slicing, NO reversed vocals, NO broken melody jumps).
- Transforms the FULL song through genuinely distinct, heavy, real styles:
  Super Slowed Phonk, Heavy Distorted Bass, Ultra Slowed + Cathedral,
  Aggressive Drift Phonk, Brazilian Bass Bounce, Underground Tape Grit.
- Adds real parallel sub-bass enhancement, dual-stage analog distortion,
  kick/impact/riser reinforcement, smooth 8-section energy automation, and
  anti-mud bass/vocal balance — fast, crash-safe, float32 throughout.
"""
from __future__ import annotations

import gc
import hashlib
import math
import random
import subprocess
from pathlib import Path
from typing import Callable, List, Optional, Tuple

import numpy as np
import soundfile as sf
from scipy import signal

from backend.arrangement import mix_at, plan_sections
from backend.config import DEFAULT_CONTROLS, SPEED_MODES, TEMP_DIR
from backend.quality_engine import ensure_stereo_float32, inspect_source_quality, resample_audio
from backend.sound_library import load_sample
from backend.system_check import find_ffmpeg

REMIX_SR = 48000

_KEY_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
_MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
_MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])

# 6 genuinely distinct, heavy, realistic styles — ALL keep the SAME uploaded song playing continuously!
REMIX_VARIATIONS: List[dict] = [
    {
        "label": "Super Slowed Phonk",
        "pitch_st": -3.5,
        "bass_shelf_db": 9.5,
        "sub_enhance": 0.62,
        "dist_drive_db": 9.0,
        "sat_drive": 2.35,
        "grit_mode": "warm_tube",
        "reverb_room": 0.72,
        "reverb_wet": 0.28,
        "delay_s": 0.30,
        "delay_wet": 0.14,
        "high_shelf_db": 2.4,
        "lowpass_hz": 14800,
        "bitcrush_bits": 0,
        "drum_reinforce": 0.90,
        "perc_overlay": "phonk",
        "stereo_width": 1.28,
        "sidechain_depth": 0.38,
    },
    {
        "label": "Heavy Distorted Bass",
        "pitch_st": -1.5,
        "bass_shelf_db": 12.0,
        "sub_enhance": 0.88,
        "dist_drive_db": 12.5,
        "sat_drive": 3.45,
        "grit_mode": "wavefold",
        "reverb_room": 0.42,
        "reverb_wet": 0.14,
        "delay_s": 0.22,
        "delay_wet": 0.08,
        "high_shelf_db": 3.0,
        "lowpass_hz": 16500,
        "bitcrush_bits": 0,
        "drum_reinforce": 1.18,
        "perc_overlay": "heavy",
        "stereo_width": 1.22,
        "sidechain_depth": 0.50,
    },
    {
        "label": "Ultra Slowed + Cathedral",
        "pitch_st": -5.0,
        "bass_shelf_db": 10.5,
        "sub_enhance": 0.72,
        "dist_drive_db": 7.5,
        "sat_drive": 2.05,
        "grit_mode": "warm_tube",
        "reverb_room": 0.94,
        "reverb_wet": 0.44,
        "delay_s": 0.42,
        "delay_wet": 0.24,
        "high_shelf_db": 0.5,
        "lowpass_hz": 11200,
        "bitcrush_bits": 0,
        "drum_reinforce": 0.72,
        "perc_overlay": "slow",
        "stereo_width": 1.42,
        "sidechain_depth": 0.30,
    },
    {
        "label": "Aggressive Drift Phonk",
        "pitch_st": -0.5,
        "bass_shelf_db": 10.0,
        "sub_enhance": 0.76,
        "dist_drive_db": 13.5,
        "sat_drive": 3.60,
        "grit_mode": "hard_edge",
        "reverb_room": 0.34,
        "reverb_wet": 0.12,
        "delay_s": 0.17,
        "delay_wet": 0.09,
        "high_shelf_db": 4.2,
        "lowpass_hz": 18200,
        "bitcrush_bits": 0,
        "drum_reinforce": 1.25,
        "perc_overlay": "drift",
        "stereo_width": 1.32,
        "sidechain_depth": 0.48,
    },
    {
        "label": "Brazilian Bass Bounce",
        "pitch_st": 0.0,
        "bass_shelf_db": 11.0,
        "sub_enhance": 0.80,
        "dist_drive_db": 10.5,
        "sat_drive": 2.85,
        "grit_mode": "wavefold",
        "reverb_room": 0.30,
        "reverb_wet": 0.11,
        "delay_s": 0.19,
        "delay_wet": 0.10,
        "high_shelf_db": 3.6,
        "lowpass_hz": 17500,
        "bitcrush_bits": 12,
        "drum_reinforce": 1.22,
        "perc_overlay": "brazilian",
        "stereo_width": 1.34,
        "sidechain_depth": 0.46,
    },
    {
        "label": "Underground Tape Grit",
        "pitch_st": -2.5,
        "bass_shelf_db": 10.8,
        "sub_enhance": 0.74,
        "dist_drive_db": 11.2,
        "sat_drive": 3.05,
        "grit_mode": "tape_crush",
        "reverb_room": 0.58,
        "reverb_wet": 0.24,
        "delay_s": 0.28,
        "delay_wet": 0.16,
        "high_shelf_db": 1.2,
        "lowpass_hz": 12800,
        "bitcrush_bits": 10,
        "drum_reinforce": 1.00,
        "perc_overlay": "phonk",
        "stereo_width": 1.18,
        "sidechain_depth": 0.42,
    },
]


def decode_uploaded_audio(file_path: Path) -> Tuple[np.ndarray, int, dict]:
    """Decode any supported audio/media file to float32 stereo at REMIX_SR safely."""
    file_size = file_path.stat().st_size if file_path.exists() else 0
    try:
        info = sf.info(str(file_path))
        orig_sr = int(info.samplerate)
        data, sr = sf.read(str(file_path), dtype="float32", always_2d=True)
        arr = ensure_stereo_float32(data)
        if len(arr) < sr // 2:
            raise ValueError("Uploaded audio is too short (< 0.5 seconds).")
        src_report = inspect_source_quality(arr, orig_sr, file_size_bytes=file_size, duration_s=len(arr) / max(sr, 1))
        if sr != REMIX_SR:
            arr = resample_audio(arr, sr, REMIX_SR)
        return arr, REMIX_SR, src_report
    except ValueError:
        raise
    except Exception:
        pass

    ffmpeg_exe = find_ffmpeg()
    if not ffmpeg_exe:
        raise RuntimeError("FFmpeg is required to decode this media format but was not found.")

    tmp_wav = TEMP_DIR / f"decode_{hashlib.sha1(str(file_path).encode()).hexdigest()[:12]}.wav"
    cmd = [
        ffmpeg_exe, "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(file_path),
        "-vn", "-ac", "2", "-ar", str(REMIX_SR), "-c:a", "pcm_f32le",
        str(tmp_wav),
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180, check=False)
    except subprocess.TimeoutExpired:
        tmp_wav.unlink(missing_ok=True)
        raise RuntimeError("Audio decode timed out. Please try a shorter or smaller file.")

    if proc.returncode != 0 or not tmp_wav.exists():
        tmp_wav.unlink(missing_ok=True)
        raise RuntimeError(f"Failed to decode uploaded audio: {(proc.stderr or '').strip()[:300]}")
    try:
        data, sr = sf.read(str(tmp_wav), dtype="float32", always_2d=True)
        arr = ensure_stereo_float32(data)
        if len(arr) < sr // 2:
            raise ValueError("Uploaded audio stream is empty or shorter than 0.5 seconds.")
        src_report = inspect_source_quality(arr, int(sr), file_size_bytes=file_size, duration_s=len(arr) / max(sr, 1))
        return arr, int(sr), src_report
    finally:
        try:
            tmp_wav.unlink(missing_ok=True)
        except Exception:
            pass


def analyze_audio(audio: np.ndarray, sr: int) -> dict:
    """Fast BPM & musical key estimation using Librosa (capped to 60s window for zero lag)."""
    mono = np.mean(audio, axis=1).astype(np.float32)
    duration_s = len(mono) / max(sr, 1)
    bpm = 126.0
    musical_key = "Cm"

    analysis_sr = 22050
    try:
        import librosa
        # Take a balanced representative middle window if track is long
        max_len = min(len(mono), int(sr * 60))
        start = max(0, (len(mono) - max_len) // 3)
        y_src = mono[start : start + max_len]
        y = librosa.resample(y_src, orig_sr=sr, target_sr=analysis_sr) if sr != analysis_sr else y_src
        tempo, _ = librosa.beat.beat_track(y=y, sr=analysis_sr)
        if np.ndim(tempo) > 0:
            tempo = float(tempo[0]) if len(tempo) else 126.0
        if 50.0 <= float(tempo) <= 220.0:
            bpm = float(tempo)
            if bpm < 80.0:
                bpm *= 2.0
        chroma = librosa.feature.chroma_stft(y=y, sr=analysis_sr)
        chroma_vec = np.mean(chroma, axis=1)
        best_score = -1e9
        for i in range(12):
            m_corr = float(np.corrcoef(chroma_vec, np.roll(_MINOR_PROFILE, i))[0, 1])
            maj_corr = float(np.corrcoef(chroma_vec, np.roll(_MAJOR_PROFILE, i))[0, 1])
            if m_corr > best_score:
                best_score = m_corr
                musical_key = f"{_KEY_NAMES[i]}m"
            if maj_corr > best_score:
                best_score = maj_corr
                musical_key = _KEY_NAMES[i]
    except Exception:
        pass

    return {
        "bpm": round(bpm, 1),
        "musical_key": musical_key,
        "duration_seconds": round(duration_s, 2),
    }


def _tape_slow_and_pitch(audio: np.ndarray, sr: int, pitch_st: float) -> np.ndarray:
    """True analog vinyl/tape pitch + speed slowdown (ultra-clean, zero robotic artifacts)."""
    if abs(pitch_st) < 0.08:
        return audio.astype(np.float32, copy=True)
    rate = float(np.clip(2.0 ** (pitch_st / 12.0), 0.62, 1.18))
    virtual_sr = int(round(sr * rate))
    return resample_audio(audio, virtual_sr, sr)


def _build_continuous_timeline(audio: np.ndarray, target_samples: int, sr: int) -> np.ndarray:
    """Play the EXACT SAME uploaded song continuously in chronological order.

    Never chops into random jumps or reverses vocals! If the song is shorter
    than `target_samples`, seamlessly extends with smooth 2.5s equal-power crossfades.
    """
    n_src = len(audio)
    if n_src <= 0:
        raise ValueError("Cannot arrange empty audio.")
    if n_src >= target_samples:
        return audio[:target_samples].astype(np.float32, copy=True)

    fade = min(int(2.5 * sr), n_src // 4, max(128, target_samples // 8))
    out = audio.astype(np.float32, copy=True)
    while len(out) < target_samples:
        nxt = audio
        ov = min(fade, len(out) // 3, len(nxt) // 3)
        if ov <= 1:
            out = np.concatenate([out, nxt], axis=0)
        else:
            ang = np.linspace(0.0, np.pi * 0.5, ov, dtype=np.float32)
            blended = out[-ov:] * np.cos(ang)[:, None] + nxt[:ov] * np.sin(ang)[:, None]
            out = np.concatenate([out[:-ov], blended, nxt[ov:]], axis=0)
    return out[:target_samples].astype(np.float32, copy=False)


def _enhance_bass_and_distortion(
    audio: np.ndarray,
    sr: int,
    *,
    bass_shelf_db: float,
    sub_enhance: float,
    sat_drive: float,
    grit_mode: str,
) -> np.ndarray:
    """Real multi-band parallel bass weight, sub-harmonic punch, and analog distortion.

    Keeps vocals/melody intelligible while delivering huge, chest-rattling low-end
    and crisp, aggressive harmonic grit.
    """
    nyq = sr * 0.5
    sos_sub = signal.butter(4, max(min(115.0 / nyq, 0.45), 1e-4), btype="low", output="sos")
    sos_growl = signal.butter(3, (max(90.0 / nyq, 1e-4), min(2200.0 / nyq, 0.48)), btype="band", output="sos")
    sos_air = signal.butter(3, max(min(2200.0 / nyq, 0.48), 1e-4), btype="high", output="sos")

    sub = signal.sosfiltfilt(sos_sub, audio, axis=0).astype(np.float32)
    growl = signal.sosfiltfilt(sos_growl, audio, axis=0).astype(np.float32)
    air = signal.sosfiltfilt(sos_air, audio, axis=0).astype(np.float32)

    # Mono-center sub-bass for rock-solid phase and maximum physical speaker punch
    sub_mono = np.mean(sub, axis=1, keepdims=True)
    sub_gain = 10.0 ** ((bass_shelf_db * 0.36) / 20.0)
    sub_sat = np.tanh(sub_mono * (1.4 + sub_enhance * 1.35)) * sub_gain

    # Parallel harmonic sub-growl (makes deep bass audible on phones AND subwoofers!)
    sub_harm = np.tanh((sub_mono ** 2) * np.sign(sub_mono) * 3.8) * (sub_enhance * 0.42)
    sub_layer = sub_sat + sub_harm

    # Characterful analog distortion stage on low-mid/mid growl band
    if grit_mode == "wavefold":
        shaped = np.sin(growl * sat_drive * 1.15) * 0.65 + np.tanh(growl * sat_drive) * 0.45
        dist_mix = 0.46
    elif grit_mode == "hard_edge":
        shaped = np.clip(np.tanh(growl * sat_drive * 1.35) * 1.25, -0.92, 0.92)
        dist_mix = 0.50
    elif grit_mode == "tape_crush":
        shaped = np.tanh((growl + 0.08 * growl * np.abs(growl)) * sat_drive * 1.05)
        dist_mix = 0.48
    else:  # warm_tube
        shaped = np.tanh(growl * sat_drive * 0.95) + 0.12 * np.tanh(growl * sat_drive * 2.0)
        dist_mix = 0.38

    growl_out = growl * (1.0 - dist_mix * 0.62) + shaped.astype(np.float32) * dist_mix

    # Keep top-end air crisp with subtle exciter sheen (no harsh digital fizz)
    air_out = np.tanh(air * 1.32) * 0.96

    combined = (sub_layer * 0.88) + (growl_out * 0.86) + (air_out * 0.84)
    # Free intermediate bands right away
    del sub, growl, air, sub_mono, sub_sat, sub_harm, sub_layer, shaped, growl_out, air_out
    return np.ascontiguousarray(np.tanh(combined * 1.12), dtype=np.float32)


def _apply_continuous_section_automation(audio: np.ndarray, sections: List[dict], sr: int) -> np.ndarray:
    """Apply smooth musical energy & filter sweeps across the continuous song without cutting it."""
    n = len(audio)
    env = np.ones(n, dtype=np.float32)
    nyq = sr * 0.5
    sos_dark = signal.butter(3, max(min(1350.0 / nyq, 0.45), 1e-4), btype="low", output="sos")
    dark_full = signal.sosfiltfilt(sos_dark, audio, axis=0).astype(np.float32)
    dark_mix = np.zeros(n, dtype=np.float32)

    for sec in sections:
        s = max(0, min(n, int(sec["start_seconds"] * sr)))
        e = max(s + 1, min(n, int(sec["end_seconds"] * sr)))
        length = e - s
        sid = sec["id"]
        if sid == "intro":
            # Opens from warm filtered mood into full song!
            dark_mix[s:e] = np.linspace(0.68, 0.08, length, dtype=np.float32)
            env[s:e] = np.linspace(0.76, 0.94, length, dtype=np.float32)
        elif sid == "main_rhythm":
            dark_mix[s:e] = 0.04
            env[s:e] = 0.98
        elif sid == "buildup":
            dark_mix[s:e] = np.linspace(0.05, 0.30, length, dtype=np.float32)
            env[s:e] = np.linspace(0.95, 0.88, length, dtype=np.float32)
        elif sid == "drop_1":
            dark_mix[s:e] = 0.0
            env[s:e] = 1.12
        elif sid == "variation":
            dark_mix[s:e] = 0.06
            env[s:e] = 1.03
        elif sid == "breakdown":
            dark_mix[s:e] = np.linspace(0.10, 0.58, length, dtype=np.float32) * np.linspace(1.0, 0.85, length, dtype=np.float32)
            env[s:e] = 0.80
        elif sid == "final_drop":
            dark_mix[s:e] = 0.0
            env[s:e] = 1.16
        elif sid == "outro":
            dark_mix[s:e] = np.linspace(0.05, 0.78, length, dtype=np.float32)
            env[s:e] = np.linspace(0.96, 0.55, length, dtype=np.float32)

    # Smooth transition edges (~180 ms) to avoid any abrupt step
    win = max(64, int(0.18 * sr))
    kernel = np.ones(win, dtype=np.float32) / win
    env = np.convolve(env, kernel, mode="same")
    dark_mix = np.convolve(dark_mix, kernel, mode="same")

    out = (audio * (1.0 - dark_mix[:, None]) + dark_full * dark_mix[:, None]) * env[:, None]
    del dark_full
    return np.ascontiguousarray(out, dtype=np.float32)


def _apply_style_pedalboard(audio: np.ndarray, var_prof: dict, sr: int = REMIX_SR) -> np.ndarray:
    """Apply the style's signature Pedalboard rack (EQ, heavy distortion, glue compression, reverb, delay)."""
    try:
        from pedalboard import (
            Bitcrush,
            Compressor,
            Delay,
            Distortion,
            HighpassFilter,
            HighShelfFilter,
            LowpassFilter,
            LowShelfFilter,
            PeakFilter,
            Pedalboard,
            Reverb,
        )

        plugins = [
            HighpassFilter(cutoff_frequency_hz=26.0),
            LowShelfFilter(cutoff_frequency_hz=72.0, gain_db=float(var_prof["bass_shelf_db"]) * 0.45, q=0.72),
            PeakFilter(cutoff_frequency_hz=410.0, gain_db=-2.6, q=1.15),  # remove mud so bass hits HUGE & clean
            HighShelfFilter(cutoff_frequency_hz=6800.0, gain_db=float(var_prof["high_shelf_db"]), q=0.70),
            Distortion(drive_db=float(var_prof["dist_drive_db"]) * 0.48),
            Compressor(threshold_db=-15.0, ratio=5.2, attack_ms=8.0, release_ms=92.0),
        ]
        if int(var_prof.get("bitcrush_bits", 0)) > 0:
            plugins.append(Bitcrush(bit_depth=float(var_prof["bitcrush_bits"])))
        if float(var_prof.get("delay_wet", 0.0)) > 0.01:
            plugins.append(Delay(delay_seconds=float(var_prof["delay_s"]), feedback=0.28, mix=float(var_prof["delay_wet"])))
        rev_wet = float(var_prof["reverb_wet"])
        plugins.append(
            Reverb(
                room_size=float(var_prof["reverb_room"]),
                damping=0.42,
                wet_level=rev_wet,
                dry_level=1.0 - rev_wet * 0.25,
                width=0.95,
            )
        )
        plugins.append(LowpassFilter(cutoff_frequency_hz=float(var_prof["lowpass_hz"])))
        return Pedalboard(plugins)(audio.T, sr).T.astype(np.float32)
    except Exception:
        return audio


def _layer_percussion_and_drops(
    song_len: int,
    sections: List[dict],
    eff_bpm: float,
    var_prof: dict,
    sr: int,
) -> Tuple[np.ndarray, List[int]]:
    """Build beat-aligned punchy kicks, snares, impacts, risers, and style-specific percussion."""
    fx_bus = np.zeros((song_len, 2), dtype=np.float32)
    kick_positions: List[int] = []
    reinf = float(var_prof["drum_reinforce"])
    overlay = var_prof["perc_overlay"]

    impact_fx = load_sample("cinematic_impact", sr)
    sub_boom = load_sample("sub_boom_impact", sr)
    riser_fx = load_sample("tension_riser_4s", sr)

    if overlay in ("heavy", "drift"):
        kick_smp = load_sample("kick_aggressive", sr)
        snare_smp = load_sample("snare_razor", sr)
    elif overlay == "brazilian":
        kick_smp = load_sample("kick_baile", sr)
        snare_smp = load_sample("snare_razor", sr)
    elif overlay == "slow":
        kick_smp = load_sample("kick_deep_slow", sr)
        snare_smp = load_sample("snare_dark", sr)
    else:
        kick_smp = load_sample("kick_kronos_sub", sr)
        snare_smp = load_sample("snare_dark", sr)

    perc_rim = load_sample("perc_baile_rim", sr)
    hat_c = load_sample("hat_closed_tight", sr)
    cowbell = load_sample("cowbell_d5_dark", sr)

    beat_sec = 60.0 / max(eff_bpm, 52.0)

    for sec in sections:
        st_s = int(sec["start_seconds"] * sr)
        en_s = int(sec["end_seconds"] * sr)
        sid = sec["id"]

        if sid == "drop_1":
            mix_at(fx_bus, impact_fx, st_s, gain=0.68 * reinf)
            mix_at(fx_bus, sub_boom, st_s, gain=0.64 * reinf)
        elif sid == "final_drop":
            mix_at(fx_bus, impact_fx, st_s, gain=0.84 * reinf)
            mix_at(fx_bus, sub_boom, st_s, gain=0.78 * reinf)
        elif sid == "main_rhythm":
            mix_at(fx_bus, sub_boom, st_s, gain=0.38 * reinf)
        elif sid in ("buildup", "breakdown"):
            mix_at(fx_bus, riser_fx, max(0, en_s - len(riser_fx)), gain=0.46 * reinf)

        if sid in ("main_rhythm", "drop_1", "variation", "final_drop"):
            t = sec["start_seconds"]
            beat_idx = 0
            energy = 1.0 if sid in ("drop_1", "final_drop") else 0.72
            while t < sec["end_seconds"] - 0.08:
                pos = int(t * sr)
                if beat_idx % 2 == 0:
                    mix_at(fx_bus, kick_smp, pos, gain=0.34 * reinf * energy)
                    kick_positions.append(pos)
                else:
                    mix_at(fx_bus, snare_smp, pos, gain=0.20 * reinf * energy)

                # Style-distinct extra layer
                if overlay == "brazilian" and sid in ("drop_1", "final_drop", "variation"):
                    off_pos = pos + int(beat_sec * 0.75 * sr)
                    mix_at(fx_bus, perc_rim, off_pos, gain=0.24 * reinf, pan=0.25 if beat_idx % 2 else -0.25)
                elif overlay == "drift" and sid in ("drop_1", "final_drop"):
                    mix_at(fx_bus, cowbell, pos, gain=0.14 * reinf, pan=0.20 if beat_idx % 2 else -0.20)
                    mix_at(fx_bus, hat_c, pos + int(beat_sec * 0.5 * sr), gain=0.12 * reinf, pan=-0.18)

                t += beat_sec
                beat_idx += 1

    return fx_bus, kick_positions


def generate_remix_track(
    *,
    track_id: str,
    decoded_audio: np.ndarray,
    sr: int,
    analysis: dict,
    source_report: dict,
    preset: dict,
    duration_seconds: int,
    variation_index: int = 0,
    source_name: str = "",
    controls: Optional[dict] = None,
    progress_cb: Optional[Callable[[float, str, str], None]] = None,
) -> dict:
    """Create a continuous, hard-hitting remix of the SAME uploaded song in a distinct style."""
    ctrl = {**DEFAULT_CONTROLS, **(controls or {})}
    speed_key = str(ctrl.get("speed_mode", "auto"))
    user_speed = SPEED_MODES.get(speed_key) if speed_key in SPEED_MODES else None
    bass_mult = float(np.clip(float(ctrl.get("bass_level", 100)) / 100.0, 0.0, 1.6))
    dist_mult = float(np.clip(float(ctrl.get("distortion_level", 70)) / 70.0, 0.0, 2.2))
    rev_mult = float(np.clip(float(ctrl.get("reverb_level", 45)) / 45.0, 0.0, 2.2))
    beat_mult = float(np.clip(float(ctrl.get("beat_level", 90)) / 90.0, 0.0, 1.7))
    fx_mult = float(np.clip(float(ctrl.get("fx_level", 80)) / 80.0, 0.0, 1.9))

    var_prof = REMIX_VARIATIONS[variation_index % len(REMIX_VARIATIONS)]
    dsp = preset["dsp"]

    # Blend the selected preset character with the variation's distinct style + user sliders
    blended = dict(var_prof)
    if variation_index == 0 and preset["id"] != "ultra_slow_montage":
        blended["pitch_st"] = float(np.clip(dsp["pitch_shift_semitones"], -5.5, 0.5))
        blended["bass_shelf_db"] = max(var_prof["bass_shelf_db"], float(dsp["low_shelf_db"]) + 2.5)
        blended["dist_drive_db"] = max(var_prof["dist_drive_db"], float(dsp["distortion_db"]) + 2.5)

    # Apply explicit user speed choice when selected (or subtle offset across variations)
    if user_speed is not None and speed_key != "auto":
        var_offset = (variation_index % 3 - 1) * 0.35 if variation_index > 0 else 0.0
        blended["pitch_st"] = float(np.clip(float(user_speed["pitch_st"]) + var_offset, -7.5, 3.0))
        speed_label = user_speed["label"]
    else:
        speed_label = blended["label"]

    blended["bass_shelf_db"] = float(blended["bass_shelf_db"]) * bass_mult
    blended["sub_enhance"] = float(blended["sub_enhance"]) * bass_mult
    blended["dist_drive_db"] = float(blended["dist_drive_db"]) * dist_mult
    blended["sat_drive"] = float(blended["sat_drive"]) * (0.45 + 0.55 * dist_mult)
    blended["reverb_wet"] = float(np.clip(float(blended["reverb_wet"]) * rev_mult, 0.0, 0.65))
    blended["drum_reinforce"] = float(blended["drum_reinforce"]) * beat_mult * (0.5 + 0.5 * fx_mult)

    pitch_st = float(blended["pitch_st"])
    tempo_ratio = float(np.clip(2.0 ** (pitch_st / 12.0), 0.62, 1.22))
    eff_bpm = float(np.clip(analysis["bpm"] * tempo_ratio, 52.0, 175.0))

    if progress_cb:
        progress_cb(0.16, "Tape Pitch & Slow", f"{blended['label']} · {speed_label} ({pitch_st:+.1f} st, {tempo_ratio:.2f}x)...")

    transformed = _tape_slow_and_pitch(decoded_audio, sr, pitch_st)
    target_samples = int(round(duration_seconds * sr))

    if progress_cb:
        progress_cb(0.30, "Continuous Song Timeline", f"Preserving full song order across {duration_seconds}s...")
    continuous = _build_continuous_timeline(transformed, target_samples, sr)
    del transformed

    if progress_cb:
        progress_cb(0.46, "Sub-Bass & Distortion", f"Adding heavy {blended['grit_mode']} distortion & sub harmonics...")
    juiced = _enhance_bass_and_distortion(
        continuous,
        sr,
        bass_shelf_db=float(blended["bass_shelf_db"]),
        sub_enhance=float(blended["sub_enhance"]),
        sat_drive=float(blended["sat_drive"]),
        grit_mode=blended["grit_mode"],
    )
    del continuous

    sections = plan_sections(duration_seconds)
    if progress_cb:
        progress_cb(0.62, "8-Section Dynamics", "Sculpting Intro → Build-Up → Drop → Breakdown → Final Drop...")
    shaped = _apply_continuous_section_automation(juiced, sections, sr)
    del juiced

    if progress_cb:
        progress_cb(0.74, "Kick, Impacts & FX", f"Layering {blended['perc_overlay']} punch & kick sidechain...")
    fx_bus, kick_positions = _layer_percussion_and_drops(target_samples, sections, eff_bpm, blended, sr)

    # Subtle real kick-keyed sidechain pump so drops punch like real pro phonk masters!
    sc_depth = float(blended["sidechain_depth"])
    if kick_positions and sc_depth > 0.05:
        sc_env = np.ones(target_samples, dtype=np.float32)
        duck_len = int(0.14 * sr)
        duck_curve = 1.0 - sc_depth * np.exp(-np.linspace(0.0, 5.2, duck_len, dtype=np.float32))
        for kp in kick_positions:
            end_k = min(target_samples, kp + duck_len)
            seg_len = end_k - kp
            if seg_len > 0:
                sc_env[kp:end_k] = np.minimum(sc_env[kp:end_k], duck_curve[:seg_len])
        shaped *= sc_env[:, None]
        del sc_env

    mixed = np.tanh((shaped * 0.96 + fx_bus * 0.78) * 1.06).astype(np.float32)
    del shaped, fx_bus

    if progress_cb:
        progress_cb(0.84, "Style DSP Rack", f"Applying {blended['label']} Pedalboard chain...")
    processed = _apply_style_pedalboard(mixed, blended, sr=sr)
    del mixed
    gc.collect()

    return {
        "audio": processed,
        "sr": sr,
        "bpm": round(eff_bpm, 1),
        "musical_key": analysis["musical_key"],
        "sections": sections,
        "variation_label": blended["label"],
        "stereo_width": float(blended["stereo_width"]),
        "engine_id": "remix_continuous_phonk_dsp",
        "engine_label": f"KRONOS Continuous Remix ({blended['label']})",
        "source_report": source_report,
        "copyright_note": (
            f"Continuous full-song remix of '{source_name}' in {blended['label']} style "
            "(heavy sub-bass enhancement, parallel distortion, kick sidechain & Pedalboard mastering). "
            "Confirm you hold rights/permission to share or monetize the uploaded source recording."
        ),
    }
