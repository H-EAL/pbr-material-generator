export class WebGPUContext {
    device: GPUDevice | null = null;
    adapter: GPUAdapter | null = null;
    isSupported: boolean = false;

    async initialize(): Promise<boolean> {
        if (!navigator.gpu) {
            console.error("WebGPU is not supported in this browser");
            return false;
        }

        try {
            this.adapter = await navigator.gpu.requestAdapter();
            if (!this.adapter) {
                console.error("Failed to get GPU adapter");
                return false;
            }

            // Request device with higher limits to support 4 storage textures
            const limits = this.adapter.limits;
            this.device = await this.adapter.requestDevice({
                requiredLimits: {
                    maxStorageTexturesPerShaderStage: Math.min(
                        4,
                        limits.maxStorageTexturesPerShaderStage
                    ),
                },
            });
            this.isSupported = true;
            return true;
        } catch (error) {
            console.error("Failed to initialize WebGPU:", error);
            return false;
        }
    }

    createBuffer(size: number, usage: GPUBufferUsageFlags): GPUBuffer {
        if (!this.device) throw new Error("WebGPU device not initialized");

        return this.device.createBuffer({
            size,
            usage,
            mappedAtCreation: false,
        });
    }

    createTexture(
        width: number,
        height: number,
        format: GPUTextureFormat = "rgba8unorm"
    ): GPUTexture {
        if (!this.device) throw new Error("WebGPU device not initialized");

        return this.device.createTexture({
            size: { width, height },
            format,
            usage:
                GPUTextureUsage.STORAGE_BINDING |
                GPUTextureUsage.TEXTURE_BINDING |
                GPUTextureUsage.COPY_SRC,
        });
    }

    async readTexture(texture: GPUTexture): Promise<ImageBitmap> {
        if (!this.device) throw new Error("WebGPU device not initialized");

        const width = texture.width;
        const height = texture.height;
        const bytesPerRow = Math.ceil((width * 4) / 256) * 256; // Must be multiple of 256
        const bufferSize = bytesPerRow * height;

        const readBuffer = this.createBuffer(
            bufferSize,
            GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
        );

        const encoder = this.device.createCommandEncoder();
        encoder.copyTextureToBuffer(
            { texture },
            { buffer: readBuffer, bytesPerRow },
            { width, height }
        );
        this.device.queue.submit([encoder.finish()]);

        await readBuffer.mapAsync(GPUMapMode.READ);
        const arrayBuffer = readBuffer.getMappedRange();
        const data = new Uint8ClampedArray(arrayBuffer.slice(0));
        readBuffer.unmap();

        // Remove padding if bytesPerRow > width * 4
        const imageData = new Uint8ClampedArray(width * height * 4);
        for (let y = 0; y < height; y++) {
            const srcOffset = y * bytesPerRow;
            const dstOffset = y * width * 4;
            imageData.set(data.subarray(srcOffset, srcOffset + width * 4), dstOffset);
        }

        const imgData = new ImageData(imageData, width, height);
        return createImageBitmap(imgData);
    }

    destroy(): void {
        this.device?.destroy();
        this.device = null;
        this.adapter = null;
        this.isSupported = false;
    }
}

export const webgpuContext = new WebGPUContext();
