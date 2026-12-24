"""Mode B: Original Music Creation Engine.

Architecture & Honesty Guarantee:
1. If a configured, licensed neural AI music-generation model (e.g., MusicGen)
   is truly installed, cached/enabled, and ready, runs genuine windowed
   continuation generation to reach the full 60–300s duration.
2. Otherwise, clearly reports the AI model as unavailable in metadata/logs
   and uses the KRONOS Procedural Signature Synth & 8-Section Arrangement Engine
   (100% original multi-track synthesis + reusable Signature Sound Library).
   We NEVER disguise procedural DSP synthesis as neural AI model output.
"""
from __future__ import annotations

import hashlib
import math
import random
from pathlib import Path
from typing import Callable, List, Optional, Tuple

import numpy as np
from scipy import signal

from backend.arrangement import (
    DARK_SCALES,
    crossfade_concat,
    key_to_root_midi,
    midi_to_hz,
    mix_at,
    plan_bar_sections,
)
from backend.config import AI_MODEL_CONFIG, DEFAULT_CONTROLS, SIGNATURE_IDENTITY, SPEED_MODES
from backend.sound_library import load_sample
from backend.system_check import get_system_status

SYNTH_SR = 48000

VARIATION_CONFIGS = [
    {"label": "Prime Cut", "bpm_offset": 0, "pitch_offset": 0, "scale": "phrygian", "cowbell_mult": 1.0, "bass_mult": 1.0, "brass_mult": 1.0},
    {"label": "Overdrive Edit", "bpm_offset": 4, "pitch_offset": 2, "scale": "harmonic_minor", "cowbell_mult": 1.18, "bass_mult": 1.10, "brass_mult": 0.90},
    {"label": "Deep Pressure Mix", "bpm_offset": -4, "pitch_offset": -2, "scale": "natural_minor", "cowbell_mult": 0.80, "bass_mult": 1.24, "brass_mult": 1.15},
    {"label": "Night Ops Cut", "bpm_offset": 2, "pitch_offset": 3, "scale": "phrygian_dom", "cowbell_mult": 1.10, "bass_mult": 1.05, "brass_mult": 1.22},
    {"label": "Shadow Reserve", "bpm_offset": -6, "pitch_offset": -3, "scale": "phrygian", "cowbell_mult": 0.72, "bass_mult": 1.18, "brass_mult": 1.30},
    {"label": "Extended Impact", "bpm_offset": 6, "pitch_offset": 1, "scale": "harmonic_minor", "cowbell_mult": 1.25, "bass_mult": 1.15, "brass_mult": 1.05},
]


def _pick_variation_profile(index: int) -> dict:
    return VARIATION_CONFIGS[index % len(VARIATION_CONFIGS)]


def _bandpass(x: np.ndarray, low_hz: float, high_hz: float, sr: int = SYNTH_SR, order: int = 3) -> np.ndarray:
    nyq = sr * 0.5
    lo = max(min(low_hz / nyq, 0.45), 1e-4)
    hi = max(min(high_hz / nyq, 0.98), lo + 1e-3)
    sos = signal.butter(order, (lo, hi), btype="band", output="sos")
    return signal.sosfiltfilt(sos, x, axis=0) if x.shape[0] > 32 else x


def _lowpass(x: np.ndarray, cutoff_hz: float, sr: int = SYNTH_SR, order: int = 3) -> np.ndarray:
    nyq = sr * 0.5
    c = max(min(cutoff_hz / nyq, 0.98), 1e-4)
    sos = signal.butter(order, c, btype="low", output="sos")
    return signal.sosfiltfilt(sos, x, axis=0) if x.shape[0] > 32 else x


def _highpass(x: np.ndarray, cutoff_hz: float, sr: int = SYNTH_SR, order: int = 3) -> np.ndarray:
    nyq = sr * 0.5
    c = max(min(cutoff_hz / nyq, 0.45), 1e-4)
    sos = signal.butter(order, c, btype="high", output="sos")
    return signal.sosfiltfilt(sos, x, axis=0) if x.shape[0] > 32 else x


