/* KRONOS SOUND — Beat-Reactive 9:16 & 16:9 Visualizer & Video Studio
 *
 * 18 distinct visualizer animations + 12 distinct center-image beat animations
 * synced in real time to Web Audio AnalyserNode bass/mid/high energy.
 * Works smoothly on mobile & PC with zero external dependencies, and supports
 * direct browser WebM video recording with audio.
 */

export const VISUALIZER_ANIMATIONS = [
  { id: "kronos_supernova", name: "01 · KRONOS Supernova (All-In)" },
  { id: "radial_spectrum", name: "02 · Radial Neon Spectrum" },
  { id: "shockwave_rings", name: "03 · Shockwave Pulse Rings" },
  { id: "twin_mirror", name: "04 · Twin Mirror Wave Bars" },
  { id: "bass_earthquake", name: "05 · Bass Earthquake + RGB" },
  { id: "cyber_hex", name: "06 · Cyber Hexagon Matrix" },
  { id: "lightning_arc", name: "07 · Electric Lightning Arc" },
  { id: "starfield_warp", name: "08 · Starfield Hyperwarp" },
  { id: "liquid_orb", name: "09 · Liquid Plasma Orb" },
  { id: "laser_tunnel", name: "10 · Laser Tunnel Vortex" },
  { id: "glitch_slice", name: "11 · Glitch Slice Montage" },
  { id: "gold_vinyl", name: "12 · Gold Vinyl Turntable" },
  { id: "heartbeat_ecg", name: "13 · Dual Heartbeat ECG" },
  { id: "ember_sparks", name: "14 · Ember Fire Sparks" },
  { id: "prism_halo", name: "15 · Prism Diamond Halo" },
  { id: "dot_orbit", name: "16 · Circular Dot Orbit" },
  { id: "phonk_strobe", name: "17 · Phonk Strobe Bars" },
  { id: "aurora_sweep", name: "18 · Aurora Gradient Sweep" },
];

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
];

function drawCoverImage(ctx, img, w, h, zoom = 1, offX = 0, offY = 0) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) * 0.5 + offX;
  const dy = (h - dh) * 0.5 + offY;
  ctx.drawImage(img, dx, dy, dw, dh);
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
    const x = -s / 2;
    const y = -s / 2;
    const rad = r * 0.32;
    ctx.roundRect(x, y, s, s, rad);
  } else if (shape === "hex") {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * r * 1.06;
      const py = Math.sin(a) * r * 1.06;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
}

