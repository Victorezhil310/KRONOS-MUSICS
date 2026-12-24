/* KRONOS SOUND — Pro .VIZ Beat-Reactive Visualizer & 4K 60fps Video Engine
 *
 * - 50 distinct beat-reactive visualizer designs (including Avee/.viz-style
 *   radial spectrums, frosted Glassmorphism cards/rings, mirror bars, tunnels,
 *   lightning, glitch, vinyl, matrix rain, kaleidoscopes, particles & more).
 * - 20 distinct center image/logo beat animations.
 * - Editable, draggable center text (mouse & touch + X/Y sliders + beat FX).
 * - Portable .viz preset file export & import.
 * - Real 4K / 1440p / 1080p / 720p @ 60 FPS recording with auto-download +
 *   persistent Download Video button.
 */

export const EXPORT_QUALITIES = [
  { id: "4k60", label: "4K Ultra HD · 60 FPS", fps: 60, short: "4K 60fps", longSide: 3840, shortSide: 2160, bitrate: 28000000 },
  { id: "1440p60", label: "1440p QHD · 60 FPS", fps: 60, short: "1440p 60fps", longSide: 2560, shortSide: 1440, bitrate: 16000000 },
  { id: "1080p60", label: "1080p Full HD · 60 FPS", fps: 60, short: "1080p 60fps", longSide: 1920, shortSide: 1080, bitrate: 10000000 },
  { id: "720p60", label: "720p Smooth · 60 FPS", fps: 60, short: "720p 60fps", longSide: 1280, shortSide: 720, bitrate: 6000000 },
];

export const TEXT_STYLES = [
  { id: "space_bold", label: "Space Grotesk Bold", family: '"Space Grotesk", sans-serif', weight: "800" },
  { id: "poster", label: "Heavy Poster", family: 'Impact, "Arial Black", sans-serif', weight: "900" },
  { id: "clean", label: "Modern Clean", family: '"Inter", system-ui, sans-serif', weight: "800" },
  { id: "cyber_mono", label: "Cyber Mono", family: '"JetBrains Mono", monospace', weight: "700" },
  { id: "neon_outline", label: "Neon Outlined", family: '"Space Grotesk", sans-serif', weight: "800", outline: true },
];

export const TEXT_BEAT_MODES = [
  { id: "pulse", label: "Beat Pump" },
  { id: "shake", label: "Bass Shake" },
  { id: "glow", label: "Neon Glow Surge" },
  { id: "float", label: "Smooth Float" },
  { id: "bounce", label: "Bounce Up" },
  { id: "glitch", label: "RGB Glitch" },
  { id: "tilt", label: "Rhythm Tilt" },
  { id: "none", label: "Static Clean" },
];

// 50 Distinct Beat-Reactive .VIZ / Glass / Spectrum / Cyber Designs
export const VISUALIZER_ANIMATIONS = [
  // Flagship (1-5)
  { id: "kronos_supernova", cat: "Flagship", name: "01 · KRONOS Supernova (All-In)" },
  { id: "glass_prism_core", cat: "Flagship", name: "02 · Glass Prism Core" },
  { id: "avee_classic_pro", cat: "Flagship", name: "03 · Avee .VIZ Classic Pro" },
  { id: "trap_nation_viz", cat: "Flagship", name: "04 · Trap Nation Bass Ring" },
  { id: "monstercat_viz", cat: "Flagship", name: "05 · Monster Equalizer Pro" },

  // Glassmorphism (6-14)
  { id: "glass_halo_ring", cat: "Glassmorphism", name: "06 · Frosted Glass Halo" },
  { id: "glass_card_bars", cat: "Glassmorphism", name: "07 · Glass Card Spectrum" },
  { id: "glass_dual_pane", cat: "Glassmorphism", name: "08 · Liquid Glass Panels" },
  { id: "glass_hexagon", cat: "Glassmorphism", name: "09 · Crystal Glass Hexagon" },
  { id: "glass_orb_wave", cat: "Glassmorphism", name: "10 · Frosted Glass Orb" },
  { id: "glass_ripple_mirror", cat: "Glassmorphism", name: "11 · Glass Ripple Mirror" },
  { id: "glass_corner_frame", cat: "Glassmorphism", name: "12 · Glass Frame Beats" },
  { id: "glass_tilt_stage", cat: "Glassmorphism", name: "13 · Glass Stage Horizon" },
  { id: "glass_aurora_lens", cat: "Glassmorphism", name: "14 · Glass Aurora Lens" },

  // Radial / .VIZ Classics (15-24)
  { id: "radial_spectrum", cat: "Radial .VIZ", name: "15 · Radial Neon Spectrum" },
  { id: "radial_double_viz", cat: "Radial .VIZ", name: "16 · Double Ring .VIZ" },
  { id: "radial_dotted_viz", cat: "Radial .VIZ", name: "17 · Dotted Crown .VIZ" },
  { id: "radial_blade_viz", cat: "Radial .VIZ", name: "18 · Razor Blade Ring .VIZ" },
  { id: "radial_mirror_viz", cat: "Radial .VIZ", name: "19 · Mirror Petal .VIZ" },
  { id: "radial_smooth_blob", cat: "Radial .VIZ", name: "20 · Smooth Wave Blob .VIZ" },
  { id: "radial_triple_eq", cat: "Radial .VIZ", name: "21 · Triple Band Ring .VIZ" },
  { id: "radial_arc_gauge", cat: "Radial .VIZ", name: "22 · Turbo Arc Gauge .VIZ" },
  { id: "shockwave_rings", cat: "Radial .VIZ", name: "23 · Shockwave Pulse Rings" },
  { id: "gold_vinyl", cat: "Radial .VIZ", name: "24 · Gold Vinyl Turntable" },

  // Waves & Bars (25-33)
  { id: "twin_mirror", cat: "Waves & Bars", name: "25 · Twin Mirror Wave Bars" },
  { id: "horizon_bars", cat: "Waves & Bars", name: "26 · Horizon LED Equalizer" },
  { id: "bottom_glass_eq", cat: "Waves & Bars", name: "27 · Bottom Glass EQ" },
  { id: "heartbeat_ecg", cat: "Waves & Bars", name: "28 · Dual Heartbeat ECG" },
  { id: "ribbon_waveform", cat: "Waves & Bars", name: "29 · Triple Ribbon Wave" },
  { id: "phonk_strobe", cat: "Waves & Bars", name: "30 · Phonk Side Strobe Bars" },
  { id: "mountain_eq", cat: "Waves & Bars", name: "31 · Neon Mountain EQ" },
  { id: "center_split_bars", cat: "Waves & Bars", name: "32 · Center Split Spectrum" },
  { id: "seismograph_bass", cat: "Waves & Bars", name: "33 · Bass Seismograph Line" },

  // Cyber / Neon / Glitch (34-42)
  { id: "bass_earthquake", cat: "Cyber & Glitch", name: "34 · Bass Earthquake + RGB" },
  { id: "glitch_slice", cat: "Cyber & Glitch", name: "35 · Glitch Slice Montage" },
  { id: "cyber_hex", cat: "Cyber & Glitch", name: "36 · Cyber Hexagon Matrix" },
  { id: "lightning_arc", cat: "Cyber & Glitch", name: "37 · Electric Lightning Arc" },
  { id: "laser_tunnel", cat: "Cyber & Glitch", name: "38 · Laser Tunnel Vortex" },
  { id: "synthwave_grid", cat: "Cyber & Glitch", name: "39 · Synthwave Retro Grid" },
  { id: "matrix_rain", cat: "Cyber & Glitch", name: "40 · Digital Code Rain" },
  { id: "hud_radar", cat: "Cyber & Glitch", name: "41 · Tactical HUD Radar" },
  { id: "prism_kaleido", cat: "Cyber & Glitch", name: "42 · Kaleidoscope Prism" },

  // Particles & Cinematic (43-50)
  { id: "starfield_warp", cat: "Particles & FX", name: "43 · Starfield Hyperwarp" },
  { id: "ember_sparks", cat: "Particles & FX", name: "44 · Ember Fire Sparks" },
  { id: "liquid_orb", cat: "Particles & FX", name: "45 · Liquid Plasma Orb" },
  { id: "prism_halo", cat: "Particles & FX", name: "46 · Prism Diamond Halo" },
  { id: "dot_orbit", cat: "Particles & FX", name: "47 · Circular Dot Orbit" },
  { id: "solar_flare", cat: "Particles & FX", name: "48 · Solar Flare Corona" },
  { id: "aurora_sweep", cat: "Particles & FX", name: "49 · Aurora Gradient Sweep" },
  { id: "snow_crystal", cat: "Particles & FX", name: "50 · Crystal Dust Storm" },
];

