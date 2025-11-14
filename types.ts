
export interface Dimensions {
    L: number;
    H: number;
    e: number;
    d: number;
    e_prime: number;
}

export interface Grid {
    rows: number;
    cols: number;
}

export interface WorldParams {
    terrainScale: number;
    seaLevel: number;
    moistureScale: number;
    aridity: number;
    elevationAmplitude: number;
    seed: string;
}

export interface TileData extends Dimensions {
    biome: number;
    elevation: number;
}

export interface Biome {
    name: string;
    color: string;
}

export interface Point {
    x: number;
    y: number;
}

export interface NamedPoint extends Point {
    name: string;
    color: string;
}

export interface MapOffset {
    x: number;
    y: number;
}