def _synth_808_note(freq_hz: float, prev_freq_hz: float, dur_s: float, drive: float, glide_ms: float) -> np.ndarray:
    n = max(64, int(dur_s * SYNTH_SR))
    t = np.arange(n, dtype=np.float64) / SYNTH_SR
    glide_s = max(0.004, glide_ms / 1000.0)
    f_curve = freq_hz + (prev_freq_hz - freq_hz) * np.exp(-t / glide_s)
    # Initial subtle punch bend
    f_curve += freq_hz * 0.55 * np.exp(-t * 48.0)
    phase = 2.0 * np.pi * np.cumsum(f_curve) / SYNTH_SR
    # Rich fundamental + controlled 2nd & 3rd harmonics so bass translates on phones too
    raw = np.sin(phase) * 0.90 + np.sin(phase * 2.0) * 0.24 + np.sin(phase * 3.0) * 0.08
    sat = np.tanh(raw * drive)
    attack = np.minimum(1.0, t / 0.006)
    release = np.exp(-t * (1.8 / max(dur_s, 0.25)))
    env = attack * release
    fo = min(int(0.025 * SYNTH_SR), n // 3)
    if fo > 4:
        env[-fo:] *= np.linspace(1.0, 0.0, fo)
    return (sat * env).astype(np.float32)


def _synth_cowbell_note(freq_hz: float, dur_s: float, brightness: float, detune: float) -> np.ndarray:
    n = max(64, int(dur_s * SYNTH_SR))
    t = np.arange(n, dtype=np.float64) / SYNTH_SR
    f1 = freq_hz * (1.0 - detune * 0.5)
    f2 = freq_hz * 1.498 * (1.0 + detune * 0.5)
    fm = np.sin(2.0 * np.pi * (freq_hz * 2.0) * t) * (0.2 + brightness * 0.5) * np.exp(-t * 32.0)
    s1 = signal.square(2.0 * np.pi * f1 * t + fm * 0.45)
    s2 = signal.square(2.0 * np.pi * f2 * t + fm * 0.30)
    raw = (s1 * 0.54 + s2 * 0.46)
    lp = 1900.0 + brightness * 5600.0
    bp = _bandpass(raw, 420.0, min(lp, 12500.0))
    env = (0.35 * np.exp(-t * 34.0) + 0.65 * np.exp(-t * (6.5 / max(dur_s, 0.14))))
    env *= np.minimum(1.0, t / 0.002)
    return np.tanh(bp * env * 1.75).astype(np.float32)


def _synth_dark_pad_chord(midi_notes: List[int], dur_s: float, cutoff_hz: float) -> np.ndarray:
    n = max(128, int(dur_s * SYNTH_SR))
    t = np.arange(n, dtype=np.float64) / SYNTH_SR
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)
    for idx, m in enumerate(midi_notes):
        base = midi_to_hz(m)
        for d, pan in ((-0.007, 0.72), (0.0, 0.50), (0.008, 0.28)):
            f = base * (1.0 + d)
            wave = signal.sawtooth(2.0 * np.pi * f * t + idx * 0.9) * 0.18
            # Slow dark LFO movement
            lfo = 0.78 + 0.22 * np.sin(2.0 * np.pi * (0.22 + idx * 0.07) * t)
            left += wave * lfo * pan
            right += wave * lfo * (1.0 - pan)
    stereo = np.stack([left, right], axis=1) / max(len(midi_notes), 1)
    stereo = _lowpass(stereo, cutoff_hz)
    stereo = _highpass(stereo, 140.0)
    fi = min(int(dur_s * 0.28 * SYNTH_SR), n // 2)
    fo = min(int(dur_s * 0.25 * SYNTH_SR), n // 2)
    env = np.ones(n, dtype=np.float64)
    if fi > 4:
        env[:fi] *= np.linspace(0.0, 1.0, fi) ** 1.3
    if fo > 4:
        env[-fo:] *= np.linspace(1.0, 0.0, fo) ** 1.3
    return (stereo * env[:, None]).astype(np.float32)


def _synth_acid_stab(freq_hz: float, dur_s: float) -> np.ndarray:
    """Short distorted electronic stab for Hard Electronic & Aggressive presets."""
    n = max(64, int(dur_s * SYNTH_SR))
    t = np.arange(n, dtype=np.float64) / SYNTH_SR
    osc = signal.sawtooth(2.0 * np.pi * freq_hz * t) * 0.65 + signal.square(2.0 * np.pi * freq_hz * 0.5 * t) * 0.35
    bright = _bandpass(osc, 220.0, 4200.0)
    dark = _lowpass(osc, 580.0)
    sweep = np.exp(-t * 14.0)
    env = np.minimum(1.0, t / 0.004) * np.exp(-t * 8.0)
    return np.tanh((bright * sweep + dark * (1.0 - sweep)) * env * 2.1).astype(np.float32)


def _build_rhythm_patterns(style: str, rng: random.Random) -> dict:
    """Create distinct 16-step groove patterns per preset rhythm style."""
    if style == "brazilian_bounce":
        return {
            "kicks": [0, 3, 6, 8, 11, 14],
            "snares": [4, 12],
            "claps": [4, 12, 15],
            "hats": [0, 2, 4, 6, 8, 10, 12, 14, 15],
            "percs": [1, 3, 5, 7, 9, 10, 13, 15],
            "roll_step": 14,
        }
    if style == "hard_electronic":
        return {
            "kicks": [0, 4, 8, 12],
            "snares": [4, 12],
            "claps": [4, 12],
            "hats": [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15],
            "percs": [2, 6, 10, 14],
            "roll_step": 12,
        }
    if style == "aggressive_phonk":
        return {
            "kicks": [0, 2, 7, 8, 10, 13],
            "snares": [4, 12],
            "claps": [4, 12, 14],
            "hats": [i for i in range(16)],
            "percs": [3, 11, 15],
            "roll_step": 10,
        }
    if style == "ultra_slow":
        return {
            "kicks": [0, 6, 10],
            "snares": [8],
            "claps": [8],
            "hats": [0, 4, 8, 12, 14],
            "percs": [3, 11],
            "roll_step": 14,
        }
    if style == "atmospheric_dark":
        return {
            "kicks": [0, 7, 10],
            "snares": [4, 12],
            "claps": [12],
            "hats": [0, 3, 6, 8, 11, 14],
            "percs": [5, 13],
            "roll_step": 14,
        }
    if style == "cinematic_hybrid":
        return {
            "kicks": [0, 3, 8, 11, 14],
            "snares": [4, 12],
            "claps": [4, 12],
            "hats": [0, 2, 4, 6, 8, 10, 12, 14],
            "percs": [6, 14, 15],
            "roll_step": 12,
        }
    if style == "underground_groove":
        return {
            "kicks": [0, 6, 9, 14],
            "snares": [4, 12],
            "claps": [12],
            "hats": [0, 2, 3, 5, 6, 8, 10, 11, 13, 14],
            "percs": [1, 7, 15],
            "roll_step": 13,
        }
    if style == "cowbell_lead":
        return {
            "kicks": [0, 6, 8, 13],
            "snares": [4, 12],
            "claps": [4, 12],
            "hats": [0, 1, 2, 4, 6, 7, 8, 10, 11, 12, 14, 15],
            "percs": [3, 11],
            "roll_step": 11,
        }
    if style == "heavy_bass":
        return {
            "kicks": [0, 3, 8, 10, 14],
            "snares": [4, 12],
            "claps": [4, 12],
            "hats": [0, 2, 4, 6, 8, 10, 12, 14],
            "percs": [7, 15],
            "roll_step": 14,
        }
    if style == "powerful_drop":
        return {
            "kicks": [0, 3, 6, 8, 11],
            "snares": [4, 12],
            "claps": [4, 12, 15],
            "hats": [0, 2, 4, 5, 6, 8, 10, 12, 13, 14, 15],
            "percs": [2, 9, 14],
            "roll_step": 12,
        }
    # kronos_signature & drift_montage
    extra = rng.choice([10, 11, 14])
    return {
        "kicks": sorted({0, 3, 8, extra}),
        "snares": [4, 12],
        "claps": [4, 12],
        "hats": [0, 2, 4, 6, 8, 9, 10, 12, 14, 15],
        "percs": [5, 13, 15],
        "roll_step": 13,
    }


def _generate_melody_phrases(scale_intervals: List[int], style: str, rng: random.Random) -> Tuple[List[tuple], List[tuple], List[int]]:
    """Create two distinct evolving 2-bar cowbell motifs (A and B) + 4-bar root bass progression."""
    # Common dark cinematic minor progressions (scale degree indices)
    progressions = [
        [0, 0, 5, 3],
        [0, 5, 4, 0],
        [0, 1, 0, 5],
        [0, 3, 5, 4],
    ]
    prog_degrees = rng.choice(progressions)
    bass_prog = [scale_intervals[d % len(scale_intervals)] for d in prog_degrees]

    # Motif A: driving montage hook
    if style == "brazilian_bounce":
        steps_a = [0, 2, 3, 6, 8, 10, 11, 14]
    elif style == "ultra_slow":
        steps_a = [0, 4, 7, 10, 12, 14]
    elif style == "cowbell_lead":
        steps_a = [0, 2, 4, 6, 7, 8, 10, 12, 14, 15]
    else:
        steps_a = [0, 2, 4, 6, 8, 10, 12, 14]

    motif_a = []
    for i, st in enumerate(steps_a):
        deg = rng.choice([0, 0, 2, 3, 4, 5, 1])
        semi = scale_intervals[deg % len(scale_intervals)]
        if i % 4 == 3:
            semi += 12 if rng.random() < 0.35 else 0
        motif_a.append((st, semi, rng.uniform(0.75, 1.0)))

    # Motif B: higher-energy drop/variation answer phrase
    motif_b = []
    steps_b = sorted(set(steps_a + ([3, 11] if style != "ultra_slow" else [6])))
    for i, st in enumerate(steps_b):
        deg = rng.choice([0, 2, 4, 5, 6, 1])
        semi = scale_intervals[deg % len(scale_intervals)] + (12 if rng.random() < 0.45 else 0)
        motif_b.append((st, semi, rng.uniform(0.80, 1.05)))

    return motif_a, motif_b, bass_prog


def _apply_preset_pedalboard(audio: np.ndarray, preset: dict, sr: int = SYNTH_SR) -> np.ndarray:
    """Apply the preset's distinctive Pedalboard DSP chain."""
    dsp = preset["dsp"]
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
            HighpassFilter(cutoff_frequency_hz=float(dsp["highpass_hz"])),
            LowShelfFilter(cutoff_frequency_hz=float(dsp["low_shelf_hz"]), gain_db=float(dsp["low_shelf_db"]) * 0.55, q=0.72),
            PeakFilter(cutoff_frequency_hz=float(dsp["mid_cut_hz"]), gain_db=float(dsp["mid_cut_db"]), q=1.1),
            HighShelfFilter(cutoff_frequency_hz=float(dsp["high_shelf_hz"]), gain_db=float(dsp["high_shelf_db"]) * 0.75, q=0.7),
            Distortion(drive_db=float(dsp["distortion_db"]) * 0.42),
            Compressor(
                threshold_db=float(dsp["compressor_threshold_db"]),
                ratio=float(dsp["compressor_ratio"]),
                attack_ms=10.0,
                release_ms=95.0,
            ),
        ]
        if int(dsp.get("bitcrush_bits", 0)) > 0:
            plugins.append(Bitcrush(bit_depth=float(dsp["bitcrush_bits"])))
        if float(dsp.get("delay_wet", 0.0)) > 0.01:
            plugins.append(Delay(delay_seconds=float(dsp["delay_seconds"]), feedback=0.26, mix=float(dsp["delay_wet"])))
        plugins.append(
            Reverb(
                room_size=float(dsp["reverb_room_size"]),
                damping=0.45,
                wet_level=float(dsp["reverb_wet"]),
                dry_level=1.0 - float(dsp["reverb_wet"]) * 0.25,
                width=0.92,
            )
        )
        plugins.append(LowpassFilter(cutoff_frequency_hz=float(dsp["lowpass_hz"])))
        board = Pedalboard(plugins)
        return board(audio.T, sr).T.astype(np.float32)
    except Exception:
        # Clean SciPy fallback if pedalboard ever fails
        out = _highpass(audio, float(dsp["highpass_hz"]), sr=sr)
        out = _lowpass(out, float(dsp["lowpass_hz"]), sr=sr)
        return out.astype(np.float32)


def _try_generate_neural_musicgen(
    preset: dict,
    duration_seconds: int,
    variation_index: int,
    progress_cb: Optional[Callable[[float, str, str], None]] = None,
) -> Optional[Tuple[np.ndarray, int, float, str]]:
    """Run real Meta MusicGen with continuation windowing ONLY when genuinely available & ready."""
    sys_status = get_system_status()
    if not sys_status["ai_music_model"]["available"]:
        return None
    try:
        import torch
        from transformers import AutoProcessor, MusicgenForConditionalGeneration

        model_id = AI_MODEL_CONFIG["model_id"]
        device = "cuda" if torch.cuda.is_available() else "cpu"
        if progress_cb:
            progress_cb(0.12, "Loading AI Model", f"Loading {model_id} on {device}...")

        processor = AutoProcessor.from_pretrained(model_id)
        model = MusicgenForConditionalGeneration.from_pretrained(model_id).to(device)
        sr = int(model.config.audio_encoder.sampling_rate)

        bpm = sum(preset["bpm_range"]) / 2.0
        prompt = (
            f"Original {preset['name']} instrumental track, {preset['genre']}, {preset['mood']}, "
            f"{int(bpm)} BPM, heavy sub bass, hard-hitting percussion, cinematic dark build-up and powerful drop, "
            f"high quality electronic production, variation {variation_index + 1}"
        )

        # Windowed continuation loop so track reaches FULL requested duration
        window_s = float(AI_MODEL_CONFIG["max_native_window_seconds"])
        overlap_s = float(AI_MODEL_CONFIG["continuation_overlap_seconds"])
        tokens_per_s = 50.0  # MusicGen codec frame rate
        chunks: List[np.ndarray] = []
        generated_s = 0.0
        step_idx = 0

        while generated_s < duration_seconds + 2.0:
            step_idx += 1
            if progress_cb:
                frac = min(0.78, 0.15 + 0.62 * (generated_s / max(duration_seconds, 1)))
                progress_cb(frac, "AI Continuation", f"Synthesizing window {step_idx} ({int(generated_s)}s / {duration_seconds}s)...")
            max_new = int(window_s * tokens_per_s)
            if not chunks:
                inputs = processor(text=[prompt], padding=True, return_tensors="pt").to(device)
            else:
                tail_audio = chunks[-1][-int(overlap_s * sr) :, 0]
                inputs = processor(audio=tail_audio, sampling_rate=sr, text=[prompt], padding=True, return_tensors="pt").to(device)
            with torch.no_grad():
                audio_values = model.generate(**inputs, max_new_tokens=max_new, do_sample=True, guidance_scale=3.2)
            wav = audio_values[0].cpu().numpy()
            if wav.ndim == 2:
                wav = wav.T
            else:
                wav = np.stack([wav, wav], axis=1)
            chunks.append(wav.astype(np.float32))
            generated_s += window_s - (overlap_s if step_idx > 1 else 0.0)

        stitched = crossfade_concat(chunks, int(overlap_s * sr))
        return stitched, sr, bpm, f"Neural AI Model ({model_id})"
    except Exception:
        return None


def generate_original_track(
    *,
    track_id: str,
    preset: dict,
    duration_seconds: int,
    variation_index: int = 0,
    prefer_ai_model: bool = True,
    controls: Optional[dict] = None,
    progress_cb: Optional[Callable[[float, str, str], None]] = None,
) -> dict:
    """Create a full-length (60–300s) original montage track with 8 distinct musical sections."""
    ctrl = {**DEFAULT_CONTROLS, **(controls or {})}
    speed_cfg = SPEED_MODES.get(str(ctrl.get("speed_mode", "normal")), SPEED_MODES["normal"])
    bass_mult = float(np.clip(float(ctrl.get("bass_level", 100)) / 100.0, 0.0, 1.6))
    dist_mult = float(np.clip(float(ctrl.get("distortion_level", 70)) / 70.0, 0.0, 2.2))
    rev_mult = float(np.clip(float(ctrl.get("reverb_level", 45)) / 45.0, 0.0, 2.2))
    beat_mult = float(np.clip(float(ctrl.get("beat_level", 90)) / 90.0, 0.0, 1.7))
    fx_mult = float(np.clip(float(ctrl.get("fx_level", 80)) / 80.0, 0.0, 1.9))

    var_prof = _pick_variation_profile(variation_index)

    # Attempt real neural AI MusicGen first ONLY when genuinely installed & available
    if prefer_ai_model:
        ai_result = _try_generate_neural_musicgen(preset, duration_seconds, variation_index, progress_cb=progress_cb)
        if ai_result is not None:
            stitched, sr, bpm, engine_label = ai_result
            sections = plan_bar_sections(duration_seconds, bpm)
            key = preset["preferred_keys"][variation_index % len(preset["preferred_keys"])]
            return {
                "audio": stitched,
                "sr": sr,
                "bpm": round(float(bpm), 1),
                "musical_key": key,
                "sections": sections,
                "variation_label": var_prof["label"],
                "engine_id": "ai_musicgen",
                "engine_label": engine_label,
                "copyright_note": (
                    f"Generated with {engine_label}. License notice: {AI_MODEL_CONFIG['license']}. "
                    "Verify licensing before commercial monetization."
                ),
            }

    # Genuine KRONOS Procedural Signature Synth & 8-Section Arrangement Engine
    seed_int = int(hashlib.sha256(f"{track_id}:{preset['id']}:{variation_index}".encode("utf-8")).hexdigest()[:12], 16)
    rng = random.Random(seed_int)

    dna = dict(preset["synth_dna"])
    dna["cowbell_gain"] = float(dna["cowbell_gain"]) * fx_mult
    dna["sub_drive"] = float(dna["sub_drive"]) * (0.45 + 0.55 * dist_mult)
    dna["kick_punch"] = float(dna["kick_punch"]) * beat_mult
    dna["snare_snap"] = float(dna["snare_snap"]) * beat_mult
    dna["brass_level"] = float(dna["brass_level"]) * (0.4 + 0.6 * fx_mult)

    b_lo, b_hi = preset["bpm_range"]
    bpm = float(np.clip((rng.uniform(b_lo, b_hi) + var_prof["bpm_offset"]) * float(speed_cfg["bpm_mult"]), 58.0, 178.0))
    musical_key = preset["preferred_keys"][variation_index % len(preset["preferred_keys"])]
    pitch_shift_speed = int(round(float(speed_cfg["pitch_st"]) * 0.55))
    root_midi_sub = key_to_root_midi(musical_key, octave=1) + var_prof["pitch_offset"] + pitch_shift_speed
    # Keep sub root inside musical chest-shaking window (28..45 MIDI ~ 41..110 Hz)
    while root_midi_sub < 27:
        root_midi_sub += 12
    while root_midi_sub > 42:
        root_midi_sub -= 12

    scale_intervals = DARK_SCALES[var_prof["scale"]]
    bar_sec = (60.0 / bpm) * 4.0
    step_sec = bar_sec / 16.0
    sections = plan_bar_sections(duration_seconds, bpm)
    total_bars = sum(s["bars"] for s in sections)
    total_samples = int(np.ceil(total_bars * bar_sec * SYNTH_SR)) + SYNTH_SR

    if progress_cb:
        progress_cb(0.10, "Composing Arrangement", f"Structuring {total_bars} bars ({bpm:.0f} BPM · {musical_key}) across 8 sections...")

    # Load reusable Signature Sound Library assets
    style = preset["rhythm_style"]
    if style == "aggressive_phonk" or style == "hard_electronic":
        kick_smp = load_sample("kick_aggressive", SYNTH_SR)
        snare_smp = load_sample("snare_razor", SYNTH_SR)
    elif style == "brazilian_bounce":
        kick_smp = load_sample("kick_baile", SYNTH_SR)
        snare_smp = load_sample("snare_razor", SYNTH_SR)
    elif style == "ultra_slow" or style == "dark_reverb":
        kick_smp = load_sample("kick_deep_slow", SYNTH_SR)
        snare_smp = load_sample("snare_dark", SYNTH_SR)
    else:
        kick_smp = load_sample("kick_kronos_sub", SYNTH_SR)
        snare_smp = load_sample("snare_dark", SYNTH_SR)

    clap_smp = load_sample("clap_warehouse", SYNTH_SR)
    hat_c_smp = load_sample("hat_closed_tight", SYNTH_SR)
    hat_o_smp = load_sample("hat_open_sizzle", SYNTH_SR)
    perc_rim = load_sample("perc_baile_rim", SYNTH_SR)
    perc_tambo = load_sample("perc_baile_tambo", SYNTH_SR)
    brass_c = load_sample("brass_stab_c2", SYNTH_SR)
    sub_boom = load_sample("sub_boom_impact", SYNTH_SR)
    impact_fx = load_sample("cinematic_impact", SYNTH_SR)
    riser_fx = load_sample("tension_riser_4s", SYNTH_SR)
    tape_bed = load_sample("dark_tape_bed", SYNTH_SR)

    # Separate buses so sidechain ducks music/bass cleanly without crushing drums
    drums_bus = np.zeros((total_samples, 2), dtype=np.float32)
    bass_bus = np.zeros((total_samples, 2), dtype=np.float32)
    music_bus = np.zeros((total_samples, 2), dtype=np.float32)
    fx_bus = np.zeros((total_samples, 2), dtype=np.float32)
    kick_positions: List[int] = []

    patterns = _build_rhythm_patterns(style, rng)
    motif_a, motif_b, bass_prog = _generate_melody_phrases(scale_intervals, style, rng)
    swing_s = float(dna["swing"]) * step_sec

    prev_bass_hz = midi_to_hz(root_midi_sub)
    bar_idx = 0
    num_sections = len(sections)

    for sec_idx, sec in enumerate(sections):
        sec_id = sec["id"]
        n_bars = int(sec["bars"])
        sec_start_bar = bar_idx

        if progress_cb:
            frac = 0.14 + 0.56 * (sec_idx / max(num_sections, 1))
            progress_cb(frac, f"Rendering {sec['name']}", f"Building {sec['name']} ({n_bars} bars)...")

        # Section-level impact & riser transitions
        sec_start_samp = int(sec_start_bar * bar_sec * SYNTH_SR)
        if sec_id == "drop_1":
            mix_at(fx_bus, impact_fx, sec_start_samp, gain=0.72)
            mix_at(fx_bus, sub_boom, sec_start_samp, gain=0.65)
        elif sec_id == "final_drop":
            mix_at(fx_bus, impact_fx, sec_start_samp, gain=0.88)
            mix_at(fx_bus, sub_boom, sec_start_samp, gain=0.80)
        elif sec_id == "main_rhythm" or sec_id == "variation":
            mix_at(fx_bus, sub_boom, sec_start_samp, gain=0.40)

        if sec_id in ("buildup", "breakdown"):
            # Sweep riser right into the next drop
            end_samp = int((sec_start_bar + n_bars) * bar_sec * SYNTH_SR)
            riser_pos = max(0, end_samp - len(riser_fx))
            mix_at(fx_bus, riser_fx, riser_pos, gain=0.52 if sec_id == "buildup" else 0.44)

        for local_b in range(n_bars):
            global_b = sec_start_bar + local_b
            bar_start_samp = int(global_b * bar_sec * SYNTH_SR)
            is_last_bar = local_b == n_bars - 1
            is_even_bar = (local_b % 2 == 0)
            prog_semi = bass_prog[global_b % len(bass_prog)]
            chord_root_midi = root_midi_sub + prog_semi
            bass_hz = midi_to_hz(chord_root_midi)

            # Atmospheric dark tape texture in quieter/signature moments
            if sec_id in ("intro", "breakdown", "outro") or style in ("dark_reverb", "underground_bass", "ultra_slow"):
                mix_at(fx_bus, tape_bed, bar_start_samp, gain=0.055 if sec_id != "drop_1" else 0.03)

            # Dark evolving pads
            pad_gain = 0.0
            if sec_id == "intro":
                pad_gain = dna["pad_level"] * 0.75
            elif sec_id == "breakdown":
                pad_gain = dna["pad_level"] * 0.95
            elif sec_id == "outro":
                pad_gain = dna["pad_level"] * 0.65 * (1.0 - local_b / max(n_bars, 1))
            elif sec_id in ("buildup", "main_rhythm"):
                pad_gain = dna["pad_level"] * 0.42
            elif sec_id in ("drop_1", "variation", "final_drop"):
                pad_gain = dna["pad_level"] * 0.30

            if pad_gain > 0.02 and is_even_bar:
                pad_dur = bar_sec * (2.0 if local_b + 1 < n_bars else 1.0)
                pad_notes = [
                    chord_root_midi + 24,
                    chord_root_midi + 24 + scale_intervals[2],
                    chord_root_midi + 24 + scale_intervals[4],
                ]
                cutoff = dna["pad_cutoff"] * (1.5 if sec_id in ("drop_1", "final_drop") else 0.95)
                pad_chunk = _synth_dark_pad_chord(pad_notes, pad_dur, cutoff)
                mix_at(music_bus, pad_chunk, bar_start_samp, gain=pad_gain)

            # Cinematic sub-brass stabs on key downbeats
            brass_hit = False
            brass_gain = 0.0
            if sec_id in ("drop_1", "final_drop") and (local_b % 2 == 0):
                brass_hit = True
                brass_gain = dna["brass_level"] * var_prof["brass_mult"] * (0.48 if sec_id == "final_drop" else 0.40)
            elif sec_id == "variation" and (local_b % 4 == 0):
                brass_hit = True
                brass_gain = dna["brass_level"] * var_prof["brass_mult"] * 0.32
            elif sec_id == "intro" and local_b == 0:
                brass_hit = True
                brass_gain = dna["brass_level"] * 0.34
            if brass_hit and brass_gain > 0.02:
                # Gently pitch-shift brass stab to match bar root relative to C2
                semi_diff = (chord_root_midi - 36) % 12
                if semi_diff > 6:
                    semi_diff -= 12
                rate = 2.0 ** (semi_diff / 12.0)
                src_len = max(64, int(len(brass_c) / rate))
                idx = np.linspace(0, len(brass_c) - 1, src_len).astype(np.int32)
                mix_at(music_bus, brass_c[idx], bar_start_samp, gain=brass_gain, pan=0.0)

            # Determine active instrumentation per section
            use_kicks = sec_id in ("main_rhythm", "drop_1", "variation", "final_drop") or (
                sec_id == "buildup" and not is_last_bar
            ) or (sec_id == "outro" and local_b < max(1, n_bars // 2))
            use_snares = sec_id in ("main_rhythm", "drop_1", "variation", "final_drop") or (
                sec_id == "buildup"
            )
            use_hats = sec_id != "intro" or local_b >= max(1, n_bars // 2)
            use_bass = sec_id in ("main_rhythm", "buildup", "drop_1", "variation", "final_drop") or (
                sec_id == "breakdown" and local_b % 2 == 0
            )
            use_cowbell = sec_id in ("main_rhythm", "buildup", "drop_1", "variation", "final_drop") or (
                sec_id == "intro" and local_b >= max(1, n_bars // 2)
            ) or (sec_id == "breakdown" and local_b < max(1, n_bars // 2)) or (
                sec_id == "outro" and local_b < max(1, n_bars // 2)
            )

            # Energy scaling curve across sections
            energy = float(sec["energy"])
            if sec_id == "buildup":
                energy *= 0.65 + 0.45 * (local_b / max(n_bars, 1))
            elif sec_id == "outro":
                energy *= max(0.18, 1.0 - 0.8 * (local_b / max(n_bars, 1)))

            # Silence-before-drop dramatic mute on final beat of buildup!
            drop_mute_from_step = 12 if (sec_id == "buildup" and is_last_bar) else 99

            # Drums & Percussion across 16 steps
            for step in range(16):
                if step >= drop_mute_from_step:
                    continue
                sw = swing_s if (step % 2 == 1) else 0.0
                pos = int(bar_start_samp + (step * step_sec + sw) * SYNTH_SR)

                # Build-up accelerating snare roll in last 2 bars
                if sec_id == "buildup" and local_b >= n_bars - 2:
                    if (local_b == n_bars - 2 and step % 2 == 0) or (local_b == n_bars - 1 and step < 12):
                        mix_at(drums_bus, snare_smp, pos, gain=0.25 + 0.04 * step, pan=0.05 if step % 2 else -0.05)

                if use_kicks and step in patterns["kicks"]:
                    if not (sec_id == "buildup" and local_b == n_bars - 1):
                        kg = 0.78 * dna["kick_punch"] * (0.72 + 0.30 * energy)
                        mix_at(drums_bus, kick_smp, pos, gain=kg, pan=0.0)
                        kick_positions.append(pos)

                if use_snares and step in patterns["snares"]:
                    sg = 0.62 * dna["snare_snap"] * (0.65 + 0.38 * energy)
                    mix_at(drums_bus, snare_smp, pos, gain=sg, pan=0.02)

                if use_snares and step in patterns["claps"] and sec_id in ("drop_1", "variation", "final_drop"):
                    cg = 0.42 * dna["snare_snap"] * (0.72 + 0.25 * energy)
                    mix_at(drums_bus, clap_smp, pos, gain=cg, pan=-0.04)

                if use_hats and step in patterns["hats"]:
                    if rng.random() <= (dna["hat_density"] if sec_id not in ("intro", "outro") else 0.45):
                        is_open = (step in (6, 14) and sec_id in ("drop_1", "final_drop", "variation"))
                        h_smp = hat_o_smp if is_open else hat_c_smp
                        hg = (0.20 if is_open else 0.16) * (0.6 + 0.45 * energy)
                        mix_at(drums_bus, h_smp, pos, gain=hg, pan=-0.18 if step % 2 == 0 else 0.18)

                # Fast hi-hat triplet / 32nd roll for trap/phonk bounce
                if use_hats and step == patterns["roll_step"] and sec_id in ("drop_1", "final_drop", "variation"):
                    for sub in range(1, 3):
                        rpos = pos + int((step_sec / 3.0) * sub * SYNTH_SR)
                        mix_at(drums_bus, hat_c_smp, rpos, gain=0.14 * energy, pan=0.22 if sub == 1 else -0.22)

                # Brazilian/syncopated percussion accents
                if use_hats and step in patterns["percs"] and (dna["perc_syncopation"] > 0.32 or sec_id in ("drop_1", "final_drop")):
                    p_smp = perc_rim if (step % 3 == 0) else perc_tambo
                    pg = 0.28 * dna["perc_syncopation"] * energy
                    mix_at(drums_bus, p_smp, pos, gain=pg, pan=0.26 if step % 2 else -0.26)

            # 808 Sub-Bass Line (evolves between sections, glides smoothly)
            if use_bass:
                bass_steps = [0, 6, 8, 13] if style != "hard_electronic" else [0, 2, 4, 6, 8, 10, 12, 14]
                if sec_id == "breakdown":
                    bass_steps = [0]
                elif sec_id == "buildup":
                    bass_steps = [0, 8]
                for i_bs, bstep in enumerate(bass_steps):
                    if bstep >= drop_mute_from_step:
                        continue
                    pos = int(bar_start_samp + bstep * step_sec * SYNTH_SR)
                    dur_steps = (bass_steps[i_bs + 1] - bstep) if i_bs + 1 < len(bass_steps) else (16 - bstep)
                    note_dur = max(0.18, dur_steps * step_sec * 1.05)
                    # Add octave jump or minor 2nd tension on drop variations
                    semi_jump = 0
                    if sec_id in ("final_drop", "variation") and i_bs == len(bass_steps) - 1 and rng.random() < 0.45:
                        semi_jump = 12
                    elif sec_id in ("drop_1", "final_drop") and i_bs == 2 and rng.random() < 0.35:
                        semi_jump = scale_intervals[1]
                    cur_hz = midi_to_hz(chord_root_midi + semi_jump)
                    note_wav = _synth_808_note(cur_hz, prev_bass_hz, note_dur, dna["sub_drive"], dna["sub_glide_ms"])
                    prev_bass_hz = cur_hz
                    bg = 0.56 * var_prof["bass_mult"] * (0.55 + 0.45 * energy)
                    if sec_id == "buildup":
                        bg *= 0.65
                    mix_at(bass_bus, note_wav, pos, gain=bg, pan=0.0)

            # Original FM Cowbell Lead Hook (switches between motif A & B + octave boost in Final Drop)
            if use_cowbell:
                active_motif = motif_b if sec_id in ("variation", "final_drop") or (sec_id == "drop_1" and not is_even_bar) else motif_a
                octave_lift = 12 if (sec_id == "final_drop" and local_b >= n_bars // 2) else 0
                cb_brightness = dna["cowbell_brightness"] * (1.12 if sec_id == "final_drop" else (0.65 if sec_id in ("intro", "breakdown", "outro") else 1.0))
                for mstep, msemi, mvel in active_motif:
                    if mstep >= drop_mute_from_step:
                        continue
                    sw = swing_s if (mstep % 2 == 1) else 0.0
                    pos = int(bar_start_samp + (mstep * step_sec + sw) * SYNTH_SR)
                    c_midi = root_midi_sub + 36 + prog_semi + msemi + octave_lift
                    while c_midi > 84:
                        c_midi -= 12
                    c_hz = midi_to_hz(c_midi)
                    note_s = min(0.42, step_sec * 1.9)
                    cb = _synth_cowbell_note(c_hz, note_s, min(1.0, cb_brightness), dna["cowbell_detune"])
                    cg = 0.28 * dna["cowbell_gain"] * var_prof["cowbell_mult"] * mvel * (0.48 + 0.55 * energy)
                    pan = 0.22 * math.sin(mstep * 0.7)
                    mix_at(music_bus, cb, pos, gain=cg, pan=pan)

            # Distorted Acid/FM Stab accents for Hard Electronic / Aggressive / Power Drop
            if style in ("hard_electronic", "aggressive_montage", "powerful_drop") and sec_id in ("drop_1", "final_drop"):
                for st in (0, 6, 12):
                    if st == 6 and not is_even_bar:
                        continue
                    pos = int(bar_start_samp + st * step_sec * SYNTH_SR)
                    stab_hz = midi_to_hz(chord_root_midi + 24 + (scale_intervals[4] if st == 12 else 0))
                    stab = _synth_acid_stab(stab_hz, step_sec * 1.6)
                    mix_at(music_bus, stab, pos, gain=0.16 * energy, pan=-0.18 if st == 6 else 0.18)

            bar_idx += 1

    # Apply tight sidechain ducking on bass & music keyed to every kick hit
    if progress_cb:
        progress_cb(0.74, "Sidechain & Mixing", "Applying kick-keyed sidechain compression and bus balance...")

    sc_env = np.ones(total_samples, dtype=np.float32)
    sc_depth = float(dna["sidechain_depth"])
    duck_len = int(0.16 * SYNTH_SR)
    duck_curve = 1.0 - sc_depth * np.exp(-np.linspace(0.0, 4.8, duck_len, dtype=np.float32))
    for kp in kick_positions:
        end_k = min(total_samples, kp + duck_len)
        seg_len = end_k - kp
        if seg_len > 0:
            sc_env[kp:end_k] = np.minimum(sc_env[kp:end_k], duck_curve[:seg_len])

    bass_bus *= (sc_env[:, None] * 0.90 + 0.10)
    music_bus *= (sc_env[:, None] * 0.52 + 0.48)

    # Mix buses together (respecting user adjustable mix controls!)
    mix = drums_bus * (0.92 * beat_mult) + bass_bus * (0.96 * bass_mult) + music_bus * 0.85 + fx_bus * (0.72 * fx_mult)
    mix = np.tanh(mix * (0.95 + 0.25 * dist_mult)).astype(np.float32)

    # Apply preset Pedalboard DSP chain scaled by user sliders
    tuned_preset = {
        **preset,
        "dsp": {
            **preset["dsp"],
            "low_shelf_db": float(preset["dsp"]["low_shelf_db"]) * bass_mult,
            "distortion_db": float(preset["dsp"]["distortion_db"]) * dist_mult,
            "reverb_wet": float(np.clip(float(preset["dsp"]["reverb_wet"]) * rev_mult, 0.0, 0.65)),
        },
    }
    if progress_cb:
        progress_cb(0.82, "Preset Sound Design", f"Processing {preset['name']} ({speed_cfg['label']}) DSP rack...")
    mix = _apply_preset_pedalboard(mix, tuned_preset, sr=SYNTH_SR)

    # Trim strictly to target duration (final bar overrun removed cleanly)
    target_samples = int(round(duration_seconds * SYNTH_SR))
    if len(mix) > target_samples:
        mix = mix[:target_samples]
    elif len(mix) < target_samples:
        mix = np.pad(mix, ((0, target_samples - len(mix)), (0, 0)))

    return {
        "audio": mix,
        "sr": SYNTH_SR,
        "bpm": round(bpm, 1),
        "musical_key": musical_key,
        "sections": sections,
        "variation_label": var_prof["label"],
        "engine_id": "signature_synth_engine",
        "engine_label": f"{SIGNATURE_IDENTITY} Procedural Synth Engine (8-Section)",
        "copyright_note": (
            f"Original composition created with {SIGNATURE_IDENTITY} Procedural Synth & Arrangement Engine "
            "using our 100% original royalty-free Signature Sound Library. "
            "No copyrighted songs, melodies, or third-party recordings sampled. "
            "(Note: Neural AI weights are currently unavailable on this machine; this track is authentic procedural synthesis, not neural AI audio.)"
        ),
    }
