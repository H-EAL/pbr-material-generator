// Metal material unified shader - generates all 4 PBR textures in one pass

@group(0) @binding(0) var albedoTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(1) var ormTexture: texture_storage_2d<rgba8unorm, write>; // Occlusion-Roughness-Metallic
@group(0) @binding(2) var emissiveTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(3) var normalTexture: texture_storage_2d<rgba8unorm, write>;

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

@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) global_id: vec3u) {
    let resolution = u32(params.resolution);

    if (global_id.x >= resolution || global_id.y >= resolution) {
        return;
    }

    let coords = vec2i(global_id.xy);
    let uv = vec2f(f32(global_id.x) / f32(resolution), f32(global_id.y) / f32(resolution));
    let p = uv * params.scale + params.seed;

    // ===== SHARED COMPUTATIONS =====
    let scratches = turbulence(p * 50.0, 3);
    let dirt = fbm(p * 8.0, 4);
    let wear = fbm(p * 5.0, 3);
    let detail = turbulence(p * 50.0, 3) * 0.3 + fbm(p * 10.0, 4) * 0.7;

    // ===== ALBEDO =====
    let baseColor = vec3f(0.65, 0.67, 0.68);
    var color = baseColor;

    if (scratches > 0.7) {
        color = color + 0.1;
    }

    if (dirt < 0.3) {
        color = color - 0.15;
    }

    color = clamp(color, vec3f(0.0), vec3f(1.0));
    textureStore(albedoTexture, coords, vec4f(color, 1.0));

    // ===== ROUGHNESS =====
    let baseRoughness = mix(params.roughnessMin, params.roughnessMax, 0.3);
    var roughness = baseRoughness;

    if (scratches > 0.7) {
        roughness = roughness + 0.3;
    }

    roughness = roughness + wear * 0.2;
    roughness = clamp(roughness, 0.0, 1.0);

    // ===== METALLIC =====
    var metallic = params.metallicValue;

    if (dirt < 0.3) {
        metallic = metallic * 0.7;
    }

    metallic = clamp(metallic, 0.0, 1.0);

    // ===== AMBIENT OCCLUSION =====
    var ao = 1.0;

    if (scratches > 0.8) {
        ao = 1.0 - params.aoStrength * 0.6;
    }

    if (dirt < 0.3) {
        ao = ao * 0.85;
    }

    ao = clamp(ao, 0.0, 1.0);

    // ===== ORM TEXTURE (Occlusion-Roughness-Metallic) =====
    textureStore(ormTexture, coords, vec4f(ao, roughness, metallic, 1.0));

    // ===== EMISSIVE =====
    textureStore(emissiveTexture, coords, vec4f(0.0, 0.0, 0.0, 1.0));

    // ===== NORMAL =====
    let epsilon = 1.0 / params.resolution;
    let h = detail;
    let hx = turbulence((p + vec2f(epsilon, 0.0)) * 50.0, 3) * 0.3 + fbm((p + vec2f(epsilon, 0.0)) * 10.0, 4) * 0.7;
    let hy = turbulence((p + vec2f(0.0, epsilon)) * 50.0, 3) * 0.3 + fbm((p + vec2f(0.0, epsilon)) * 10.0, 4) * 0.7;

    let dx = (hx - h) / epsilon * params.normalStrength;
    let dy = (hy - h) / epsilon * params.normalStrength;
    let normal = normalize(vec3f(-dx, -dy, 1.0));
    let normalMap = normal * 0.5 + 0.5;
    textureStore(normalTexture, coords, vec4f(normalMap, 1.0));
}
