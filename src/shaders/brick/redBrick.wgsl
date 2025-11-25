// ============================================================================
// Procedural Red Brick PBR Baker (WGSL)
// Outputs: Albedo, ORM (R=AO, G=Roughness, B=Metallic), Emissive, Normal
// Tiles: Running bond with configurable scale via params.scale
// ============================================================================

const BRICK_FREQ: vec2f = vec2f(6.0, 3.2);      // bricks per unit in X/Y
const MORTAR_WIDTH: f32 = 0.085;                // mortar thickness control
const EDGE_CHIP_INTENSITY: f32 = 0.08;
const CRACK_INTENSITY: f32 = 0.07;
const MORTAR_COLOR_A: vec3f = vec3f(0.82, 0.79, 0.75);
const MORTAR_COLOR_B: vec3f = vec3f(0.72, 0.69, 0.66);

struct Params {
    scale: f32,
    seed: f32,
    roughnessMin: f32,
    roughnessMax: f32,
    metallicValue: f32,
    aoStrength: f32,
    normalStrength: f32,
    resolution: f32,
}

struct BrickSample {
    mortarMask: f32,
    variation: f32,
    localUV: vec2f,
    cell: vec2f,
    edgeX: f32,
    edgeY: f32,
}

@group(0) @binding(0) var albedoTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(1) var ormTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(2) var emissiveTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(3) var normalTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(4) var<uniform> params: Params;

fn sampleBrick(pos: vec2f) -> BrickSample {
    let scaled = pos * BRICK_FREQ;
    let row = floor(scaled.y);
    let rowInt = i32(row);
    let offset = f32(rowInt & 1) * 0.5;
    let brickCoords = vec2f(scaled.x + offset, scaled.y);

    let cell = floor(brickCoords);
    let local = fract(brickCoords);

    let jitter = hash(cell + vec2f(9.31, 4.71)) * 0.14 - 0.07;
    let skew = clamp(local + (local - 0.5) * jitter, vec2f(0.0), vec2f(1.0));

    let edgeX = min(skew.x, 1.0 - skew.x);
    let edgeY = min(skew.y, 1.0 - skew.y);
    let mortarEdge = min(edgeX * 1.25, edgeY * 1.0);
    let mortarMask = smoothstep(MORTAR_WIDTH, MORTAR_WIDTH + 0.03, mortarEdge);

    let variation = hash(cell + vec2f(params.seed, params.seed * 1.37));

    return BrickSample(mortarMask, variation, local, cell, edgeX, edgeY);
}

fn brickHeightField(pos: vec2f) -> f32 {
    let sample = sampleBrick(pos);
    let mortarNoise = fbm(pos * 5.0 + 12.37, 2) * 0.04;
    let brickNoise = fbm((pos + sample.cell * 0.37) * 6.5, 3) * 0.12;
    let chipMask = smoothstep(0.65, 1.0, fbm((pos + sample.variation) * 12.0, 2));
    let cracks = smoothstep(0.7, 0.95, fbm((pos + sample.cell * 0.91) * 15.0, 4));

    let mortarHeight = 0.18 + mortarNoise;
    var brickHeight = 0.55 + brickNoise + chipMask * 0.08;
    brickHeight = brickHeight - cracks * CRACK_INTENSITY;
    brickHeight = brickHeight - smoothstep(0.0, 0.03, min(sample.edgeX, sample.edgeY)) * EDGE_CHIP_INTENSITY;

    return mix(mortarHeight, brickHeight, sample.mortarMask);
}

