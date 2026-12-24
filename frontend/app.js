/* KRONOS SOUND — Studio Client Logic (Python FastAPI + Seamless Vercel Browser Fallback) */
import {
  generateOriginalInBrowser,
  generateRemixInBrowser,
  getBrowserConfig,
  getBrowserSoundLibrary,
} from "./studio-engine.js";
import {
  CENTER_ANIMATIONS,
  EXPORT_QUALITIES,
  KronosVisualizer,
  TEXT_BEAT_MODES,
  TEXT_STYLES,
  VISUALIZER_ANIMATIONS,
} from "./visualizer.js";

let visualizer = null;
let localVizAudioUrl = null;

const API_BASE_KEY = "kronos_api_base";

const state = {
  config: null,
  runtimeMode: "python_api", // "python_api" | "browser_dsp"
  apiBase: (localStorage.getItem(API_BASE_KEY) || "").replace(/\/+$/, ""),
  mode: "original", // "original" | "remix"
  presetId: "phonk_mashup_og",
  durationSeconds: 120,
  variations: 3,
  qualityId: "studio",
  autoDirection: true,
  controls: {
    speed_mode: "normal",
    bass_level: 100,
    distortion_level: 70,
    reverb_level: 45,
    beat_level: 90,
    fx_level: 80,
  },
  uploadFiles: [], // 1 continuous song OR 2–6 mashup parts
  tracks: [],
  filter: "all",
  activeJobId: null,
  pollTimer: null,
  playingTrackId: null,
  openCaptions: new Set(),
  lastTrackIdsKey: "",
  lastCopyAnnouncement: "",
};

function apiUrl(path) {
  return state.apiBase ? `${state.apiBase}${path}` : path;
}

const audioEl = document.getElementById("globalAudio");
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function fmtTime(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function fmtSize(bytes) {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function announce(text) {
  const live = $("#a11yLive");
  if (!live) return;
  let msg = text;
  if (msg === state.lastCopyAnnouncement) msg += "\u00A0";
  state.lastCopyAnnouncement = msg;
  live.textContent = "";
  requestAnimationFrame(() => {
    live.textContent = msg;
  });
}

function showToast(message, kind = "ok") {
  const stack = $("#toastStack");
  const toast = document.createElement("div");
  toast.className = `toast ${kind}`;
  toast.setAttribute("role", "status");
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" class="toast-close" aria-label="Dismiss notification">×</button>`;
  toast.querySelector(".toast-close").addEventListener("click", () => toast.remove());
  stack.appendChild(toast);
  announce(message);
  setTimeout(() => {
    if (!toast.contains(document.activeElement)) toast.remove();
  }, 4200);
}

async function copyText(text, btn) {
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    const prev = document.activeElement;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;inset-block-start:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    prev?.focus?.({ preventScroll: true });
  }

  if (btn) {
    const orig = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = orig;
    if (ok) {
      btn.setAttribute("data-copied", "");
      btn.textContent = "Copied ✓";
    } else {
      btn.textContent = "Failed";
    }
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.removeAttribute("data-copied");
      btn.textContent = orig;
    }, 1800);
  }
  announce(ok ? "Copied to clipboard" : "Copy failed");
  if (!ok) showToast("Clipboard copy failed. Please select and copy manually.", "err");
}

function updateCta() {
  const btnText = $("#generateBtnText");
  const hint = $("#ctaHint");
  const qProf = state.config?.quality_profiles.find((q) => q.id === state.qualityId);
  const qLabel = qProf
    ? (state.runtimeMode === "browser_dsp"
        ? `${qProf.wav_bits}-bit WAV`
        : `${qProf.wav_bits}-bit WAV · ${qProf.mp3_bitrate} MP3`)
    : "WAV";
  const durStr = fmtTime(state.durationSeconds);
  const v = state.variations;
  if (state.mode === "original") {
    btnText.textContent = "GENERATE PHONK MASHUP";
    hint.textContent = `Creates ${v} full-length ${durStr} track${v > 1 ? "s" : ""} (${qLabel}) with real beats, ${speedLabel()}, & English captions.`;
  } else {
    btnText.textContent = state.uploadFiles.length > 1 ? "GENERATE SONG MASHUP" : "GENERATE MONTAGE REMIX";
    if (state.uploadFiles.length === 1) {
      hint.textContent = `Remixes '${state.uploadFiles[0].name}' continuously into ${v} full-length ${durStr} version${v > 1 ? "s" : ""} (${qLabel}).`;
    } else if (state.uploadFiles.length > 1) {
      hint.textContent = `Mashes up ${state.uploadFiles.length} uploaded song parts into ${v} full-length ${durStr} phonk cut${v > 1 ? "s" : ""} (${qLabel}).`;
    } else {
      hint.textContent = `Upload 1–6 song parts first to create ${v} full-length ${durStr} remix/mashup version${v > 1 ? "s" : ""}.`;
    }
  }
}

function speedLabel() {
  if (state.controls.speed_mode === "auto") return "Auto Speeds";
  const found = (state.config?.speed_modes || []).find((s) => s.id === state.controls.speed_mode);
  return found ? found.label : "Normal";
}

function syncMiniSlider(id, valId, value) {
  const el = document.getElementById(id);
  const out = document.getElementById(valId);
  if (!el) return;
  el.value = String(value);
  el.style.setProperty("--attr-min", el.min || 0);
  el.style.setProperty("--attr-max", el.max || 150);
  el.style.setProperty("--control-value", String(value));
  if (out) out.textContent = `${value}%`;
}

function renderSpeedChips() {
  const wrap = $("#speedChips");
  if (!wrap) return;
  wrap.innerHTML = "";
  const modes = [
    ...(state.mode === "remix" ? [{ id: "auto", label: "Auto Mix", rate: null, pitch_st: null }] : []),
    ...(state.config?.speed_modes || []),
  ];
  // If switching back to Original while on "auto", snap cleanly to "normal"
  if (state.mode === "original" && state.controls.speed_mode === "auto") {
    state.controls.speed_mode = "normal";
  }
  for (const s of modes) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "radio";
    const active = state.controls.speed_mode === s.id;
    btn.setAttribute("aria-checked", String(active));
    btn.className = `speed-chip${active ? " active" : ""}`;
    const sub = s.rate ? `${s.rate.toFixed(2)}x` : "Per cut";
    btn.innerHTML = `${escapeHtml(s.label)}<span>${sub}</span>`;
    btn.addEventListener("click", () => {
      state.controls.speed_mode = s.id;
      renderSpeedChips();
      updateCta();
    });
    wrap.appendChild(btn);
  }
}

function syncAllMixSliders() {
  syncMiniSlider("bassSlider", "bassVal", state.controls.bass_level);
  syncMiniSlider("distSlider", "distVal", state.controls.distortion_level);
  syncMiniSlider("reverbSlider", "reverbVal", state.controls.reverb_level);
  syncMiniSlider("beatSlider", "beatVal", state.controls.beat_level);
  syncMiniSlider("fxSlider", "fxVal", state.controls.fx_level);
}

