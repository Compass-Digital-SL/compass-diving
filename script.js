/* HALOCLINE, a Compass Digital concept. No build step; GSAP and ScrollTrigger load before this file. */

// Contacts for a real launch. Every value stays empty until the owner supplies it.
const CONFIG = {
  whatsapp: "",
  email: "",
  phone: "",
  address: "",
  instagram: "",
};

// Shown while CONFIG is empty, so the concept looks complete. Zero-filled numbers and a reserved
// .example address: none of them can reach a real person, and none is ever linked.
const SAMPLE = {
  whatsapp: "+94 77 000 0000",
  email: "dive@halocline.example",
  phone: "+94 91 000 0000",
  address: "Unawatuna, Galle",
  instagram: "@halocline.sample",
};

const DEPTHS = [0, 5, 12, 18, 30];           // metres for chapters 0 to 4
const MAX_DEPTH = 30;

const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- Water: one WebGL context, a shader plane and a particle layer ---------------- */

const FRAG_WATER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uDepth;
#define TAU 6.2831853

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float caustic(vec2 uv, float t) {
  vec2 p = mod(uv * TAU * 1.6, TAU) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float d = clamp(uDepth, 0.0, 1.0);

  vec3 top = mix(vec3(0.075, 0.30, 0.43), vec3(0.008, 0.026, 0.040), smoothstep(0.0, 0.95, d));
  vec3 bot = mix(vec3(0.028, 0.15, 0.22), vec3(0.004, 0.012, 0.020), smoothstep(0.0, 0.70, d));
  vec3 col = mix(bot, top, pow(uv.y, 1.35));

  // Caustics: bright near the surface, gone by the reef's lower edge.
  float kc = (1.0 - smoothstep(0.0, 0.55, d)) * smoothstep(0.15, 1.0, uv.y) * (0.45 + 0.55 * uv.x);
  vec2 cuv = vec2(uv.x * aspect, uv.y) * (1.0 + d * 0.8) + vec2(0.0, d * 1.5);
  float c = caustic(cuv, uTime * 0.35 + 23.0);
  col += vec3(0.50, 0.82, 0.90) * c * kc * 0.26;

  // Light rays from the upper right, thinning with depth.
  vec2 src = vec2(0.82, 1.18);
  vec2 dir = vec2((uv.x - src.x) * aspect, uv.y - src.y);
  float a = atan(dir.x, -dir.y);
  float r = 0.5 + 0.5 * sin(a * 17.0 + sin(a * 5.0 + uTime * 0.17) * 2.2);
  r *= 0.5 + 0.5 * sin(a * 29.0 - uTime * 0.11);
  r = pow(r, 5.0) * exp(-length(dir) * 1.45);
  float kr = (1.0 - smoothstep(0.0, 0.72, d));
  col += vec3(0.55, 0.86, 0.94) * r * kr * 0.26;

  // A faint bioluminescent haze appears only near the wreck.
  col += vec3(0.010, 0.060, 0.048) * smoothstep(0.78, 1.0, d) * (1.0 - uv.y) * (0.6 + 0.4 * sin(uTime * 0.4 + uv.x * 3.0));

  // Keep the copy side calm: darken the left third a touch.
  col *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.55, uv.x));
  col *= 1.0 - 0.28 * length(uv - vec2(0.62, 0.58));

  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const VERT_PLANE = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const VERT_SNOW = `
attribute vec3 aPos;     // x in -1..1, y in 0..1, z = nearness 0..1
attribute float aSeed;
uniform float uTime;
uniform float uDepth;
uniform float uPR;
varying float vNear;
varying float vGlow;
varying float vFade;
void main() {
  float z = aPos.z;
  float y = fract(aPos.y + uDepth * (1.4 + z * 2.6) + uTime * 0.0035 * (0.4 + z));
  float x = aPos.x + sin(uTime * 0.18 + aSeed * 40.0) * 0.012 * (0.3 + z);
  gl_Position = vec4(x, y * 2.2 - 1.1, 0.0, 1.0);
  gl_PointSize = (1.2 + z * z * 4.2) * uPR;
  vNear = z;
  vGlow = step(0.84, aSeed) * smoothstep(0.72, 1.0, uDepth);
  vFade = 0.55 + 0.45 * smoothstep(0.0, 0.5, uDepth);
}`;

