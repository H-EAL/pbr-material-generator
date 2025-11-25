import { useEffect, useRef } from "react";

interface TexturePreviewProps {
    texture: ImageBitmap | null;
    label: string;
    size?: number;
}

export function TexturePreview({ texture, label, size = 256 }: TexturePreviewProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!canvasRef.current || !texture) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw texture
        ctx.drawImage(texture, 0, 0, canvas.width, canvas.height);
    }, [texture]);

    return (
        <div className="flex flex-col items-center gap-2 p-3 bg-dark-surface rounded-lg border border-gray-700">
            <div className="text-sm font-medium text-gray-200 capitalize">{label}</div>
            <canvas
                ref={canvasRef}
                width={size}
                height={size}
                className="border border-gray-600 rounded bg-[#1a1a1a] [image-rendering:pixelated]"
            />
        </div>
    );
}