function renderUploadParts() {
  const wrap = $("#uploadPartsWrap");
  const list = $("#uploadPartsList");
  const sum = $("#partsSummary");
  if (!wrap || !list) return;
  if (!state.uploadFiles.length) {
    wrap.hidden = true;
    list.innerHTML = "";
    updateCta();
    return;
  }
  wrap.hidden = false;
  sum.textContent = state.uploadFiles.length === 1
    ? "1 song ready (continuous remix)"
    : `${state.uploadFiles.length} parts ready (seamless mashup order)`;
  list.innerHTML = "";
  state.uploadFiles.forEach((file, idx) => {
    const row = document.createElement("div");
    row.className = "part-row";
    row.innerHTML = `
      <div class="part-info">
        <span class="part-idx">P${idx + 1}</span>
        <span class="part-name">${escapeHtml(file.name)}</span>
        <span class="part-size">${fmtSize(file.size)}</span>
      </div>
      <div class="part-btns">
        <button type="button" class="icon-btn-sm" data-move-up="${idx}" aria-label="Move part up" ${idx === 0 ? "disabled" : ""}>↑</button>
        <button type="button" class="icon-btn-sm" data-move-dn="${idx}" aria-label="Move part down" ${idx === state.uploadFiles.length - 1 ? "disabled" : ""}>↓</button>
        <button type="button" class="icon-btn-sm" data-rm-part="${idx}" aria-label="Remove part">×</button>
      </div>
    `;
    row.querySelector(`[data-move-up="${idx}"]`)?.addEventListener("click", () => {
      if (idx > 0) {
        const tmp = state.uploadFiles[idx - 1];
        state.uploadFiles[idx - 1] = state.uploadFiles[idx];
        state.uploadFiles[idx] = tmp;
        renderUploadParts();
      }
    });
    row.querySelector(`[data-move-dn="${idx}"]`)?.addEventListener("click", () => {
      if (idx < state.uploadFiles.length - 1) {
        const tmp = state.uploadFiles[idx + 1];
        state.uploadFiles[idx + 1] = state.uploadFiles[idx];
        state.uploadFiles[idx] = tmp;
        renderUploadParts();
      }
    });
    row.querySelector(`[data-rm-part="${idx}"]`)?.addEventListener("click", () => {
      state.uploadFiles.splice(idx, 1);
      renderUploadParts();
    });
    list.appendChild(row);
  });
  updateCta();
}

function syncSlider() {
  const slider = $("#durationSlider");
  slider.style.setProperty("--attr-min", slider.min || 60);
  slider.style.setProperty("--attr-max", slider.max || 300);
  slider.style.setProperty("--control-value", slider.value);
  const sec = Number(slider.value);
  state.durationSeconds = sec;
  const label = `${fmtTime(sec)} · ${sec}s`;
  $("#durationDisplay").textContent = label;
  const mins = sec / 60;
  const readable = Number.isInteger(mins) ? `${mins} minute${mins > 1 ? "s" : ""}` : `${Math.floor(mins)} min 30 sec`;
  slider.setAttribute("aria-valuetext", `${readable} (${sec} seconds)`);

  $$(".dur-chip").forEach((c) => {
    c.classList.toggle("active", Number(c.dataset.sec) === sec);
  });
  updateCta();
}

function switchMode(mode) {
  state.mode = mode;
  $$(".mode-tab").forEach((tab) => {
    const selected = tab.dataset.mode === mode;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  $("#panel-original").hidden = mode !== "original";
  $("#panel-remix").hidden = mode !== "remix";
  renderSpeedChips();
  updateCta();
}

function renderControls() {
  // Duration chips (strict 60s..300s in 30s steps)
  const chipsWrap = $("#durationChips");
  chipsWrap.innerHTML = "";
  for (const sec of state.config.allowed_durations) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `dur-chip${sec === state.durationSeconds ? " active" : ""}`;
    b.dataset.sec = String(sec);
    b.textContent = fmtTime(sec);
    b.addEventListener("click", () => {
      $("#durationSlider").value = String(sec);
      syncSlider();
    });
    chipsWrap.appendChild(b);
  }

  // Quality cards
  const qWrap = $("#qualityGroup");
  qWrap.innerHTML = "";
  for (const q of state.config.quality_profiles) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "radio";
    btn.setAttribute("aria-checked", String(q.id === state.qualityId));
    btn.className = `quality-card${q.id === state.qualityId ? " active" : ""}`;
    btn.innerHTML = `<strong>${escapeHtml(q.label)}</strong><span>${q.sample_rate / 1000}kHz · ${q.wav_bits}b${q.mp3_bitrate === "WAV" ? " WAV" : ` · ${q.mp3_bitrate}`}</span>`;
    btn.addEventListener("click", () => {
      state.qualityId = q.id;
      $$(".quality-card").forEach((el) => {
        const active = el === btn;
        el.classList.toggle("active", active);
        el.setAttribute("aria-checked", String(active));
      });
      updateCta();
    });
    qWrap.appendChild(btn);
  }

  // 12 Presets grid
  const pWrap = $("#presetsGrid");
  pWrap.innerHTML = "";
  for (const p of state.config.presets) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "radio";
    btn.setAttribute("aria-checked", String(p.id === state.presetId));
    btn.className = `preset-card${p.id === state.presetId ? " active" : ""}`;
    btn.style.setProperty("--preset-color", p.accent_color);
    btn.innerHTML = `
      <span class="preset-name">${escapeHtml(p.name)}</span>
      <span class="preset-meta">${escapeHtml(p.genre)} · ${p.bpm_range[0]}–${p.bpm_range[1]} BPM</span>
      <span class="preset-mood">${escapeHtml(p.mood)}</span>
    `;
    btn.addEventListener("click", () => {
      state.presetId = p.id;
      $("#activePresetLabel").textContent = `Selected: ${p.name}`;
      $$(".preset-card").forEach((el) => {
        const active = el === btn;
        el.classList.toggle("active", active);
        el.setAttribute("aria-checked", String(active));
      });
    });
    pWrap.appendChild(btn);
  }

  renderSpeedChips();
  syncAllMixSliders();
  syncSlider();
}

