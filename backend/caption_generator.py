"""Automatic English Caption Generator.

Produces unique, natural, listener-friendly English titles, captions, platform
descriptions, hashtags, genre tags, mood tags, and licensing credits driven by
the actual track's preset, genre, mood, BPM, key, duration, variation, and mode.
"""
from __future__ import annotations

import hashlib
import random
from typing import Dict, List


_TITLE_PREFIXES: Dict[str, List[str]] = {
    "dark_montage": ["NIGHTFALL", "OBSIDIAN", "PHANTOM", "ECLIPSE", "MIDNIGHT", "SHADOW", "ASHEN", "ABYSS", "VEIL"],
    "aggressive_montage": ["VENOM", "OVERRUN", "BRUTAL", "WARPATH", "SAVAGE", "BERSERK", "IRONCLAD", "RIOT", "APEX"],
    "heavy_bass_montage": ["TREMOR", "SUBZERO", "COLOSSUS", "MONOLITH", "EARTHSHAKE", "TITAN", "GRAVITY", "DEPTH"],
    "brazilian_phonk": ["FOGO", "RITMO", "BAILE", "NOITE", "CORRENTE", "PULSO", "ZONA", "TEMPESTADE", "TROVÃO"],
    "cowbell_phonk": ["CHROME", "TURBO", "NEON", "VELOCITY", "DRIFTLINE", "IGNITION", "NITRO", "STEEL", "CHROMEWAVE"],
    "ultra_slow_montage": ["SLOMO", "DRIFTING", "VOIDWALK", "GRAVITAS", "BLACKOUT", "HEAVY AIR", "STILLWATER", "MONARCH"],
    "dark_reverb": ["CATHEDRAL", "SPECTER", "NOCTURNE", "ECHO CHAMBER", "HOLLOW SKY", "MOONDRIFT", "SANCTUM", "GHOSTLINE"],
    "cinematic_phonk": ["DOMINION", "ASCENSION", "VALKYRIE", "CITADEL", "HORIZON", "CROWN", "VANGUARD", "EMPIRE"],
    "hard_electronic": ["OVERDRIVE", "REACTOR", "VOLTAGE", "KINETIC", "PISTON", "CIRCUIT", "TURBINE", "GRIDLOCK"],
    "powerful_drop": ["IMPACT", "DETONATE", "CLIMAX", "SHOCKWAVE", "SUMMIT", "BREAKOUT", "SUPERCELL", "UNLEASHED"],
    "underground_bass": ["BASEMENT", "CONCRETE", "SUBTERRAIN", "STATIC", "TUNNEL", "WAREHOUSE", "RAWLINE", "SMOKESTACK"],
    "original_signature": ["KRONOS", "SOVEREIGN", "AETHER", "CHRONICLE", "OBELISK", "BLACK GOLD", "PARAGON", "AXIS"],
}

_TITLE_CORES: Dict[str, List[str]] = {
    "dark_montage": ["PROTOCOL", "PULSE", "REIGN", "HOUR", "DRIFT", "SIGNAL", "REQUIEM", "EDGE"],
    "aggressive_montage": ["STRIKE", "FURY", "CHARGE", "OUTBREAK", "BREACH", "FORCE", "SURGE", "CLASH"],
    "heavy_bass_montage": ["PRESSURE", "ENGINE", "QUAKE", "WEIGHT", "CORE", "FLOOR", "IMPACT", "RUMBLE"],
    "brazilian_phonk": ["BRUTO", "SOMBRA", "MOVIMENTO", "BATIDA", "FORÇA", "RAVE", "IMPACTO", "FAIXA"],
    "cowbell_phonk": ["BELL", "RUNNER", "CHASE", "OVERLOAD", "SHIFT", "SPUR", "STRIDE", "FEVER"],
    "ultra_slow_montage": ["HORIZON", "THUNDER", "FALL", "DESCENT", "TIDE", "MASS", "SHADOW", "EON"],
    "dark_reverb": ["CAVERNS", "TALES", "REVERIE", "SILENCE", "FOG", "MIRAGE", "DRIFT", "VEIL"],
    "cinematic_phonk": ["PROTOCOL", "LEGION", "OVERTURE", "MARCH", "TRIUMPH", "SAGA", "ORDER", "RISE"],
    "hard_electronic": ["MACHINE", "SYNTAX", "VECTOR", "CORE", "LOCK", "DRIVE", "SECTOR", "FLUX"],
    "powerful_drop": ["SYNDROME", "WAVE", "ZERO", "MODE", "STATE", "IGNITE", "THRUST", "LIMIT"],
    "underground_bass": ["FREQ", "TAPE", "CULT", "SESSION", "PRESS", "LOOP", "SUB", "GRIME"],
    "original_signature": ["SIGNATURE", "EDITION", "APEX", "LEGACY", "CODE", "ANTHEM", "STANDARD", "MARK"],
}

