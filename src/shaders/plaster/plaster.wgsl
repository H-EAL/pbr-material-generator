// Plaster material unified shader - generates all 4 PBR textures in one pass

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
    let variation = fbm(p * 4.0, 4);
    let patches = fbm(p * 2.0, 2);
    let fineTexture = fbm(p * 15.0, 6);

    // ===== ALBEDO =====
    let baseColor = vec3f(0.88, 0.86, 0.82);
    var color = baseColor + (variation - 0.5) * 0.08;

    if (patches > 0.6) {
        color = color - 0.05;
    }

    color = clamp(color, vec3f(0.0), vec3f(1.0));
    textureStore(albedoTexture, coords, vec4f(color, 1.0));

    // ===== ROUGHNESS =====
    let baseRoughness = mix(params.roughnessMin, params.roughnessMax, 0.6);
    let roughnessVariation = fbm(p * 12.0, 5) * 0.15;
    let roughness = clamp(baseRoughness + roughnessVariation, 0.0, 1.0);

    // ===== METALLIC =====
    let metallic = params.metallicValue;

    // ===== AMBIENT OCCLUSION =====
    let detail = fbm(p * 20.0, 4);
    let ao = mix(1.0 - params.aoStrength * 0.5, 1.0, detail);
    let aoFinal = clamp(ao, 0.0, 1.0);

    // ===== ORM TEXTURE (Occlusion-Roughness-Metallic) =====
    textureStore(ormTexture, coords, vec4f(aoFinal, roughness, metallic, 1.0));

    // ===== EMISSIVE =====
    textureStore(emissiveTexture, coords, vec4f(0.0, 0.0, 0.0, 1.0));

    // ===== NORMAL =====
    let strength = params.normalStrength * 0.5;
    let epsilon = 1.0 / params.resolution;

    let h = fineTexture;
    let hx = fbm((p + vec2f(epsilon, 0.0)) * 15.0, 6);
    let hy = fbm((p + vec2f(0.0, epsilon)) * 15.0, 6);

    let dx = (hx - h) / epsilon * strength;
    let dy = (hy - h) / epsilon * strength;
    let normal = normalize(vec3f(-dx, -dy, 1.0));
    let normalMap = normal * 0.5 + 0.5;
    textureStore(normalTexture, coords, vec4f(normalMap, 1.0));
}