function renderSystemBanner(sys) {
  const ai = sys.ai_music_model;
  const dot = $("#statusDot");
  const label = $("#statusLabel");
  const banner = $("#engineBanner");

  if (state.runtimeMode === "browser_dsp") {
    dot.className = "status-dot ok";
    label.textContent = "Vercel Live Studio · Browser Audio";
    banner.hidden = false;
    $("#engineBannerTitle").textContent = "Live Browser Audio Mode (Vercel Deployment)";
    $("#engineBannerBody").textContent =
      "Running 100% real Web Audio API synthesis, continuous heavy-bass/distortion remixing, 24-bit WAV export & English caption generation directly in your browser (zero upload size limit). Open 'Inspect Status' to optionally connect a remote Python FastAPI backend for FFmpeg 320k MP3.";
    $("#originalEngineNote").textContent =
      "Runs live in your browser via Web Audio API OfflineAudioContext (full 60–300s 8-section tracks + 24-bit WAV export, NOT neural AI weights).";
    return;
  }

  if (ai.available) {
    dot.className = "status-dot ok";
    label.textContent = "AI Model + Mastering Ready";
    banner.hidden = true;
    $("#originalEngineNote").textContent = `Neural model (${ai.model_id}) ready with continuation windowing for full 60–300s tracks.`;
  } else {
    dot.className = "status-dot warn";
    label.textContent = "Signature Engine Ready · AI Model Offline";
    banner.hidden = false;
    $("#engineBannerTitle").textContent = "Honest Engine Status: Neural AI Weights Unavailable";
    $("#engineBannerBody").textContent =
      "No local neural music-generation weights are active right now. Mode B uses the genuine KRONOS Procedural Signature Synth & 8-Section Arrangement Engine (100% original synthesized multi-track audio + royalty-free sound library). Mode A Remix works with FFmpeg, Librosa, and Pedalboard.";
    $("#originalEngineNote").textContent =
      "Uses the KRONOS Procedural Signature Synth Engine + reusable Sound Library (NOT neural AI weights) for full 8-section tracks.";
  }
}

function drawWaveform(canvas, peaks, progress = 0, sections = []) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 640;
  const h = canvas.clientHeight || 76;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  // Subtle section dividers
  const totalSec = sections.length ? Math.max(...sections.map((s) => s.end_seconds || 0)) : 0;
  if (totalSec > 0) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 1;
    for (const s of sections) {
      if (s.start_seconds <= 0) continue;
      const x = (s.start_seconds / totalSec) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }

  const n = peaks.length || 1;
  const barW = Math.max(1.5, w / n - 1.4);
  const midY = h * 0.5;
  for (let i = 0; i < n; i++) {
    const x = (i / n) * w;
    const amp = Math.max(0.06, peaks[i]) * (h * 0.44);
    const ratio = i / n;
    ctx.fillStyle = ratio <= progress ? "#38bdf8" : "rgba(148, 163, 184, 0.34)";
    ctx.fillRect(x, midY - amp, barW, amp * 2);
  }
}

function buildCaptionField(trackId, key, label, value, full = false) {
  const id = `cap-${trackId}-${key}`;
  return `
    <div class="cap-item${full ? " full" : ""}">
      <div class="cap-item-head">
        <span class="cap-label">${escapeHtml(label)}</span>
        <button type="button" class="copy-btn" data-copy-target="${id}" aria-label="Copy ${escapeHtml(label)}">Copy</button>
      </div>
      <p class="cap-text" id="${id}">${escapeHtml(value)}</p>
    </div>
  `;
}

function renderTracks() {
  const filtered = state.tracks.filter((t) => state.filter === "all" || t.mode === state.filter);
  $("#trackCount").textContent = String(state.tracks.length);
  const hasTracks = state.tracks.length > 0;
  const isBrowser = state.runtimeMode === "browser_dsp";
  $("#downloadAllMp3").hidden = !hasTracks || isBrowser;
  $("#downloadAllWav").hidden = !hasTracks || isBrowser;
  if (!isBrowser) {
    $("#downloadAllMp3").href = apiUrl("/api/tracks/download-all?fmt=mp3");
    $("#downloadAllWav").href = apiUrl("/api/tracks/download-all?fmt=wav");
  }
  $("#libraryEmpty").hidden = filtered.length > 0;

  const list = $("#trackList");
  list.innerHTML = "";
  syncVizTrackOptions();

  for (const t of filtered) {
    const card = document.createElement("article");
    const isPlaying = state.playingTrackId === t.id && !audioEl.paused;
    card.className = `track-card${state.playingTrackId === t.id ? " playing" : ""}`;
    card.dataset.trackId = t.id;

    const qr = t.quality_report || {};
    const caps = t.captions || {};
    const srcWarnings = qr.source_quality?.warnings || [];
    const capOpen = state.openCaptions.has(t.id);

    card.innerHTML = `
      <div class="track-top">
        <div class="track-title-row">
          <button type="button" class="play-btn" data-play="${t.id}" aria-label="${isPlaying ? "Pause" : "Play"} ${escapeHtml(t.title)}">
            ${isPlaying ? "❚❚" : "▶"}
          </button>
          <div>
            <h3 class="track-title">${escapeHtml(t.title)}</h3>
            <div class="track-badges">
              <span class="badge ${t.mode === "remix" ? "mode-remix" : "mode-orig"}">${t.mode === "remix" ? "REMIX" : "ORIGINAL"}</span>
              <span class="badge">${escapeHtml(t.preset_name)}</span>
              <span class="badge ok">${fmtTime(t.duration_seconds)} ${qr.duration_verified ? "✓" : ""}</span>
              <span class="badge">${Math.round(t.bpm)} BPM</span>
              <span class="badge">${escapeHtml(t.musical_key)}</span>
              <span class="badge">${escapeHtml(t.quality_label)} · ${t.wav_bits}b/${t.mp3_bitrate}</span>
            </div>
          </div>
        </div>
        <div class="track-actions">
          ${t.download_mp3_url ? `<a class="btn-dl" href="${t.is_browser_blob ? t.download_mp3_url : apiUrl(t.download_mp3_url)}" download>MP3 ${fmtSize(t.mp3_size_bytes)}</a>` : ""}
          <a class="btn-dl" href="${t.is_browser_blob ? t.download_wav_url : apiUrl(t.download_wav_url)}" download="${escapeHtml(t.title.replace(/[^A-Za-z0-9_-]+/g, "_"))}_${Math.round(t.duration_seconds)}s.wav">WAV ${fmtSize(t.wav_size_bytes)}</a>
          <button type="button" class="btn-secondary" data-toggle-cap="${t.id}">${capOpen ? "Hide Captions" : "Captions"}</button>
          <button type="button" class="btn-danger-sm" data-delete="${t.id}">Delete</button>
        </div>
      </div>

      <div class="wave-wrap">
        <canvas class="wave-canvas" data-wave="${t.id}" aria-label="Waveform for ${escapeHtml(t.title)}"></canvas>
        <div class="wave-meta">
          <span data-time-cur="${t.id}">${state.playingTrackId === t.id ? fmtTime(audioEl.currentTime) : "0:00"}</span>
          <span>${escapeHtml(t.engine_label)}${t.variation_label ? ` · ${escapeHtml(t.variation_label)}` : ""}</span>
          <span>${fmtTime(t.duration_seconds)}</span>
        </div>
      </div>

      <div class="quality-strip">
        <span><strong>Loudness:</strong> ${qr.integrated_lufs ?? "—"} LUFS</span>
        <span><strong>True Peak:</strong> ${qr.true_peak_dbfs ?? "—"} dBFS</span>
        <span><strong>Crest:</strong> ${qr.crest_factor_db ?? "—"} dB</span>
        <span><strong>Stereo Corr:</strong> ${qr.stereo_correlation ?? "—"}</span>
        <span><strong>Clipped:</strong> ${qr.clipped_samples ?? 0}</span>
        <span><strong>Bass Mono:</strong> &lt;${qr.bass_mono_crossover_hz ?? 110} Hz</span>
        ${t.source_name ? `<span><strong>Source:</strong> ${escapeHtml(t.source_name)}</span>` : ""}
      </div>
      ${srcWarnings.length ? `<div class="source-warning"><strong>Honest Source Note:</strong> ${escapeHtml(srcWarnings.join(" "))}</div>` : ""}

      <div class="caption-panel" data-cap-panel="${t.id}" ${capOpen ? "" : "hidden"}>
        <div class="caption-head">
          <h4>Automatic English Caption Pack</h4>
          <button type="button" class="copy-btn primary" data-copy-all="${t.id}">COPY ALL</button>
        </div>
        <div class="caption-grid">
          ${buildCaptionField(t.id, "title", "A. Unique Title", caps.title || t.title, true)}
          ${buildCaptionField(t.id, "caption", "B. English Caption", caps.caption || "", true)}
          ${buildCaptionField(t.id, "short", "C. Short Social Description", caps.short_description || "", true)}
          ${buildCaptionField(t.id, "yt", "D. YouTube Video Title", caps.youtube_title || "", true)}
          ${buildCaptionField(t.id, "ig", "E. Instagram Reel Caption", caps.instagram_caption || "")}
          ${buildCaptionField(t.id, "shorts", "F. YouTube Shorts Caption", caps.youtube_shorts_caption || "")}
          ${buildCaptionField(t.id, "hashtags", "G. Hashtags", caps.hashtags_text || "", true)}
          ${buildCaptionField(t.id, "genres", "H. Genre Tags", (caps.genre_tags || []).join(", "))}
          ${buildCaptionField(t.id, "moods", "I. Mood Tags", (caps.mood_tags || []).join(", "))}
          ${buildCaptionField(t.id, "credit", "J. Credit & Licensing", caps.credit_license || "", true)}
        </div>
      </div>
    `;

    list.appendChild(card);

    const canvas = card.querySelector(`[data-wave="${t.id}"]`);
    const prog = state.playingTrackId === t.id && audioEl.duration ? audioEl.currentTime / audioEl.duration : 0;
    drawWaveform(canvas, t.waveform || [], prog, t.sections || []);

    canvas.addEventListener("click", (ev) => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      playTrack(t, ratio);
    });

    card.querySelector(`[data-play="${t.id}"]`).addEventListener("click", () => togglePlay(t));
    card.querySelector(`[data-toggle-cap="${t.id}"]`).addEventListener("click", (ev) => {
      const panel = card.querySelector(`[data-cap-panel="${t.id}"]`);
      if (state.openCaptions.has(t.id)) {
        state.openCaptions.delete(t.id);
        panel.hidden = true;
        ev.currentTarget.textContent = "Captions";
      } else {
        state.openCaptions.add(t.id);
        panel.hidden = false;
        ev.currentTarget.textContent = "Hide Captions";
      }
    });
    card.querySelector(`[data-delete="${t.id}"]`).addEventListener("click", () => deleteTrack(t.id, t.title));
    card.querySelector(`[data-copy-all="${t.id}"]`).addEventListener("click", (ev) => {
      copyText(caps.copy_all || "", ev.currentTarget);
    });
    card.querySelectorAll("[data-copy-target]").forEach((cb) => {
      cb.addEventListener("click", () => {
        const el = document.getElementById(cb.dataset.copyTarget);
        if (el) copyText(el.innerText.trim(), cb);
      });
    });
  }
}

