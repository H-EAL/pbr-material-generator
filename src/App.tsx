import { useState, useEffect } from "react";
import { MaterialControls } from "./components/MaterialControls";
import { TextureGrid } from "./components/TextureGrid";
import { webgpuContext } from "./webgpu/context";
import { MaterialFactory, getDefaultParams } from "./materials/MaterialFactory";
import { downloadTexture, getTextureFilename } from "./utils/download";
import type { MaterialType, MaterialParams, PBRTextures } from "./types/material";

function App() {
    const [isWebGPUSupported, setIsWebGPUSupported] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);
    const [materialType, setMaterialType] = useState<MaterialType>("concrete");
    const [params, setParams] = useState<MaterialParams>(getDefaultParams("concrete"));
    const [textures, setTextures] = useState<Partial<PBRTextures> | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    useEffect(() => {
        const initWebGPU = async () => {
            const supported = await webgpuContext.initialize();
            setIsWebGPUSupported(supported);
            setIsInitializing(false);
        };

        initWebGPU();

        return () => {
            webgpuContext.destroy();
        };
    }, []);

    const handleMaterialTypeChange = (type: MaterialType) => {
        setMaterialType(type);
        // Preserve resolution when changing material types
        const newParams = getDefaultParams(type);
        newParams.resolution = params.resolution;
        setParams(newParams);
    };

    const handleGenerate = async () => {
        if (!isWebGPUSupported) return;

        // Double-check WebGPU is still initialized
        if (!webgpuContext.device) {
            alert(
                "WebGPU device lost. This can happen during hot module reload. Please refresh the page."
            );
            return;
        }

        setIsGenerating(true);
        try {
            const generator = MaterialFactory.createGenerator(materialType);
            const generatedTextures = await generator.generateAll(params);
            setTextures(generatedTextures);
        } catch (error) {
            console.error("Error generating textures:", error);
            const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
            alert(`Failed to generate textures: ${errorMessage}\n\nTry refreshing the page.`);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownload = async (textureType: keyof PBRTextures) => {
        if (!textures || !textures[textureType]) return;

        try {
            const filename = getTextureFilename(materialType, textureType);
            await downloadTexture(textures[textureType]!, filename);
        } catch (error) {
            console.error("Error downloading texture:", error);
            alert("Failed to download texture. Check console for details.");
        }
    };

    if (isInitializing) {
        return (
            <div className="min-h-screen flex flex-col p-6 gap-6">
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
                    <h1 className="text-blue-500 text-3xl font-semibold">Initializing WebGPU...</h1>
                </div>
            </div>
        );
    }

    if (!isWebGPUSupported) {
        return (
            <div className="min-h-screen flex flex-col p-6 gap-6">
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
                    <h1 className="text-red-400 text-3xl font-semibold">WebGPU Not Supported</h1>
                    <p className="text-gray-400 max-w-2xl leading-relaxed">
                        Your browser does not support WebGPU. Please use a browser that supports
                        WebGPU (Chrome 113+, Edge 113+, or other Chromium-based browsers with WebGPU
                        enabled).
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col p-6 gap-6 overflow-hidden">
            <header className="text-center py-4 px-6 bg-gradient-to-br from-[#1a1a2e] to-[#16213e] rounded-xl border border-gray-700 flex-shrink-0">
                <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    🎨 Procedural PBR Material Generator
                </h1>
                <p className="text-gray-400 text-sm">
                    Generate realistic PBR textures using WebGPU compute shaders
                </p>
            </header>

            <div className="flex gap-6 flex-1 flex-col lg:flex-row min-h-0 overflow-hidden">
                <div className="w-full lg:w-80 flex-shrink-0 overflow-y-auto overflow-x-hidden">
                    <MaterialControls
                        materialType={materialType}
                        params={params}
                        onMaterialTypeChange={handleMaterialTypeChange}
                        onParamsChange={setParams}
                        onGenerate={handleGenerate}
                        isGenerating={isGenerating}
                    />
                </div>

                <div className="flex-1 min-h-0 overflow-hidden">
                    <TextureGrid textures={textures} onDownload={handleDownload} />
                </div>
            </div>
        </div>
    );
}

export default App;
