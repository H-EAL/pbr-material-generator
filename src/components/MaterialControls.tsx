import type { MaterialType, MaterialParams, TextureResolution } from "../types/material";

interface MaterialControlsProps {
    materialType: MaterialType;
    params: MaterialParams;
    onMaterialTypeChange: (type: MaterialType) => void;
    onParamsChange: (params: MaterialParams) => void;
    onGenerate: () => void;
    isGenerating: boolean;
}

const materialTypes: MaterialType[] = [
    "test",
    "concrete",
    "plaster",
    "metal",
    "wood",
    "stone",
    "brick",
    "fabric",
];

const resolutionOptions: TextureResolution[] = [256, 512, 1024, 2048, 4096, 8192];

const getResolutionLabel = (res: TextureResolution): string => {
    if (res >= 1024) {
        return `${res / 1024}K (${res}x${res})`;
    }
    return `${res}x${res}`;
};

export function MaterialControls({
    materialType,
    params,
    onMaterialTypeChange,
    onParamsChange,
    onGenerate,
    isGenerating,
}: MaterialControlsProps) {
    const updateParam = <K extends keyof MaterialParams>(key: K, value: MaterialParams[K]) => {
        onParamsChange({ ...params, [key]: value });
    };

    return (
        <div className="flex flex-col gap-5 p-6 bg-dark-surface rounded-xl border border-gray-700 w-full max-w-[360px]">
            <h2 className="text-2xl font-semibold text-gray-200 mb-3">Material Generator</h2>

            {/* Material Type */}
            <div className="flex flex-col gap-2">
                <label htmlFor="material-type" className="text-sm font-medium text-gray-200">
                    Material Type
                </label>
                <select
                    id="material-type"
                    value={materialType}
                    onChange={(e) => onMaterialTypeChange(e.target.value as MaterialType)}
                    disabled={isGenerating}
                    className="w-full px-3 py-2 bg-[#1a1a1a] border border-gray-600 rounded text-gray-200 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {materialTypes.map((type) => (
                        <option key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </option>
                    ))}
                </select>
            </div>

            <div className="h-px bg-gray-700 my-2"></div>

            {/* Resolution - Highlighted */}
            <div className="bg-[#1f1f1f] p-3 rounded-lg border border-gray-600">
                <label
                    htmlFor="resolution"
                    className="text-sm font-semibold text-blue-400 block mb-2"
                >
                    Texture Resolution
                </label>
                <select
                    id="resolution"
                    value={params.resolution}
                    onChange={(e) =>
                        updateParam("resolution", parseInt(e.target.value) as TextureResolution)
                    }
                    disabled={isGenerating}
                    className="w-full px-3 py-2 bg-[#1a1a1a] border border-gray-600 rounded text-gray-200 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {resolutionOptions.map((res) => (
                        <option key={res} value={res}>
                            {getResolutionLabel(res)}
                        </option>
                    ))}
                </select>
            </div>

            <div className="h-px bg-gray-700 my-2"></div>

            {/* Scale */}
            <div className="flex flex-col gap-2">
                <label htmlFor="scale" className="text-sm font-medium text-gray-200">
                    Scale: {params.scale.toFixed(2)}
                </label>
                <input
                    id="scale"
                    type="range"
                    min="0.1"
                    max="5"
                    step="0.1"
                    value={params.scale}
                    onChange={(e) => updateParam("scale", parseFloat(e.target.value))}
                    disabled={isGenerating}
                    className="w-full h-1.5 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
            </div>

            {/* Roughness Min */}
            <div className="flex flex-col gap-2">
                <label htmlFor="roughness-min" className="text-sm font-medium text-gray-200">
                    Roughness Min: {params.roughnessMin.toFixed(2)}
                </label>
                <input
                    id="roughness-min"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={params.roughnessMin}
                    onChange={(e) => updateParam("roughnessMin", parseFloat(e.target.value))}
                    disabled={isGenerating}
                    className="w-full h-1.5 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
            </div>

            {/* Roughness Max */}
            <div className="flex flex-col gap-2">
                <label htmlFor="roughness-max" className="text-sm font-medium text-gray-200">
                    Roughness Max: {params.roughnessMax.toFixed(2)}
                </label>
                <input
                    id="roughness-max"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={params.roughnessMax}
                    onChange={(e) => updateParam("roughnessMax", parseFloat(e.target.value))}
                    disabled={isGenerating}
                    className="w-full h-1.5 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
            </div>

            {/* Metallic */}
            <div className="flex flex-col gap-2">
                <label htmlFor="metallic" className="text-sm font-medium text-gray-200">
                    Metallic: {params.metallicValue.toFixed(2)}
                </label>
                <input
                    id="metallic"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={params.metallicValue}
                    onChange={(e) => updateParam("metallicValue", parseFloat(e.target.value))}
                    disabled={isGenerating}
                    className="w-full h-1.5 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
            </div>

            {/* AO Strength */}
            <div className="flex flex-col gap-2">
                <label htmlFor="ao-strength" className="text-sm font-medium text-gray-200">
                    AO Strength: {params.aoStrength.toFixed(2)}
                </label>
                <input
                    id="ao-strength"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={params.aoStrength}
                    onChange={(e) => updateParam("aoStrength", parseFloat(e.target.value))}
                    disabled={isGenerating}
                    className="w-full h-1.5 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
            </div>

            {/* Normal Strength */}
            <div className="flex flex-col gap-2">
                <label htmlFor="normal-strength" className="text-sm font-medium text-gray-200">
                    Normal Strength: {params.normalStrength.toFixed(2)}
                </label>
                <input
                    id="normal-strength"
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={params.normalStrength}
                    onChange={(e) => updateParam("normalStrength", parseFloat(e.target.value))}
                    disabled={isGenerating}
                    className="w-full h-1.5 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
            </div>

            {/* Randomize Seed Button */}
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-200">
                    Seed: {params.seed.toFixed(2)}
                </label>
                <button
                    onClick={() => updateParam("seed", Math.random() * 1000)}
                    disabled={isGenerating}
                    className="px-6 py-3 text-sm font-medium bg-[#3a3a3a] text-gray-200 border border-gray-600 rounded-lg cursor-pointer transition-all hover:bg-[#4a4a4a] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Randomize Seed
                </button>
            </div>

            {/* High Resolution Warning */}
            {params.resolution >= 4096 && (
                <div className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg text-orange-300 text-sm leading-relaxed">
                    ⚠️ High resolution ({getResolutionLabel(params.resolution)}) may take longer to
                    generate
                </div>
            )}

            {/* Generate Button */}
            <button
                onClick={() => {
                    updateParam("seed", Math.random() * 1000);
                    // Small delay to ensure seed is updated before generation
                    setTimeout(onGenerate, 0);
                }}
                disabled={isGenerating}
                className="px-6 py-3 text-base font-semibold bg-blue-500 text-white rounded-lg cursor-pointer transition-all hover:bg-blue-600 hover:-translate-y-0.5 active:translate-y-0 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isGenerating ? "Generating..." : "Generate Textures"}
            </button>
        </div>
    );
}
