import type { MaterialParams, PBRTextures } from "../types/material";
import { UnifiedMaterialShaderRunner } from "../webgpu/unifiedShader";
import { webgpuContext } from "../webgpu/context";

/**
 * Material generator that uses unified shaders to generate all 7 PBR textures in one pass.
 */
export class MaterialGenerator {
    private shaderCode: string;

    constructor(shaderCode: string) {
        this.shaderCode = shaderCode;
    }

    /**
     * Generate all PBR textures for this material using a unified shader.
     */
    async generateAll(params: MaterialParams): Promise<PBRTextures> {
        // Ensure WebGPU is initialized
        if (!webgpuContext.device) {
            throw new Error("WebGPU device not initialized. Please refresh the page.");
        }

        const runner = new UnifiedMaterialShaderRunner();
        runner.createPipeline(this.shaderCode);

        const textures = await runner.executeUnified(params.resolution, {
            scale: params.scale,
            seed: params.seed,
            roughnessMin: params.roughnessMin,
            roughnessMax: params.roughnessMax,
            metallicValue: params.metallicValue,
            aoStrength: params.aoStrength,
            normalStrength: params.normalStrength,
        });

        runner.destroy();
        return textures;
    }
}
