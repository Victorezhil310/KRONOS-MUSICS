"""Musical scales, 8-section arrangement planner, and audio stitching helpers."""
from __future__ import annotations

from typing import Dict, List

import numpy as np

from backend.config import SECTION_BLUEPRINT

NOTE_TO_MIDI = {
    "C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3,
    "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8,
    "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11,
}

# Phonk & dark montage harmonic palettes (semitone offsets from root)
DARK_SCALES: Dict[str, List[int]] = {
    "phrygian": [0, 1, 3, 5, 7, 8, 10],
    "harmonic_minor": [0, 2, 3, 5, 7, 8, 11],
    "natural_minor": [0, 2, 3, 5, 7, 8, 10],
    "phrygian_dom": [0, 1, 4, 5, 7, 8, 10],
}


def key_to_root_hz(musical_key: str, octave: int = 1) -> float:
    """Return root frequency in Hz for a key like 'Cm', 'F#m', or 'Dm'."""
    name = musical_key.replace("m", "").strip()
    semi = NOTE_TO_MIDI.get(name, 0)
    midi = (octave + 1) * 12 + semi
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def key_to_root_midi(musical_key: str, octave: int = 1) -> int:
    name = musical_key.replace("m", "").strip()
    semi = NOTE_TO_MIDI.get(name, 0)
    return (octave + 1) * 12 + semi


def plan_sections(duration_seconds: int) -> List[dict]:
    """Plan the mandatory 8-section full-length arrangement summing EXACTLY to `duration_seconds`."""
    sections: List[dict] = []
    elapsed = 0.0
    total = float(duration_seconds)
    for idx, bp in enumerate(SECTION_BLUEPRINT):
        if idx == len(SECTION_BLUEPRINT) - 1:
            sec_dur = max(1.0, total - elapsed)
        else:
            sec_dur = round(total * bp["ratio"], 3)
        start = round(elapsed, 3)
        end = round(elapsed + sec_dur, 3)
        sections.append({
            "id": bp["id"],
            "name": bp["name"],
            "start_seconds": start,
            "end_seconds": end,
            "duration_seconds": round(end - start, 3),
            "energy": bp["energy"],
        })
        elapsed += sec_dur
    return sections


def plan_bar_sections(duration_seconds: int, bpm: float) -> List[dict]:
    """Plan 8 musical sections aligned to 4/4 bars while covering the full requested duration."""
    bar_sec = (60.0 / max(bpm, 40.0)) * 4.0
    total_bars = max(16, int(np.ceil(duration_seconds / bar_sec)))
    bar_counts: List[int] = []
    allocated = 0
    for idx, bp in enumerate(SECTION_BLUEPRINT):
        if idx == len(SECTION_BLUEPRINT) - 1:
            bars = max(2, total_bars - allocated)
        else:
            bars = max(2, int(round(total_bars * bp["ratio"])))
        bar_counts.append(bars)
        allocated += bars

    sections: List[dict] = []
    elapsed = 0.0
    for bp, bars in zip(SECTION_BLUEPRINT, bar_counts):
        dur = bars * bar_sec
        start = elapsed
        end = min(float(duration_seconds), elapsed + dur)
        sections.append({
            "id": bp["id"],
            "name": bp["name"],
            "bars": bars,
            "start_seconds": round(start, 2),
            "end_seconds": round(end, 2),
            "duration_seconds": round(max(0.0, end - start), 2),
            "energy": bp["energy"],
        })
        elapsed += dur
    return sections


def crossfade_concat(chunks: List[np.ndarray], fade_samples: int) -> np.ndarray:
    """Seamlessly stitch stereo (N, 2) audio arrays using equal-power crossfades."""
    if not chunks:
        return np.zeros((0, 2), dtype=np.float32)
    out = chunks[0].astype(np.float32, copy=True)
    for nxt in chunks[1:]:
        nxt = nxt.astype(np.float32, copy=False)
        ov = min(fade_samples, len(out) // 3, len(nxt) // 3)
        if ov <= 1:
            out = np.concatenate([out, nxt], axis=0)
            continue
        angle = np.linspace(0.0, np.pi * 0.5, ov, dtype=np.float32)
        fade_out = np.cos(angle)[:, None]
        fade_in = np.sin(angle)[:, None]
        blended = out[-ov:] * fade_out + nxt[:ov] * fade_in
        out = np.concatenate([out[:-ov], blended, nxt[ov:]], axis=0)
    return out


def mix_at(buffer: np.ndarray, sample: np.ndarray, pos: int, gain: float = 1.0, pan: float = 0.0) -> None:
    """Add mono or stereo `sample` into stereo (N, 2) `buffer` at sample index `pos`."""
    n_buf = buffer.shape[0]
    if pos >= n_buf or pos + len(sample) <= 0:
        return
    start_b = max(0, pos)
    start_s = start_b - pos
    length = min(len(sample) - start_s, n_buf - start_b)
    if length <= 0:
        return
    seg = sample[start_s : start_s + length]
    if seg.ndim == 2:
        buffer[start_b : start_b + length] += seg * gain
    else:
        angle = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi * 0.25)
        gl = float(np.cos(angle)) * gain
        gr = float(np.sin(angle)) * gain
        buffer[start_b : start_b + length, 0] += seg * gl
        buffer[start_b : start_b + length, 1] += seg * gr
