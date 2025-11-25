import { useState, useRef, useEffect, useCallback } from "react";
import type { PBRTextures } from "../types/material";

interface TextureGridProps {
    textures: Partial<PBRTextures> | null;
    onDownload?: (type: keyof PBRTextures) => void;
}

export function TextureGrid({ textures, onDownload }: TextureGridProps) {
    const textureTypes: (keyof PBRTextures)[] = ["albedo", "orm", "emissive", "normal"];

    const [activeTab, setActiveTab] = useState<keyof PBRTextures>("albedo");
    const [ormChannel, setOrmChannel] = useState<"all" | "r" | "g" | "b">("all");
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Apply ORM channel filter to canvas
    const applyChannelFilter = useCallback(
        (canvas: HTMLCanvasElement, channel: "all" | "r" | "g" | "b") => {
            if (channel === "all") return;

            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];

                if (channel === "r") {
                    // Show R channel (Occlusion) as grayscale
                    data[i] = r;
                    data[i + 1] = r;
                    data[i + 2] = r;
                } else if (channel === "g") {
                    // Show G channel (Roughness) as grayscale
                    data[i] = g;
                    data[i + 1] = g;
                    data[i + 2] = g;
                } else if (channel === "b") {
                    // Show B channel (Metallic) as grayscale
                    data[i] = b;
                    data[i + 1] = b;
                    data[i + 2] = b;
                }
            }

            ctx.putImageData(imageData, 0, 0);
        },
        []
    );

    // Calculate fit-to-screen zoom when texture or container changes
    useEffect(() => {
        if (!containerRef.current || !textures || !textures[activeTab]) {
            return;
        }

        const container = containerRef.current;
        const texture = textures[activeTab];

        if (!texture) return;

        // Get container dimensions with some padding
        const containerWidth = container.clientWidth - 64; // 32px padding on each side
        const containerHeight = container.clientHeight - 64;

        // Calculate zoom to fit
        const scaleX = containerWidth / texture.width;
        const scaleY = containerHeight / texture.height;
        const fitZoom = Math.min(scaleX, scaleY, 1); // Don't zoom in beyond 100%

        setZoom(fitZoom);
        setPan({ x: 0, y: 0 });
    }, [activeTab, textures]);

    // Render canvas with channel filter
    useEffect(() => {
        const canvas = canvasRef.current;
        const texture = textures?.[activeTab];

        if (!canvas || !texture) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = texture.width;
        canvas.height = texture.height;
        ctx.drawImage(texture, 0, 0);

        // Apply ORM channel filter if ORM tab is active
        if (activeTab === "orm") {
            applyChannelFilter(canvas, ormChannel);
        }
    }, [textures, activeTab, ormChannel, applyChannelFilter]);

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setZoom((prev) => Math.max(0.1, Math.min(10, prev * delta)));
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            setPan({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y,
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleResetView = () => {
        if (!containerRef.current || !textures || !textures[activeTab]) {
            setZoom(1);
            setPan({ x: 0, y: 0 });
            return;
        }

        const container = containerRef.current;
        const texture = textures[activeTab];

        if (!texture) return;

        // Calculate zoom to fit
        const containerWidth = container.clientWidth - 64;
        const containerHeight = container.clientHeight - 64;
        const scaleX = containerWidth / texture.width;
        const scaleY = containerHeight / texture.height;
        const fitZoom = Math.min(scaleX, scaleY, 1);

        setZoom(fitZoom);
        setPan({ x: 0, y: 0 });
    };

    if (!textures) {
        return (
            <div className="flex items-center justify-center h-full bg-dark-surface rounded-xl border border-gray-700 text-gray-500 text-base">
                <p>Generate textures to preview them here</p>
            </div>
        );
    }

    const activeTexture = textures[activeTab];

    return (
        <div className="flex flex-col gap-0 h-full bg-dark-surface rounded-xl border border-gray-700">
            {/* Tab Bar */}
            <div className="flex items-center justify-between border-b border-gray-700 px-4 py-3 flex-shrink-0">
                <div className="flex gap-1 overflow-x-auto">
                    {textureTypes.map((type) => (
                        <button
                            key={type}
                            onClick={() => setActiveTab(type)}
                            className={`px-4 py-2 text-sm font-medium capitalize rounded-lg transition-all whitespace-nowrap ${
                                activeTab === type
                                    ? "bg-[#2a2a2a] text-blue-400"
                                    : "text-gray-400 hover:text-gray-200 hover:bg-[#1f1f1f]"
                            }`}
                        >
                            {type}
                        </button>
                    ))}
                </div>
                <div className="flex gap-2 ml-4 flex-shrink-0">
                    {/* ORM Channel Filter */}
                    {activeTab === "orm" && activeTexture && (
                        <div className="flex gap-1 border-r border-gray-600 pr-2 mr-2">
                            <button
                                onClick={() => setOrmChannel("all")}
                                className={`px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                                    ormChannel === "all"
                                        ? "bg-white text-gray-900"
                                        : "bg-[#3a3a3a] text-gray-400 hover:text-gray-200"
                                }`}
                                title="Show all channels (RGB)"
                            >
                                RGB
                            </button>
                            <button
                                onClick={() => setOrmChannel("r")}
                                className={`px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                                    ormChannel === "r"
                                        ? "bg-red-500 text-white"
                                        : "bg-[#3a3a3a] text-gray-400 hover:text-gray-200"
                                }`}
                                title="Occlusion (R channel)"
                            >
                                R (AO)
                            </button>
                            <button
                                onClick={() => setOrmChannel("g")}
                                className={`px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                                    ormChannel === "g"
                                        ? "bg-green-500 text-white"
                                        : "bg-[#3a3a3a] text-gray-400 hover:text-gray-200"
                                }`}
                                title="Roughness (G channel)"
                            >
                                G (Rough)
                            </button>
                            <button
                                onClick={() => setOrmChannel("b")}
                                className={`px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                                    ormChannel === "b"
                                        ? "bg-blue-500 text-white"
                                        : "bg-[#3a3a3a] text-gray-400 hover:text-gray-200"
                                }`}
                                title="Metallic (B channel)"
                            >
                                B (Metal)
                            </button>
                        </div>
                    )}
                    {activeTexture && (
                        <>
                            <button
                                onClick={handleResetView}
                                className="px-3 py-2 text-sm font-medium bg-[#3a3a3a] text-gray-200 border border-gray-600 rounded-lg cursor-pointer transition-all hover:bg-[#4a4a4a] whitespace-nowrap"
                                title="Fit to screen"
                            >
                                Fit
                            </button>
                            <button
                                onClick={() => {
                                    setZoom(1);
                                    setPan({ x: 0, y: 0 });
                                }}
                                className="px-3 py-2 text-sm font-medium bg-[#3a3a3a] text-gray-200 border border-gray-600 rounded-lg cursor-pointer transition-all hover:bg-[#4a4a4a] whitespace-nowrap"
                                title="Set zoom to 100%"
                            >
                                1:1
                            </button>
                            <div className="px-3 py-2 text-sm font-medium bg-[#1f1f1f] text-gray-400 border border-gray-600 rounded-lg whitespace-nowrap">
                                {(zoom * 100).toFixed(0)}%
                            </div>
                        </>
                    )}
                    {activeTexture && onDownload && (
                        <button
                            onClick={() => onDownload(activeTab)}
                            className="px-4 py-2 text-sm font-medium bg-[#3a3a3a] text-gray-200 border border-gray-600 rounded-lg cursor-pointer transition-all hover:bg-[#4a4a4a] hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
                        >
                            Download {activeTab}
                        </button>
                    )}
                    {onDownload && (
                        <button
                            onClick={() => {
                                textureTypes.forEach((type) => {
                                    if (textures[type]) {
                                        onDownload(type);
                                    }
                                });
                            }}
                            className="px-4 py-2 text-sm font-medium bg-blue-500 text-white rounded-lg cursor-pointer transition-all hover:bg-blue-600 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
                        >
                            Download All
                        </button>
                    )}
                </div>
            </div>

            {/* Texture Display */}
            <div
                ref={containerRef}
                className="flex-1 flex items-center justify-center min-h-0 overflow-hidden bg-[#0f0f0f] relative"
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                style={{ cursor: isDragging ? "grabbing" : "grab" }}
            >
                {activeTexture ? (
                    <canvas
                        ref={canvasRef}
                        className="shadow-2xl"
                        style={{
                            imageRendering: "pixelated",
                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                            transformOrigin: "center",
                            transition: isDragging ? "none" : "transform 0.1s ease-out",
                        }}
                    />
                ) : (
                    <div className="text-gray-500 text-base">No {activeTab} texture generated</div>
                )}

                {/* Help text */}
                {activeTexture && (
                    <div className="absolute bottom-4 left-4 text-xs text-gray-500 bg-[#1a1a1a] px-3 py-2 rounded-lg border border-gray-700">
                        Scroll to zoom • Drag to pan
                    </div>
                )}
            </div>
        </div>
    );
}
