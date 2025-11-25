# Quick Start Guide

## Run the Application

```bash
npm run dev
```

Open http://localhost:5173 in Chrome 113+ or Edge 113+

## Usage

1. **Select Material**: Choose from Concrete, Plaster, or Metal
2. **Adjust Parameters**:
    - Scale: Controls pattern size (0.1 - 5.0)
    - Roughness Min/Max: Surface roughness range (0.0 - 1.0)
    - Metallic: How metallic the surface is (0.0 - 1.0)
    - AO Strength: Ambient occlusion intensity (0.0 - 1.0)
    - Normal Strength: Normal map intensity (0.0 - 2.0)
3. **Randomize Seed**: Generate different variations
4. **Generate Textures**: Click to generate all PBR maps
5. **Download**: Download individual textures or all at once

## File Structure

```
src/
├── components/       # React UI components
├── materials/       # Material generators (add new materials here)
├── shaders/        # WGSL noise functions
├── webgpu/         # WebGPU utilities
├── types/          # TypeScript types
└── utils/          # Helper functions
```

## Adding a New Material

1. Create `src/materials/YourMaterialGenerator.ts`:

```typescript
import { MaterialGenerator } from "./MaterialGenerator";
import { ComputeShaderRunner } from "../webgpu/computeShader";
import type { MaterialParams } from "../types/material";

export class YourMaterialGenerator extends MaterialGenerator {
    async generateAlbedo(params: MaterialParams): Promise<ImageBitmap> {
        const runner = new ComputeShaderRunner();
        runner.createPipeline({
            shaderCode: `
fn computePixel(uv: vec2f) -> vec4f {
  let p = uv * params.scale + params.seed;
  // Your shader code here
  let color = vec3f(1.0, 0.0, 0.0); // Red for example
  return vec4f(color, 1.0);
}
      `,
            textureWidth: this.textureSize,
            textureHeight: this.textureSize,
        });

        const result = await runner.execute(this.textureSize, this.textureSize, {
            scale: params.scale,
            seed: params.seed,
        });
        runner.destroy();
        return result;
    }

    // Implement other methods: generateRoughness, generateMetallic, etc.
}
```

2. Add to `src/types/material.ts`:

```typescript
export type MaterialType = "concrete" | "plaster" | "metal" | "yourmaterial"; // Add here
```

3. Add to `src/materials/MaterialFactory.ts`:

```typescript
import { YourMaterialGenerator } from "./YourMaterialGenerator";

export class MaterialFactory {
    static createGenerator(type: MaterialType): MaterialGenerator {
        switch (type) {
            // ... existing cases
            case "yourmaterial":
                return new YourMaterialGenerator();
        }
    }
}
```

## Available Noise Functions (in shaders)

-   `noise(p: vec2f) -> f32`: Basic 2D noise
-   `fbm(p: vec2f, octaves: i32) -> f32`: Fractal Brownian Motion
-   `voronoi(p: vec2f) -> vec2f`: Cellular/Voronoi noise (returns min distance and second min)
-   `turbulence(p: vec2f, octaves: i32) -> f32`: Turbulent noise
-   `hash(p: vec2f) -> f32`: Pseudo-random hash function

## Shader Parameters Available

In your compute shader, you have access to:

```wgsl
struct Params {
  width: f32,      // Texture width
  height: f32,     // Texture height
  scale: f32,      // User-controlled scale
  seed: f32,       // Random seed
  param1: f32,     // Custom parameter 1
  param2: f32,     // Custom parameter 2
  param3: f32,     // Custom parameter 3
  param4: f32,     // Custom parameter 4
}
```

Access via `params.scale`, `params.seed`, etc.

## Tips

-   Use `fbm()` for natural-looking variation
-   Use `voronoi()` for cracks, cells, or tiles
-   Use `turbulence()` for scratches or chaos
-   Combine multiple noise functions for complexity
-   Test with different scales (try 0.5 - 2.0 range)
-   Normal maps should use small epsilon (~0.005-0.01) for derivative calculation

## Common Patterns

### Creating variation:

```wgsl
let variation = fbm(p * 5.0, 4) * 0.2;
let color = baseColor + variation;
```

### Creating cracks:

```wgsl
let voronoiVal = voronoi(p * 15.0);
if (voronoiVal.x < 0.08) {
  // This is a crack
}
```

### Normal map generation:

```wgsl
let epsilon = 0.01;
let h = fbm(p * 10.0, 5);
let hx = fbm((p + vec2f(epsilon, 0.0)) * 10.0, 5);
let hy = fbm((p + vec2f(0.0, epsilon)) * 10.0, 5);

let dx = (hx - h) / epsilon * strength;
let dy = (hy - h) / epsilon * strength;

let normal = normalize(vec3f(-dx, -dy, 1.0));
let normalMap = normal * 0.5 + 0.5; // Convert to [0,1]
```
