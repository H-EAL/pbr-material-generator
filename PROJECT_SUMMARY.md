# Procedural PBR Material Generator - Project Summary

## Overview

A complete web-based tool for generating procedural PBR (Physically Based Rendering) materials using WebGPU compute shaders. The application allows users to generate all necessary texture maps for realistic 3D rendering.

## What Was Built

### Core Features

1. **WebGPU Integration**: Fast GPU-accelerated texture generation using compute shaders
2. **Multiple Material Types**: Concrete, Plaster, and Metal (with structure for adding more)
3. **Complete PBR Texture Sets**: Generates 7 texture types:
    - Albedo (base color)
    - Roughness
    - Metallic
    - Ambient Occlusion (AO)
    - Emissive
    - Normal maps
    - Height maps
4. **Parameter Controls**: Adjustable scale, roughness, metallic, AO strength, and normal strength
5. **Export Functionality**: Download individual textures or all at once as PNG files

### Technical Architecture

#### WebGPU Layer (`src/webgpu/`)

-   **context.ts**: Manages WebGPU device initialization and provides utilities for buffer/texture creation
-   **computeShader.ts**: Handles compute shader pipeline creation and execution

#### Shader Code (`src/shaders/`)

-   **noise.ts**: WGSL implementations of procedural noise functions:
    -   Perlin-like noise
    -   Fractal Brownian Motion (FBM)
    -   Voronoi/Cellular noise
    -   Turbulence

#### Material Generators (`src/materials/`)

-   **MaterialGenerator.ts**: Abstract base class for all material types
-   **ConcreteGenerator.ts**: Generates concrete textures with cracks and aggregate
-   **PlasterGenerator.ts**: Generates smooth plaster with subtle variation
-   **MetalGenerator.ts**: Generates metal with scratches and wear
-   **MaterialFactory.ts**: Factory pattern for creating material generators

#### React UI (`src/components/`)

-   **MaterialControls.tsx**: Control panel for selecting materials and adjusting parameters
-   **TextureGrid.tsx**: Grid display for all generated PBR textures
-   **TexturePreview.tsx**: Individual texture preview with canvas rendering

#### Utilities (`src/utils/`)

-   **download.ts**: Functions for converting ImageBitmap to downloadable PNG files

## How to Use

1. **Install Dependencies**:

    ```bash
    npm install
    ```

2. **Run Development Server**:

    ```bash
    npm run dev
    ```

3. **Open in Browser**:

    - Navigate to `http://localhost:5173`
    - Requires a WebGPU-capable browser (Chrome 113+, Edge 113+)

4. **Generate Textures**:
    - Select a material type
    - Adjust parameters as desired
    - Click "Generate Textures"
    - Preview all PBR maps
    - Download individual textures or all at once

## Key Technical Decisions

### Why WebGPU?

-   **Performance**: Parallel processing on GPU for real-time generation
-   **Modern API**: Future-proof technology replacing WebGL for compute workloads
-   **Compute Shaders**: Direct access to GPU compute capabilities

### Why Compute Shaders?

-   **Efficiency**: Generate entire textures in parallel (512x512 = 262,144 pixels simultaneously)
-   **Quality**: High-quality procedural algorithms run directly on GPU
-   **Scalability**: Easy to increase resolution or add complexity

### Architecture Patterns

-   **Factory Pattern**: Clean material type selection and instantiation
-   **Abstract Class**: Consistent interface for all material generators
-   **Modular Shaders**: Reusable noise functions shared across all materials

## Extending the Project

### Adding New Materials

1. Create new generator class in `src/materials/`
2. Extend `MaterialGenerator` base class
3. Implement all texture generation methods
4. Add to `MaterialFactory` switch statement
5. Update type definitions in `src/types/material.ts`

### Example Material Structure

```typescript
export class WoodGenerator extends MaterialGenerator {
    async generateAlbedo(params: MaterialParams): Promise<ImageBitmap> {
        // Create wood grain shader
        // Execute compute shader
        // Return generated texture
    }
    // ... implement other texture types
}
```

## Browser Requirements

-   Chrome 113+ or Edge 113+ (stable WebGPU support)
-   Other Chromium-based browsers with WebGPU enabled

## Future Enhancements

-   Additional material types (wood, stone, brick, fabric)
-   Custom texture resolution
-   Real-time 3D preview
-   Seamless/tileable texture option
-   Material presets and saving
-   Batch generation
-   Export as texture atlases

## Technologies

-   **React** + **TypeScript** for UI
-   **Vite** for fast development and building
-   **WebGPU** for GPU compute
-   **WGSL** for shader programming

## Project Status

✅ Fully functional material generator
✅ Three material types implemented
✅ Complete PBR texture generation
✅ Export functionality
✅ Parameter controls
✅ Modern, responsive UI