function syncVizTrackOptions() {
  const sel = $("#vizTrackSelect");
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = `<option value="">(Play a track or load audio)</option>`;
  for (const t of state.tracks) {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = `${t.title} · ${fmtTime(t.duration_seconds)}`;
    sel.appendChild(opt);
  }
  if (prev && state.tracks.some((t) => t.id === prev)) sel.value = prev;
  else if (state.playingTrackId) sel.value = state.playingTrackId;
}

function initVisualizer() {
  const canvas = document.getElementById("vizCanvas");
  if (!canvas || visualizer) return;
  visualizer = new KronosVisualizer(canvas, audioEl);
  visualizer.start();

  // Populate 50 .VIZ designs grouped by category
  const animSel = $("#vizAnimSelect");
  animSel.innerHTML = "";
  const cats = [...new Set(VISUALIZER_ANIMATIONS.map((a) => a.cat))];
  for (const cat of cats) {
    const og = document.createElement("optgroup");
    og.label = cat;
    for (const a of VISUALIZER_ANIMATIONS.filter((x) => x.cat === cat)) {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = a.name;
      og.appendChild(opt);
    }
    animSel.appendChild(og);
  }
  animSel.value = visualizer.animId;
  animSel.addEventListener("change", () => { visualizer.animId = animSel.value; });

  // Populate 20 Center Beat Animations
  const cAnimSel = $("#vizCenterAnimSelect");
  cAnimSel.innerHTML = "";
  for (const a of CENTER_ANIMATIONS) {
    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = a.name;
    cAnimSel.appendChild(opt);
  }
  cAnimSel.value = visualizer.centerAnimId;
  cAnimSel.addEventListener("change", () => { visualizer.centerAnimId = cAnimSel.value; });

  // Export Quality dropdown (4K 60fps default!)
  const qSel = $("#vizQualitySelect");
  qSel.innerHTML = "";
  for (const q of EXPORT_QUALITIES) {
    const opt = document.createElement("option");
    opt.value = q.id;
    opt.textContent = q.label;
    qSel.appendChild(opt);
  }
  qSel.value = visualizer.exportQualityId;
  const syncRecBtnText = () => {
    const q = EXPORT_QUALITIES.find((x) => x.id === visualizer.exportQualityId) || EXPORT_QUALITIES[0];
    if (!visualizer.recorder || visualizer.recorder.state !== "recording") {
      $("#vizRecordBtn").textContent = `● Record ${q.short} Video`;
    }
  };
  qSel.addEventListener("change", () => {
    visualizer.exportQualityId = qSel.value;
    syncRecBtnText();
  });

  // Editable Text Style & Beat Effect dropdowns
  const tStyleSel = $("#vizTextStyleSelect");
  tStyleSel.innerHTML = "";
  for (const s of TEXT_STYLES) {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = s.label;
    tStyleSel.appendChild(opt);
  }
  tStyleSel.value = visualizer.textStyleId;
  tStyleSel.addEventListener("change", () => { visualizer.textStyleId = tStyleSel.value; });

  const tBeatSel = $("#vizTextBeatSelect");
  tBeatSel.innerHTML = "";
  for (const b of TEXT_BEAT_MODES) {
    const opt = document.createElement("option");
    opt.value = b.id;
    opt.textContent = b.label;
    tBeatSel.appendChild(opt);
  }
  tBeatSel.value = visualizer.textBeatMode;
  tBeatSel.addEventListener("change", () => { visualizer.textBeatMode = tBeatSel.value; });

  // Sync text inputs & drag coordinates
  const titleIn = $("#vizTextTitleInput");
  const subIn = $("#vizTextSubInput");
  const txSlider = $("#vizTextXSlider");
  const tySlider = $("#vizTextYSlider");
  const tsSlider = $("#vizTextSizeSlider");

  const syncTextUI = () => {
    titleIn.value = visualizer.trackTitle;
    subIn.value = visualizer.trackSub;
    const xp = Math.round(visualizer.textX * 100);
    const yp = Math.round(visualizer.textY * 100);
    const sp = Math.round(visualizer.textSize * 100);
    txSlider.value = String(xp); $("#vizTextXVal").textContent = `${xp}%`;
    tySlider.value = String(yp); $("#vizTextYVal").textContent = `${yp}%`;
    tsSlider.value = String(sp); $("#vizTextSizeVal").textContent = `${sp}%`;
    $("#vizTextColorInput").value = visualizer.textColor;
    $("#vizTextGlass").checked = visualizer.textGlassBg;
    $("#vizShowTitle").checked = visualizer.showTitle;
    tStyleSel.value = visualizer.textStyleId;
    tBeatSel.value = visualizer.textBeatMode;
    animSel.value = visualizer.animId;
    cAnimSel.value = visualizer.centerAnimId;
    qSel.value = visualizer.exportQualityId;
    $("#vizColorInput").value = visualizer.accent;
    $("#vizShapeSelect").value = visualizer.centerShape;
    $("#vizCanvasWrap").dataset.ratio = visualizer.ratio;
    $$("[data-viz-ratio]").forEach((b) => b.classList.toggle("active", b.dataset.vizRatio === visualizer.ratio));
    syncRecBtnText();
  };

  titleIn.addEventListener("input", () => { visualizer.trackTitle = titleIn.value; });
  subIn.addEventListener("input", () => { visualizer.trackSub = subIn.value; });
  txSlider.addEventListener("input", () => { visualizer.textX = Number(txSlider.value) / 100; $("#vizTextXVal").textContent = `${txSlider.value}%`; });
  tySlider.addEventListener("input", () => { visualizer.textY = Number(tySlider.value) / 100; $("#vizTextYVal").textContent = `${tySlider.value}%`; });
  tsSlider.addEventListener("input", () => { visualizer.textSize = Number(tsSlider.value) / 100; $("#vizTextSizeVal").textContent = `${tsSlider.value}%`; });
  $("#vizTextColorInput").addEventListener("input", (ev) => { visualizer.textColor = ev.target.value; });
  $("#vizTextGlass").addEventListener("change", (ev) => { visualizer.textGlassBg = ev.target.checked; });
  $("#vizCenterResetBtn").addEventListener("click", () => {
    visualizer.textX = 0.50;
    visualizer.textY = visualizer.ratio === "9:16" ? 0.78 : 0.80;
    visualizer.textSize = 1.0;
    syncTextUI();
  });
  visualizer.onTextMoved = (nx, ny) => {
    const xp = Math.round(nx * 100);
    const yp = Math.round(ny * 100);
    txSlider.value = String(xp); $("#vizTextXVal").textContent = `${xp}%`;
    tySlider.value = String(yp); $("#vizTextYVal").textContent = `${yp}%`;
  };
  visualizer.onAnimChanged = (aId, cId) => {
    animSel.value = aId;
    cAnimSel.value = cId;
  };

  // .viz preset Save / Load
  $("#vizSaveVizBtn").addEventListener("click", () => {
    visualizer.exportVizPreset();
    showToast("Saved portable .viz preset file!");
  });
  $("#vizLoadVizInput").addEventListener("change", async (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    try {
      await visualizer.importVizPreset(f);
      syncTextUI();
      showToast(`Loaded .viz preset '${f.name}'!`);
    } catch (err) {
      showToast(`Invalid .viz file: ${err.message}`, "err");
    }
    ev.target.value = "";
  });

  // 9:16 vs 16:9 ratio buttons
  $$("[data-viz-ratio]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = btn.dataset.vizRatio;
      visualizer.setRatio(r);
      $("#vizCanvasWrap").dataset.ratio = r;
      $$("[data-viz-ratio]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  // Upload background image
  $("#vizBgInput").addEventListener("change", async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      await visualizer.setBgImage(file);
      $("#vizBgLabel").textContent = file.name.slice(0, 26);
      showToast("Background image loaded — beats with bass!");
    } catch (err) {
      showToast(err.message, "err");
    }
  });

  // Upload center image
  $("#vizCenterInput").addEventListener("change", async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      await visualizer.setCenterImage(file);
      $("#vizCenterLabel").textContent = file.name.slice(0, 26);
      showToast("Center image loaded — beat animation active!");
    } catch (err) {
      showToast(err.message, "err");
    }
  });

  // Load any local audio straight into visualizer
  $("#vizAudioInput").addEventListener("change", (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (localVizAudioUrl) {
      try { URL.revokeObjectURL(localVizAudioUrl); } catch {}
    }
    localVizAudioUrl = URL.createObjectURL(file);
    state.playingTrackId = null;
    audioEl.src = localVizAudioUrl;
    audioEl.load();
    visualizer.trackTitle = file.name.replace(/\.[^.]+$/, "").slice(0, 32).toUpperCase();
    visualizer.trackSub = "LOCAL AUDIO · BEAT SYNCED";
    syncTextUI();
    $("#vizAudioLabel").textContent = file.name.slice(0, 26);
    visualizer.connectAudio();
    audioEl.play().catch(() => showToast("Tap Play to start audio.", "err"));
  });

  // Track selector
  $("#vizTrackSelect").addEventListener("change", () => {
    const id = $("#vizTrackSelect").value;
    const tr = state.tracks.find((x) => x.id === id);
    if (tr) playTrack(tr);
  });

  $("#vizShapeSelect").addEventListener("change", (ev) => {
    visualizer.centerShape = ev.target.value;
  });
  $("#vizColorInput").addEventListener("input", (ev) => {
    visualizer.accent = ev.target.value;
  });
  $("#vizAutoCycle").addEventListener("change", (ev) => {
    visualizer.autoCycle = ev.target.checked;
  });
  $("#vizShowTitle").addEventListener("change", (ev) => {
    visualizer.showTitle = ev.target.checked;
  });

  const vizSliders = [
    ["vizBlurSlider", "vizBlurVal", (v) => { visualizer.bgBlur = v; return `${v}px`; }],
    ["vizDimSlider", "vizDimVal", (v) => { visualizer.bgDim = v / 100; return `${v}%`; }],
    ["vizSizeSlider", "vizSizeVal", (v) => { visualizer.centerScale = v / 100; return `${v}%`; }],
    ["vizSensSlider", "vizSensVal", (v) => { visualizer.sensitivity = v / 100; return `${v}%`; }],
  ];
  for (const [id, vid, fn] of vizSliders) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener("input", () => {
      document.getElementById(vid).textContent = fn(Number(el.value));
    });
  }

  $("#vizPlayBtn").addEventListener("click", () => {
    visualizer.connectAudio();
    if (!audioEl.src) {
      if (state.tracks.length) { playTrack(state.tracks[0]); return; }
      showToast("Load an audio file or generate a track first.", "err");
      return;
    }
    if (audioEl.paused) audioEl.play().catch(() => {});
    else audioEl.pause();
  });

  $("#vizShuffleBtn").addEventListener("click", () => {
    const nextIdx = (VISUALIZER_ANIMATIONS.findIndex((a) => a.id === visualizer.animId) + 1) % VISUALIZER_ANIMATIONS.length;
    visualizer.animId = VISUALIZER_ANIMATIONS[nextIdx].id;
    animSel.value = visualizer.animId;
    const cNextIdx = (CENTER_ANIMATIONS.findIndex((a) => a.id === visualizer.centerAnimId) + 1) % CENTER_ANIMATIONS.length;
    visualizer.centerAnimId = CENTER_ANIMATIONS[cNextIdx].id;
    cAnimSel.value = visualizer.centerAnimId;
    showToast(`Design: ${VISUALIZER_ANIMATIONS[nextIdx].name}`);
  });

  $("#vizClearImgsBtn").addEventListener("click", () => {
    visualizer.setBgImage(null);
    visualizer.setCenterImage(null);
    $("#vizBgLabel").textContent = "Upload Background Image";
    $("#vizCenterLabel").textContent = "Upload Center Image";
    $("#vizBgInput").value = "";
    $("#vizCenterInput").value = "";
  });

  // Record + Persistent Download Button RIGHT BELOW Record!
  const dlBtn = $("#vizDownloadBtn");
  const metaEl = $("#vizExportMeta");
  visualizer.onRecordState = (recording, meta, elapsed) => {
    const btn = $("#vizRecordBtn");
    btn.classList.toggle("recording", recording);
    if (recording) {
      btn.textContent = `■ Stop Recording (${fmtTime(elapsed)} · ${meta.resolution})`;
      metaEl.textContent = `Recording live at ${meta.resolution} · ${meta.fps}fps…`;
    } else {
      syncRecBtnText();
      if (meta?.sizeBytes) {
        dlBtn.disabled = false;
        dlBtn.textContent = `⬇ Download ${meta.ext} (${meta.resolution} · ${fmtSize(meta.sizeBytes)})`;
        metaEl.textContent = `Ready! ${meta.resolution} · ${meta.fps}fps · ${meta.durationSec}s (${fmtSize(meta.sizeBytes)}). Auto-downloaded — click above to save again.`;
      }
    }
  };

  $("#vizRecordBtn").addEventListener("click", () => {
    try {
      if (visualizer.recorder && visualizer.recorder.state === "recording") {
        visualizer.stopRecording();
        showToast("Video saved & auto-downloading!");
      } else {
        visualizer.startRecording();
        if (!audioEl.src && state.tracks.length) playTrack(state.tracks[0]);
        else if (audioEl.src && audioEl.paused) audioEl.play().catch(() => {});
        showToast("Recording started! Click Stop when finished.");
      }
    } catch (err) {
      showToast(err.message, "err");
    }
  });

  dlBtn.addEventListener("click", () => {
    if (!visualizer.downloadLastVideo()) {
      showToast("Record a video first before downloading.", "err");
    }
  });

  syncTextUI();
}

