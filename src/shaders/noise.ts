// Noise functions for procedural texture generation

export const noiseShaderCode = `
// Hash function for pseudo-random number generation
fn hash(p: vec2f) -> f32 {
  let p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  let p4 = p3 + dot(p3, vec3f(p3.y, p3.z, p3.x) + 19.19);
  return fract((p4.x + p4.y) * p4.z);
}

// 2D Perlin-like noise
fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);

  let a = hash(i);
  let b = hash(i + vec2f(1.0, 0.0));
  let c = hash(i + vec2f(0.0, 1.0));
  let d = hash(i + vec2f(1.0, 1.0));

  let u = f * f * (3.0 - 2.0 * f);

  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

// Fractal Brownian Motion (FBM) - layered noise
fn fbm(p: vec2f, octaves: i32) -> f32 {
  var value = 0.0;
  var amplitude = 0.5;
  var frequency = 1.0;
  var point = p;

  for (var i = 0; i < octaves; i++) {
    value += amplitude * noise(point * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
    point = point * 2.02; // Slight rotation to reduce artifacts
  }

  return value;
}

// Voronoi/Cellular noise for creating cell-like patterns
fn voronoi(p: vec2f) -> vec2f {
  let i = floor(p);
  let f = fract(p);

  var minDist = 1.0;
  var minDist2 = 1.0;

  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let neighbor = vec2f(f32(x), f32(y));
      let point = hash(i + neighbor) * 0.8 + 0.1;
      let diff = neighbor + point - f;
      let dist = length(diff);

      if (dist < minDist) {
        minDist2 = minDist;
        minDist = dist;
      } else if (dist < minDist2) {
        minDist2 = dist;
      }
    }
  }

  return vec2f(minDist, minDist2);
}

// Simple turbulence
fn turbulence(p: vec2f, octaves: i32) -> f32 {
  var value = 0.0;
  var amplitude = 1.0;
  var frequency = 1.0;

  for (var i = 0; i < octaves; i++) {
    value += abs(noise(p * frequency)) * amplitude;
    frequency *= 2.0;
    amplitude *= 0.5;
  }

  return value;
}
`;