export class KronosVisualizer {
  constructor(canvas, audioEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audioEl = audioEl;

    this.ratio = "9:16"; // "9:16" | "16:9"
    this.animId = "kronos_supernova";
    this.centerAnimId = "combo_beast";
    this.centerShape = "circle"; // "circle" | "rounded" | "hex"
    this.accent = "#38bdf8";
    this.bgBlur = 4;
    this.bgDim = 0.42;
    this.centerScale = 1.0;
    this.sensitivity = 1.15;
    this.autoCycle = false;
    this.showTitle = true;
    this.trackTitle = "KRONOS SOUND";
    this.trackSub = "SIGNATURE MONTAGE";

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

    // Pooled particle states (zero per-frame GC allocations!)
    this.stars = Array.from({ length: 110 }, () => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random(),
    }));
    this.embers = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      sp: 0.002 + Math.random() * 0.007,
      r: 1.5 + Math.random() * 4.5,
      hue: Math.random() * 40,
    }));
    this.rings = [];
    this.recorder = null;
    this.recordedChunks = [];
    this.onRecordState = null;

    this.setRatio("9:16");
  }

  setRatio(ratio) {
    this.ratio = ratio === "16:9" ? "16:9" : "9:16";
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

  setBgImage(file) {
    if (!file) {
      this.bgImg = null;
      if (!this.running) this.renderFrame(0.016);
      return Promise.resolve(false);
    }
    return this._loadImg(file).then((img) => {
      this.bgImg = img;
      if (!this.running) this.renderFrame(0.016);
      return true;
    });
  }

  setCenterImage(file) {
    if (!file) {
      this.centerImg = null;
      if (!this.running) this.renderFrame(0.016);
      return Promise.resolve(false);
    }
    return this._loadImg(file).then((img) => {
      this.centerImg = img;
      if (!this.running) this.renderFrame(0.016);
      return true;
    });
  }

  _loadImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Could not load image."));
      };
      img.src = url;
    });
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
      // Gentle living idle breathing wave so preview stays gorgeous even paused
      const ph = this.t * 2.2;
      bass = 0.14 + 0.08 * Math.sin(ph);
      mid = 0.10 + 0.06 * Math.cos(ph * 1.3);
      high = 0.07 + 0.04 * Math.sin(ph * 2.1);
      for (let i = 0; i < this.freqData.length; i++) {
        this.freqData[i] = Math.max(0, Math.min(255, Math.floor((0.18 + 0.14 * Math.sin(ph + i * 0.22)) * 255)));
        this.timeData[i] = Math.floor(128 + 18 * Math.sin(ph * 2 + i * 0.14));
      }
    }

    bass = Math.min(1.5, bass);
    mid = Math.min(1.4, mid);
    high = Math.min(1.3, high);

    this.smoothBass += (bass - this.smoothBass) * Math.min(1, dt * 16);
    this.smoothMid += (mid - this.smoothMid) * Math.min(1, dt * 12);

    const delta = bass - this.prevBass;
    this.prevBass = bass;
    if (isPlaying && delta > 0.075 && bass > 0.34) {
      this.beatPulse = Math.min(1.25, this.beatPulse + 0.72);
      if (this.rings.length < 10) this.rings.push({ r: 0.12, alpha: 0.92, width: 5 });
    }
    this.beatPulse *= Math.pow(0.06, dt);

    if (this.autoCycle && isPlaying && this.t - this.lastCycleAt > 8.0) {
      this.lastCycleAt = this.t;
      const idx = VISUALIZER_ANIMATIONS.findIndex((a) => a.id === this.animId);
      this.animId = VISUALIZER_ANIMATIONS[(idx + 1) % VISUALIZER_ANIMATIONS.length].id;
      const cIdx = CENTER_ANIMATIONS.findIndex((a) => a.id === this.centerAnimId);
      this.centerAnimId = CENTER_ANIMATIONS[(cIdx + 1) % CENTER_ANIMATIONS.length].id;
    }

    return { bass: this.smoothBass, mid: this.smoothMid, high, pulse: this.beatPulse, isPlaying };
  }

  renderFrame(dt = 0.016) {
    this.t += dt;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w * 0.5;
    const cy = this.ratio === "9:16" ? h * 0.48 : h * 0.50;
    const minDim = Math.min(w, h);
    const { bass, mid, high, pulse } = this._sampleEnergy(dt);
    const rgb = hexToRgb(this.accent);
    const accentGlow = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b},`;

    const shakeMag = (this.animId === "bass_earthquake" || this.animId === "kronos_supernova" || this.animId === "glitch_slice")
      ? (pulse * 14 + bass * 4)
      : pulse * 5.5;
    const shakeX = (Math.random() - 0.5) * shakeMag;
    const shakeY = (Math.random() - 0.5) * shakeMag;
    const bgZoom = 1.04 + bass * 0.085 + pulse * 0.055;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // 1. BACKGROUND (Uploaded image beating with bass OR rich Kronos procedural dark canvas)
    if (this.bgImg) {
      ctx.save();
      if (this.bgBlur > 0) ctx.filter = `blur(${this.bgBlur}px) saturate(${1 + bass * 0.45}) contrast(${1 + pulse * 0.14})`;
      drawCoverImage(ctx, this.bgImg, w, h, bgZoom, shakeX, shakeY);
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(cx, cy, minDim * 0.08, cx, cy, Math.max(w, h) * 0.78);
      grad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.22 + bass * 0.25})`);
      grad.addColorStop(0.55, "#0a0e19");
      grad.addColorStop(1, "#030408");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Dynamic dim overlay & beat vignette
    ctx.fillStyle = `rgba(3, 5, 10, ${Math.max(0.08, this.bgDim - pulse * 0.14)})`;
    ctx.fillRect(0, 0, w, h);

    // Flash on heavy kick drops
    if (pulse > 0.35) {
      ctx.fillStyle = `${accentGlow} ${(pulse - 0.35) * 0.16})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. VISUALIZER ANIMATION LAYER (18 distinct animations!)
    const baseR = minDim * 0.205 * this.centerScale;
    const id = this.animId;
    ctx.save();
    ctx.translate(shakeX * 0.6, shakeY * 0.6);

    if (id === "aurora_sweep" || id === "kronos_supernova") {
      const aGrad = ctx.createLinearGradient(0, cy - minDim * 0.4, w, cy + minDim * 0.4);
      aGrad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.18 + bass * 0.18})`);
      aGrad.addColorStop(0.5, `rgba(139, 92, 246, ${0.16 + mid * 0.2})`);
      aGrad.addColorStop(1, `rgba(239, 68, 68, ${0.10 + pulse * 0.18})`);
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = cy + Math.sin(x * 0.008 + this.t * 1.8) * (70 + bass * 110);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }

    if (id === "starfield_warp" || id === "kronos_supernova") {
      const spd = (0.006 + bass * 0.025 + pulse * 0.02);
      for (const st of this.stars) {
        st.z -= spd;
        if (st.z <= 0.02) {
          st.x = (Math.random() - 0.5) * 2;
          st.y = (Math.random() - 0.5) * 2;
          st.z = 1;
        }
        const px = cx + (st.x / st.z) * minDim * 0.55;
        const py = cy + (st.y / st.z) * minDim * 0.55;
        const sz = (1 - st.z) * (3.5 + pulse * 3);
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.95, 1 - st.z)})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, sz), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (id === "ember_sparks" || id === "kronos_supernova") {
      for (const em of this.embers) {
        em.y -= em.sp * (1 + bass * 3.5);
        if (em.y < -0.05) {
          em.y = 1.05;
          em.x = Math.random();
        }
        const px = em.x * w + Math.sin(this.t * 3 + em.hue) * 14;
        const py = em.y * h;
        ctx.fillStyle = `hsla(${20 + em.hue}, 100%, 62%, ${0.45 + bass * 0.4})`;
        ctx.beginPath();
        ctx.arc(px, py, em.r * (0.7 + pulse * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (id === "laser_tunnel") {
      ctx.strokeStyle = `${accentGlow} ${0.28 + bass * 0.42})`;
      ctx.lineWidth = 2 + pulse * 2.5;
      const rays = 24;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + this.t * 0.35;
        const inner = baseR * (0.9 + bass * 0.25);
        const outer = Math.max(w, h) * 0.85;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
        ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
        ctx.stroke();
      }
    }

    if (id === "shockwave_rings" || id === "kronos_supernova") {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.r += dt * (0.55 + bass * 0.65);
        rg.alpha -= dt * 0.85;
        if (rg.alpha <= 0.02) {
          this.rings.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `${accentGlow} ${rg.alpha})`;
        ctx.lineWidth = rg.width * rg.alpha + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + rg.r * minDim * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (id === "radial_spectrum" || id === "kronos_supernova") {
      const bars = 96;
      for (let i = 0; i < bars; i++) {
        const v = (this.freqData[(i * 2) % this.freqData.length] / 255) * this.sensitivity;
        const barLen = 10 + v * minDim * 0.22;
        const ang = (i / bars) * Math.PI * 2 - Math.PI / 2 + this.t * 0.25;
        const r0 = baseR * 1.08 + bass * 16;
        const x0 = cx + Math.cos(ang) * r0;
        const y0 = cy + Math.sin(ang) * r0;
        const x1 = cx + Math.cos(ang) * (r0 + barLen);
        const y1 = cy + Math.sin(ang) * (r0 + barLen);
        ctx.strokeStyle = i % 2 === 0 ? `${accentGlow} ${0.72 + v * 0.28})` : `rgba(255,255,255,${0.48 + v * 0.42})`;
        ctx.lineWidth = Math.max(2.5, (minDim / bars) * 0.46);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }

    if (id === "twin_mirror") {
      const bars = 64;
      const bw = w / bars;
      const baseLine = h * 0.82;
      for (let i = 0; i < bars; i++) {
        const v = (this.freqData[i % this.freqData.length] / 255) * this.sensitivity;
        const bh = 6 + v * minDim * 0.28;
        ctx.fillStyle = `${accentGlow} ${0.55 + v * 0.42})`;
        ctx.fillRect(i * bw + 1, baseLine - bh, bw - 2, bh);
        ctx.fillStyle = `rgba(255,255,255,${0.25 + v * 0.25})`;
        ctx.fillRect(i * bw + 1, baseLine + 3, bw - 2, bh * 0.45);
      }
    }

    if (id === "cyber_hex") {
      ctx.save();
      ctx.translate(cx, cy);
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.rotate(this.t * (k % 2 === 0 ? 0.35 : -0.25) + k * 0.2);
        const rad = baseR * (1.22 + k * 0.26) + bass * 22;
        ctx.strokeStyle = `${accentGlow} ${Math.max(0.18, 0.78 - k * 0.16)})`;
        ctx.lineWidth = k === 0 ? 5 : 2.5;
        buildFramePath(ctx, "hex", rad);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    if (id === "lightning_arc") {
      const bolts = 10;
      for (let b = 0; b < bolts; b++) {
        const ang = (b / bolts) * Math.PI * 2 + this.t * 1.1;
        const rStart = baseR * 1.05;
        const rEnd = baseR * (1.45 + bass * 0.85 + pulse * 0.4);
        ctx.strokeStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${0.65 + pulse * 0.35})`;
        ctx.lineWidth = 2.5 + pulse * 2;
        ctx.beginPath();
        for (let s = 0; s <= 5; s++) {
          const frac = s / 5;
          const jitter = s === 0 || s === 5 ? 0 : (Math.random() - 0.5) * 0.26;
          const rr = rStart + (rEnd - rStart) * frac;
          const px = cx + Math.cos(ang + jitter) * rr;
          const py = cy + Math.sin(ang + jitter) * rr;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    if (id === "liquid_orb") {
      const pts = 64;
      ctx.fillStyle = `${accentGlow} ${0.28 + bass * 0.25})`;
      ctx.strokeStyle = `${accentGlow} 0.9)`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const v = (this.freqData[(i * 2) % 90] / 255) * this.sensitivity;
        const rr = baseR * 1.16 + Math.sin(a * 5 + this.t * 3) * 14 + v * 72;
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (id === "glitch_slice" && this.bgImg && (pulse > 0.25 || bass > 0.45)) {
      for (let i = 0; i < 6; i++) {
        const sy = Math.random() * h;
        const sh = 12 + Math.random() * 44;
        const sxShift = (Math.random() - 0.5) * (45 * pulse + 18);
        ctx.drawImage(this.canvas, 0, sy, w, sh, sxShift, sy, w, sh);
      }
      ctx.strokeStyle = `rgba(255,40,80,${0.32 + pulse * 0.3})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(12, 12, w - 24, h - 24);
    }

    if (id === "gold_vinyl") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.t * 0.95);
      for (let i = 0; i < 9; i++) {
        ctx.strokeStyle = i % 2 === 0 ? `rgba(234,179,8,${0.25 + bass * 0.35})` : "rgba(255,255,255,0.12)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * (1.12 + i * 0.11) + bass * 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (id === "heartbeat_ecg") {
      ctx.strokeStyle = `${accentGlow} 0.92)`;
      ctx.lineWidth = 4;
      for (const offsetY of [-baseR * 1.45, baseR * 1.45]) {
        ctx.beginPath();
        for (let i = 0; i < 128; i++) {
          const x = (i / 127) * w;
          const v = ((this.timeData[i] - 128) / 128) * minDim * 0.22 * this.sensitivity;
          const y = cy + offsetY + v;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    if (id === "prism_halo") {
      const count = 16;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + this.t * 0.65;
        const rr = baseR * 1.38 + bass * 38;
        ctx.save();
        ctx.translate(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
        ctx.rotate(ang + Math.PI / 4);
        const s = 10 + (this.freqData[(i * 4) % 80] / 255) * 28;
        ctx.fillStyle = `${accentGlow} 0.78)`;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.restore();
      }
    }

    if (id === "dot_orbit") {
      const count = 48;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + this.t * (i % 2 ? 0.8 : -0.5);
        const v = (this.freqData[(i * 3) % 120] / 255) * this.sensitivity;
        const rr = baseR * (1.22 + (i % 3) * 0.22) + v * 58;
        ctx.fillStyle = i % 3 === 0 ? "#ffffff" : `${accentGlow} ${0.65 + v * 0.35})`;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 3.5 + v * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (id === "phonk_strobe") {
      const bars = 24;
      for (let i = 0; i < bars; i++) {
        const v = (this.freqData[(i * 3) % 90] / 255) * this.sensitivity;
        const len = 18 + v * w * 0.16;
        const y = (i / bars) * h;
        ctx.fillStyle = `${accentGlow} ${0.42 + v * 0.5})`;
        ctx.fillRect(0, y, len, h / bars - 4);
        ctx.fillRect(w - len, y, len, h / bars - 4);
      }
      ctx.strokeStyle = `${accentGlow} ${0.3 + pulse * 0.65})`;
      ctx.lineWidth = 8 + pulse * 10;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }

    if (id === "bass_earthquake") {
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.28 + pulse * 0.55})`;
      ctx.lineWidth = 6 + pulse * 8;
      ctx.beginPath();
      ctx.arc(cx + shakeX * 1.4, cy, baseR * (1.26 + bass * 0.28), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.28 + pulse * 0.55})`;
      ctx.beginPath();
      ctx.arc(cx - shakeX * 1.4, cy, baseR * (1.26 + bass * 0.28), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // 3. CENTER IMAGE WITH 12 DISTINCT BEAT ANIMATIONS
    let cScale = 1;
    let cRot = 0;
    let cOx = 0;
    let cOy = 0;
    let cScaleX = 1;
    let glowExtra = 0;
    const ca = this.centerAnimId;

    if (ca === "sub_pump") {
      cScale = 1 + bass * 0.16 + pulse * 0.12;
    } else if (ca === "tilt_bounce") {
      cScale = 1 + bass * 0.11;
      cRot = Math.sin(this.t * 5) * (0.08 + pulse * 0.12);
    } else if (ca === "spin_pulse") {
      cScale = 1 + bass * 0.12 + pulse * 0.08;
      cRot = this.t * 0.55;
    } else if (ca === "double_heart") {
      const beat2 = Math.pow(Math.abs(Math.sin(this.t * 4.5)), 6);
      cScale = 1 + bass * 0.12 + beat2 * 0.12 + pulse * 0.06;
    } else if (ca === "glow_surge") {
      cScale = 1 + bass * 0.08;
      glowExtra = 32 + bass * 42 + pulse * 48;
    } else if (ca === "glitch_jitter") {
      cScale = 1 + bass * 0.1;
      cOx = (Math.random() - 0.5) * (pulse * 22);
      cOy = (Math.random() - 0.5) * (pulse * 10);
    } else if (ca === "flip_float") {
      cScaleX = 0.88 + 0.12 * Math.cos(this.t * 2.2);
      cScale = 1 + bass * 0.1;
    } else if (ca === "pendulum") {
      cRot = Math.sin(this.t * 2.6) * 0.22;
      cOy = Math.abs(Math.cos(this.t * 2.6)) * 12;
      cScale = 1 + bass * 0.09;
    } else if (ca === "strobe_ring") {
      cScale = 1 + bass * 0.1 + pulse * 0.09;
      glowExtra = pulse > 0.35 ? 65 : 14;
    } else if (ca === "ripple_echo") {
      cScale = 1 + bass * 0.11;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = `${accentGlow} ${0.55 * (1 - (this.t % 1))})`;
      ctx.lineWidth = 4;
      buildFramePath(ctx, this.centerShape, baseR * (1 + (this.t % 1) * 0.65));
      ctx.stroke();
      ctx.restore();
    } else if (ca === "levitate") {
      cOy = Math.sin(this.t * 2.0) * 14;
      cScale = 1 + bass * 0.1;
    } else {
      // combo_beast
      cScale = 1 + bass * 0.17 + pulse * 0.14;
      cRot = Math.sin(this.t * 4.2) * (0.04 + pulse * 0.09);
      cOx = (Math.random() - 0.5) * (pulse * 12);
      glowExtra = 24 + pulse * 44;
    }

    ctx.save();
    ctx.translate(cx + cOx, cy + cOy);
    ctx.rotate(cRot);
    ctx.scale(cScale * cScaleX, cScale);

    // Outer glow ring
    ctx.shadowColor = this.accent;
    ctx.shadowBlur = 22 + bass * 28 + glowExtra;
    ctx.fillStyle = "#0b0f19";
    buildFramePath(ctx, this.centerShape, baseR);
    ctx.fill();

    // Clip and render center artwork (or KRONOS emblem if none uploaded yet)
    ctx.save();
    buildFramePath(ctx, this.centerShape, baseR - 5);
    ctx.clip();
    if (this.centerImg) {
      drawCoverImage(ctx, this.centerImg, baseR * 2, baseR * 2, 1.0, -baseR, -baseR);
    } else {
      const cg = ctx.createLinearGradient(-baseR, -baseR, baseR, baseR);
      cg.addColorStop(0, "#0f172a");
      cg.addColorStop(1, "#1e293b");
      ctx.fillStyle = cg;
      ctx.fillRect(-baseR, -baseR, baseR * 2, baseR * 2);
      ctx.fillStyle = this.accent;
      ctx.font = `800 ${Math.round(baseR * 0.42)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("KRONOS", 0, -baseR * 0.08);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `600 ${Math.round(baseR * 0.14)}px "JetBrains Mono", monospace`;
      ctx.fillText("SOUND", 0, baseR * 0.28);
    }
    ctx.restore();

    // Crisp illuminated border
    ctx.shadowBlur = 12 + pulse * 24;
    ctx.strokeStyle = pulse > 0.45 ? "#ffffff" : this.accent;
    ctx.lineWidth = 4 + pulse * 4;
    buildFramePath(ctx, this.centerShape, baseR);
    ctx.stroke();
    ctx.restore();

    // 4. Optional Title & Branding Overlay
    if (this.showTitle) {
      const titleY = this.ratio === "9:16" ? h * 0.84 : h * 0.88;
      ctx.save();
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 ${Math.round(minDim * 0.052)}px "Space Grotesk", sans-serif`;
      ctx.fillText((this.trackTitle || "KRONOS SOUND").slice(0, 34), cx, titleY);
      ctx.fillStyle = this.accent;
      ctx.font = `600 ${Math.round(minDim * 0.022)}px "JetBrains Mono", monospace`;
      ctx.fillText((this.trackSub || "SIGNATURE MONTAGE").slice(0, 42), cx, titleY + minDim * 0.036);
      ctx.restore();
    }

    ctx.restore();
  }

  startRecording() {
    if (this.recorder && this.recorder.state === "recording") return;
    if (typeof MediaRecorder === "undefined" || !this.canvas.captureStream) {
      throw new Error("Video recording is not supported in this browser.");
    }
    this.connectAudio();
    const videoStream = this.canvas.captureStream(30);
    const tracks = [...videoStream.getVideoTracks()];
    if (this.mediaDest) {
      tracks.push(...this.mediaDest.stream.getAudioTracks());
    }
    const combined = new MediaStream(tracks);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : (MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus") ? "video/webm;codecs=vp8,opus" : "video/webm");
    this.recordedChunks = [];
    this.recorder = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 4500000 });
    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.recordedChunks.push(ev.data);
    };
    this.recorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `KRONOS_${this.ratio.replace(":", "x")}_${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      this.onRecordState?.(false);
    };
    this.recorder.start(250);
    this.onRecordState?.(true);
  }

  stopRecording() {
    if (this.recorder && this.recorder.state === "recording") {
      this.recorder.stop();
    }
  }
}
