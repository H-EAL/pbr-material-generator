// Test material unified shader - outputs solid colors for each texture type
// This makes it easy to verify the unified shader system is working correctly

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

    // Output distinct solid colors for each texture type to verify the system works
    // Albedo: Red
    textureStore(albedoTexture, coords, vec4f(1.0, 0.0, 0.0, 1.0));

    // ORM: Cyan for occlusion, Green for roughness, Blue for metallic
    textureStore(ormTexture, coords, vec4f(1.0, 1.0, 1.0, 1.0));

    // Emissive: Magenta
    textureStore(emissiveTexture, coords, vec4f(1.0, 0.0, 1.0, 1.0));

    // Normal: Neutral normal (pointing up)
    textureStore(normalTexture, coords, vec4f(0.5, 0.5, 1.0, 1.0));
}
