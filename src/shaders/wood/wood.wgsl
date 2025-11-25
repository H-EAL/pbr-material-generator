// ============================================================================
// Procedural Wood PBR Baker (WGSL)
// Outputs: Albedo (rgba8unorm, sRGB sampling), ORM (rgba8unorm, linear),
//          Normal (rgba8unorm, linear), Emissive (rgba8unorm, linear)
// Packing: ORM => R=AO, G=Roughness, B=Metallic, A=1
// ============================================================================

// --------------------------- Math / Noise Helpers ---------------------------

fn hash11(n: f32) -> f32 {
  // Simple scalar hash
  let x = fract(sin(n) * 43758.5453123);
  return x;
}

fn hash21(p: vec2f) -> f32 {
  // 2D -> 1D hash in 0..1
  let x = sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453123;
  return fract(x);
}

fn hash22(p: vec2f) -> vec2f {
  // 2D -> 2D hash in 0..1
  return vec2f(
    hash21(p + 3.17),
    hash21(p + 7.31)
  );
}

fn valueNoise2(p: vec2f) -> f32 {
  // Value noise with bilinear interpolation
  let i  = floor(p);
  let f  = fract(p);
  let u  = f * f * (3.0 - 2.0 * f);  // smoothstep

  let a  = hash21(i + vec2f(0.0, 0.0));
  let b  = hash21(i + vec2f(1.0, 0.0));
  let c  = hash21(i + vec2f(0.0, 1.0));
  let d  = hash21(i + vec2f(1.0, 1.0));

  let k0 = mix(a, b, u.x);
  let k1 = mix(c, d, u.x);
  return mix(k0, k1, u.y);
}

fn fbm2(p: vec2f, octaves: i32) -> f32 {
  var amp: f32 = 0.5;
  var freq: f32 = 1.0;
  var sum: f32 = 0.0;
  for (var i: i32 = 0; i < octaves; i = i + 1) {
    sum += valueNoise2(p * freq) * amp;
    freq *= 2.02;
    amp  *= 0.5;
  }
  return sum;
}

// 2D voronoi22: returns (distance_to_feature, feature_id)
fn voronoi2(p: vec2f) -> vec2f {
  let ip = floor(p);
  let fp = fract(p);

  var md: f32 = 1e9;
  var fid: f32 = 0.0;

  // search neighboring cells
  for (var j: i32 = -1; j <= 1; j = j + 1) {
    for (var i: i32 = -1; i <= 1; i = i + 1) {
      let g   = vec2f(f32(i), f32(j));
      let cell = ip + g;

      // jittered feature point in cell
      let r = hash22(cell) * 0.9 + 0.05;
      let d = distance(fp, g + r);

      if (d < md) {
        md  = d;
        // encode id as a stable hash of the cell coords
        fid = hash21(vec2f(cell.x * 37.0 + cell.y * 57.0));
      }
    }
  }
  return vec2f(md, fid);
}

// Triangle wave (0..1..0..)
fn tri(x: f32) -> f32 {
  let f = fract(x);
  return 1.0 - abs(2.0 * f - 1.0);
}

// Crisp band selector: pulse around [a,b]
fn band(x: f32, a: f32, b: f32, k: f32) -> f32 {
  return smoothstep(a - k, a + k, x) * (1.0 - smoothstep(b - k, b + k, x));
}

// Low-cost 2D domain warp using fbm
fn warp2(p: vec2f, amp: f32, freq: f32) -> vec2f {
  let n = vec2f(
    fbm2(p * freq + vec2f(173.0, 53.0), 4),
    fbm2(p * (freq * 0.9) + vec2f(11.0, 97.0), 4)
  ) * 2.0 - 1.0;
  return n * amp;
}

// --------------------------- Wood Pattern Controls --------------------------

const RING_FREQ: f32      = 11.0;  // base rings per unit
const RING_VAR: f32       = 0.55;  // ring width variability
const WARP1_AMP: f32      = 0.20;  // large-scale ring wobble
const WARP1_FREQ: f32     = 1.6;
const WARP2_AMP: f32      = 0.04;  // fine wobble
const WARP2_FREQ: f32     = 7.0;

const FIBER_FREQ_X: f32   = 85.0;  // longitudinal fiber lines (along x)
const FIBER_STRENGTH: f32 = 0.20;

const PORE_DENS: f32      = 0.30;  // pores frequency
const PORE_STRENGTH: f32  = 0.35;  // darkening & height dip
const PORE_THICK: f32     = 0.06;  // pore band thickness

// Returns (ringVal, earlywoodMask, latewoodMask, poresMask)
fn woodRingsGrain(p0: vec2f) -> vec4f {
  // Domain warp
  var p = p0 + warp2(p0, WARP1_AMP, WARP1_FREQ) + warp2(p0 + 37.0, WARP2_AMP, WARP2_FREQ);

  // Growth rings along y with variability
  let widthNoise = fbm2(p * 0.7, 3) * RING_VAR + (1.0 - RING_VAR);
  let t  = p.y * RING_FREQ * widthNoise;

  let triVal = tri(t);
  let rings  = pow(triVal, 1.6);

  // Early vs late masks
  let early  = smoothstep(0.35, 0.95, triVal);
  let late   = 1.0 - smoothstep(0.10, 0.60, triVal);

  // Fibers (longitudinal)
  let fibers = fbm2(vec2f(p.x * FIBER_FREQ_X, p.y * 3.0), 3) * 2.0 - 1.0;
  let fiberMask = clamp(0.5 + fibers * 0.5, 0.0, 1.0);

  // Pores (earlywood banded + stochastic)
  let poreNoise = fbm2(p * 6.5 + 13.3, 3);
  let poresBand = band(triVal, 0.45, 0.65, PORE_THICK);
  let pores = clamp(early * poresBand * (step(1.0 - PORE_DENS, poreNoise)), 0.0, 1.0);

  let ringVal = clamp(mix(rings, rings * (0.85 + fiberMask * FIBER_STRENGTH), 0.6), 0.0, 1.0);
  return vec4f(ringVal, early, late, pores);
}