// 20 Distinct Center Image / Logo Beat Animations
export const CENTER_ANIMATIONS = [
  { id: "combo_beast", name: "01 · Combo Bass Beast" },
  { id: "sub_pump", name: "02 · Sub-Bass Pump" },
  { id: "tilt_bounce", name: "03 · Tilt Beat Bounce" },
  { id: "spin_pulse", name: "04 · Slow Spin + Pulse" },
  { id: "double_heart", name: "05 · Heartbeat Double" },
  { id: "glow_surge", name: "06 · Glow Halo Surge" },
  { id: "glitch_jitter", name: "07 · Phonk Glitch Jitter" },
  { id: "flip_float", name: "08 · 3D Flip Float" },
  { id: "pendulum", name: "09 · Swing Pendulum" },
  { id: "strobe_ring", name: "10 · Strobe Ring Flash" },
  { id: "ripple_echo", name: "11 · Shockwave Ripple" },
  { id: "levitate", name: "12 · Breathing Levitate" },
  { id: "glass_shine", name: "13 · Glass Shine Sweep" },
  { id: "rgb_split", name: "14 · RGB Chromatic Split" },
  { id: "slam_zoom", name: "15 · Kick Slam Zoom" },
  { id: "turbo_spin", name: "16 · Beat Turbo Spin" },
  { id: "squash_stretch", name: "17 · Squash & Stretch" },
  { id: "orbit_sway", name: "18 · Orbit Sway Float" },
  { id: "drop_shake", name: "19 · Earthquake Drop Shake" },
  { id: "halo_breathe", name: "20 · Calm Glass Breathe" },
];

function drawCoverImage(ctx, img, w, h, zoom = 1, offX = 0, offY = 0) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (w - dw) * 0.5 + offX, (h - dh) * 0.5 + offY, dw, dh);
}

function hexToRgb(hex) {
  const clean = (hex || "#38bdf8").replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16) || 0x38bdf8;
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function buildFramePath(ctx, shape, r) {
  ctx.beginPath();
  if (shape === "rounded") {
    const s = r * 1.92;
    ctx.roundRect(-s / 2, -s / 2, s, s, r * 0.30);
  } else if (shape === "hex") {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * r * 1.06;
      const py = Math.sin(a) * r * 1.06;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape === "diamond") {
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 1.15, 0);
    ctx.lineTo(0, r * 1.15);
    ctx.lineTo(-r * 1.15, 0);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
}

