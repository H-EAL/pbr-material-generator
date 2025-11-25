export async function downloadTexture(texture: ImageBitmap, filename: string): Promise<void> {
    // Create a canvas to convert ImageBitmap to blob
    const canvas = document.createElement("canvas");
    canvas.width = texture.width;
    canvas.height = texture.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Failed to get canvas context");
    }

    ctx.drawImage(texture, 0, 0);

    // Convert to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error("Failed to create blob"));
            }
        }, "image/png");
    });

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();

    // Cleanup
    URL.revokeObjectURL(url);
}

export function getTextureFilename(materialType: string, textureType: string): string {
    const timestamp = new Date().getTime();
    return `${materialType}_${textureType}_${timestamp}.png`;
}