_HOOK_OPENERS = [
    "Built for the moments where silence breaks and momentum takes over.",
    "Turn the volume past comfort — this one was engineered to hit deep.",
    "Dark atmosphere, relentless low-end, and a drop carved for pure adrenaline.",
    "When the lights drop and the edit snaps into gear, press play on this.",
    "No filler, no shortcuts — a full-length montage anthem from intro to outro.",
    "Designed for late-night drives, ruthless gym sets, and frame-perfect edits.",
    "Feel the tension climb, hold your breath, then let the final drop take the room.",
    "Sharp percussion, heavy sub weight, and unmistakable underground energy.",
    "Precision sound design meets raw kinetic drive across every single bar.",
    "Lock in your focus — every transition is wired for high-impact storytelling.",
]

_MOOD_IMAGERY = {
    "dark_montage": "midnight highway lights and cold neon reflections",
    "aggressive_montage": "unfiltered adrenaline, steel percussion, and relentless speed",
    "heavy_bass_montage": "speaker-shaking sub pressure and seismic low-end weight",
    "brazilian_phonk": "explosive syncopated bounce and raw street-rave energy",
    "cowbell_phonk": "razor-sharp metallic hooks and hypnotic night-drift tempo",
    "ultra_slow_montage": "heavy half-time gravity where every beat lands like thunder",
    "dark_reverb": "cathedral-scale echo tails and haunting atmospheric depth",
    "cinematic_phonk": "widescreen trailer brass crashing into thunderous phonk drops",
    "hard_electronic": "industrial warehouse voltage and mechanical four-on-the-floor power",
    "powerful_drop": "razor-sharp breakdowns exploding into monumental peak drops",
    "underground_bass": "analog tape grit, deep tunnel acoustics, and raw warehouse bounce",
    "original_signature": "our flagship Kronos Signature blend of cinema, sub-bass, and sharp rhythm",
}

_VARIATION_FLAVORS = [
    "Prime Cut",
    "Overdrive Edit",
    "Deep Pressure Mix",
    "Night Ops Cut",
    "Extended Impact",
    "Shadow Reserve",
]

_HASHTAG_POOLS: Dict[str, List[str]] = {
    "dark_montage": ["#DarkMontage", "#DarkElectronic", "#MontageMusic", "#NightDriveMusic", "#ShadowBeats"],
    "aggressive_montage": ["#AggressivePhonk", "#PhonkEdit", "#HardMontage", "#GymPhonk", "#HighEnergyMusic"],
    "heavy_bass_montage": ["#HeavyBass", "#BassBoosted", "#SubBass", "#BassMusic", "#CarAudio"],
    "brazilian_phonk": ["#BrazilianPhonk", "#PhonkBrasileiro", "#BailePhonk", "#PhonkBounce", "#GlobalPhonk"],
    "cowbell_phonk": ["#CowbellPhonk", "#DriftPhonk", "#PhonkMusic", "#CowbellBeats", "#DriftEdit"],
    "ultra_slow_montage": ["#SlowedMontage", "#SlowedAndReverb", "#UltraSlow", "#HeavyTempo", "#LateNightVibes"],
    "dark_reverb": ["#DarkReverb", "#AtmosphericBass", "#DarkAmbient", "#DeepEcho", "#NocturnalBeats"],
    "cinematic_phonk": ["#CinematicPhonk", "#EpicPhonk", "#TrailerBeats", "#HybridMusic", "#EpicMontage"],
    "hard_electronic": ["#HardElectronic", "#IndustrialBass", "#DarkTechno", "#ElectronicMusic", "#HardBeats"],
    "powerful_drop": ["#PowerfulDrop", "#EpicDrop", "#MontageEdit", "#PeakEnergy", "#DropMusic"],
    "underground_bass": ["#UndergroundBass", "#UndergroundMusic", "#RawBass", "#WarehouseBeats", "#AnalogGrime"],
    "original_signature": ["#KronosSound", "#SignatureMontage", "#OriginalMusic", "#NextGenPhonk", "#MontageAnthem"],
}

_COMMON_HASHTAGS = [
    "#NewMusic", "#EditAudio", "#ReelsAudio", "#ShortsMusic", "#GamingMontage",
    "#WorkoutMusic", "#CarEdit", "#SoundDesign", "#ElectronicBeats", "#FullLengthTrack",
    "#MusicProducer", "#OriginalBeat", "#AudioStudio", "#MotivationEdit",
]

