# KRONOS SOUND — Signature Montage Music & Caption Studio

A production-oriented local web studio for generating full-length (1–5 minute) montage music compositions, remixing uploaded audio, and automatically generating unique English social-media caption packs.

## Features

1. **Signature Music Identity & Sound Library**
   - Reusable in-house synthesized 24-bit / 48 kHz WAV sample library (`sound_library/`) with 20 original one-shots, metallic FM cowbells, dark cinematic sub-brass, kicks, snares, claps, hats, baile percussion, tension risers, sub booms, impacts, and analog tape air bed.
   - 100% original compositions — no copyrighted melodies, recordings, or third-party samples.

2. **Two Music Creation Modes**
   - **Mode A — Upload & Remix:** Upload any supported audio (`WAV`, `MP3`, `FLAC`, `OGG`, `M4A`, `AAC`, `OPUS`, `WebM`, `WMA`). Decodes with FFmpeg, inspects honest source quality, analyzes BPM/key with Librosa, separates stems (Demucs if installed, otherwise clearly reported Librosa HPSS fallback), builds an 8-section full-length montage arrangement layered with Signature Sound Library impacts/risers/punches, and applies the selected preset's Pedalboard DSP chain.
   - **Mode B — Create Original Music:** Zero upload or prompt required. Auto-picks creative direction and generates multiple unique variations with 8-section arrangement.

3. **Strict Duration Control (60s – 300s)**
   - Allowed durations: `1:00`, `1:30`, `2:00`, `2:30`, `3:00`, `3:30`, `4:00`, `4:30`, `5:00`.
   - Every track follows an 8-section structure: **Intro → Main Rhythm → Build-Up → Powerful Drop → Variation → Breakdown → Final Drop → Outro**.
   - Post-export duration validation strictly blocks download if the rendered file misses the requested duration.

4. **Automatic English Caption Generator**
   - Every generated track receives a complete, non-repetitive English pack:
     A. Unique music title · B. Attractive caption · C. Short social description · D. YouTube title · E. Instagram Reel caption · F. YouTube Shorts caption · G. Hashtags · H. Genre tags · I. Mood tags · J. Credit & licensing info.
   - Includes **COPY ALL** and individual copy buttons with accessible status feedback.

5. **Music Quality Engine**
   - Quality tiers: **Standard** (`44.1 kHz · 16-bit WAV · 256k MP3`), **High** (`44.1 kHz · 24-bit WAV · 320k MP3`), **Studio** (`48 kHz · 24-bit WAV · 320k MP3`).
   - Includes `soxr` HQ resampling, DC/sub-sonic filtering, mono bass management (`< 110 Hz`), stereo integrity check, EBU R128 loudness normalization (`pyloudnorm`), oversampled true-peak limiting, clipping detection, fade transitions, and honest source-quality warnings.

6. **12 Distinct Montage Sound Design Presets**
   - Original Signature Sound, Dark Montage, Aggressive Montage, Heavy Bass Montage, Brazilian Phonk, Cowbell Phonk, Ultra Slow Montage, Dark Reverb, Cinematic Phonk, Hard Electronic, Powerful Drop, Underground Bass.

## Honest Engine & Model Status

This application **never** pretends procedural DSP synthesis is neural AI music generation.
- Check live status anytime via the top-bar status pill or `GET /api/system/status`.
- On CPU-only environments or when compatible `transformers` + cached `facebook/musicgen-small` weights are unavailable, **Mode B** transparently reports the AI model as `UNAVAILABLE` and runs the genuine **KRONOS Procedural Signature Synth & 8-Section Arrangement Engine**.
- Note on licensing: Meta MusicGen pretrained weights are licensed **CC-BY-NC 4.0 (Non-Commercial)**. Check licensing before commercial use.

## Quick Start

```powershell
# Install dependencies (already installed on this workstation)
pip install -r requirements.txt

# Launch server
python run.py
# Or double-click start.bat
```

Open **http://127.0.0.1:8000** in your browser.