function drawGlassPanel(ctx, x, y, w, h, radius, accentRgb, pulse = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, `rgba(255,255,255,${0.16 + pulse * 0.08})`);
  g.addColorStop(0.5, `rgba(${accentRgb.r},${accentRgb.g},${accentRgb.b},${0.08 + pulse * 0.06})`);
  g.addColorStop(1, "rgba(255,255,255,0.04)");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${0.28 + pulse * 0.32})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export class KronosVisualizer {
  constructor(canvas, audioEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audioEl = audioEl;

    this.ratio = "9:16";
    this.exportQualityId = "4k60";
    this.animId = "kronos_supernova";
    this.centerAnimId = "combo_beast";
    this.centerShape = "circle";
    this.accent = "#38bdf8";
    this.bgBlur = 4;
    this.bgDim = 0.40;
    this.centerScale = 1.0;
    this.sensitivity = 1.20;
    this.autoCycle = false;

    // Editable & draggable center text settings
    this.showTitle = true;
    this.trackTitle = "KRONOS SOUND";
    this.trackSub = "SIGNATURE MONTAGE";
    this.textX = 0.50; // normalized 0..1
    this.textY = 0.80; // normalized 0..1
    this.textSize = 1.0;
    this.textStyleId = "space_bold";
    this.textBeatMode = "pulse";
    this.textColor = "#ffffff";
    this.textGlassBg = true;
    this.draggingText = false;

    this.bgImg = null;
    this.centerImg = null;

    this.audioCtx = null;
    this.analyser = null;
    this.sourceNode = null;
    this.mediaDest = null;
    this.freqData = new Uint8Array(256);
    this.timeData = new Uint8Array(256);

    this.raf = null;
    this.running = false;
    this.t = 0;
    this.smoothBass = 0;
    this.smoothMid = 0;
    this.beatPulse = 0;
    this.prevBass = 0;
    this.lastCycleAt = 0;

    // Particle pools
    this.stars = Array.from({ length: 130 }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() }));
    this.embers = Array.from({ length: 85 }, () => ({ x: Math.random(), y: Math.random(), sp: 0.002 + Math.random() * 0.008, r: 1.5 + Math.random() * 4.5, hue: Math.random() * 42 }));
    this.matrixDrops = Array.from({ length: 36 }, (_, i) => ({ x: i / 36, y: Math.random(), sp: 0.18 + Math.random() * 0.38 }));
    this.rings = [];

    // Recording & persistent Download state
    this.recorder = null;
    this.recordedChunks = [];
    this.lastVideoBlob = null;
    this.lastVideoUrl = null;
    this.lastVideoName = "";
    this.lastVideoMeta = null;
    this.recStartedAt = 0;
    this.recTimer = null;
    this.onRecordState = null;
    this.onTextMoved = null;
    this.onAnimChanged = null;

    this._bindCanvasDrag();
    this.setRatio("9:16");
  }

  _bindCanvasDrag() {
    const getPos = (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
      return {
        x: Math.max(0.06, Math.min(0.94, (clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0.06, Math.min(0.94, (clientY - rect.top) / Math.max(1, rect.height))),
      };
    };
    const start = (ev) => {
      if (!this.showTitle) return;
      const p = getPos(ev);
      if (Math.hypot(p.x - this.textX, p.y - this.textY) < 0.24) {
        this.draggingText = true;
        this.canvas.style.cursor = "grabbing";
        ev.preventDefault?.();
      }
    };
    const move = (ev) => {
      if (!this.draggingText) return;
      const p = getPos(ev);
      this.textX = p.x;
      this.textY = p.y;
      this.onTextMoved?.(p.x, p.y);
      ev.preventDefault?.();
    };
    const end = () => {
      if (this.draggingText) {
        this.draggingText = false;
        this.canvas.style.cursor = "grab";
      }
    };
    this.canvas.style.cursor = "grab";
    this.canvas.addEventListener("mousedown", start);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    this.canvas.addEventListener("touchstart", start, { passive: false });
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", end);
  }

  setRatio(ratio) {
    this.ratio = ratio === "16:9" ? "16:9" : "9:16";
    if (this.recorder && this.recorder.state === "recording") return;
    if (this.ratio === "9:16") {
      this.canvas.width = 720;
      this.canvas.height = 1280;
    } else {
      this.canvas.width = 1280;
      this.canvas.height = 720;
    }
    this.canvas.dataset.ratio = this.ratio;
    if (!this.running) this.renderFrame(0.016);
  }

  _applyExportResolution(q) {
    if (this.ratio === "9:16") {
      this.canvas.width = q.shortSide;
      this.canvas.height = q.longSide;
    } else {
      this.canvas.width = q.longSide;
      this.canvas.height = q.shortSide;
    }
  }

  _restorePreviewResolution() {
    this.setRatio(this.ratio);
  }

  setBgImage(file) {
    if (!file) { this.bgImg = null; return Promise.resolve(false); }
    return this._loadImg(file).then((img) => { this.bgImg = img; return true; });
  }

  setCenterImage(file) {
    if (!file) { this.centerImg = null; return Promise.resolve(false); }
    return this._loadImg(file).then((img) => { this.centerImg = img; return true; });
  }

  _loadImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not load image.")); };
      img.src = url;
    });
  }

  exportVizPreset() {
    const payload = {
      format: "KRONOS_VIZ_PRESET",
      version: "3.0",
      exported_at: new Date().toISOString(),
      ratio: this.ratio,
      animId: this.animId,
      centerAnimId: this.centerAnimId,
      centerShape: this.centerShape,
      accent: this.accent,
      bgBlur: this.bgBlur,
      bgDim: this.bgDim,
      centerScale: this.centerScale,
      sensitivity: this.sensitivity,
      autoCycle: this.autoCycle,
      showTitle: this.showTitle,
      trackTitle: this.trackTitle,
      trackSub: this.trackSub,
      textX: this.textX,
      textY: this.textY,
      textSize: this.textSize,
      textStyleId: this.textStyleId,
      textBeatMode: this.textBeatMode,
      textColor: this.textColor,
      textGlassBg: this.textGlassBg,
      exportQualityId: this.exportQualityId,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = (this.trackTitle || "KRONOS").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 28);
    a.download = `${slug}_${this.ratio.replace(":", "x")}.viz`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return payload;
  }

  async importVizPreset(file) {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data || typeof data !== "object") throw new Error("Invalid .viz preset file.");
    if (data.ratio) this.setRatio(data.ratio);
    if (data.animId && VISUALIZER_ANIMATIONS.some((a) => a.id === data.animId)) this.animId = data.animId;
    if (data.centerAnimId && CENTER_ANIMATIONS.some((a) => a.id === data.centerAnimId)) this.centerAnimId = data.centerAnimId;
    if (data.centerShape) this.centerShape = data.centerShape;
    if (data.accent) this.accent = data.accent;
    if (typeof data.bgBlur === "number") this.bgBlur = data.bgBlur;
    if (typeof data.bgDim === "number") this.bgDim = data.bgDim;
    if (typeof data.centerScale === "number") this.centerScale = data.centerScale;
    if (typeof data.sensitivity === "number") this.sensitivity = data.sensitivity;
    if (typeof data.autoCycle === "boolean") this.autoCycle = data.autoCycle;
    if (typeof data.showTitle === "boolean") this.showTitle = data.showTitle;
    if (typeof data.trackTitle === "string") this.trackTitle = data.trackTitle;
    if (typeof data.trackSub === "string") this.trackSub = data.trackSub;
    if (typeof data.textX === "number") this.textX = Math.max(0.05, Math.min(0.95, data.textX));
    if (typeof data.textY === "number") this.textY = Math.max(0.05, Math.min(0.95, data.textY));
    if (typeof data.textSize === "number") this.textSize = Math.max(0.5, Math.min(2.2, data.textSize));
    if (data.textStyleId) this.textStyleId = data.textStyleId;
    if (data.textBeatMode) this.textBeatMode = data.textBeatMode;
    if (data.textColor) this.textColor = data.textColor;
    if (typeof data.textGlassBg === "boolean") this.textGlassBg = data.textGlassBg;
    if (data.exportQualityId) this.exportQualityId = data.exportQualityId;
    return data;
  }

  connectAudio() {
    if (this.audioCtx) {
      if (this.audioCtx.state === "suspended") this.audioCtx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.72;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.timeData = new Uint8Array(this.analyser.frequencyBinCount);
      this.sourceNode = this.audioCtx.createMediaElementSource(this.audioEl);
      this.mediaDest = this.audioCtx.createMediaStreamDestination();
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      this.analyser.connect(this.mediaDest);
      return true;
    } catch {
      return false;
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.renderFrame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  _sampleEnergy(dt) {
    let bass = 0;
    let mid = 0;
    let high = 0;
    const isPlaying = !this.audioEl.paused && this.analyser;

    if (isPlaying) {
      this.analyser.getByteFrequencyData(this.freqData);
      this.analyser.getByteTimeDomainData(this.timeData);
      for (let i = 0; i < 12; i++) bass += this.freqData[i];
      bass = (bass / (12 * 255)) * this.sensitivity;
      for (let i = 12; i < 64; i++) mid += this.freqData[i];
      mid = (mid / (52 * 255)) * this.sensitivity;
      for (let i = 64; i < 160; i++) high += this.freqData[i];
      high = (high / (96 * 255)) * this.sensitivity;
    } else {
      const ph = this.t * 2.2;
      bass = 0.16 + 0.08 * Math.sin(ph);
      mid = 0.12 + 0.06 * Math.cos(ph * 1.3);
      high = 0.08 + 0.04 * Math.sin(ph * 2.1);
      for (let i = 0; i < this.freqData.length; i++) {
        this.freqData[i] = Math.max(0, Math.min(255, Math.floor((0.20 + 0.16 * Math.sin(ph + i * 0.22)) * 255)));
        this.timeData[i] = Math.floor(128 + 20 * Math.sin(ph * 2 + i * 0.14));
      }
    }

    bass = Math.min(1.5, bass);
    mid = Math.min(1.4, mid);
    high = Math.min(1.3, high);

    this.smoothBass += (bass - this.smoothBass) * Math.min(1, dt * 16);
    this.smoothMid += (mid - this.smoothMid) * Math.min(1, dt * 12);

    const delta = bass - this.prevBass;
    this.prevBass = bass;
    if (isPlaying && delta > 0.072 && bass > 0.32) {
      this.beatPulse = Math.min(1.3, this.beatPulse + 0.76);
      if (this.rings.length < 12) this.rings.push({ r: 0.12, alpha: 0.94, width: 5.5 });
    }
    this.beatPulse *= Math.pow(0.06, dt);

    if (this.autoCycle && isPlaying && this.t - this.lastCycleAt > 8.0) {
      this.lastCycleAt = this.t;
      const idx = (VISUALIZER_ANIMATIONS.findIndex((a) => a.id === this.animId) + 1) % VISUALIZER_ANIMATIONS.length;
      this.animId = VISUALIZER_ANIMATIONS[idx].id;
      const cIdx = (CENTER_ANIMATIONS.findIndex((a) => a.id === this.centerAnimId) + 1) % CENTER_ANIMATIONS.length;
      this.centerAnimId = CENTER_ANIMATIONS[cIdx].id;
      this.onAnimChanged?.(this.animId, this.centerAnimId);
    }

    return { bass: this.smoothBass, mid: this.smoothMid, high, pulse: this.beatPulse, isPlaying };
  }

  _drawRadialBars(ctx, cx, cy, r0, bars, scaleLen, colorMain, colorAlt, rot = 0, mirror = false, dotMode = false, blade = false) {
    for (let i = 0; i < bars; i++) {
      const idx = mirror ? Math.abs(i - bars / 2) * 2 : i * 2;
      const v = (this.freqData[Math.floor(idx) % this.freqData.length] / 255) * this.sensitivity;
      const barLen = 8 + v * scaleLen;
      const ang = (i / bars) * Math.PI * 2 - Math.PI / 2 + rot;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      if (dotMode) {
        ctx.fillStyle = i % 2 === 0 ? colorMain : colorAlt;
        ctx.beginPath();
        ctx.arc(cx + cos * (r0 + barLen), cy + sin * (r0 + barLen), 3 + v * 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (blade) {
        ctx.fillStyle = i % 2 === 0 ? colorMain : colorAlt;
        ctx.beginPath();
        ctx.moveTo(cx + cos * r0, cy + sin * r0);
        ctx.lineTo(cx + Math.cos(ang + 0.03) * (r0 + barLen * 0.65), cy + Math.sin(ang + 0.03) * (r0 + barLen * 0.65));
        ctx.lineTo(cx + cos * (r0 + barLen), cy + sin * (r0 + barLen));
        ctx.lineTo(cx + Math.cos(ang - 0.03) * (r0 + barLen * 0.65), cy + Math.sin(ang - 0.03) * (r0 + barLen * 0.65));
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = i % 2 === 0 ? colorMain : colorAlt;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx + cos * r0, cy + sin * r0);
        ctx.lineTo(cx + cos * (r0 + barLen), cy + sin * (r0 + barLen));
        ctx.stroke();
      }
    }
  }

  _drawSmoothBlob(ctx, cx, cy, r0, amp, fill, stroke, phase = 0, pts = 72) {
    ctx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const v = (this.freqData[(i * 2) % 90] / 255) * this.sensitivity;
      const rr = r0 + Math.sin(a * 5 + this.t * 2.5 + phase) * 8 + v * amp;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  renderFrame(dt = 0.016) {
    this.t += dt;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w * 0.5;
    const cy = this.ratio === "9:16" ? h * 0.44 : h * 0.48;
    const minDim = Math.min(w, h);
    const { bass, mid, high, pulse } = this._sampleEnergy(dt);
    const rgb = hexToRgb(this.accent);
    const ac = `rgba(${rgb.r},${rgb.g},${rgb.b},`;

    const shakeMag = ["bass_earthquake", "kronos_supernova", "glitch_slice"].includes(this.animId)
      ? (pulse * minDim * 0.018 + bass * minDim * 0.005)
      : pulse * minDim * 0.007;
    const shakeX = (Math.random() - 0.5) * shakeMag;
    const shakeY = (Math.random() - 0.5) * shakeMag;
    const bgZoom = 1.04 + bass * 0.085 + pulse * 0.055;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // 1. Background image beating with bass
    if (this.bgImg) {
      ctx.save();
      const blurPx = this.bgBlur * (minDim / 720);
      if (blurPx > 0.2) ctx.filter = `blur(${blurPx}px) saturate(${1 + bass * 0.45}) contrast(${1 + pulse * 0.14})`;
      drawCoverImage(ctx, this.bgImg, w, h, bgZoom, shakeX, shakeY);
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(cx, cy, minDim * 0.06, cx, cy, Math.max(w, h) * 0.8);
      grad.addColorStop(0, `${ac}${0.26 + bass * 0.25})`);
      grad.addColorStop(0.55, "#090e1a");
      grad.addColorStop(1, "#020307");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.fillStyle = `rgba(3,5,10,${Math.max(0.06, this.bgDim - pulse * 0.14)})`;
    ctx.fillRect(0, 0, w, h);

    if (pulse > 0.34) {
      ctx.fillStyle = `${ac}${(pulse - 0.34) * 0.16})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Main Visualizer Design (All 50 distinct designs!)
    const baseR = minDim * 0.195 * this.centerScale;
    const id = this.animId;
    const lineScale = minDim / 720;

    ctx.save();
    ctx.translate(shakeX * 0.55, shakeY * 0.55);

    switch (id) {
      case "kronos_supernova": {
        // Aurora + Starfield + Embers + Shockwaves + Radial Spectrum
        const ag = ctx.createLinearGradient(0, cy - minDim * 0.4, w, cy + minDim * 0.4);
        ag.addColorStop(0, `${ac}${0.20 + bass * 0.18})`);
        ag.addColorStop(0.5, `rgba(139,92,246,${0.16 + mid * 0.2})`);
        ag.addColorStop(1, `rgba(239,68,68,${0.12 + pulse * 0.18})`);
        ctx.fillStyle = ag;
        ctx.beginPath();
        for (let x = 0; x <= w; x += w / 28) {
          const y = cy + Math.sin(x * 0.009 + this.t * 1.9) * (minDim * 0.11 + bass * minDim * 0.15);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
        this._drawParticles(ctx, cx, cy, w, h, minDim, bass, pulse, "both");
        this._drawRings(ctx, cx, cy, baseR, minDim, dt, bass, ac);
        ctx.lineWidth = 3.2 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.10 + bass * 18 * lineScale, 96, minDim * 0.22, `${ac}0.92)`, "rgba(255,255,255,0.68)", this.t * 0.24);
        break;
      }
      case "glass_prism_core": {
        drawGlassPanel(ctx, cx - baseR * 1.72, cy - baseR * 1.72, baseR * 3.44, baseR * 3.44, baseR * 0.42, rgb, pulse);
        ctx.lineWidth = 3 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.08, 72, minDim * 0.19, "rgba(255,255,255,0.85)", `${ac}0.85)`, -this.t * 0.18, true);
        this._drawRings(ctx, cx, cy, baseR, minDim, dt, bass, "rgba(255,255,255,");
        break;
      }
      case "avee_classic_pro": {
        this._drawParticles(ctx, cx, cy, w, h, minDim, bass, pulse, "stars");
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.06, minDim * 0.14, `${ac}0.24)`, `${ac}0.95)`, 0);
        ctx.lineWidth = 2.8 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.10, 108, minDim * 0.24, "#ffffff", `${ac}0.95)`, 0, true);
        break;
      }
      case "trap_nation_viz": {
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.08, minDim * 0.22, "rgba(255,255,255,0.16)", "#ffffff", 0);
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.05, minDim * 0.18, `${ac}0.22)`, `${ac}0.9)`, 0.6);
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.03, minDim * 0.14, "rgba(239,68,68,0.14)", "rgba(239,68,68,0.8)", 1.3);
        break;
      }
      case "monstercat_viz": {
        const bars = 56;
        const bw = (w * 0.88) / bars;
        const startX = w * 0.06;
        const baseY = h * 0.72;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[i % this.freqData.length] / 255) * this.sensitivity;
          const bh = 10 * lineScale + v * minDim * 0.30;
          ctx.fillStyle = i % 3 === 0 ? "#ffffff" : `${ac}${0.75 + v * 0.25})`;
          ctx.fillRect(startX + i * bw, baseY - bh, bw * 0.76, bh);
        }
        break;
      }
      case "glass_halo_ring": {
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,255,${0.32 + pulse * 0.3})`;
        ctx.lineWidth = 28 * lineScale + bass * 20 * lineScale;
        ctx.beginPath(); ctx.arc(cx, cy, baseR * 1.28, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `${ac}0.75)`;
        ctx.lineWidth = 4 * lineScale;
        ctx.beginPath(); ctx.arc(cx, cy, baseR * 1.28 + 16 * lineScale, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        break;
      }
      case "glass_card_bars": {
        const pw = w * 0.86;
        const ph = minDim * 0.28;
        const px = (w - pw) / 2;
        const py = h * 0.66;
        drawGlassPanel(ctx, px, py, pw, ph, 24 * lineScale, rgb, pulse);
        const bars = 42;
        const bw = (pw - 40 * lineScale) / bars;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[i % 90] / 255) * this.sensitivity;
          const bh = 8 * lineScale + v * (ph - 36 * lineScale);
          ctx.fillStyle = `rgba(255,255,255,${0.55 + v * 0.42})`;
          ctx.beginPath();
          ctx.roundRect(px + 20 * lineScale + i * bw, py + ph - 18 * lineScale - bh, bw * 0.68, bh, 6 * lineScale);
          ctx.fill();
        }
        break;
      }
      case "glass_dual_pane": {
        drawGlassPanel(ctx, w * 0.04, h * 0.14, w * 0.22, h * 0.72, 20 * lineScale, rgb, pulse);
        drawGlassPanel(ctx, w * 0.74, h * 0.14, w * 0.22, h * 0.72, 20 * lineScale, rgb, pulse);
        const bars = 20;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[i * 3 % 90] / 255) * this.sensitivity;
          const len = 10 * lineScale + v * w * 0.17;
          const y = h * 0.18 + (i / bars) * h * 0.64;
          ctx.fillStyle = `${ac}0.82)`;
          ctx.fillRect(w * 0.06, y, len, (h * 0.64) / bars - 6 * lineScale);
          ctx.fillRect(w * 0.94 - len, y, len, (h * 0.64) / bars - 6 * lineScale);
        }
        break;
      }
      case "glass_hexagon": {
        ctx.save(); ctx.translate(cx, cy);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate(this.t * (k % 2 ? -0.25 : 0.25));
          const rad = baseR * (1.28 + k * 0.30) + bass * 20 * lineScale;
          ctx.fillStyle = `rgba(255,255,255,${0.05 + pulse * 0.04})`;
          ctx.strokeStyle = k === 0 ? "rgba(255,255,255,0.65)" : `${ac}${0.7 - k * 0.18})`;
          ctx.lineWidth = 4 * lineScale;
          buildFramePath(ctx, "hex", rad); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        break;
      }
      case "glass_orb_wave": {
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.24, minDim * 0.16, "rgba(255,255,255,0.14)", "rgba(255,255,255,0.68)", 0.2);
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.12, minDim * 0.10, `${ac}0.18)`, `${ac}0.85)`, 1.2);
        break;
      }
      case "glass_ripple_mirror": {
        this._drawRings(ctx, cx, cy, baseR, minDim, dt, bass, "rgba(255,255,255,");
        drawGlassPanel(ctx, cx - minDim * 0.36, cy + baseR * 1.15, minDim * 0.72, minDim * 0.14, 20 * lineScale, rgb, pulse);
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 3 * lineScale;
        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const x = cx - minDim * 0.32 + (i / 63) * minDim * 0.64;
          const v = ((this.timeData[i * 2] - 128) / 128) * minDim * 0.06 * this.sensitivity;
          const y = cy + baseR * 1.22 + v;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      }
      case "glass_corner_frame": {
        const pad = 28 * lineScale;
        drawGlassPanel(ctx, pad, pad, w - pad * 2, h - pad * 2, 28 * lineScale, rgb, pulse * 0.8);
        ctx.lineWidth = 3 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.10, 64, minDim * 0.18, "rgba(255,255,255,0.85)", `${ac}0.88)`, this.t * 0.2);
        break;
      }
      case "glass_tilt_stage": {
        const pw = w * 0.9;
        const py = cy + baseR * 1.25;
        drawGlassPanel(ctx, (w - pw) / 2, py, pw, h - py - 24 * lineScale, 26 * lineScale, rgb, pulse);
        ctx.lineWidth = 4 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.08, 48, minDim * 0.15, `${ac}0.9)`, "rgba(255,255,255,0.65)", 0, true);
        break;
      }
      case "glass_aurora_lens": {
        const ag = ctx.createRadialGradient(cx, cy, baseR * 0.5, cx, cy, minDim * 0.62);
        ag.addColorStop(0, `${ac}${0.38 + bass * 0.22})`);
        ag.addColorStop(0.5, "rgba(255,255,255,0.12)");
        ag.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.42)";
        ctx.lineWidth = 6 * lineScale;
        ctx.beginPath(); ctx.arc(cx, cy, baseR * 1.32 + bass * 18 * lineScale, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case "radial_spectrum":
        ctx.lineWidth = 3.2 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.10, 96, minDim * 0.24, `${ac}0.95)`, "rgba(255,255,255,0.7)", this.t * 0.22);
        break;
      case "radial_double_viz":
        ctx.lineWidth = 2.8 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.08, 84, minDim * 0.18, `${ac}0.95)`, "rgba(255,255,255,0.6)", this.t * 0.2);
        this._drawRadialBars(ctx, cx, cy, baseR * 1.48, 60, minDim * 0.14, "rgba(255,255,255,0.75)", `${ac}0.65)`, -this.t * 0.35);
        break;
      case "radial_dotted_viz":
        this._drawRadialBars(ctx, cx, cy, baseR * 1.14, 72, minDim * 0.22, `${ac}0.95)`, "#ffffff", this.t * 0.18, false, true);
        break;
      case "radial_blade_viz":
        this._drawRadialBars(ctx, cx, cy, baseR * 1.08, 48, minDim * 0.25, `${ac}0.9)`, "rgba(255,255,255,0.8)", this.t * 0.32, false, false, true);
        break;
      case "radial_mirror_viz":
        ctx.lineWidth = 3.4 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.10, 88, minDim * 0.22, `${ac}0.92)`, "#ffffff", 0, true);
        break;
      case "radial_smooth_blob":
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.14, minDim * 0.18, `${ac}0.24)`, `${ac}0.95)`, 0);
        break;
      case "radial_triple_eq":
        ctx.lineWidth = 3 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.06, 48, minDim * 0.12, "#ef4444", "#f97316", this.t * 0.18);
        this._drawRadialBars(ctx, cx, cy, baseR * 1.32, 60, minDim * 0.14, `${ac}0.95)`, "#ffffff", -this.t * 0.22);
        this._drawRadialBars(ctx, cx, cy, baseR * 1.62, 72, minDim * 0.10, "#a855f7", `${ac}0.6)`, this.t * 0.14);
        break;
      case "radial_arc_gauge": {
        for (let i = 0; i < 6; i++) {
          const v = (this.freqData[i * 10] / 255) * this.sensitivity;
          ctx.strokeStyle = i % 2 ? `${ac}0.88)` : "rgba(255,255,255,0.75)";
          ctx.lineWidth = 10 * lineScale;
          ctx.lineCap = "round";
          const start = this.t * (0.4 + i * 0.08) + i * 1.1;
          ctx.beginPath(); ctx.arc(cx, cy, baseR * (1.16 + i * 0.12), start, start + 0.6 + v * 1.8); ctx.stroke();
        }
        break;
      }
      case "shockwave_rings":
        this._drawRings(ctx, cx, cy, baseR, minDim, dt, bass, ac);
        break;
      case "gold_vinyl": {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(this.t * 0.9);
        for (let i = 0; i < 10; i++) {
          ctx.strokeStyle = i % 2 === 0 ? `rgba(234,179,8,${0.25 + bass * 0.35})` : "rgba(255,255,255,0.14)";
          ctx.lineWidth = 2.5 * lineScale;
          ctx.beginPath(); ctx.arc(0, 0, baseR * (1.10 + i * 0.11) + bass * 8 * lineScale, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "twin_mirror": {
        const bars = 64; const bw = w / bars; const baseLine = h * 0.78;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[i % this.freqData.length] / 255) * this.sensitivity;
          const bh = 6 * lineScale + v * minDim * 0.28;
          ctx.fillStyle = `${ac}${0.6 + v * 0.38})`;
          ctx.fillRect(i * bw + 1, baseLine - bh, bw - 2, bh);
          ctx.fillStyle = `rgba(255,255,255,${0.25 + v * 0.22})`;
          ctx.fillRect(i * bw + 1, baseLine + 3, bw - 2, bh * 0.42);
        }
        break;
      }
      case "horizon_bars": {
        const bars = 52; const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[i % 96] / 255) * this.sensitivity;
          const bh = 10 * lineScale + v * minDim * 0.32;
          ctx.fillStyle = i % 2 ? `${ac}0.86)` : "#ffffff";
          ctx.fillRect(i * bw + 2, cy - bh / 2, bw - 4, bh);
        }
        break;
      }
      case "bottom_glass_eq": {
        const bars = 48; const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[i % 96] / 255) * this.sensitivity;
          const bh = 12 * lineScale + v * h * 0.26;
          const g = ctx.createLinearGradient(0, h - bh, 0, h);
          g.addColorStop(0, "rgba(255,255,255,0.82)");
          g.addColorStop(1, `${ac}0.22)`);
          ctx.fillStyle = g;
          ctx.fillRect(i * bw + 2, h - bh, bw - 4, bh);
        }
        break;
      }
      case "heartbeat_ecg":
        ctx.strokeStyle = `${ac}0.95)`; ctx.lineWidth = 4 * lineScale;
        for (const oy of [-baseR * 1.48, baseR * 1.48]) {
          ctx.beginPath();
          for (let i = 0; i < 128; i++) {
            const x = (i / 127) * w;
            const v = ((this.timeData[i] - 128) / 128) * minDim * 0.22 * this.sensitivity;
            const y = cy + oy + v;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        break;
      case "ribbon_waveform":
        for (let r = 0; r < 3; r++) {
          ctx.strokeStyle = r === 0 ? "#ffffff" : (r === 1 ? `${ac}0.9)` : "rgba(139,92,246,0.82)");
          ctx.lineWidth = (4 - r) * lineScale;
          ctx.beginPath();
          for (let i = 0; i < 128; i++) {
            const x = (i / 127) * w;
            const v = ((this.timeData[i] - 128) / 128) * minDim * (0.28 - r * 0.05) * this.sensitivity;
            const y = h * 0.78 + Math.sin(i * 0.14 + this.t * 3 + r * 1.3) * 14 * lineScale + v;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        break;
      case "phonk_strobe": {
        const bars = 24;
        for (let i = 0; i < bars; i++) {
          const v = (this.freqData[(i * 3) % 90] / 255) * this.sensitivity;
          const len = 16 * lineScale + v * w * 0.16;
          const y = (i / bars) * h;
          ctx.fillStyle = `${ac}${0.45 + v * 0.5})`;
          ctx.fillRect(0, y, len, h / bars - 4 * lineScale);
          ctx.fillRect(w - len, y, len, h / bars - 4 * lineScale);
        }
        ctx.strokeStyle = `${ac}${0.3 + pulse * 0.65})`; ctx.lineWidth = (8 + pulse * 10) * lineScale;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        break;
      }
      case "mountain_eq": {
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let i = 0; i <= 64; i++) {
          const v = (this.freqData[(i * 2) % 96] / 255) * this.sensitivity;
          ctx.lineTo((i / 64) * w, h * 0.80 - v * minDim * 0.34);
        }
        ctx.lineTo(w, h); ctx.closePath();
        const mg = ctx.createLinearGradient(0, h * 0.45, 0, h);
        mg.addColorStop(0, `${ac}0.85)`); mg.addColorStop(1, "rgba(0,0,0,0.4)");
        ctx.fillStyle = mg; ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3 * lineScale; ctx.stroke();
        break;
      }
      case "center_split_bars": {
        const half = 30; const bh = (h * 0.55) / half;
        for (let i = 0; i < half; i++) {
          const v = (this.freqData[(i * 2) % 90] / 255) * this.sensitivity;
          const len = 10 * lineScale + v * w * 0.32;
          const y = h * 0.22 + i * bh;
          ctx.fillStyle = `${ac}${0.5 + v * 0.45})`;
          ctx.fillRect(cx - len, y, len * 2, bh * 0.62);
        }
        break;
      }
      case "seismograph_bass":
        ctx.strokeStyle = pulse > 0.3 ? "#ef4444" : `${ac}0.92)`;
        ctx.lineWidth = 3.5 * lineScale;
        ctx.beginPath();
        for (let i = 0; i < 160; i++) {
          const x = (i / 159) * w;
          const spike = ((this.timeData[i] - 128) / 128) * minDim * 0.36 * (0.4 + bass);
          const y = h * 0.74 + spike;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      case "bass_earthquake":
        ctx.strokeStyle = `rgba(239,68,68,${0.32 + pulse * 0.6})`; ctx.lineWidth = (6 + pulse * 9) * lineScale;
        ctx.beginPath(); ctx.arc(cx + shakeX * 1.4, cy, baseR * (1.28 + bass * 0.28), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(56,189,248,${0.32 + pulse * 0.6})`;
        ctx.beginPath(); ctx.arc(cx - shakeX * 1.4, cy, baseR * (1.28 + bass * 0.28), 0, Math.PI * 2); ctx.stroke();
        break;
      case "glitch_slice":
        if (pulse > 0.22 || bass > 0.42) {
          for (let i = 0; i < 7; i++) {
            const sy = Math.random() * h;
            const sh = (14 + Math.random() * 44) * lineScale;
            ctx.drawImage(this.canvas, 0, sy, w, sh, (Math.random() - 0.5) * 52 * lineScale, sy, w, sh);
          }
        }
        ctx.strokeStyle = `rgba(255,40,80,${0.4 + pulse * 0.4})`; ctx.lineWidth = 4 * lineScale;
        ctx.strokeRect(12 * lineScale, 12 * lineScale, w - 24 * lineScale, h - 24 * lineScale);
        break;
      case "cyber_hex":
        ctx.save(); ctx.translate(cx, cy);
        for (let k = 0; k < 4; k++) {
          ctx.save(); ctx.rotate(this.t * (k % 2 ? -0.25 : 0.35));
          ctx.strokeStyle = `${ac}${Math.max(0.2, 0.85 - k * 0.16)})`;
          ctx.lineWidth = (k === 0 ? 5 : 2.5) * lineScale;
          buildFramePath(ctx, "hex", baseR * (1.22 + k * 0.26) + bass * 22 * lineScale); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        break;
      case "lightning_arc":
        for (let b = 0; b < 12; b++) {
          const ang = (b / 12) * Math.PI * 2 + this.t * 1.1;
          const rS = baseR * 1.05; const rE = baseR * (1.45 + bass * 0.9 + pulse * 0.45);
          ctx.strokeStyle = `${ac}${0.7 + pulse * 0.3})`; ctx.lineWidth = (2.5 + pulse * 2.5) * lineScale;
          ctx.beginPath();
          for (let s = 0; s <= 5; s++) {
            const f = s / 5; const j = (s === 0 || s === 5) ? 0 : (Math.random() - 0.5) * 0.26;
            const px = cx + Math.cos(ang + j) * (rS + (rE - rS) * f);
            const py = cy + Math.sin(ang + j) * (rS + (rE - rS) * f);
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        break;
      case "laser_tunnel":
        ctx.strokeStyle = `${ac}${0.35 + bass * 0.45})`; ctx.lineWidth = (2 + pulse * 2.5) * lineScale;
        for (let i = 0; i < 28; i++) {
          const ang = (i / 28) * Math.PI * 2 + this.t * 0.35;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * baseR * 0.9, cy + Math.sin(ang) * baseR * 0.9);
          ctx.lineTo(cx + Math.cos(ang) * Math.max(w, h) * 0.9, cy + Math.sin(ang) * Math.max(w, h) * 0.9);
          ctx.stroke();
        }
        break;
      case "synthwave_grid": {
        const horiz = h * 0.62;
        ctx.strokeStyle = `${ac}${0.45 + bass * 0.4})`; ctx.lineWidth = 2 * lineScale;
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath(); ctx.moveTo(cx, horiz); ctx.lineTo(cx + i * w * 0.14, h); ctx.stroke();
        }
        for (let r = 0; r < 10; r++) {
          const p = ((r / 10) + this.t * (0.28 + bass * 0.4)) % 1;
          const y = horiz + Math.pow(p, 2.2) * (h - horiz);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
        break;
      }
      case "matrix_rain":
        ctx.font = `700 ${Math.round(18 * lineScale)}px "JetBrains Mono", monospace`;
        for (const d of this.matrixDrops) {
          d.y += d.sp * dt * (0.8 + bass * 2.4);
          if (d.y > 1.1) d.y = -0.1;
          ctx.fillStyle = `${ac}${0.65 + pulse * 0.3})`;
          ctx.fillText(Math.random() > 0.5 ? "1" : "0", d.x * w, d.y * h);
          ctx.fillStyle = `rgba(255,255,255,0.28)`;
          ctx.fillText(Math.random() > 0.5 ? "0" : "1", d.x * w, (d.y - 0.04) * h);
        }
        break;
      case "hud_radar":
        ctx.save(); ctx.translate(cx, cy);
        for (let i = 1; i <= 3; i++) {
          ctx.strokeStyle = `${ac}0.35)`; ctx.lineWidth = 2 * lineScale;
          ctx.beginPath(); ctx.arc(0, 0, baseR * (1.1 + i * 0.25), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.rotate(this.t * 1.4);
        ctx.fillStyle = `${ac}0.18)`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, baseR * 1.9, -0.5, 0.2); ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      case "prism_kaleido":
        ctx.save(); ctx.translate(cx, cy);
        for (let s = 0; s < 12; s++) {
          ctx.save(); ctx.rotate((s / 12) * Math.PI * 2 + this.t * 0.4);
          ctx.strokeStyle = s % 2 ? `${ac}0.78)` : "rgba(255,255,255,0.52)";
          ctx.lineWidth = 3 * lineScale;
          const sz = baseR * 0.65 + bass * 42 * lineScale;
          ctx.strokeRect(baseR * 1.15, -sz / 2, sz, sz);
          ctx.restore();
        }
        ctx.restore();
        break;
      case "starfield_warp":
        this._drawParticles(ctx, cx, cy, w, h, minDim, bass, pulse, "stars");
        break;
      case "ember_sparks":
        this._drawParticles(ctx, cx, cy, w, h, minDim, bass, pulse, "embers");
        break;
      case "liquid_orb":
        this._drawSmoothBlob(ctx, cx, cy, baseR * 1.18, minDim * 0.19, `${ac}0.28)`, `${ac}0.95)`, 0);
        break;
      case "prism_halo":
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + this.t * 0.65;
          const rr = baseR * 1.38 + bass * 42 * lineScale;
          ctx.save(); ctx.translate(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); ctx.rotate(ang + Math.PI / 4);
          const sz = (12 + (this.freqData[(i * 4) % 80] / 255) * 32) * lineScale;
          ctx.fillStyle = `${ac}0.82)`; ctx.fillRect(-sz / 2, -sz / 2, sz, sz); ctx.restore();
        }
        break;
      case "dot_orbit":
        for (let i = 0; i < 48; i++) {
          const ang = (i / 48) * Math.PI * 2 + this.t * (i % 2 ? 0.8 : -0.5);
          const v = (this.freqData[(i * 3) % 120] / 255) * this.sensitivity;
          const rr = baseR * (1.22 + (i % 3) * 0.22) + v * 60 * lineScale;
          ctx.fillStyle = i % 3 === 0 ? "#fff" : `${ac}${0.65 + v * 0.35})`;
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, (4 + v * 9) * lineScale, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case "solar_flare": {
        const sg = ctx.createRadialGradient(cx, cy, baseR * 0.7, cx, cy, baseR * (2.1 + bass * 0.8));
        sg.addColorStop(0, `rgba(255,190,60,${0.75 + pulse * 0.25})`);
        sg.addColorStop(0.5, `rgba(239,68,68,${0.32 + bass * 0.2})`);
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, baseR * 2.9, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.12, 72, minDim * 0.16, "#fbbf24", "#ef4444", this.t * 0.25);
        break;
      }
      case "aurora_sweep": {
        const ag = ctx.createLinearGradient(0, cy - minDim * 0.4, w, cy + minDim * 0.4);
        ag.addColorStop(0, `${ac}${0.28 + bass * 0.2})`);
        ag.addColorStop(0.5, `rgba(139,92,246,${0.25 + mid * 0.2})`);
        ag.addColorStop(1, `rgba(16,185,129,${0.22 + high * 0.2})`);
        ctx.fillStyle = ag;
        ctx.beginPath();
        for (let x = 0; x <= w; x += w / 28) {
          const y = cy + Math.sin(x * 0.008 + this.t * 1.8) * (70 * lineScale + bass * 120 * lineScale);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
        break;
      }
      case "snow_crystal":
        for (const st of this.stars) {
          st.y += 0.004 + bass * 0.015;
          if (st.y > 1) { st.y = -1; st.x = (Math.random() - 0.5) * 2; }
          ctx.fillStyle = `rgba(255,255,255,${0.4 + pulse * 0.45})`;
          ctx.beginPath(); ctx.arc(cx + st.x * w * 0.52, cy + st.y * h * 0.52, (2 + st.z * 5) * lineScale, 0, Math.PI * 2); ctx.fill();
        }
        break;
      default:
        ctx.lineWidth = 3 * lineScale;
        this._drawRadialBars(ctx, cx, cy, baseR * 1.1, 84, minDim * 0.2, `${ac}0.9)`, "#fff", this.t * 0.2);
    }

    ctx.restore();

    // 3. Center Image / Logo with 20 Distinct Beat Animations
    this._drawCenterLogo(ctx, cx, cy, baseR, lineScale, bass, pulse, rgb, ac);

    // 4. Custom Draggable Center Text with Beat Animation
    if (this.showTitle && (this.trackTitle.trim() || this.trackSub.trim())) {
      this._drawEditableText(ctx, w, h, minDim, lineScale, bass, pulse, rgb, ac);
    }

    ctx.restore();
  }

  _drawParticles(ctx, cx, cy, w, h, minDim, bass, pulse, mode) {
    const ls = minDim / 720;
    if (mode === "stars" || mode === "both") {
      const spd = 0.006 + bass * 0.025 + pulse * 0.02;
      for (const st of this.stars) {
        st.z -= spd;
        if (st.z <= 0.02) { st.x = (Math.random() - 0.5) * 2; st.y = (Math.random() - 0.5) * 2; st.z = 1; }
        const px = cx + (st.x / st.z) * minDim * 0.55;
        const py = cy + (st.y / st.z) * minDim * 0.55;
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.95, 1 - st.z)})`;
        ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, (1 - st.z) * (3.5 + pulse * 3) * ls), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (mode === "embers" || mode === "both") {
      for (const em of this.embers) {
        em.y -= em.sp * (1 + bass * 3.5);
        if (em.y < -0.05) { em.y = 1.05; em.x = Math.random(); }
        ctx.fillStyle = `hsla(${20 + em.hue},100%,62%,${0.45 + bass * 0.42})`;
        ctx.beginPath(); ctx.arc(em.x * w + Math.sin(this.t * 3 + em.hue) * 14 * ls, em.y * h, em.r * (0.7 + pulse * 0.7) * ls, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  _drawRings(ctx, cx, cy, baseR, minDim, dt, bass, ac) {
    const ls = minDim / 720;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.r += dt * (0.55 + bass * 0.65);
      rg.alpha -= dt * 0.85;
      if (rg.alpha <= 0.02) { this.rings.splice(i, 1); continue; }
      ctx.strokeStyle = `${ac}${rg.alpha})`;
      ctx.lineWidth = (rg.width * rg.alpha + 1) * ls;
      ctx.beginPath(); ctx.arc(cx, cy, baseR + rg.r * minDim * 0.55, 0, Math.PI * 2); ctx.stroke();
    }
  }

  _drawCenterLogo(ctx, cx, cy, baseR, ls, bass, pulse, rgb, ac) {
    let sx = 1, sy = 1, rot = 0, ox = 0, oy = 0, glowExtra = 0;
    const ca = this.centerAnimId;
    if (ca === "sub_pump") { sx = sy = 1 + bass * 0.16 + pulse * 0.12; }
    else if (ca === "tilt_bounce") { sx = sy = 1 + bass * 0.11; rot = Math.sin(this.t * 5) * (0.08 + pulse * 0.12); }
    else if (ca === "spin_pulse") { sx = sy = 1 + bass * 0.12 + pulse * 0.08; rot = this.t * 0.55; }
    else if (ca === "double_heart") { const b2 = Math.pow(Math.abs(Math.sin(this.t * 4.5)), 6); sx = sy = 1 + bass * 0.12 + b2 * 0.12 + pulse * 0.06; }
    else if (ca === "glow_surge") { sx = sy = 1 + bass * 0.08; glowExtra = 32 + bass * 42 + pulse * 48; }
    else if (ca === "glitch_jitter") { sx = sy = 1 + bass * 0.1; ox = (Math.random() - 0.5) * pulse * 22 * ls; oy = (Math.random() - 0.5) * pulse * 10 * ls; }
    else if (ca === "flip_float") { sx = 0.88 + 0.12 * Math.cos(this.t * 2.2); sy = 1 + bass * 0.1; }
    else if (ca === "pendulum") { rot = Math.sin(this.t * 2.6) * 0.22; oy = Math.abs(Math.cos(this.t * 2.6)) * 12 * ls; sx = sy = 1 + bass * 0.09; }
    else if (ca === "strobe_ring") { sx = sy = 1 + bass * 0.1 + pulse * 0.09; glowExtra = pulse > 0.35 ? 68 : 14; }
    else if (ca === "ripple_echo") {
      sx = sy = 1 + bass * 0.11;
      ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = `${ac}${0.55 * (1 - (this.t % 1))})`; ctx.lineWidth = 4 * ls;
      buildFramePath(ctx, this.centerShape, baseR * (1 + (this.t % 1) * 0.65)); ctx.stroke(); ctx.restore();
    } else if (ca === "levitate") { oy = Math.sin(this.t * 2.0) * 14 * ls; sx = sy = 1 + bass * 0.1; }
    else if (ca === "glass_shine") { sx = sy = 1 + bass * 0.1 + pulse * 0.06; glowExtra = 26; }
    else if (ca === "rgb_split") {
      sx = sy = 1 + bass * 0.12 + pulse * 0.08;
      ctx.save(); ctx.translate(cx - pulse * 10 * ls, cy); ctx.strokeStyle = "rgba(239,68,68,0.65)"; ctx.lineWidth = 4 * ls; buildFramePath(ctx, this.centerShape, baseR * sx); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(cx + pulse * 10 * ls, cy); ctx.strokeStyle = "rgba(56,189,248,0.65)"; ctx.lineWidth = 4 * ls; buildFramePath(ctx, this.centerShape, baseR * sx); ctx.stroke(); ctx.restore();
    } else if (ca === "slam_zoom") { sx = sy = 1 + Math.pow(pulse, 0.7) * 0.28 + bass * 0.08; }
    else if (ca === "turbo_spin") { rot = this.t * (1.2 + bass * 1.4); sx = sy = 1 + bass * 0.1; }
    else if (ca === "squash_stretch") { sx = 1 + pulse * 0.16; sy = 1 - pulse * 0.08 + bass * 0.12; }
    else if (ca === "orbit_sway") { ox = Math.cos(this.t * 2.0) * 12 * ls; oy = Math.sin(this.t * 2.0) * 10 * ls; sx = sy = 1 + bass * 0.1; }
    else if (ca === "drop_shake") { ox = (Math.random() - 0.5) * (bass * 12 + pulse * 18) * ls; oy = (Math.random() - 0.5) * (bass * 12 + pulse * 18) * ls; sx = sy = 1 + pulse * 0.14; }
    else if (ca === "halo_breathe") { sx = sy = 1 + Math.sin(this.t * 1.8) * 0.04 + bass * 0.06; glowExtra = 34; }
    else { sx = sy = 1 + bass * 0.17 + pulse * 0.14; rot = Math.sin(this.t * 4.2) * (0.04 + pulse * 0.09); ox = (Math.random() - 0.5) * pulse * 12 * ls; glowExtra = 24 + pulse * 44; }

    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);

    ctx.shadowColor = this.accent;
    ctx.shadowBlur = (22 + bass * 28 + glowExtra) * ls;
    ctx.fillStyle = "#0b0f19";
    buildFramePath(ctx, this.centerShape, baseR); ctx.fill();

    ctx.save();
    buildFramePath(ctx, this.centerShape, baseR - 5 * ls); ctx.clip();
    if (this.centerImg) {
      drawCoverImage(ctx, this.centerImg, baseR * 2, baseR * 2, 1.0, -baseR, -baseR);
    } else {
      const cg = ctx.createLinearGradient(-baseR, -baseR, baseR, baseR);
      cg.addColorStop(0, "#0f172a"); cg.addColorStop(1, "#1e293b");
      ctx.fillStyle = cg; ctx.fillRect(-baseR, -baseR, baseR * 2, baseR * 2);
      ctx.fillStyle = this.accent;
      ctx.font = `800 ${Math.round(baseR * 0.40)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("KRONOS", 0, -baseR * 0.08);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `600 ${Math.round(baseR * 0.14)}px "JetBrains Mono", monospace`;
      ctx.fillText("SOUND", 0, baseR * 0.28);
    }
    if (ca === "glass_shine") {
      const sxPos = ((this.t * 0.8) % 2 - 1) * baseR * 2.2;
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.rotate(-0.4);
      ctx.fillRect(sxPos, -baseR * 2, baseR * 0.45, baseR * 4);
    }
    ctx.restore();

    ctx.shadowBlur = (12 + pulse * 24) * ls;
    ctx.strokeStyle = pulse > 0.45 ? "#ffffff" : this.accent;
    ctx.lineWidth = (4 + pulse * 4) * ls;
    buildFramePath(ctx, this.centerShape, baseR); ctx.stroke();
    ctx.restore();
  }

  _drawEditableText(ctx, w, h, minDim, ls, bass, pulse, rgb, ac) {
    const st = TEXT_STYLES.find((x) => x.id === this.textStyleId) || TEXT_STYLES[0];
    let tx = this.textX * w;
    let ty = this.textY * h;
    let tScale = this.textSize;
    let tRot = 0;
    let glow = 14 * ls;
    const bm = this.textBeatMode;

    if (bm === "pulse") tScale *= 1 + bass * 0.10 + pulse * 0.08;
    else if (bm === "shake") { tx += (Math.random() - 0.5) * pulse * 18 * ls; ty += (Math.random() - 0.5) * pulse * 10 * ls; }
    else if (bm === "glow") glow = (22 + bass * 38 + pulse * 44) * ls;
    else if (bm === "float") ty += Math.sin(this.t * 2.1) * 10 * ls;
    else if (bm === "bounce") ty -= Math.abs(Math.sin(this.t * 4.5)) * (8 + pulse * 16) * ls;
    else if (bm === "tilt") tRot = Math.sin(this.t * 4.0) * (0.05 + pulse * 0.06);
    else if (bm === "glitch" && pulse > 0.25) tx += (Math.random() - 0.5) * 18 * ls;

    const titleFont = `${st.weight} ${Math.round(minDim * 0.055 * tScale)}px ${st.family}`;
    const subFont = `600 ${Math.round(minDim * 0.023 * tScale)}px "JetBrains Mono", monospace`;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(tRot);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Optional frosted glass pill behind the custom center text
    if (this.textGlassBg) {
      ctx.font = titleFont;
      const tw = ctx.measureText(this.trackTitle || "").width;
      ctx.font = subFont;
      const sw = ctx.measureText(this.trackSub || "").width;
      const padX = 28 * ls;
      const boxW = Math.max(tw, sw) + padX * 2;
      const boxH = (this.trackSub.trim() ? 0.118 : 0.082) * minDim * tScale;
      drawGlassPanel(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 18 * ls, rgb, pulse);
    }

    const titleY = this.trackSub.trim() ? -minDim * 0.017 * tScale : 0;
    const subY = minDim * 0.028 * tScale;

    if (this.trackTitle.trim()) {
      ctx.font = titleFont;
      if (bm === "glitch" && pulse > 0.25) {
        ctx.fillStyle = "rgba(239,68,68,0.75)";
        ctx.fillText(this.trackTitle, -4 * ls, titleY);
        ctx.fillStyle = "rgba(56,189,248,0.75)";
        ctx.fillText(this.trackTitle, 4 * ls, titleY);
      }
      ctx.shadowColor = bm === "glow" ? this.accent : "rgba(0,0,0,0.85)";
      ctx.shadowBlur = glow;
      if (st.outline) {
        ctx.strokeStyle = this.accent;
        ctx.lineWidth = 3 * ls;
        ctx.strokeText(this.trackTitle, 0, titleY);
        ctx.fillStyle = this.textColor;
        ctx.fillText(this.trackTitle, 0, titleY);
      } else {
        ctx.fillStyle = this.textColor;
        ctx.fillText(this.trackTitle, 0, titleY);
      }
    }

    if (this.trackSub.trim()) {
      ctx.font = subFont;
      ctx.shadowBlur = 8 * ls;
      ctx.fillStyle = this.accent;
      ctx.fillText(this.trackSub, 0, subY);
    }

    ctx.restore();
  }

  startRecording() {
    if (this.recorder && this.recorder.state === "recording") return;
    if (typeof MediaRecorder === "undefined" || !this.canvas.captureStream) {
      throw new Error("Video recording is not supported in this browser.");
    }
    this.connectAudio();
    const q = EXPORT_QUALITIES.find((x) => x.id === this.exportQualityId) || EXPORT_QUALITIES[0];

    // Switch backing canvas cleanly to target export resolution (4K / 1440p / 1080p / 720p)
    try { this._applyExportResolution(q); } catch { this._restorePreviewResolution(); }

    const videoStream = this.canvas.captureStream(q.fps);
    const tracks = [...videoStream.getVideoTracks()];
    if (this.mediaDest) tracks.push(...this.mediaDest.stream.getAudioTracks());
    const combined = new MediaStream(tracks);

    const candidates = [
      { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
      { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
      { mime: "video/mp4", ext: "mp4" },
      { mime: "video/webm", ext: "webm" },
    ];
    const picked = candidates.find((c) => {
      try { return MediaRecorder.isTypeSupported(c.mime); } catch { return false; }
    }) || { mime: "", ext: "webm" };

    const recOpts = { videoBitsPerSecond: q.bitrate };
    if (picked.mime) recOpts.mimeType = picked.mime;

    this.recordedChunks = [];
    this.recorder = new MediaRecorder(combined, recOpts);
    this.recStartedAt = Date.now();

    const actualW = this.canvas.width;
    const actualH = this.canvas.height;

    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.recordedChunks.push(ev.data);
    };
    this.recorder.onstop = () => {
      clearInterval(this.recTimer);
      const blob = new Blob(this.recordedChunks, { type: picked.mime || "video/webm" });
      if (this.lastVideoUrl) {
        try { URL.revokeObjectURL(this.lastVideoUrl); } catch {}
      }
      this.lastVideoBlob = blob;
      this.lastVideoUrl = URL.createObjectURL(blob);
      const slug = (this.trackTitle || "KRONOS").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 28);
      this.lastVideoName = `${slug}_${q.short.replace(/\s+/g, "")}_${this.ratio.replace(":", "x")}.${picked.ext}`;
      this.lastVideoMeta = {
        sizeBytes: blob.size,
        resolution: `${actualW}×${actualH}`,
        fps: q.fps,
        ext: picked.ext.toUpperCase(),
        durationSec: Math.round((Date.now() - this.recStartedAt) / 1000),
      };
      this._restorePreviewResolution();
      // Auto-trigger immediate download
      this.downloadLastVideo();
      this.onRecordState?.(false, this.lastVideoMeta, 0);
    };

    this.recorder.start(250);
    this.onRecordState?.(true, { resolution: `${actualW}×${actualH}`, fps: q.fps }, 0);
    this.recTimer = setInterval(() => {
      const elapsed = Math.round((Date.now() - this.recStartedAt) / 1000);
      this.onRecordState?.(true, { resolution: `${actualW}×${actualH}`, fps: q.fps }, elapsed);
    }, 500);
  }

  stopRecording() {
    if (this.recorder && this.recorder.state === "recording") {
      this.recorder.stop();
    }
  }

  downloadLastVideo() {
    if (!this.lastVideoUrl) return false;
    const a = document.createElement("a");
    a.href = this.lastVideoUrl;
    a.download = this.lastVideoName || "KRONOS_VIDEO.webm";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }
}
