import { webgpuContext } from "./context";
import { noiseShaderCode } from "../shaders/noise";

export class UnifiedMaterialShaderRunner {
    private device: GPUDevice | null = null;
    private pipeline: GPUComputePipeline | null = null;

    createPipeline(shaderCode: string) {
        if (!webgpuContext.device) {
            console.error("WebGPU device not initialized. Context state:", {
                device: webgpuContext.device,
                adapter: webgpuContext.adapter,
                isSupported: webgpuContext.isSupported,
            });
            throw new Error("WebGPU device not initialized. Please refresh the page.");
        }

        this.device = webgpuContext.device;

        // Combine noise functions with the shader code
        const fullShaderCode = `${noiseShaderCode}\n\n${shaderCode}`;

        const shaderModule = this.device.createShaderModule({
            code: fullShaderCode,
        });

        this.pipeline = this.device.createComputePipeline({
            layout: "auto",
            compute: {
                module: shaderModule,
                entryPoint: "main",
            },
        });
    }

    async executeUnified(
        resolution: number,
        params: {
            scale: number;
            seed: number;
            roughnessMin: number;
            roughnessMax: number;
            metallicValue: number;
            aoStrength: number;
            normalStrength: number;
        }
    ): Promise<{
        albedo: ImageBitmap;
        orm: ImageBitmap;
        emissive: ImageBitmap;
        normal: ImageBitmap;
    }> {
        if (!this.device || !this.pipeline) {
            throw new Error("Pipeline not created");
        }

        // Create 4 storage textures for output
        const textures = {
            albedo: webgpuContext.createTexture(resolution, resolution),
            orm: webgpuContext.createTexture(resolution, resolution),
            emissive: webgpuContext.createTexture(resolution, resolution),
            normal: webgpuContext.createTexture(resolution, resolution),
        };

        // Create uniform buffer for parameters
        const paramsData = new Float32Array([
            params.scale,
            params.seed,
            params.roughnessMin,
            params.roughnessMax,
            params.metallicValue,
            params.aoStrength,
            params.normalStrength,
            resolution,
        ]);

        const paramsBuffer = webgpuContext.createBuffer(
            paramsData.byteLength,
            GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        );

        this.device.queue.writeBuffer(paramsBuffer, 0, paramsData);

        // Create bind group with all textures and params
        const bindGroup = this.device.createBindGroup({
            layout: this.pipeline.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: textures.albedo.createView() },
                { binding: 1, resource: textures.orm.createView() },
                { binding: 2, resource: textures.emissive.createView() },
                { binding: 3, resource: textures.normal.createView() },
                { binding: 4, resource: { buffer: paramsBuffer } },
            ],
        });

        // Execute compute shader
        const commandEncoder = this.device.createCommandEncoder();
        const passEncoder = commandEncoder.beginComputePass();
        passEncoder.setPipeline(this.pipeline);
        passEncoder.setBindGroup(0, bindGroup);

        const workgroupCount = Math.ceil(resolution / 8);
        passEncoder.dispatchWorkgroups(workgroupCount, workgroupCount);
        passEncoder.end();

        this.device.queue.submit([commandEncoder.finish()]);

        // Read back all textures
        const [albedo, orm, emissive, normal] = await Promise.all([
            webgpuContext.readTexture(textures.albedo),
            webgpuContext.readTexture(textures.orm),
            webgpuContext.readTexture(textures.emissive),
            webgpuContext.readTexture(textures.normal),
        ]);

        // Cleanup
        paramsBuffer.destroy();
        textures.albedo.destroy();
        textures.orm.destroy();
        textures.emissive.destroy();
        textures.normal.destroy();

        return { albedo, orm, emissive, normal };
    }

    destroy() {
        this.pipeline = null;
        this.device = null;
    }
}