fn brickColor(pos: vec2f, sample: BrickSample) -> vec3f {
    let baseDark = vec3f(0.40, 0.10, 0.07);
    let baseMid = vec3f(0.58, 0.16, 0.11);
    let baseLight = vec3f(0.78, 0.28, 0.21);

    let mortarVariation = hash(sample.cell + vec2f(1.73, 8.31));
    let mortarColor = mix(MORTAR_COLOR_A, MORTAR_COLOR_B, mortarVariation);
    let mortarDetail = fbm(pos * 7.0 + sample.variation * 2.1, 2) * 0.05;
    let mortarTinted = mortarColor * (0.96 + mortarDetail);

    var brickHue = mix(baseMid, baseLight, sample.variation);
    brickHue = mix(brickHue, baseDark, smoothstep(0.65, 1.0, sample.variation));

    let verticalGradient = smoothstep(0.0, 1.0, sample.localUV.y);
    let surfaceNoise = fbm((pos + sample.cell * 0.51) * 4.5, 4) * 0.2;
    let soot = smoothstep(0.35, 1.1, fbm(pos * 0.9 + 3.7, 3));
    let edgeWear = smoothstep(0.05, 0.0, min(sample.edgeX * 1.2, sample.edgeY * 0.8));
    let cracks = smoothstep(0.72, 0.96, fbm((pos + sample.cell * 0.73) * 16.0, 4));

    brickHue = brickHue * (0.9 + surfaceNoise * 0.2);
    brickHue = mix(brickHue, brickHue * 0.7, soot * 0.25);
    brickHue = mix(brickHue, brickHue + vec3f(0.08, 0.05, 0.02), edgeWear * 0.4);
    brickHue = mix(brickHue, brickHue * 0.45, cracks * 0.4);
    brickHue = brickHue * (0.95 + verticalGradient * 0.05);

    return mix(mortarTinted, clamp(brickHue, vec3f(0.0), vec3f(1.0)), sample.mortarMask);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) global_id: vec3u) {
    let resolution = u32(params.resolution);
    if (global_id.x >= resolution || global_id.y >= resolution) {
        return;
    }

    let coords = vec2i(global_id.xy);
    let uv = vec2f(f32(global_id.x), f32(global_id.y)) / params.resolution;
    let p = uv * params.scale + params.seed;

    let sample = sampleBrick(p);
    let color = brickColor(p, sample);
    let crackSignal = smoothstep(0.72, 0.96, fbm((p + sample.cell * 0.73) * 16.0, 4));
    textureStore(albedoTexture, coords, vec4f(color, 1.0));

    // Roughness (bricks slightly glossier than mortar)
    var roughness = mix(params.roughnessMin, params.roughnessMax, 0.55 + sample.variation * 0.25);
    roughness = roughness + (1.0 - sample.mortarMask) * 0.18;
    roughness = roughness + fbm((p + sample.variation) * 7.5, 3) * 0.05;
    roughness = roughness - crackSignal * 0.2;
    roughness = clamp(roughness, 0.0, 1.0);

    let metallic = params.metallicValue;

    // Ambient occlusion accentuates mortar recesses
    var ao = 1.0 - (1.0 - sample.mortarMask) * params.aoStrength * 0.55;
    ao = ao - smoothstep(0.0, 0.04, min(sample.edgeX, sample.edgeY)) * params.aoStrength * 0.25;
    ao = ao - fbm(p * 10.0 + 1.3, 2) * 0.05;
    ao = ao - crackSignal * params.aoStrength * 0.15;
    ao = clamp(ao, 0.0, 1.0);

    textureStore(ormTexture, coords, vec4f(ao, roughness, metallic, 1.0));

    // Emissive off
    textureStore(emissiveTexture, coords, vec4f(0.0, 0.0, 0.0, 1.0));

    // Normal map from height field
    let epsilon = 1.0 / params.resolution;
    let h = brickHeightField(p);
    let hx = brickHeightField(p + vec2f(epsilon, 0.0));
    let hy = brickHeightField(p + vec2f(0.0, epsilon));

    let dx = (hx - h) / epsilon * params.normalStrength;
    let dy = (hy - h) / epsilon * params.normalStrength;
    let normal = normalize(vec3f(-dx, -dy, 1.0));
    let normalMap = normal * 0.5 + 0.5;
    textureStore(normalTexture, coords, vec4f(normalMap, 1.0));
}