const FRAG_SNOW = `
precision mediump float;
varying float vNear;
varying float vGlow;
varying float vFade;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float m = 1.0 - smoothstep(0.0, 0.5, length(q));
  float glow = vGlow;
  vec3 snow = vec3(0.74, 0.85, 0.87);
  vec3 bio = vec3(0.36, 0.95, 0.79);
  vec3 col = mix(snow, bio, glow);
  float a = m * (0.10 + 0.32 * vNear) * vFade;
  a = mix(a, m * 0.85, glow);
  gl_FragColor = vec4(col * a, a);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  return p;
}

function lowPower() {
  const cores = navigator.hardwareConcurrency || 8;
  return cores <= 4 && Math.min(screen.width, screen.height) < 500;
}

function createWater(canvas) {
  if (reduceMotion || lowPower()) return null;
  let gl;
  try {
    gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
  } catch (_) { gl = null; }
  if (!gl) return null;

  let pWater, pSnow;
  try {
    pWater = program(gl, VERT_PLANE, FRAG_WATER);
    pSnow = program(gl, VERT_SNOW, FRAG_SNOW);
  } catch (err) {
    console.warn("Water shader unavailable, showing the still", err);
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const small = innerWidth < 768;
  const count = small ? 320 : 700;
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    data[i * 4] = Math.random() * 2 - 1;
    data[i * 4 + 1] = Math.random();
    data[i * 4 + 2] = Math.pow(Math.random(), 1.6);
    data[i * 4 + 3] = Math.random();
  }
  const snow = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, snow);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

  const uW = {
    res: gl.getUniformLocation(pWater, "uRes"),
    time: gl.getUniformLocation(pWater, "uTime"),
    depth: gl.getUniformLocation(pWater, "uDepth"),
    pos: gl.getAttribLocation(pWater, "aPos"),
  };
  const uS = {
    time: gl.getUniformLocation(pSnow, "uTime"),
    depth: gl.getUniformLocation(pSnow, "uDepth"),
    pr: gl.getUniformLocation(pSnow, "uPR"),
    pos: gl.getAttribLocation(pSnow, "aPos"),
    seed: gl.getAttribLocation(pSnow, "aSeed"),
  };

  const state = { depth: 0, running: false, paused: false, visible: true, t0: performance.now(), tPaused: 0, pausedAt: 0 };
  let pr = 1;
  let raf = 0;

  function resize() {
    pr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
    const w = Math.round(canvas.clientWidth * pr);
    const h = Math.round(canvas.clientHeight * pr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function now() {
    const base = state.paused ? state.pausedAt : performance.now();
    return (base - state.t0 - state.tPaused) / 1000;
  }

  function draw() {
    const t = now();
    gl.disable(gl.BLEND);
    gl.useProgram(pWater);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(uW.pos);
    gl.vertexAttribPointer(uW.pos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uW.res, canvas.width, canvas.height);
    gl.uniform1f(uW.time, t);
    gl.uniform1f(uW.depth, state.depth);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(uW.pos);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pSnow);
    gl.bindBuffer(gl.ARRAY_BUFFER, snow);
    gl.enableVertexAttribArray(uS.pos);
    gl.vertexAttribPointer(uS.pos, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(uS.seed);
    gl.vertexAttribPointer(uS.seed, 1, gl.FLOAT, false, 16, 12);
    gl.uniform1f(uS.time, t);
    gl.uniform1f(uS.depth, state.depth);
    gl.uniform1f(uS.pr, pr);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  function loop() {
    raf = 0;
    if (!state.visible || document.hidden) { state.running = false; return; }
    draw();
    if (!state.paused) raf = requestAnimationFrame(loop);
    else state.running = false;
  }
  function start() {
    if (state.running || state.paused) return;
    state.running = true;
    raf = requestAnimationFrame(loop);
  }

  resize();
  addEventListener("resize", () => { resize(); draw(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  new IntersectionObserver(([e]) => {
    state.visible = e.isIntersecting;
    if (state.visible) start();
  }).observe(canvas);

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); root.classList.remove("has-gl"); });

  return {
    setDepth(d) { state.depth = d; if (!state.running) draw(); },
    setPaused(p) {
      if (p === state.paused) return;
      if (p) { state.paused = true; state.pausedAt = performance.now(); }
      else { state.tPaused += performance.now() - state.pausedAt; state.paused = false; start(); }
    },
    start,
    draw,
  };
}

/* ---------------- Gauge ---------------- */

const gaugeNeedle = document.querySelector(".gauge-needle");
const gaugeM = document.getElementById("gauge-m");
const numberFmt = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
function setGauge(d) {
  if (!gaugeNeedle) return;
  gaugeNeedle.style.top = (d * 100).toFixed(2) + "%";
  gaugeM.textContent = numberFmt.format(d * MAX_DEPTH);
}

/* ---------------- The pinned descent ---------------- */

function initStory(water) {
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return false;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add("story-on");

  const chapters = gsap.utils.toArray(".ch");
  const state = { d: 0 };
  const deep = document.querySelector(".deep");
  const apply = () => {
    if (water) water.setDepth(state.d);
    else deep.style.opacity = Math.pow(state.d, 0.8).toFixed(3);
    setGauge(state.d);
  };

  const mm = gsap.matchMedia();
  mm.add({ full: "(min-width: 768px)", lite: "(max-width: 767px)" }, (ctx) => {
    const { full } = ctx.conditions;
    gsap.set(chapters.slice(1), { autoAlpha: 0, y: 48 });
    gsap.set(chapters[0], { autoAlpha: 1, y: 0 });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: "#descent",
        start: "top top",
        end: () => "+=" + innerHeight * (full ? 5 : 3.6),
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    tl.addLabel("c0", 0).to({}, { duration: 0.35 });
    for (let i = 1; i < chapters.length; i++) {
      const at = tl.duration();
      tl.to(state, { d: DEPTHS[i] / MAX_DEPTH, duration: 1, onUpdate: apply }, at)
        .to(chapters[i - 1], { autoAlpha: 0, y: -48, duration: 0.4 }, at + 0.05)
        .to(chapters[i], { autoAlpha: 1, y: 0, duration: 0.45 }, at + 0.3)
        .addLabel("c" + i, at + 1)
        .to({}, { duration: 0.35 });
    }

    // Anchors inside the pinned stage scroll to their chapter's place in the timeline.
    const jump = (e) => {
      const id = e.currentTarget.getAttribute("href").slice(1);
      const target = document.getElementById(id);
      const ch = target && target.closest(".ch");
      if (!ch) return;
      e.preventDefault();
      const idx = chapters.indexOf(ch);
      const y = tl.scrollTrigger.labelToScroll("c" + idx);
      scrollTo({ top: y, behavior: "smooth" });
    };
    const links = document.querySelectorAll('a[href="#surface"], a[href="#descent-title"], a[href^="#ch"]');
    links.forEach((a) => a.addEventListener("click", jump));

    // Hero enters once.
    gsap.from(".ch-0 > *", { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: "power3.out", delay: 0.1 });

    return () => links.forEach((a) => a.removeEventListener("click", jump));
  });

  apply();
  return true;
}

/* ---------------- Contacts and the plan form ---------------- */

function hasContacts() { return Object.values(CONFIG).some((v) => v !== ""); }

function renderContacts() {
  const real = hasContacts();
  const src = real ? CONFIG : SAMPLE;
  const dl = document.getElementById("foot-contacts");
  const rows = [["WhatsApp", src.whatsapp], ["Email", src.email], ["Phone", src.phone], ["Where", src.address], ["Instagram", src.instagram]];
  dl.innerHTML = "";
  rows.forEach(([k, v]) => {
    if (!v) return;
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    dd.setAttribute("translate", "no");
    dl.append(dt, dd);
  });
  if (real) {
    dl.removeAttribute("data-sample");
    const card = document.getElementById("contact-card");
    card.removeAttribute("data-sample");
    card.querySelector(".contact-badge").remove();
    card.querySelectorAll(".contact-list li").forEach((li, i) => {
      const v = [src.whatsapp, src.email, src.phone, src.address, src.instagram][i];
      if (v) li.querySelector(".c-v").textContent = v; else li.remove();
    });
  } else {
    const foot = document.createElement("p");
    foot.className = "foot-sample";
    foot.textContent = "Sample contact details for this concept.";
    dl.after(foot);
    document.getElementById("contact-state").textContent =
      "The contact details here are samples, so your message opens without a recipient and you choose who gets it.";
  }
}

/* ---------- Photo tiles: pointer tilt and scroll parallax ---------- */
function initTiles() {
  const tiles = document.querySelectorAll("[data-tilt]");
  if (!tiles.length || reduceMotion) return;
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    tiles.forEach((t) => {
      t.addEventListener("pointermove", (e) => {
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        t.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
        t.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
        t.style.setProperty("--gx", ((x + 0.5) * 100).toFixed(1) + "%");
        t.style.setProperty("--gy", ((y + 0.5) * 100).toFixed(1) + "%");
        t.style.setProperty("--glare", "1");
      });
      t.addEventListener("pointerleave", () => {
        ["--rx", "--ry"].forEach((k) => t.style.setProperty(k, "0deg"));
        t.style.setProperty("--glare", "0");
      });
    });
  }
  const update = () => {
    const vh = innerHeight;
    tiles.forEach((t) => {
      const r = t.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = (r.top + r.height / 2) / (vh + r.height) - 0.5;   // about -0.5 to 0.5
      t.style.setProperty("--py", (p * 12).toFixed(2) + "%");
    });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

function initForm() {
  const form = document.getElementById("plan-form");
  const date = document.getElementById("f-date");
  const status = document.getElementById("form-status");
  const summary = document.getElementById("summary");
  const summaryText = document.getElementById("summary-text");
  const today = new Date();
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  date.min = iso(today);
  const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });

  const fields = [
    { el: document.getElementById("f-name"), err: document.getElementById("e-name") },
    { el: document.getElementById("f-dive"), err: document.getElementById("e-dive") },
  ];
  fields.forEach(({ el, err }) => el.addEventListener("input", () => {
    if (el.value.trim()) { el.removeAttribute("aria-invalid"); err.hidden = true; }
  }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const via = (e.submitter && e.submitter.dataset.send) || "whatsapp";
    let first = null;
    let missing = 0;
    fields.forEach(({ el, err }) => {
      const bad = !el.value.trim();
      err.hidden = !bad;
      if (bad) { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", err.id); first = first || el; missing++; }
    });
    if (first) {
      first.focus();
      status.textContent = missing > 1 ? "Two details are missing, marked above." : "One detail is missing, marked above.";
      return;
    }

    const fd = new FormData(form);
    const people = Math.max(1, Math.min(12, parseInt(fd.get("people"), 10) || 1));
    const when = fd.get("date") ? dateFmt.format(new Date(fd.get("date") + "T12:00:00")) : "Flexible";
    const lines = [
      "Hello HALOCLINE, I would like to plan a dive.",
      "",
      "Name: " + fd.get("name").trim(),
      "Dive: " + fd.get("dive"),
      "Date: " + when,
      "Divers: " + people,
      "Experience: " + fd.get("exp"),
    ];
    const notes = (fd.get("notes") || "").trim();
    if (notes) lines.push("Notes: " + notes);
    const text = lines.join("\n");

    summaryText.textContent = text;
    summary.hidden = false;

    let url;
    if (via === "email") {
      url = "mailto:" + encodeURIComponent(CONFIG.email) + "?subject=" + encodeURIComponent("Planning a dive") + "&body=" + encodeURIComponent(text);
      location.href = url;
      status.textContent = "Your email app should open with this message. Add the recipient if it is empty, then send it yourself.";
    } else {
      const num = CONFIG.whatsapp.replace(/\D/g, "");
      url = "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
      window.open(url, "_blank", "noopener");
      status.textContent = "WhatsApp should open with this message. Choose who to send it to, then send it yourself.";
    }
  });
}

/* ---------------- Header: solid once past the descent ---------------- */

function initHeader() {
  const head = document.querySelector(".site-head");
  const dives = document.getElementById("dives");
  const update = () => head.classList.toggle("is-solid", dives.getBoundingClientRect().top <= head.offsetHeight);
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

/* ---------------- Start ---------------- */

function init() {
  renderContacts();
  initHeader();
  initForm();
  try { initTiles(); } catch (e) { /* photos still show without motion */ }

  const canvas = document.getElementById("water");
  const water = createWater(canvas);
  if (water) {
    root.classList.add("has-gl");
    water.start();
    const toggle = document.getElementById("water-toggle");
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      const pause = toggle.getAttribute("aria-pressed") !== "true";
      toggle.setAttribute("aria-pressed", String(pause));
      toggle.textContent = pause ? "Play water motion" : "Pause water motion";
      water.setPaused(pause);
    });
  }
  let story = false;
  try {
    story = initStory(water);
  } catch (err) {
    console.error("Descent story failed, showing stacked chapters", err);
    root.classList.remove("story-on");
  }
  if (!story && water) {
    // GSAP failed to load: chapters stay stacked, and the water still darkens with scroll.
    const section = document.getElementById("descent");
    const onScroll = () => {
      const r = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      water.setDepth(p);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
