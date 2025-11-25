export type MaterialType =
    | "concrete"
    | "plaster"
    | "metal"
    | "wood"
    | "stone"
    | "brick"
    | "fabric"
    | "test";

export type PBRTextureType = "albedo" | "orm" | "emissive" | "normal";

export type TextureResolution = 256 | 512 | 1024 | 2048 | 4096 | 8192;

export interface MaterialParams {
    scale: number;
    seed: number;
    roughnessMin: number;
    roughnessMax: number;
    metallicValue: number;
    aoStrength: number;
    normalStrength: number;
    resolution: TextureResolution;
}

export interface PBRTextures {
    albedo: ImageBitmap;
    orm: ImageBitmap; // Occlusion (R), Roughness (G), Metallic (B)
    emissive: ImageBitmap;
    normal: ImageBitmap;
}

export interface MaterialConfig {
    type: MaterialType;
    params: MaterialParams;
}