// Wood height (drives normals) — earlywood lower, latewood higher, pores dip
fn woodHeight(p: vec2f) -> f32 {
  let g = woodRingsGrain(p);
  let ringVal = g.x;
  let early   = g.y;
  let late    = g.z;
  let pores   = g.w;

  var h = mix(0.35, 0.65, ringVal);
  h += late * 0.10;
  h -= early * 0.05;
  h -= pores * (PORE_STRENGTH * 0.25);

  let micro = fbm2(vec2f(p.x * 50.0, p.y * 2.5), 2) * 0.02;
  h += micro;

  return clamp(h, 0.0, 1.0);
}

// ------------------------------- Bindings -----------------------------------

@group(0) @binding(0) var albedoTexture:   texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(1) var ormTexture:      texture_storage_2d<rgba8unorm, write>; // R=AO, G=Roughness, B=Metallic
@group(0) @binding(2) var emissiveTexture:  texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(3) var normalTexture:    texture_storage_2d<rgba8unorm, write>;

struct Params {
  scale: f32,          // tiling factor applied to uv
  seed: f32,           // domain offset (scalar -> expanded to vec2)
  roughnessMin: f32,
  roughnessMax: f32,
  metallicValue: f32,  // wood: 0
  aoStrength: f32,     // 0..1, modulates AO depth a bit
  normalStrength: f32, // normal intensity
  resolution: f32,     // width==height
}

@group(0) @binding(4) var<uniform> params: Params;

// --------------------------------- Kernel -----------------------------------

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let tc = vec2<u32>(gid.xy);
  let resU = u32(params.resolution);
  if (tc.x >= resU || tc.y >= resU) { return; }

  let uv = vec2f(f32(tc.x), f32(tc.y)) / params.resolution;
  // Expand scalar seed to vec2; slight asymmetry avoids repetition
  let p  = uv * params.scale + vec2f(params.seed, params.seed * 1.37);

  // Species-ish palette (linear)
  let colEarly = vec3f(0.72, 0.55, 0.38);
  let colLate  = vec3f(0.53, 0.38, 0.22);
  let colTint  = vec3f(0.95, 0.92, 0.88);

  let g = woodRingsGrain(p);
  let ringVal = g.x;
  let early   = g.y;
  let late    = g.z;
  let pores   = g.w;

  // ---------------------------- Albedo (linear) -----------------------------
  var albedo = mix(colEarly, colLate, ringVal);
  let colorVar = fbm2(p * 1.7 + 21.0, 3) * 0.5 + 0.5;
  let weather  = fbm2(p * 5.3 + 7.0, 4) * 0.5 + 0.5;
  albedo = mix(albedo, albedo * colTint, 0.15 + 0.15 * colorVar);
  albedo *= 0.95 + 0.05 * weather;
  // pores darken
  albedo = mix(albedo, albedo * 0.65, pores * PORE_STRENGTH);
  albedo = clamp(albedo, vec3f(0.0), vec3f(1.0));

  // ----------------------------- Height / Normal ----------------------------
  let hC = woodHeight(p);
  // central differences in same domain as height
  let texel = params.scale / params.resolution;
  let hL = woodHeight(p - vec2f(texel, 0.0));
  let hR = woodHeight(p + vec2f(texel, 0.0));
  let hD = woodHeight(p - vec2f(0.0, texel));
  let hU = woodHeight(p + vec2f(0.0, texel));
  let dx = (hR - hL) * 0.5 * params.normalStrength;
  let dy = (hU - hD) * 0.5 * params.normalStrength;
  let n  = normalize(vec3f(-dx, -dy, 1.0));
  let normalMap = n * 0.5 + 0.5;

  // ------------------------------- Roughness --------------------------------
  var roughness = mix(params.roughnessMin, params.roughnessMax, 0.55);
  roughness += early * 0.12;                 // earlywood rougher
  roughness -= late  * 0.08;                 // latewood smoother
  roughness += pores * (0.18 * PORE_STRENGTH);
  roughness += (fbm2(p * 3.0, 2) - 0.5) * 0.06;
  roughness  = clamp(roughness, 0.03, 1.0);

  // -------------------------------- Metallic --------------------------------
  let metallic = clamp(params.metallicValue, 0.0, 1.0); // wood ~= 0.0

  // ----------------------------------- AO -----------------------------------
  var ao = 1.0;
  ao -= late * 0.20;
  ao -= pores * (0.30 * PORE_STRENGTH);
  ao *= (0.97 + fbm2(p * 2.8, 3) * 0.03);
  // allow external overall strength
  ao = mix(1.0, ao, clamp(params.aoStrength, 0.0, 1.0));
  ao = clamp(ao, 0.07, 1.0);

  // -------------------------------- Emissive --------------------------------
  let emissive = vec3f(0.0);

  // --------------------------------- Stores ---------------------------------
  textureStore(albedoTexture,   tc, vec4f(albedo, 1.0));               // sRGB sampling
  textureStore(ormTexture,      tc, vec4f(ao, roughness, metallic, 1.0)); // linear
  textureStore(normalTexture,   tc, vec4f(normalMap, 1.0));            // linear
  textureStore(emissiveTexture, tc, vec4f(emissive, 1.0));             // linear
}
