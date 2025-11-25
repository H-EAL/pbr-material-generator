import { webgpuContext } from "./context";
import { noiseShaderCode } from "../shaders/noise";

export interface ComputeShaderConfig {
    shaderCode: string;
    textureWidth: number;
    textureHeight: number;
    workgroupSize?: number;
}

export class ComputeShaderRunner {
    private device: GPUDevice;
    private pipeline: GPUComputePipeline | null = null;
    private bindGroup: GPUBindGroup | null = null;
    private outputTexture: GPUTexture | null = null;

    constructor() {
        if (!webgpuContext.device) {
            throw new Error("WebGPU context not initialized");
        }
        this.device = webgpuContext.device;
    }

    createPipeline(config: ComputeShaderConfig): void {
        const workgroupSize = config.workgroupSize || 8;

        // Create full shader with noise functions included
        const fullShaderCode = `
${noiseShaderCode}

@group(0) @binding(0) var outputTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(1) var<uniform> params: Params;

struct Params {
  width: f32,
  height: f32,
  scale: f32,
  seed: f32,
  param1: f32,
  param2: f32,
  param3: f32,
  param4: f32,
}

${config.shaderCode}

@compute @workgroup_size(${workgroupSize}, ${workgroupSize})
fn main(@builtin(global_invocation_id) global_id: vec3u) {
  let texCoord = vec2u(global_id.xy);

  if (texCoord.x >= u32(params.width) || texCoord.y >= u32(params.height)) {
    return;
  }

  let uv = vec2f(f32(texCoord.x) / params.width, f32(texCoord.y) / params.height);
  let color = computePixel(uv);

  textureStore(outputTexture, texCoord, color);
}
`;

        const shaderModule = this.device.createShaderModule({
            code: fullShaderCode,
        });

        const bindGroupLayout = this.device.createBindGroupLayout({
            entries: [
                {
                    binding: 0,
                    visibility: GPUShaderStage.COMPUTE,
                    storageTexture: {
                        access: "write-only",
                        format: "rgba8unorm",
                    },
                },
                {
                    binding: 1,
                    visibility: GPUShaderStage.COMPUTE,
                    buffer: {
                        type: "uniform",
                    },
                },
            ],
        });

        const pipelineLayout = this.device.createPipelineLayout({
            bindGroupLayouts: [bindGroupLayout],
        });

        this.pipeline = this.device.createComputePipeline({
            layout: pipelineLayout,
            compute: {
                module: shaderModule,
                entryPoint: "main",
            },
        });

        // Create output texture
        this.outputTexture = webgpuContext.createTexture(config.textureWidth, config.textureHeight);

        // Create uniform buffer for parameters
        const paramsBuffer = webgpuContext.createBuffer(
            32, // 8 f32 values * 4 bytes
            GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        );

        // Create bind group
        this.bindGroup = this.device.createBindGroup({
            layout: bindGroupLayout,
            entries: [
                {
                    binding: 0,
                    resource: this.outputTexture.createView(),
                },
                {
                    binding: 1,
                    resource: {
                        buffer: paramsBuffer,
                    },
                },
            ],
        });
    }

    async execute(
        width: number,
        height: number,
        params: {
            scale: number;
            seed: number;
            param1?: number;
            param2?: number;
            param3?: number;
            param4?: number;
        }
    ): Promise<ImageBitmap> {
        if (!this.pipeline || !this.bindGroup || !this.outputTexture) {
            throw new Error("Pipeline not created");
        }

        // Update uniform buffer with parameters
        const paramsData = new Float32Array([
            width,
            height,
            params.scale,
            params.seed,
            params.param1 || 0.5,
            params.param2 || 0.5,
            params.param3 || 0.5,
            params.param4 || 0.5,
        ]);

        const paramsBuffer = webgpuContext.createBuffer(
            paramsData.byteLength,
            GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        );

        this.device.queue.writeBuffer(paramsBuffer, 0, paramsData);

        // Re-create bind group with new buffer
        const bindGroupLayout = this.pipeline.getBindGroupLayout(0);
        this.bindGroup = this.device.createBindGroup({
            layout: bindGroupLayout,
            entries: [
                {
                    binding: 0,
                    resource: this.outputTexture.createView(),
                },
                {
                    binding: 1,
                    resource: {
                        buffer: paramsBuffer,
                    },
                },
            ],
        });

        const workgroupSize = 8;
        const dispatchX = Math.ceil(width / workgroupSize);
        const dispatchY = Math.ceil(height / workgroupSize);

        const commandEncoder = this.device.createCommandEncoder();
        const passEncoder = commandEncoder.beginComputePass();

        passEncoder.setPipeline(this.pipeline);
        passEncoder.setBindGroup(0, this.bindGroup);
        passEncoder.dispatchWorkgroups(dispatchX, dispatchY);
        passEncoder.end();

        this.device.queue.submit([commandEncoder.finish()]);

        // Read texture data
        return await webgpuContext.readTexture(this.outputTexture);
    }

    destroy(): void {
        this.outputTexture?.destroy();
        this.pipeline = null;
        this.bindGroup = null;
        this.outputTexture = null;
    }
}