function playTrack(track, seekRatio = null) {
  if (visualizer) {
    visualizer.connectAudio();
    visualizer.trackTitle = (track.title || "KRONOS SOUND").toUpperCase();
    visualizer.trackSub = `${track.preset_name} · ${Math.round(track.bpm)} BPM`;
  }
  if (state.playingTrackId !== track.id) {
    state.playingTrackId = track.id;
    audioEl.src = track.is_browser_blob ? track.stream_url : apiUrl(track.stream_url);
    audioEl.load();
  }
  syncVizTrackOptions();
  const applySeekAndPlay = () => {
    if (seekRatio !== null && isFinite(audioEl.duration) && audioEl.duration > 0) {
      audioEl.currentTime = seekRatio * audioEl.duration;
    }
    audioEl.play().catch(() => showToast("Audio playback blocked by browser.", "err"));
    renderTracks();
  };
  if (seekRatio !== null && (!isFinite(audioEl.duration) || audioEl.duration === 0)) {
    audioEl.addEventListener("loadedmetadata", applySeekAndPlay, { once: true });
  } else {
    applySeekAndPlay();
  }
}

function togglePlay(track) {
  if (state.playingTrackId === track.id && !audioEl.paused) {
    audioEl.pause();
    renderTracks();
  } else {
    playTrack(track);
  }
}