_GENRE_TAGS_MAP: Dict[str, List[str]] = {
    "dark_montage": ["Dark Montage", "Dark Electronic", "Phonk", "Bass Music"],
    "aggressive_montage": ["Aggressive Phonk", "Hard Phonk", "Montage Music", "Hard Electronic"],
    "heavy_bass_montage": ["Heavy Bass", "Bass Music", "Electronic", "Montage"],
    "brazilian_phonk": ["Brazilian Phonk", "Baile-Inspired", "Montage Beat", "Bass"],
    "cowbell_phonk": ["Cowbell Phonk", "Drift Phonk", "Electronic", "Montage"],
    "ultra_slow_montage": ["Ultra Slow", "Slowed Montage", "Dark Bass", "Atmospheric"],
    "dark_reverb": ["Dark Reverb", "Atmospheric Electronic", "Dark Phonk", "Ambient Bass"],
    "cinematic_phonk": ["Cinematic Phonk", "Hybrid Electronic", "Trailer Bass", "Epic Montage"],
    "hard_electronic": ["Hard Electronic", "Industrial", "Club Bass", "High-Energy"],
    "powerful_drop": ["High-Energy Montage", "Bass Drop", "Electronic", "Cinematic"],
    "underground_bass": ["Underground Electronic", "Raw Bass", "Dark Groove", "Lo-Fi Grit"],
    "original_signature": ["Kronos Signature", "Montage Music", "Phonk", "Cinematic Bass"],
}

_MOOD_TAGS_MAP: Dict[str, List[str]] = {
    "dark_montage": ["Dark", "Brooding", "Intense", "Nocturnal", "Hypnotic"],
    "aggressive_montage": ["Aggressive", "Fierce", "Adrenaline", "Relentless", "Hard-Hitting"],
    "heavy_bass_montage": ["Heavy", "Seismic", "Bold", "Deep", "Driving"],
    "brazilian_phonk": ["Explosive", "Syncopated", "Energetic", "Raw", "Bounce"],
    "cowbell_phonk": ["Sharp", "Fast", "Confident", "Sleek", "Iconic"],
    "ultra_slow_montage": ["Heavy", "Slowed", "Dramatic", "Massive", "Moody"],
    "dark_reverb": ["Haunting", "Spacious", "Moody", "Atmospheric", "Deep"],
    "cinematic_phonk": ["Epic", "Heroic", "Dramatic", "Widescreen", "Commanding"],
    "hard_electronic": ["Kinetic", "Mechanical", "Fierce", "Electrifying", "Pounding"],
    "powerful_drop": ["Explosive", "Peak-Energy", "Triumphant", "Unstoppable", "High-Impact"],
    "underground_bass": ["Gritty", "Underground", "Hypnotic", "Raw", "Tunnel"],
    "original_signature": ["Signature", "Dark", "Commanding", "Modern", "Unstoppable"],
}


def _fmt_duration(seconds: float) -> str:
    total = int(round(seconds))
    m, s = divmod(total, 60)
    return f"{m}:{s:02d}"


