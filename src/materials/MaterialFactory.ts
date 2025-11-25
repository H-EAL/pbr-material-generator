import type { MaterialType, TextureResolution } from "../types/material";
import { MaterialGenerator } from "./MaterialGenerator";
import concreteShader from "../shaders/concrete/concrete.wgsl";
import plasterShader from "../shaders/plaster/plaster.wgsl";
import metalShader from "../shaders/metal/metal.wgsl";
import woodShader from "../shaders/wood/wood.wgsl";
import redBrickShader from "../shaders/brick/redBrick.wgsl";
import testShader from "../shaders/test/test.wgsl";

export class MaterialFactory {
    static createGenerator(type: MaterialType): MaterialGenerator {
        switch (type) {
            case "concrete":
                return new MaterialGenerator(concreteShader);
            case "plaster":
                return new MaterialGenerator(plasterShader);
            case "metal":
                return new MaterialGenerator(metalShader);
            case "wood":
                return new MaterialGenerator(woodShader);
            case "brick":
                return new MaterialGenerator(redBrickShader);
            case "test":
                return new MaterialGenerator(testShader);
            // Add more material types here
            case "stone":
            case "fabric":
            default:
                // For now, default to concrete
                console.warn(`Material type "${type}" not yet implemented, using concrete`);
                return new MaterialGenerator(concreteShader);
        }
    }
}

export const getDefaultParams = (type: MaterialType) => {
    const baseParams = {
        scale: 1.0,
        seed: Math.random() * 1000,
        roughnessMin: 0.3,
        roughnessMax: 0.8,
        metallicValue: 0.0,
        aoStrength: 0.5,
        normalStrength: 1.0,
        resolution: 2048 as TextureResolution,
    };

    switch (type) {
        case "metal":
            return {
                ...baseParams,
                roughnessMin: 0.1,
                roughnessMax: 0.5,
                metallicValue: 0.95,
            };
        case "plaster":
            return {
                ...baseParams,
                roughnessMin: 0.4,
                roughnessMax: 0.7,
                normalStrength: 0.5,
            };
        case "wood":
            return {
                ...baseParams,
                roughnessMin: 0.4,
                roughnessMax: 0.75,
                normalStrength: 0.8,
                aoStrength: 0.6,
            };
        case "brick":
            return {
                ...baseParams,
                roughnessMin: 0.5,
                roughnessMax: 0.85,
                normalStrength: 1.1,
                aoStrength: 0.7,
            };
        case "test":
            return {
                ...baseParams,
                // Test material uses default params
            };
        case "concrete":
        default:
            return baseParams;
    }
};