audioEl.addEventListener("timeupdate", () => {
  if (!state.playingTrackId) return;
  const track = state.tracks.find((t) => t.id === state.playingTrackId);
  if (!track) return;
  const canvas = document.querySelector(`[data-wave="${track.id}"]`);
  const curEl = document.querySelector(`[data-time-cur="${track.id}"]`);
  const dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : track.duration_seconds;
  const prog = dur > 0 ? Math.min(1, audioEl.currentTime / dur) : 0;
  if (canvas) drawWaveform(canvas, track.waveform || [], prog, track.sections || []);
  if (curEl) curEl.textContent = fmtTime(audioEl.currentTime);
});

audioEl.addEventListener("ended", () => {
  renderTracks();
});

async function deleteTrack(id, title) {
  const existing = state.tracks.find((t) => t.id === id);
  if (state.runtimeMode === "python_api" && !existing?.is_browser_blob) {
    const res = await fetch(apiUrl(`/api/tracks/${id}`), { method: "DELETE" });
    if (!res.ok) {
      showToast("Failed to delete track.", "err");
      return;
    }
  } else if (existing?.is_browser_blob && existing.stream_url) {
    try { URL.revokeObjectURL(existing.stream_url); } catch {}
  }
  if (state.playingTrackId === id) {
    audioEl.pause();
    audioEl.removeAttribute("src");
    state.playingTrackId = null;
  }
  state.tracks = state.tracks.filter((t) => t.id !== id);
  state.openCaptions.delete(id);
  renderTracks();
  showToast(`Deleted "${title}"`);
}

async function fetchTracks() {
  if (state.runtimeMode === "browser_dsp") {
    renderTracks();
    return;
  }
  const res = await fetch(apiUrl("/api/tracks"));
  if (!res.ok) return;
  const data = await res.json();
  state.tracks = data.tracks || [];
  renderTracks();
}

function updateJobUI(job) {
  const panel = $("#jobPanel");
  panel.hidden = false;
  const badge = $("#jobStatusBadge");
  badge.textContent = job.status.toUpperCase();
  badge.className = `job-badge ${job.status}`;
  $("#jobStageText").textContent = job.stage || job.status;
  $("#jobMessage").textContent = job.message || "";
  const pct = Math.round(Number(job.progress) || 0);
  $("#jobPercent").textContent = `${pct}%`;
  $("#jobProgressFill").style.width = `${pct}%`;
  $("#jobProgressBar").setAttribute("aria-valuenow", String(pct));
  $("#jobLog").textContent = (job.logs || []).join("\n");
}

