/* Liquid glass reveal for the "a." icon in the footer.
   A droplet lands, spreads into the icon's tile, bends the letter into colour at its rim, then
   settles into the flat icon. Plays once when the footer comes into view, and again on hover or
   keyboard focus. Without WebGL2 or with reduced motion the plain icon simply stays.

   Ported from React to plain JS from "Liquid Glass Logo Reveal" by @shepovalovdenis (21st.dev),
   whose shader and spring timeline come from zanwei/glass-icon-reveal (MIT,
   https://github.com/zanwei/glass-icon-reveal). Here the backdrop is transparent, the glass always
   settles into the icon tile, and the tile is painted like assets/brand-icon.svg. */
(function () {
  "use strict";
  var icon = document.querySelector(".gf-brand-icon");
  if (!icon || !window.IntersectionObserver || !window.WebGL2RenderingContext) return;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  if (still.matches) return;
  var link = icon.closest("a");

  /* The mark, on the icon's 64 grid (same outline as scripts/favicon/build.mjs). */
  var LETTER = "M41.39 49L41.39 26.3C41.39 16.2 31.62 13.76 25.29 13.76C20.67 13.76 15.65 15.14 12.22 17.25L14 24.38C16.31 22.47 19.87 21.15 23.97 21.15C28.32 21.15 33.14 22.73 33.14 27.15L33.14 28.54C31.89 28.41 30.3 28.28 28.65 28.28C21.19 28.28 10.9 30.39 10.9 39.5C10.9 45.7 15.65 49.66 21.92 49.66C28.26 49.66 31.75 45.5 33.21 40.42L33.6 49ZM33.14 31.91L33.14 35.87C33.14 39.3 30.1 42.33 25.62 42.33C21.52 42.33 19.41 39.89 19.41 37.45C19.41 33.29 25.55 31.71 30.37 31.71C31.36 31.71 32.35 31.77 33.14 31.91Z";
  var MARK = { cx: 31.45, cy: 31.71, half: 20.55 };

  var TEX = 256;    // mark texture; the icon never draws larger than this
  var BOX = 0.75;   // share of the texture the mark fills, the rest is room for the distance field
  var ROOM = 1.3;   // canvas size relative to the icon, for the droplet's overshoot
  var PRESENT = 2;  // seconds the mark stays in glass
  var END = PRESENT + 1.1;
  var SETTLED = 0.955; // the mark's resting zoom at the end of the timeline

  var GLASS = {
    logoScale: MARK.half / 32 / SETTLED,
    offset: [(MARK.cx - 32) / 32 / SETTLED, (32 - MARK.cy) / 32 / SETTLED],
    depth: 1, dispersion: 1.7, bleed: 1.1, bevel: 0.2, corner: 4.6, cornerPull: 1.8, cornerWidth: 1.6,
    cornerFocus: 0.45, smear: 1.8, response: 0.42, startSize: 0.2, startZoom: 2.3, glide: 1.9,
    drift: 0.03, swell: 0.5, sheen: 1, lightTurn: 0.9
  };

  /* ---------- Mark -> texture + signed distance field (TinySDF method) ---------- */
  function drawMark() {
    var c = document.createElement("canvas");
    c.width = c.height = TEX;
    var x = c.getContext("2d", { willReadFrequently: true });
    var s = (TEX * BOX) / (MARK.half * 2);
    x.setTransform(s, 0, 0, s, TEX / 2 - MARK.cx * s, TEX / 2 - MARK.cy * s);
    x.fillStyle = "#fff";
    x.fill(new Path2D(LETTER), "nonzero");
    x.fillStyle = "#ff7629";
    x.fillRect(44, 41, 8, 8);
    return c;
  }

  function edt1d(grid, offset, stride, f, v, z) {
    var INF = 1e20, q, k, s, r;
    v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = grid[offset];
    for (q = 1, k = 0; q < TEX; q++) {
      f[q] = grid[offset + q * stride];
      do {
        r = v[k];
        s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (q = 0, k = 0; q < TEX; q++) {
      while (z[k + 1] < q) k++;
      r = v[k];
      grid[offset + q * stride] = f[r] + (q - r) * (q - r);
    }
  }

  function buildSdf(canvas) {
    var n = TEX * TEX, INF = 1e20, i;
    var px = canvas.getContext("2d").getImageData(0, 0, TEX, TEX).data;
    var outer = new Float64Array(n), inner = new Float64Array(n);
    for (i = 0; i < n; i++) {
      var a = px[i * 4 + 3] / 255, d = 0.5 - a;
      outer[i] = a >= 1 ? 0 : a <= 0 ? INF : d > 0 ? d * d : 0;
      inner[i] = a >= 1 ? INF : a <= 0 ? 0 : d < 0 ? d * d : 0;
    }
    var f = new Float64Array(TEX), z = new Float64Array(TEX + 1), v = new Uint16Array(TEX);
    [outer, inner].forEach(function (g) {
      for (i = 0; i < TEX; i++) edt1d(g, i, TEX, f, v, z);
      for (i = 0; i < TEX; i++) edt1d(g, i * TEX, 1, f, v, z);
    });
    var sdf = new Float32Array(n);
    for (i = 0; i < n; i++) sdf[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / TEX;
    return sdf;
  }

  /* ---------- Shader ---------- */
  var VERT = "#version 300 es\nin vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }";
  var FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uCenter;      // device px, GL coords
uniform float uTile;       // tile size, device px
uniform sampler2D uSdf;    // signed distance, texture units, + outside
uniform sampler2D uCol;    // premultiplied colour, mipmapped
uniform float uTexSize, uBoxFrac;
uniform float uPlateScale; // plate size relative to the tile
uniform float uShapeN;     // superellipse exponent: 2 = circle
uniform float uOptics;     // 1 = full refraction, 0 = flat
uniform float uPlateAlpha;
uniform float uLogoHalf;   // mark half size in plate units (zoom included)
uniform vec2 uLogoOff;
uniform float uBold, uBlur, uFrost, uDome;
uniform float uDrop;       // 1 while the glass is a round droplet, 0 once it is a tile
uniform float uRim, uReach, uCornerPull, uStreak, uWiden, uSlab, uEtaSpread;
uniform float uFocus, uFocusSplit, uRimLine, uCornerOn;
uniform float uDissolve;   // 0 -> 1 as the glass settles into the flat tile
uniform float uGlow, uFaceDisp, uVivid, uDisp, uBevelW;
uniform float uSheen, uSweep, uLightAng;

float px; // one device pixel in plate units

vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

// The icon's own tile: graphite, darker lip at the bottom, warm light around the orange dot.
vec3 plate(vec2 q) {
  float y = clamp(0.5 - 0.5 * q.y, 0.0, 1.0);
  vec3 c = mix(vec3(0.180, 0.180, 0.192), vec3(0.078, 0.078, 0.086), y);
  float r = length(q - vec2(0.5, -0.406)) / 1.24;
  float a = r < 0.45 ? mix(0.42, 0.12, r / 0.45) : mix(0.12, 0.0, clamp((r - 0.45) / 0.55, 0.0, 1.0));
  c = mix(c, vec3(0.988, 0.431, 0.125), a);
  return c * (1.0 - 0.55 * smoothstep(0.78, 1.0, y));
}

vec4 logoAt(vec2 q, float blur, float aa) {
  float k = 0.5 * uBoxFrac / uLogoHalf;
  vec2 uv = vec2(0.5 + (q.x - uLogoOff.x) * k, 0.5 - (q.y - uLogoOff.y) * k);
  float d = texture(uSdf, uv).r / k;
  float w = 0.75 * aa + blur;
  float a = 1.0 - smoothstep(-w, w, d - uBold * uLogoHalf);
  float lod = log2(max(1.0, w * k * uTexSize));
  vec4 c0 = textureLod(uCol, uv, lod);
  vec4 c1 = textureLod(uCol, uv, lod + 3.0);
  vec4 c2 = textureLod(uCol, uv, 7.0);
  vec3 c = c2.rgb / max(c2.a, 1e-4);
  c = mix(c, c1.rgb / max(c1.a, 1e-4), smoothstep(0.0, 0.06, c1.a));
  c = mix(c, c0.rgb / max(c0.a, 1e-4), smoothstep(0.02, 0.3, c0.a));
  return vec4(c, a);
}

// Superellipse field. Returns signed distance (plate units, - inside); g = 1 on the rim.
float shape(vec2 p, float scale, float n, out vec2 nOut, out float g, out vec2 dg) {
  vec2 pp = p / scale;
  vec2 a = max(abs(pp), vec2(1e-6));
  g = pow(pow(a.x, n) + pow(a.y, n), 1.0 / n);
  dg = sign(pp) * pow(a, vec2(n - 1.0)) * pow(max(g, 1e-6), 1.0 - n);
  float dgl = max(length(dg), 1e-6);
  nOut = dg / dgl;
  return (g - 1.0) / dgl * scale;
}

float contourRadius(vec2 p, float scale, float n) {
  vec2 a = max(abs(p / scale), vec2(1e-4));
  vec2 a1 = pow(a, vec2(n - 1.0));
  vec2 a2 = pow(a, vec2(n - 2.0));
  float k = (n - 1.0) * (a2.x * a1.y * a1.y + a2.y * a1.x * a1.x) / pow(max(dot(a1, a1), 1e-30), 1.5);
  return scale / max(k, 1e-3);
}

// A slab above the mark with a quarter-round edge: sight lines bend inward by Snell's law.
vec2 refractSample(float x, float bwF, float eta, float R, vec2 dirOut, vec2 p, float dome, float offMul) {
  float u = clamp(1.0 - x, 0.0, 0.995);
  float th = asin(u), thr = asin(u / eta);
  float z = uSlab + bwF * sqrt(1.0 - u * u);
  float off = offMul * z * tan(th - thr);
  off = off / (1.0 + off / (6.0 * R));
  return p - (dirOut * off + p * dome) * uOptics;
}

float bump(float x, float c, float w) { float d = (x - c) / w; return exp(-0.5 * d * d); }
// Visible spectrum, red (0) to violet (1).
vec3 spectrum(float x) {
  return vec3(bump(x, 0.34, 0.2) + 0.08 * bump(x, 0.93, 0.05), bump(x, 0.58, 0.1), bump(x, 0.8, 0.11));
}

void main() {
  px = 2.0 / uTile;
  vec2 p = (gl_FragCoord.xy - uCenter) * px;

  vec2 nOut, dg; float g;
  float sd = shape(p, uPlateScale, uShapeN, nOut, g, dg);
  float s = -sd;
  float bw = max(uBevelW, 0.004) * uPlateScale;
  float x = clamp(s / bw, 0.0, 1.0);
  float R = contourRadius(p, uPlateScale, uShapeN);
  vec2 pq = p * p;
  float diag = 4.0 * pq.x * pq.y / max((pq.x + pq.y) * (pq.x + pq.y), 1e-6);
  float dome = uDome * (1.0 - min(g * g, 1.0));
  vec2 dirOut = normalize(mix(nOut, p / max(length(p), 1e-4), 0.2));
  // Rounded corners curve both ways, so they draw content in from deeper than the sides.
  float cornerW = smoothstep(0.1, 0.9, 4.0 * nOut.x * nOut.x * nOut.y * nOut.y);
  float cornerness = max(cornerW, smoothstep(0.15, 0.75, diag)) * uCornerOn;
  float offMul = 1.0 + 0.4 * max(uCornerPull - 1.0, 0.0) * cornerness;
  vec2 focus = sign(p) * (pow(0.5, 1.0 / uShapeN) - uFocus * 0.70710678) * uPlateScale;
  float focusW = cornerness * uOptics;
  float bwF = max(uReach, 0.004) * (1.0 + uWiden * cornerness);
  float xf = clamp(s / bwF, 0.0, 1.0);
  // Footprint of one pixel after refraction, measured in uniform control flow.
  vec2 qc = refractSample(xf, bwF, 1.5, R, dirOut, p, dome, offMul);
  float foot = max(max(length(dFdx(qc)), length(dFdy(qc))), 0.25 * px);

  float soft = px + uBlur * 0.8;
  if (sd >= soft) { outColor = vec4(0.0); return; }

  // Lighting surface: flat toward the face, steep at the rim, with a second faint inner step.
  float y1 = 1.0 - x;
  const float K = 2.6;
  float base1 = max(1.0 - pow(y1, K), 1e-4);
  float db = min(pow(y1, K - 1.0) * pow(base1, 1.0 / K - 1.0), 25.0);
  float w2 = bw * 0.22;
  float t2 = clamp((s - bw * 0.62) / w2, -1.0, 1.0);
  float dd = bw * 0.08 * cos(t2 * 1.5707963) * 1.5707963 / w2 * step(abs(t2), 0.999);
  vec2 grad = -(db + dd) * nOut - uDome * 2.0 * g * dg * step(g, 1.0);

  float rblur = uBlur + 0.05 * length(qc - p) + min(uGlow * uOptics * (1.0 - xf) * foot / px, 0.04);

  // Each wavelength refracts by its own index, so the edge fans into colour while the face stays crisp.
  float streak = 0.35 * uStreak * bw * mix(0.15, 1.0, cornerW) * pow(1.0 - xf, 1.5) * uOptics;
  vec2 tangent = vec2(-nOut.y, nOut.x);
  vec3 acc = vec3(0.0), wsum = vec3(0.0);
  for (int i = 0; i < 20; i++) {
    float lam = (float(i) + 0.5) / 20.0;
    float c = uDisp * (1.0 - 2.0 * lam);
    vec2 along = tangent * (streak * 2.0 * (fract(float(i) * 0.618034 + 0.31) - 0.5));
    float cf = c * (lam > 0.5 ? 1.0 : 0.5);
    vec2 sp = refractSample(xf, bwF, 1.5 + uEtaSpread * c, R, dirOut, p + along, dome, offMul);
    vec2 focusL = focus - sign(p) * (0.70710678 * uFocusSplit * c * uPlateScale);
    float wFocus = (1.0 - xf) * smoothstep(0.0, uRimLine * (1.0 + 0.6 * c), xf);
    sp = mix(sp, mix(p + along, focusL, wFocus), focusW);
    float faceOnly = smoothstep(0.7, 1.0, xf) * uOptics;
    sp *= 1.0 + uFaceDisp * cf * faceOnly;
    vec4 l = logoAt(sp, rblur + 0.12 * streak + uFaceDisp * 0.5 * max(c, 0.0) * faceOnly, foot);
    vec3 w = spectrum(lam);
    acc += mix(plate(p / uPlateScale), l.rgb, l.a) * w;
    wsum += w;
  }
  vec3 trans = acc / wsum;
  float tl = dot(trans, vec3(0.2126, 0.7152, 0.0722));
  trans = clamp(tl + (trans - tl) * (1.0 + uVivid * uOptics), 0.0, 1.0);
  // A young droplet is milky; the haze only ever lightens.
  float haze = 1.0 - smoothstep(0.25, 0.75, dot(trans, vec3(0.2126, 0.7152, 0.0722)));
  trans = mix(trans, plate(p) + vec3(0.06), uFrost * 0.45 * haze);

  // A cool rim light that grows toward the steep edge, and a small key highlight.
  float glassAmt = pow(1.0 - uDissolve, 1.5);
  vec3 rimCol = vec3(0.80, 0.87, 0.97);
  vec3 Nl = normalize(vec3(-grad, 1.0));
  float side = dot(nOut, rot(normalize(vec2(-0.62, 0.78)), uLightAng));
  float fres = pow(1.0 - Nl.z, 1.5) * glassAmt;
  vec3 rim = rimCol * fres * (0.35 + 0.65 * max(side, -side * 0.8)) * uRim * 0.65;
  vec3 Hv = normalize(normalize(vec3(-0.45, 0.6, 0.66)) + vec3(0.0, 0.0, 1.0));
  float spc = pow(max(dot(Nl, Hv), 0.0), 140.0) * 0.8 * smoothstep(0.0, 0.25, y1);
  vec3 glass = trans * (1.0 - 0.25 * fres) + rim + vec3(spc) * glassAmt;
  glass = mix(glass, rimCol, uDrop * 0.4 * (1.0 - smoothstep(0.0, 0.1 * uPlateScale, s)));

  // While the glass holds the mark a soft band of light crosses the face.
  float sweepD = dot(p / uPlateScale, normalize(vec2(0.8, 0.6))) - uSweep;
  glass = mix(glass, vec3(1.0), uSheen * glassAmt * exp(-sweepD * sweepD / 0.03) * (0.55 + 0.45 * (1.0 - x)) * 0.22);

  float a = clamp(0.5 - sd / soft, 0.0, 1.0) * uPlateAlpha;
  outColor = vec4(clamp(glass, 0.0, 1.0) * a, a);
}`;

  function createRenderer(canvas) {
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (part) {
      var sh = gl.createShader(part[0]);
      gl.shaderSource(sh, part[1]);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var pos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    for (var i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) {
      var name = gl.getActiveUniform(prog, i).name;
      U[name] = gl.getUniformLocation(prog, name);
    }
    function texture(unit, minFilter, upload) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      upload();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    var mark = drawMark();
    texture(0, gl.LINEAR, function () {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, TEX, TEX, 0, gl.RED, gl.FLOAT, buildSdf(mark));
    });
    texture(1, gl.LINEAR_MIPMAP_LINEAR, function () {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, mark);
      gl.generateMipmap(gl.TEXTURE_2D);
    });
    gl.uniform1i(U.uSdf, 0);
    gl.uniform1i(U.uCol, 1);
    gl.uniform1f(U.uTexSize, TEX);
    gl.uniform1f(U.uBoxFrac, BOX);

    return function render(frame, size, tile) {
      if (canvas.width !== size) canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
      gl.uniform2f(U.uCenter, size / 2, size / 2);
      gl.uniform1f(U.uTile, tile);
      for (var k in frame) {
        if (typeof frame[k] === "number") gl.uniform1f(U[k], frame[k]);
        else gl.uniform2fv(U[k], frame[k]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  /* ---------- Spring timeline ---------- */
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function smoother(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); }
  // Critically damped spring from 0 to 1; response is its period in seconds.
  function spring(t, response) {
    if (t <= 0) return 0;
    var w = (2 * Math.PI) / response;
    return 1 - Math.exp(-w * t) * (1 + w * t);
  }
  var LANDS = 0.32; // the droplet has nearly landed and starts spreading into the tile

  function frameAt(T) {
    var P = GLASS;
    var grow = spring(T + 0.01, P.response);
    var morph = spring(T - LANDS, 0.4);
    var drop = 1 - smooth(0.05, 1, morph);
    var zoomIn = 0.25 * spring(T, 0.7) + 0.75 * smoother(0, P.glide, T);
    var release = spring(T - PRESENT - 0.05, 0.65);
    var view = (1 + (P.startZoom - 1) * (1 - zoomIn)) * (1 - (1 - SETTLED) * spring(T - 0.5, 2.4));
    var bandW = mix(P.bevel, Math.max(P.bevel, 0.4), drop);
    var scale = mix(P.startSize, 1, grow) * (1 + P.drift * spring(T - 0.3, 2.2)) * (1 - 0.03 * release);
    return {
      uPlateScale: scale,
      uShapeN: mix(2, P.corner, morph),
      uOptics: 1 - smooth(0.55, 1, release),
      uPlateAlpha: smooth(0, 0.08, T),
      uLogoHalf: P.logoScale * view,
      uLogoOff: [P.offset[0] * view, P.offset[1] * view],
      uSheen: P.sheen,
      uSweep: mix(-1.6, 1.6, smoother(0.7, PRESENT - 0.1, T)),
      uLightAng: P.lightTurn * smoother(0.4, PRESENT + 0.4, T),
      uBold: P.swell * 0.03 * (1 - zoomIn),
      uBlur: 0.05 * (1 - smooth(0.3, 0.95, grow)),
      uFrost: 1 - smooth(0.5, 0.95, grow),
      uDome: 0.15 * (1 - smooth(0.4, 0.95, grow)),
      uDrop: drop,
      uRim: 1 + 0.8 * drop,
      uReach: bandW * scale,
      uCornerPull: P.cornerPull,
      uStreak: P.smear,
      uWiden: P.cornerWidth,
      uSlab: 0.3 * P.depth,
      uEtaSpread: 0.06,
      uFocus: P.cornerFocus,
      uFocusSplit: 0.056 * P.bleed,
      uRimLine: 0.09,
      uCornerOn: smooth(0.35, 1, morph),
      uGlow: 0.012 * P.bleed,
      uFaceDisp: 0.012 * P.dispersion,
      uVivid: 0.85,
      uDissolve: release,
      uDisp: P.dispersion,
      uBevelW: bandW * (1 - release)
    };
  }

  /* ---------- Player ---------- */
  var canvas, render, raf = 0, last = 0, time = 0, playing = false, dead = false;

  function draw() {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    render(frameAt(time), Math.round(icon.offsetWidth * ROOM * dpr), icon.offsetWidth * dpr);
  }
  function stop() {
    playing = false;
    cancelAnimationFrame(raf);
    link.classList.remove("is-revealing");
  }
  function tick(now) {
    time += Math.min(0.05, (now - last) / 1000);
    last = now;
    if (time >= END) { time = END; draw(); stop(); return; }
    draw();
    raf = requestAnimationFrame(tick);
  }
  function setUp() {
    if (canvas || dead) return;
    canvas = document.createElement("canvas");
    canvas.className = "gf-brand-glass";
    canvas.setAttribute("aria-hidden", "true");
    try { render = createRenderer(canvas); } catch (e) { render = null; }
    if (!render) { dead = true; return; }
    canvas.addEventListener("webglcontextlost", function () { dead = true; stop(); canvas.remove(); });
    icon.after(canvas);
  }
  function play() {
    if (playing || still.matches) return;
    setUp();
    if (dead) return;
    playing = true;
    time = 0;
    draw();
    link.classList.add("is-revealing");
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // Prepare shortly before the footer arrives, play the first time the icon is really on screen.
  var near = new IntersectionObserver(function (entries) {
    if (!entries[entries.length - 1].isIntersecting) return;
    near.disconnect();
    (window.requestIdleCallback || setTimeout)(setUp);
  }, { rootMargin: "500px" });
  var seen = new IntersectionObserver(function (entries) {
    if (!entries[entries.length - 1].isIntersecting) return;
    seen.disconnect();
    play();
  }, { threshold: 1, rootMargin: "0px 0px -40px 0px" });
  near.observe(icon);
  seen.observe(icon);

  link.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") play(); });
  link.addEventListener("focus", function () { if (link.matches(":focus-visible")) play(); });
})();
