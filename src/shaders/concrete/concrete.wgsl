// Concrete material unified shader - generates all 4 PBR textures in one pass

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

// Helper function: concrete height for normal/height maps
fn concreteHeight(pos: vec2f) -> f32 {
    var h = fbm(pos * 20.0, 4) * 0.5;

    // Aggregate stones create bumps
    let voronoiData = voronoi(pos * 15.0);
    let stoneDistance = voronoiData.x;
    let stoneID = voronoiData.y;
    let stoneThreshold = 0.15 + hash(vec2f(stoneID * 123.456, stoneID * 789.012)) * 0.1;

    if (stoneDistance < stoneThreshold) {
        let stoneMask = smoothstep(stoneThreshold, stoneThreshold * 0.5, stoneDistance);
        h = h + stoneMask * 0.3;

        // Add stone surface detail
        let stoneDetail = fbm(pos * 60.0, 2) * 0.5 + 0.5;
        h = h + stoneDetail * stoneMask * 0.1;
    }

    // Fine cement texture
    let fineDetail = fbm(pos * 40.0, 3) * 0.5;
    h = h + fineDetail * 0.08;

    return h;
}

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
    // Voronoi data for aggregate stones (used by multiple maps)
    let voronoiData = voronoi(p * 15.0);
    let stoneDistance = voronoiData.x;
    let stoneID = voronoiData.y;
    let stoneThreshold = 0.15 + hash(vec2f(stoneID * 123.456, stoneID * 789.012)) * 0.1;
    let stoneMask = smoothstep(stoneThreshold, stoneThreshold * 0.7, stoneDistance);
    let isStone = stoneDistance < stoneThreshold;

    // Cement variation (used by albedo and roughness)
    let cementVariation = fbm(p * 2.0, 4) * 0.5 + 0.5;

    // Fine details
    let fineNoise = fbm(p * 25.0, 3) * 0.5 + 0.5;
    let fineDetail = fbm(p * 40.0, 3) * 0.5 + 0.5;
    let microCrevices = fbm(p * 35.0, 4) * 0.5 + 0.5;

    // ===== ALBEDO =====
    let baseColor = vec3f(0.52, 0.51, 0.49);
    let cementColor = vec3f(0.48, 0.47, 0.45);
    let aggregateColor1 = vec3f(0.38, 0.36, 0.34);
    let aggregateColor2 = vec3f(0.62, 0.60, 0.58);
    let sandColor = vec3f(0.58, 0.54, 0.48);

    var color = mix(cementColor, baseColor, cementVariation);
    color = mix(color, color * 0.95, fineNoise * 0.3);

    if (isStone) {
        let stoneColorChoice = hash(vec2f(stoneID * 456.789, stoneID * 234.567));
        var stoneColor: vec3f;
        if (stoneColorChoice < 0.4) {
            stoneColor = aggregateColor1;
        } else if (stoneColorChoice < 0.8) {
            stoneColor = aggregateColor2;
        } else {
            stoneColor = sandColor;
        }

        let stoneVariation = hash(vec2f(stoneID * 999.111, stoneID * 333.777)) * 0.15;
        stoneColor = stoneColor * (0.9 + stoneVariation);
        color = mix(color, stoneColor, stoneMask * 0.85);
    }

    // Small aggregate particles
    let fineAggregate = voronoi(p * 45.0).x;
    if (fineAggregate < 0.08) {
        let particleColor = mix(sandColor, aggregateColor2, hash(vec2f(p.x * 999.0, p.y * 888.0)));
        color = mix(color, particleColor, 0.4);
    }

    // Weathering and subtle variations
    let weathering = fbm(p * 8.0, 3) * 0.5 + 0.5;
    color = color * (0.95 + weathering * 0.1);
    let cellDarkening = smoothstep(0.3, 0.0, stoneDistance);
    color = color * (1.0 - cellDarkening * 0.08);
    color = clamp(color, vec3f(0.0), vec3f(1.0));
    textureStore(albedoTexture, coords, vec4f(color, 1.0));

    // ===== ROUGHNESS =====
    let baseRoughness = mix(params.roughnessMin, params.roughnessMax, 0.75);
    var roughness = baseRoughness - cementVariation * 0.1;

    if (isStone) {
        roughness = mix(roughness, baseRoughness + 0.15, stoneMask);
    }

    let fineDetailRough = fbm(p * 30.0, 3) * 0.5 + 0.5;
    roughness = roughness + fineDetailRough * 0.08;
    roughness = clamp(roughness, 0.0, 1.0);

    // ===== METALLIC =====
    let metallic = params.metallicValue;

    // ===== AMBIENT OCCLUSION =====
    var ao = 1.0;

    if (isStone) {
        let edgeDistance = stoneDistance / stoneThreshold;
        let edgeShadow = smoothstep(1.0, 0.8, edgeDistance);
        ao = ao - edgeShadow * params.aoStrength * 0.4;
    }

    ao = ao - (1.0 - microCrevices) * params.aoStrength * 0.15;
    let largeVariation = fbm(p * 4.0, 3) * 0.5 + 0.5;
    ao = ao * (0.95 + largeVariation * 0.05);
    ao = clamp(ao, 0.0, 1.0);

    // ===== ORM TEXTURE (Occlusion-Roughness-Metallic) =====
    textureStore(ormTexture, coords, vec4f(ao, roughness, metallic, 1.0));

    // ===== EMISSIVE =====
    textureStore(emissiveTexture, coords, vec4f(0.0, 0.0, 0.0, 1.0));

    // ===== NORMAL =====
    let epsilon = 1.0 / params.resolution;
    let h = concreteHeight(p);
    let hx = concreteHeight(p + vec2f(epsilon, 0.0));
    let hy = concreteHeight(p + vec2f(0.0, epsilon));

    let dx = (hx - h) / epsilon * params.normalStrength;
    let dy = (hy - h) / epsilon * params.normalStrength;
    let normal = normalize(vec3f(-dx, -dy, 1.0));
    let normalMap = normal * 0.5 + 0.5;
    textureStore(normalTexture, coords, vec4f(normalMap, 1.0));
}