def generate_caption_pack(
    *,
    track_id: str,
    preset: dict,
    bpm: float,
    musical_key: str,
    duration_seconds: float,
    mode: str,
    variation_index: int = 0,
    variation_label: str = "",
    engine_label: str = "",
    quality_label: str = "Studio",
    source_name: str = "",
    copyright_note: str = "",
) -> dict:
    """Create a rich, unique English caption pack tailored to a specific track."""
    preset_id = preset["id"]
    seed_hex = hashlib.sha256(
        f"{track_id}:{preset_id}:{bpm:.1f}:{musical_key}:{variation_index}:{duration_seconds:.1f}".encode("utf-8")
    ).hexdigest()
    rng = random.Random(int(seed_hex[:12], 16))

    prefix = rng.choice(_TITLE_PREFIXES.get(preset_id, _TITLE_PREFIXES["original_signature"]))
    core = rng.choice(_TITLE_CORES.get(preset_id, _TITLE_CORES["original_signature"]))
    flavor = variation_label or _VARIATION_FLAVORS[variation_index % len(_VARIATION_FLAVORS)]
    roman = ["I", "II", "III", "IV", "V", "VI"][variation_index % 6]

    title_style = variation_index % 3
    if title_style == 0:
        title = f"{prefix} {core}"
    elif title_style == 1:
        title = f"{prefix} {core} ({flavor})"
    else:
        title = f"{prefix} {core} // Vol. {roman}"

    dur_str = _fmt_duration(duration_seconds)
    bpm_int = int(round(bpm))
    imagery = _MOOD_IMAGERY.get(preset_id, "heavy bass and cinematic montage energy")
    opener = rng.choice(_HOOK_OPENERS)

    if bpm_int >= 140:
        pace_line = f"Clocked at a blistering {bpm_int} BPM in {musical_key}"
    elif bpm_int >= 122:
        pace_line = f"Locked at {bpm_int} BPM in {musical_key}"
    else:
        pace_line = f"Pulled down to a heavy {bpm_int} BPM in {musical_key}"

    is_remix = mode == "remix"
    mode_tag = "Montage Remix" if is_remix else "Original Signature Composition"

    if is_remix and source_name:
        clean_src = source_name.rsplit(".", 1)[0].replace("_", " ").replace("-", " ").strip()[:36]
        main_caption = (
            f"{opener} \"{title}\" transforms '{clean_src}' into a {dur_str} {preset['name'].lower()} "
            f"journey built around {imagery}. {pace_line}, every section escalates from tension into pure impact."
        )
    else:
        main_caption = (
            f"{opener} \"{title}\" delivers {dur_str} of {preset['name'].lower()} shaped by {imagery}. "
            f"{pace_line}, structured with intro, build-up, peak drop, breakdown, and a relentless final drop."
        )

    short_description = (
        f"{title} — Full-length {dur_str} {preset['genre']} ({bpm_int} BPM · {musical_key}). "
        f"{preset['mood'].replace(' · ', ', ')} energy mastered in {quality_label} quality."
    )

    yt_titles = [
        f"{title} | {preset['name']} ({bpm_int} BPM · Full {dur_str} Audio)",
        f"{title} — {preset['genre']} [{quality_label} Master | {dur_str}]",
        f"{title} ({flavor}) | Dark {preset['genre']} for Edits, Gym & Night Drives",
    ]
    youtube_title = rng.choice(yt_titles)

    ig_lines = [
        f"Drop ready. 🔊 \"{title}\" — {dur_str} of pure {preset['genre'].lower()}.",
        f"{pace_line}. Engineered for edits, late nights, and heavy speakers.",
        "Save this audio for your next reel & turn the bass up.",
    ]
    instagram_caption = "\n".join(ig_lines)

    shorts_lines = [
        f"Wait for the drop on \"{title}\" 🔥 ({bpm_int} BPM · {preset['name']})",
        f"Full {dur_str} track ready to play — feel that {preset['short_name'].lower()} weight.",
    ]
    youtube_shorts_caption = "\n".join(shorts_lines)

    preset_tags = list(_HASHTAG_POOLS.get(preset_id, []))
    extra_tags = rng.sample(_COMMON_HASHTAGS, k=6)
    hashtags: List[str] = []
    for tag in preset_tags + extra_tags:
        if tag not in hashtags:
            hashtags.append(tag)
    hashtags_str = " ".join(hashtags[:10])

    genre_tags = list(_GENRE_TAGS_MAP.get(preset_id, [preset["genre"], "Montage Music"]))
    mood_tags = list(_MOOD_TAGS_MAP.get(preset_id, ["Dark", "Energetic", "Heavy"]))

    if is_remix:
        credit_license = (
            f"Mode: {mode_tag} | Preset: {preset['name']} | "
            "Ensure you own or have permission to remix and redistribute the uploaded source audio."
        )
    else:
        credit_license = (
            copyright_note
            or f"Produced with {engine_label or 'KRONOS Signature Sound Engine'} | "
            "100% original procedural composition & royalty-free reusable sound library. "
            "No copyrighted songs, melodies, or third-party recordings sampled."
        )

    copy_all_text = (
        f"Title: {title}\n\n"
        f"Caption:\n{main_caption}\n\n"
        f"Short Description:\n{short_description}\n\n"
        f"YouTube Title:\n{youtube_title}\n\n"
        f"Instagram Reel Caption:\n{instagram_caption}\n\n"
        f"YouTube Shorts Caption:\n{youtube_shorts_caption}\n\n"
        f"Hashtags:\n{hashtags_str}\n\n"
        f"Genre Tags: {', '.join(genre_tags)}\n"
        f"Mood Tags: {', '.join(mood_tags)}\n\n"
        f"Credit & Licensing:\n{credit_license}"
    )

    return {
        "title": title,
        "caption": main_caption,
        "short_description": short_description,
        "youtube_title": youtube_title,
        "instagram_caption": instagram_caption,
        "youtube_shorts_caption": youtube_shorts_caption,
        "hashtags": hashtags[:10],
        "hashtags_text": hashtags_str,
        "genre_tags": genre_tags,
        "mood_tags": mood_tags,
        "credit_license": credit_license,
        "copy_all": copy_all_text,
    }