function startPolling(jobId) {
  state.activeJobId = jobId;
  state.lastTrackIdsKey = "";
  clearInterval(state.pollTimer);
  $("#generateBtn").disabled = true;

  const poll = async () => {
    try {
      const res = await fetch(apiUrl(`/api/jobs/${jobId}`));
      if (!res.ok) return;
      const data = await res.json();
      const job = data.job;
      updateJobUI(job);
      if (data.tracks && data.tracks.length) {
        const key = data.tracks.map((t) => t.id).join(",");
        if (key !== state.lastTrackIdsKey) {
          state.lastTrackIdsKey = key;
          data.tracks.forEach((tr) => state.openCaptions.add(tr.id));
          await fetchTracks();
        }
      }
      if (job.status === "completed") {
        clearInterval(state.pollTimer);
        $("#generateBtn").disabled = false;
        showToast(job.message || "Generation completed!", "ok");
      } else if (job.status === "failed") {
        clearInterval(state.pollTimer);
        $("#generateBtn").disabled = false;
        showToast(job.error || "Generation failed.", "err");
      }
    } catch {
      // Keep polling transiently
    }
  };
  poll();
  state.pollTimer = setInterval(poll, 1200);
}

async function handleGenerate() {
  if (state.runtimeMode === "browser_dsp") {
    $("#generateBtn").disabled = true;
    const logs = [];
    const pushProgress = (progress, stage, message) => {
      logs.push(`[${new Date().toLocaleTimeString()}] ${stage}: ${message}`);
      updateJobUI({ status: "running", progress, stage, message, logs });
    };
    try {
      let created = [];
      if (state.mode === "original") {
        created = await generateOriginalInBrowser({
          presetId: state.presetId,
          autoDirection: state.autoDirection,
          durationSeconds: state.durationSeconds,
          variations: state.variations,
          qualityId: state.qualityId,
          controls: { ...state.controls },
          onProgress: pushProgress,
        });
      } else {
        if (!state.uploadFiles.length) {
          $("#generateBtn").disabled = false;
          showToast("Please upload at least one audio file first.", "err");
          return;
        }
        created = await generateRemixInBrowser({
          files: state.uploadFiles,
          presetId: state.presetId,
          durationSeconds: state.durationSeconds,
          variations: state.variations,
          qualityId: state.qualityId,
          controls: { ...state.controls },
          onProgress: pushProgress,
        });
      }
      created.forEach((tr) => state.openCaptions.add(tr.id));
      state.tracks = [...created, ...state.tracks];
      renderTracks();
      logs.push(`[${new Date().toLocaleTimeString()}] Completed ${created.length} full-length track(s).`);
      updateJobUI({
        status: "completed",
        progress: 100,
        stage: "Completed",
        message: `Generated ${created.length} full-length track(s) in browser with English caption packs!`,
        logs,
      });
      showToast(`Generated ${created.length} full-length track(s)!`, "ok");
    } catch (err) {
      updateJobUI({ status: "failed", progress: 0, stage: "Failed", message: err.message, logs: [...logs, `ERROR: ${err.message}`] });
      showToast(`Audio generation failed: ${err.message}`, "err");
    } finally {
      $("#generateBtn").disabled = false;
    }
    return;
  }

  if (state.mode === "original") {
    try {
      const res = await fetch(apiUrl("/api/generate/original"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preset_id: state.presetId,
          auto_direction: state.autoDirection,
          duration_seconds: state.durationSeconds,
          variations: state.variations,
          quality_id: state.qualityId,
          speed_mode: state.controls.speed_mode === "auto" ? "normal" : state.controls.speed_mode,
          bass_level: state.controls.bass_level,
          distortion_level: state.controls.distortion_level,
          reverb_level: state.controls.reverb_level,
          beat_level: state.controls.beat_level,
          fx_level: state.controls.fx_level,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Could not start original generation.");
      startPolling(data.job.id);
    } catch (err) {
      showToast(err.message, "err");
    }
  } else {
    if (!state.uploadFiles.length) {
      showToast("Please upload at least one audio file first.", "err");
      return;
    }
    const fd = new FormData();
    for (const f of state.uploadFiles) fd.append("files", f);
    fd.append("preset_id", state.presetId);
    fd.append("duration_seconds", String(state.durationSeconds));
    fd.append("variations", String(state.variations));
    fd.append("quality_id", state.qualityId);
    fd.append("speed_mode", state.controls.speed_mode);
    fd.append("bass_level", String(state.controls.bass_level));
    fd.append("distortion_level", String(state.controls.distortion_level));
    fd.append("reverb_level", String(state.controls.reverb_level));
    fd.append("beat_level", String(state.controls.beat_level));
    fd.append("fx_level", String(state.controls.fx_level));
    try {
      const res = await fetch(apiUrl("/api/generate/remix"), { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Could not start remix job.");
      startPolling(data.job.id);
    } catch (err) {
      showToast(err.message, "err");
    }
  }
}

async function openStatusDialog() {
  let sys;
  if (state.runtimeMode === "python_api") {
    try {
      const res = await fetch(apiUrl("/api/system/status"));
      sys = await res.json();
    } catch {
      sys = getBrowserConfig().system;
    }
  } else {
    sys = getBrowserConfig().system;
  }
  const depRows = Object.entries(sys.dependencies || {})
    .map(([k, v]) => {
      const cls = v.available ? "diag-ok" : "diag-off";
      const val = v.available ? `v${v.version}` : "Unavailable";
      return `<div class="diag-row"><span>${escapeHtml(k)}</span><span class="${cls}">${escapeHtml(val)}</span></div>`;
    })
    .join("");
  const ai = sys.ai_music_model;
  $("#statusDialogBody").innerHTML = `
    <div class="diag-box">
      <h3>Active Runtime Mode &amp; Remote Python Backend</h3>
      <p><strong>Mode:</strong> <span class="diag-ok">${state.runtimeMode === "python_api" ? "Python FastAPI + FFmpeg + Pedalboard" : "Browser Web Audio API (Vercel Live)"}</span></p>
      <div style="display:flex;gap:0.5rem;margin-top:0.5rem;flex-wrap:wrap;">
        <input id="apiBaseInput" type="url" value="${escapeHtml(state.apiBase)}" placeholder="Optional Python API URL (e.g. https://your-api.onrender.com)" style="flex:1;min-width:220px;padding:0.48rem 0.7rem;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#0c1018;color:#f8fafc;font:0.78rem var(--font-mono);" />
        <button type="button" id="saveApiBaseBtn" class="btn-secondary">Connect &amp; Reload</button>
      </div>
    </div>
    <div class="diag-box">
      <h3>Hardware &amp; Runtime</h3>
      <div class="diag-grid">
        <div class="diag-row"><span>Platform</span><span>${escapeHtml(sys.platform || "—")}</span></div>
        <div class="diag-row"><span>CPU Cores</span><span>${sys.cpu_cores ?? "?"}</span></div>
        <div class="diag-row"><span>RAM</span><span>${sys.ram_gb ?? "?"} GB</span></div>
        <div class="diag-row"><span>FFmpeg</span><span class="${sys.ffmpeg?.available ? "diag-ok" : "diag-warn"}">${sys.ffmpeg?.available ? "Ready" : "Browser WAV mode"}</span></div>
      </div>
    </div>
    <div class="diag-box">
      <h3>Neural AI Music-Generation Model &amp; License</h3>
      <p><strong>Model ID:</strong> <code>${escapeHtml(ai.model_id)}</code> · <strong>Status:</strong> <span class="${ai.available ? "diag-ok" : "diag-warn"}">${ai.status.toUpperCase()}</span></p>
      <p><strong>License:</strong> ${escapeHtml(ai.license)}${ai.commercial_safe ? " (Commercial OK)" : ""}</p>
      ${ai.reasons?.length ? `<ul>${ai.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : ""}
      <p><em>${escapeHtml(ai.fallback_notice)}</em></p>
    </div>
    <div class="diag-box">
      <h3>Source Separation (Mode A)</h3>
      <p>${escapeHtml(sys.stem_separation.status)}</p>
    </div>
    <div class="diag-box">
      <h3>Audio &amp; ML Packages</h3>
      <div class="diag-grid">${depRows}</div>
    </div>
  `;
  $("#saveApiBaseBtn")?.addEventListener("click", () => {
    const val = ($("#apiBaseInput").value || "").trim().replace(/\/+$/, "");
    if (val) localStorage.setItem(API_BASE_KEY, val);
    else localStorage.removeItem(API_BASE_KEY);
    location.reload();
  });
  $("#statusDialog").showModal();
}

async function openSoundLibDialog() {
  let lib;
  if (state.runtimeMode === "python_api") {
    try {
      const res = await fetch(apiUrl("/api/sound-library"));
      lib = await res.json();
    } catch {
      lib = getBrowserSoundLibrary();
    }
  } else {
    lib = getBrowserSoundLibrary();
  }
  const rows = (lib.assets || [])
    .map(
      (a) => `<div class="diag-row"><span>${escapeHtml(a.label)} <small style="color:#8a99b0">(${escapeHtml(a.category)})</small></span><span class="diag-ok">${a.duration_seconds}s · 24b</span></div>`
    )
    .join("");
  $("#soundLibDialogBody").innerHTML = `
    <div class="diag-box">
      <h3>${escapeHtml(lib.library_name)}</h3>
      <p>${escapeHtml(lib.license)}</p>
      <p><strong>Format:</strong> ${lib.sample_rate} Hz · ${lib.bit_depth}-bit WAV · <strong>Total Assets:</strong> ${lib.total_assets}</p>
    </div>
    <div class="diag-box">
      <h3>Reusable Original One-Shots &amp; FX</h3>
      <div class="diag-grid">${rows}</div>
    </div>
  `;
  $("#soundLibDialog").showModal();
}

function addUploadFiles(fileList) {
  const incoming = Array.from(fileList || []).filter(Boolean);
  if (!incoming.length) return;
  for (const f of incoming) {
    if (state.uploadFiles.length >= 6) {
      showToast("Maximum 6 song parts allowed at once.", "err");
      break;
    }
    state.uploadFiles.push(f);
  }
  renderUploadParts();
}

function bindEvents() {
  // Mode tabs + arrow key support
  const tabs = $$(".mode-tab");
  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => switchMode(tab.dataset.mode));
    tab.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        const next = tabs[(idx + (ev.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        next.focus();
        switchMode(next.dataset.mode);
      }
    });
  });

  $("#autoDirectionToggle").addEventListener("change", (ev) => {
    state.autoDirection = ev.target.checked;
  });

  $("#durationSlider").addEventListener("input", syncSlider);

  // Adjustable mix control sliders
  const sliderBindings = [
    ["bassSlider", "bassVal", "bass_level"],
    ["distSlider", "distVal", "distortion_level"],
    ["reverbSlider", "reverbVal", "reverb_level"],
    ["beatSlider", "beatVal", "beat_level"],
    ["fxSlider", "fxVal", "fx_level"],
  ];
  for (const [id, valId, key] of sliderBindings) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener("input", () => {
      state.controls[key] = Number(el.value);
      syncMiniSlider(id, valId, state.controls[key]);
    });
  }

  $("#resetControlsBtn")?.addEventListener("click", () => {
    state.controls = {
      speed_mode: state.mode === "remix" ? "auto" : "normal",
      bass_level: 100,
      distortion_level: 70,
      reverb_level: 45,
      beat_level: 90,
      fx_level: 80,
    };
    renderSpeedChips();
    syncAllMixSliders();
    updateCta();
    showToast("Controls reset to KRONOS Signature defaults.");
  });

  $$("#variationButtons .chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.variations = Number(btn.dataset.var);
      $$("#variationButtons .chip-btn").forEach((b) => b.classList.toggle("active", b === btn));
      updateCta();
    });
  });

  // Upload dropzone (supports 1 continuous song OR up to 6 mashup parts)
  const dz = $("#dropzone");
  const fileInput = $("#audioFileInput");
  dz.addEventListener("click", () => fileInput.click());
  dz.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", (ev) => {
    if (ev.target.files?.length) addUploadFiles(ev.target.files);
    fileInput.value = "";
  });
  dz.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    dz.classList.add("dragover");
  });
  dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
  dz.addEventListener("drop", (ev) => {
    ev.preventDefault();
    dz.classList.remove("dragover");
    if (ev.dataTransfer?.files?.length) addUploadFiles(ev.dataTransfer.files);
  });
  $("#clearFileBtn").addEventListener("click", () => {
    fileInput.value = "";
    state.uploadFiles = [];
    renderUploadParts();
  });

  $("#generateBtn").addEventListener("click", handleGenerate);

  // Filter buttons
  $$(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filter = btn.dataset.filter;
      $$(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderTracks();
    });
  });

  // Dialogs
  $("#statusBtn").addEventListener("click", openStatusDialog);
  $("#engineBannerDetails").addEventListener("click", openStatusDialog);
  $("#soundLibBtn").addEventListener("click", openSoundLibDialog);
  $$("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => document.getElementById(btn.dataset.closeDialog).close());
  });

  // Redraw waveforms smoothly on resize
  window.addEventListener("resize", () => {
    for (const t of state.tracks) {
      const c = document.querySelector(`[data-wave="${t.id}"]`);
      if (c) {
        const dur = state.playingTrackId === t.id && audioEl.duration ? audioEl.duration : t.duration_seconds;
        const prog = state.playingTrackId === t.id && dur ? audioEl.currentTime / dur : 0;
        drawWaveform(c, t.waveform || [], prog, t.sections || []);
      }
    }
  });
}

async function init() {
  bindEvents();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(apiUrl("/api/config"), { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("Backend API unavailable");
    const ctype = res.headers.get("content-type") || "";
    if (!ctype.includes("application/json")) throw new Error("Static host detected");
    state.config = await res.json();
    state.runtimeMode = "python_api";
  } catch {
    state.runtimeMode = "browser_dsp";
    state.config = getBrowserConfig();
  }
  state.durationSeconds = state.config.default_duration_seconds;
  state.variations = state.config.default_variations;
  state.qualityId = state.config.default_quality;
  $("#durationSlider").value = String(state.durationSeconds);
  renderControls();
  renderSystemBanner(state.config.system);
  initVisualizer();
  await fetchTracks();
}

init();
