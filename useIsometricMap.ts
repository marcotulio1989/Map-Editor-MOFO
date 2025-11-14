import { useEffect, useCallback } from 'react';
import type { RefObject } from 'react';
import { perlinNoise } from './noiseService';
import { BIOMES } from './constants';
import type { Dimensions, Grid, WorldParams, TileData, NamedPoint, Point, MapOffset } from './types';

interface UseIsometricMapProps {
    dimensions: Dimensions;
    grid: Grid;
    worldParams: WorldParams;
    zoomScale: number;
    mapOffset: MapOffset;
    mapCanvasRef: RefObject<HTMLCanvasElement>;
}

const calculatePoints = (L: number, H: number, e: number, d: number, e_prime: number): NamedPoint[] => [
    { name: "A", x: 0, y: 0, color: '#ef4444' }, { name: "A'", x: 0, y: e, color: '#ef4444' },
    { name: "B", x: L / 2, y: H / 2, color: '#3b82f6' }, { name: "B'", x: L / 2, y: H / 2 + e, color: '#3b82f6' },
    { name: "C", x: L, y: 0, color: '#22c55e' }, { name: "C'", x: L, y: e, color: '#22c55e' },
    { name: "D", x: L / 2, y: -H / 2, color: '#f97316' }, { name: "D'", x: L / 2, y: -H / 2 + e, color: '#f97316' },
    { name: "E", x: d, y: e, color: '#a855f7' }, { name: "E'", x: d, y: e + e_prime, color: '#a855f7' },
    { name: "F", x: L / 2, y: H / 2 + e - d * H / L, color: '#14b8a6' }, { name: "F'", x: L / 2, y: H / 2 + e + e_prime - d * H / L, color: '#14b8a6' },
    { name: "G", x: L - d, y: e, color: '#ec4899' }, { name: "G'", x: L - d, y: e + e_prime, color: '#ec4899' },
    { name: "H", x: L / 2, y: -H / 2 + e + d * H / L, color: '#65a30d' }, { name: "H'", x: L / 2, y: -H / 2 + e + d * H / L + e_prime, color: '#65a30d' }
];

const classifyTerrain = (elevationNoise: number, moistureNoise: number, seaLevel: number, aridity: number): string => {
    if (elevationNoise < seaLevel) return 'water';
    const BEACH_ZONE_HEIGHT = 0.08; 
    if (elevationNoise < seaLevel + BEACH_ZONE_HEIGHT) return 'beach';
    if (elevationNoise > 0.7) return elevationNoise > 0.85 ? 'snow' : 'rock';
    const effectiveMoisture = moistureNoise - aridity;
    if (effectiveMoisture > 0.3) return 'swamp';
    if (effectiveMoisture > 0.0) return 'grass';
    if (effectiveMoisture > -0.4) return 'dirt';
    return 'savanna';
};

const terrainTypeToBiomeIndex = (type: string): number => {
    const findIndex = (name: string) => BIOMES.findIndex(b => b.name === name);
    switch (type) {
        case 'water': return findIndex('Water');
        case 'beach': return findIndex('Sand');
        case 'grass': return findIndex('Grass');
        case 'dirt': return findIndex('Dirt');
        case 'swamp': return findIndex('Swamp');
        case 'rock': return findIndex('Rock');
        case 'snow': return findIndex('Snow');
        case 'savanna': return findIndex('Sand');
        default: return findIndex('Grass');
    }
};

const shadeColor = (color: string, percent: number): string => {
    try {
        const parts = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (parts) {
            let [, rStr, gStr, bStr, aStr] = parts;
            let r = parseInt(rStr, 10);
            let g = parseInt(gStr, 10);
            let b = parseInt(bStr, 10);
            let a = aStr !== undefined ? parseFloat(aStr) : 1;
            
            const t = percent < 0 ? 0 : 255;
            const p = Math.abs(percent);
            r = Math.round((t - r) * p) + r;
            g = Math.round((t - g) * p) + g;
            b = Math.round((t - b) * p) + b;
            return `rgba(${r}, ${g}, ${b}, ${a})`;
        }
        
        let f = parseInt(color.slice(1), 16),
            t = percent < 0 ? 0 : 255,
            p = percent < 0 ? percent * -1 : percent,
            R = f >> 16,
            G = f >> 8 & 0x00FF,
            B = f & 0x0000FF;
        R = Math.round((t - R) * p) + R;
        G = Math.round((t - G) * p) + G;
        B = Math.round((t - B) * p) + B;
        return "#" + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
    } catch (e) {
        return color; // Return original color on error
    }
};


function drawTileSidesAt(ctx: CanvasRenderingContext2D, params: TileData, offsetX: number, offsetY: number, tileW: number, tileH: number, topColor: string, isGrassBase: boolean = false) {
    const points = calculatePoints(params.L, params.H, params.e, params.d, params.e_prime);
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const width = maxX - minX;

    if (width === 0) return;
    const scale = tileW / width;
    const centerX = minX + width / 2;
    const centerY = Math.min(...points.map(p => p.y)) + (Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))) / 2;
    
    ctx.save();
    ctx.translate(offsetX, offsetY + tileH / 2);
    ctx.scale(scale, -scale);
    ctx.translate(-centerX, -centerY);

    const findPoint = (name: string) => points.find(p => p.name === name);

    const dirtColor = BIOMES.find(b => b.name === 'Dirt')?.color || 'rgba(152, 94, 33, 1)';

    const bodyColor = isGrassBase ? dirtColor : topColor;
    const slabColor = topColor;

    const rightBodyColor = shadeColor(bodyColor, -0.25);
    const leftBodyColor = shadeColor(bodyColor, -0.5);
    const rightSlabColor = shadeColor(slabColor, -0.25);
    const leftSlabColor = shadeColor(slabColor, -0.5);

    // Visible faces: two for the body, two for the top slab.
    // The point order defines the polygon vertices.
    const faces = [
        // Body
        { points: ["C", "D", "D'", "C'"], color: rightBodyColor },
        { points: ["A", "D", "D'", "A'"], color: leftBodyColor },
        // Top Slab
        { points: ["G", "H", "H'", "G'"], color: rightSlabColor },
        { points: ["E", "H", "H'", "E'"], color: leftSlabColor }
    ];

    for (const { points: facePoints, color: faceColor } of faces) {
        const path = facePoints.map(findPoint).filter((p): p is NamedPoint => !!p);
        if (path.length === 4) {
            ctx.beginPath();
            ctx.moveTo(path[0].x, path[0].y);
            for (let j = 1; j < path.length; j++) {
                ctx.lineTo(path[j].x, path[j].y);
            }
            ctx.closePath();
            ctx.fillStyle = faceColor;
            ctx.fill();
        }
    }
    
    ctx.restore();
}

function drawTileColumn(ctx: CanvasRenderingContext2D, tile: TileData, baseIsoX: number, baseIsoY: number, tileW: number, tileH: number, quantizationStep: number, topColor: string, isGrassBase: boolean = false) {
    const layers = Math.max(0, Math.floor(tile.elevation / quantizationStep));
    const totalBodyHeight = tile.e * (layers + 1);
    const tallTileParams: TileData = { ...tile, e: totalBodyHeight };

    // Draw sides first, so the top is rendered over them and looks clean.
    drawTileSidesAt(ctx, tallTileParams, baseIsoX, baseIsoY, tileW, tileH, topColor, isGrassBase);
    drawTileTopAt(ctx, tallTileParams, baseIsoX, baseIsoY, tileW, tileH, topColor);
}

export const useIsometricMap = ({ dimensions, grid, worldParams, zoomScale, mapOffset, mapCanvasRef }: UseIsometricMapProps) => {
    const drawMap = useCallback(() => {
        const { L, H, e, d, e_prime } = dimensions;
        const { rows, cols } = grid;
        const { terrainScale, seaLevel, moistureScale, aridity, elevationAmplitude, seed } = worldParams;

        const mapCanvas = mapCanvasRef.current;
        if (!mapCanvas) return;
        const ctx = mapCanvas.getContext('2d');
        if (!ctx) return;

        perlinNoise.seed(seed || '');
        const tileData: TileData[][] = Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => {
                const elevNoise = perlinNoise.perlin2(c / (terrainScale || 1), r / (terrainScale || 1));
                const moistNoise = perlinNoise.perlin2((c + 1000) / (moistureScale || 1), (r + 1000) / (moistureScale || 1));
                const terrainType = classifyTerrain(elevNoise, moistNoise, seaLevel, aridity);
                let biomeIndex = terrainTypeToBiomeIndex(terrainType);
                if (biomeIndex < 0) biomeIndex = 0;
                let elevation = (elevNoise >= seaLevel) ? Math.round(((elevNoise - seaLevel) * elevationAmplitude) / 10) * 10 : 0;
                return { L, H, e, d, e_prime, biome: biomeIndex, elevation };
            })
        );
        
        const waterBiomeIndex = BIOMES.findIndex(b => b.name === 'Water');
        const sandBiomeIndex = BIOMES.findIndex(b => b.name === 'Sand');
        
        // --- Post-processing: Ensure beaches next to water ---
        if (waterBiomeIndex !== -1 && sandBiomeIndex !== -1) {
            const tilesToMakeSand: {r: number, c: number}[] = [];
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (tileData[r][c].biome !== waterBiomeIndex) {
                        // Check neighbors for water
                        if (
                            (tileData[r - 1]?.[c]?.biome === waterBiomeIndex) ||
                            (tileData[r + 1]?.[c]?.biome === waterBiomeIndex) ||
                            (tileData[r]?.[c - 1]?.biome === waterBiomeIndex) ||
                            (tileData[r]?.[c + 1]?.biome === waterBiomeIndex)
                        ) {
                            tilesToMakeSand.push({r, c});
                        }
                    }
                }
            }
            tilesToMakeSand.forEach(({r, c}) => {
                // Also check elevation to prevent deep water from having sand "walls"
                if(tileData[r][c].elevation < 20) {
                    tileData[r][c].biome = sandBiomeIndex;
                }
            });
        }

        const viewportW = window.innerWidth || 800;
        const viewport = Math.min(viewportW * 0.9, 1200);
        const tileW = (2 * viewport) / (rows + cols) * zoomScale;
        const tileH = tileW / 2;
        const mapWidth = (rows + cols) * (tileW / 2) + tileW;
        let maxElevation = tileData.reduce((max, row) => Math.max(max, ...row.map(t => t.elevation)), 0);
        
        const quantizationStep = 10;
        let pixelStepForStacking = 0;
        const sampleTile = tileData[0]?.[0];
        if (sampleTile) {
            const pts = calculatePoints(sampleTile.L, sampleTile.H, sampleTile.e, sampleTile.d, sampleTile.e_prime);
            const shapeWidth = Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x));
            if (shapeWidth > 0) pixelStepForStacking = sampleTile.e * (tileW / shapeWidth);
        }
        
        const maxLayers = Math.floor(maxElevation / quantizationStep);
        const mapHeight = ((rows + cols) * tileH) / 2 + tileH + maxLayers * pixelStepForStacking;

        mapCanvas.width = mapWidth;
        mapCanvas.height = mapHeight;
        ctx.clearRect(0, 0, mapWidth, mapHeight);

        const originX = (rows - 1) * (tileW / 2) + mapOffset.x;
        const originY = mapOffset.y;
        
        const baseBiome = BIOMES.find(b => b.name === 'Grass')!;
        const baseColor = baseBiome.color;
        const waterColor = BIOMES[waterBiomeIndex]?.color || 'blue';

        // --- Base Rendering Pass ---
        // Draw each tile. Water is drawn with its own color; other tiles use the base grass color.
        // The overlay passes will then color the land biomes.
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const tile = tileData[r][c];
                const isoX = (c - r) * (tileW / 2) + originX;
                const isoY = (c + r) * (tileH / 2) + originY;
                const color = tile.biome === waterBiomeIndex ? waterColor : baseColor;
                const isGrassBase = tile.biome !== waterBiomeIndex;
                drawTileColumn(ctx, tile, isoX, isoY, tileW, tileH, quantizationStep, color, isGrassBase);
            }
        }

        const getVertexElevation = (vx: number, vy: number) => {
            const neighbors = [
                tileData[Math.max(0, vy - 1)]?.[Math.max(0, vx - 1)],
                tileData[Math.max(0, vy - 1)]?.[Math.min(cols - 1, vx)],
                tileData[Math.min(rows - 1, vy)]?.[Math.max(0, vx - 1)],
                tileData[Math.min(rows - 1, vy)]?.[Math.min(cols - 1, vx)]
            ].filter(Boolean);
            return neighbors.length > 0 ? Math.max(...neighbors.map(t => t.elevation)) : 0;
        };

        // --- Biome Coloring Pass ---
        // For each biome (other than the base), create a clipping mask from the contour
        // and re-draw the tile tops with the correct color inside that mask.
        const biomeOverlayOrder = ['Sand', 'Dirt', 'Swamp', 'Rock', 'Mountain', 'Snow'];
        const biomeRenderOrder = biomeOverlayOrder
            .map(name => ({ ...BIOMES.find(b => b.name === name), index: BIOMES.findIndex(b => b.name === name) }))
            .filter(b => b.name && b.index !== -1);
        
        for (const biome of biomeRenderOrder) {
            if (!biome.color || biome.index === undefined) continue;
            
            const biomeLoops = getBiomeLoops(tileData, biome.index, rows, cols);
            if (biomeLoops.length === 0) continue;

            ctx.save();
            const clippingPath = new Path2D();

            for (const loop of biomeLoops) {
                const closedLoop = closeGridPath(loop, rows, cols);
                if (closedLoop.length < 3) continue;

                const startPoint = isoFromGridPoint(closedLoop[0], tileData, originX, originY, tileW, tileH, pixelStepForStacking, quantizationStep, getVertexElevation);
                clippingPath.moveTo(startPoint.x, startPoint.y);
                for (let i = 1; i < closedLoop.length; i++) {
                    const p = isoFromGridPoint(closedLoop[i], tileData, originX, originY, tileW, tileH, pixelStepForStacking, quantizationStep, getVertexElevation);
                    clippingPath.lineTo(p.x, p.y);
                }
                clippingPath.closePath();
            }
            
            ctx.clip(clippingPath);

            // Redraw sides for all tiles within the biome clipping mask.
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const tile = tileData[r][c];
                    const isoX = (c - r) * (tileW / 2) + originX;
                    const isoY = (c + r) * (tileH / 2) + originY;
                    const layers = Math.max(0, Math.floor(tile.elevation / quantizationStep));
                    const totalBodyHeight = tile.e * (layers + 1);
                    const tallTileParams: TileData = { ...tile, e: totalBodyHeight };
                    // `isGrassBase` is false to ensure sides match the biome color (e.g., sand sides for sand tiles).
                    drawTileSidesAt(ctx, tallTileParams, isoX, isoY, tileW, tileH, biome.color, false);
                }
            }
            
            // Re-draw all tile tops with the current biome's color.
            // The clipping path will ensure only the correct areas are painted.
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const tile = tileData[r][c];
                    const isoX = (c - r) * (tileW / 2) + originX;
                    const isoY = (c + r) * (tileH / 2) + originY;
                    const layers = Math.max(0, Math.floor(tile.elevation / quantizationStep));
                    const totalBodyHeight = tile.e * (layers + 1);
                    const tallTileParams: TileData = { ...tile, e: totalBodyHeight };
                    drawTileTopAt(ctx, tallTileParams, isoX, isoY, tileW, tileH, biome.color);
                }
            }

            ctx.restore();
        }

    }, [dimensions, grid, worldParams, zoomScale, mapOffset, mapCanvasRef]);
    
    useEffect(() => {
        let timeoutId: number;
        const handleResize = () => {
            clearTimeout(timeoutId);
            timeoutId = window.setTimeout(() => drawMap(), 100);
        };
        
        window.addEventListener('resize', handleResize);
        drawMap();
        
        return () => window.removeEventListener('resize', handleResize);
    }, [drawMap]);
};

function drawTileTopAt(ctx: CanvasRenderingContext2D, params: TileData, offsetX: number, offsetY: number, tileW: number, tileH: number, color: string) {
    const points = calculatePoints(params.L, params.H, params.e, params.d, params.e_prime);
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const width = maxX - minX;

    if (width === 0) return;
    const scale = tileW / width;
    const centerX = minX + width / 2;
    const centerY = Math.min(...points.map(p => p.y)) + (Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY + tileH / 2);
    ctx.scale(scale, -scale);
    ctx.translate(-centerX, -centerY);

    const findPoint = (name: string) => points.find(p => p.name === name);
    const topFacePoints = ["E'", "F'", "G'", "H'"].map(findPoint).filter((p): p is NamedPoint => !!p);

    if (topFacePoints.length === 4) {
        ctx.beginPath();
        ctx.moveTo(topFacePoints[0].x, topFacePoints[0].y);
        for (let i = 1; i < topFacePoints.length; i++) ctx.lineTo(topFacePoints[i].x, topFacePoints[i].y);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.lineWidth = 1.5 / scale;
        ctx.stroke();
    }
    ctx.restore();
}

function getBiomeLoops(tileData: TileData[][], biomeIndex: number, rows: number, cols: number): Point[][] {
    const segments: [Point, Point][] = [];
    const visitedSegments = new Set<string>();

    const pointToKey = (p: Point) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
    const segmentKey = (p1: Point, p2: Point) => {
        const key1 = pointToKey(p1);
        const key2 = pointToKey(p2);
        return key1 < key2 ? `${key1}|${key2}` : `${key2}|${key1}`;
    };

    const addSegment = (p1: Point, p2: Point) => {
        const key = segmentKey(p1, p2);
        if (!visitedSegments.has(key)) {
            visitedSegments.add(key);
            segments.push([p1, p2]);
        }
    };

    const mask = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
    const waterBiomeIndex = BIOMES.findIndex(b => b.name === 'Water');

    for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= cols; x++) {
            const neighbors = [
                tileData[Math.max(0, y - 1)]?.[Math.max(0, x - 1)],
                tileData[Math.max(0, y - 1)]?.[Math.min(cols - 1, x)],
                tileData[Math.min(rows - 1, y)]?.[Math.max(0, x - 1)],
                tileData[Math.min(rows - 1, y)]?.[Math.min(cols - 1, x)]
            ].filter(Boolean);

            if (neighbors.length > 0) {
                if (biomeIndex === waterBiomeIndex) {
                    // A vertex is part of the water contour if any of its neighboring tiles are actually water.
                    // This is more reliable than checking elevation, as low-lying land might round to elevation 0.
                    if (neighbors.some(t => t.biome === waterBiomeIndex)) {
                        mask[y][x] = 1;
                    }
                } else {
                    const highestTile = neighbors.reduce((max, tile) => tile.elevation > max.elevation ? tile : max);
                    // A vertex belongs to a land biome if its highest neighboring tile is of that biome.
                    // This allows sand to correctly form a contour over water at the shoreline.
                    if (highestTile.biome === biomeIndex) {
                        mask[y][x] = 1;
                    }
                }
            }
        }
    }

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const code = (mask[y][x] << 3) | (mask[y][x + 1] << 2) | (mask[y + 1][x + 1] << 1) | mask[y + 1][x];
            if (code === 0 || code === 15) continue;

            const m0 = { x: x + 0.5, y: y }; const m1 = { x: x + 1, y: y + 0.5 };
            const m2 = { x: x + 0.5, y: y + 1 }; const m3 = { x: x, y: y + 0.5 };

            switch (code) {
                case 1: addSegment(m3, m2); break; case 2: addSegment(m2, m1); break;
                case 3: addSegment(m3, m1); break; case 4: addSegment(m1, m0); break;
                case 5: addSegment(m3, m0); addSegment(m2, m1); break;
                case 6: addSegment(m2, m0); break; case 7: addSegment(m3, m0); break;
                case 8: addSegment(m0, m3); break; case 9: addSegment(m0, m2); break;
                case 10: addSegment(m0, m1); addSegment(m3, m2); break;
                case 11: addSegment(m0, m1); break; case 12: addSegment(m1, m3); break;
                case 13: addSegment(m1, m2); break; case 14: addSegment(m2, m3); break;
            }
        }
    }
    return buildPaths(segments);
}

function buildPaths(segments: [Point, Point][]): Point[][] {
    const segs = [...segments];
    const paths: Point[][] = [];
    const pointKey = (p: Point) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;

    while (segs.length > 0) {
        let currentPath: Point[] = [...segs.shift()!];
        while (true) {
            let found = false;
            for (let i = segs.length - 1; i >= 0; i--) {
                const seg = segs[i];
                const pathEnd = currentPath[currentPath.length - 1];
                if (pointKey(seg[0]) === pointKey(pathEnd)) {
                    currentPath.push(seg[1]);
                    segs.splice(i, 1);
                    found = true;
                    break;
                }
                if (pointKey(seg[1]) === pointKey(pathEnd)) {
                    currentPath.push(seg[0]);
                    segs.splice(i, 1);
                    found = true;
                    break;
                }
            }
            if (!found) break;
        }
        paths.push(currentPath);
    }
    return paths;
}

function closeGridPath(path: Point[], rows: number, cols: number): Point[] {
    if (path.length < 2) return path;

    const startPoint = path[0];
    const endPoint = path[path.length - 1];
    const pointKey = (p: Point) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
    if (pointKey(startPoint) === pointKey(endPoint)) return path;

    const isAtEdge = (p: Point) => p.x <= 0.01 || p.x >= cols - 0.01 || p.y <= 0.01 || p.y >= rows - 0.01;
    if (!isAtEdge(startPoint) || !isAtEdge(endPoint)) return [];

    const newPath = [...path];
    const PADDING = Math.max(rows, cols) * 2; // Use a large padding
    const corners = [
        { x: -PADDING, y: -PADDING }, // Top-Left
        { x: cols + PADDING, y: -PADDING }, // Top-Right
        { x: cols + PADDING, y: rows + PADDING }, // Bottom-Right
        { x: -PADDING, y: rows + PADDING }  // Bottom-Left
    ];

    const getEdge = (p: Point) => {
        if (p.y <= 0.01) return 0; // Top
        if (p.x >= cols - 0.01) return 1; // Right
        if (p.y >= rows - 0.01) return 2; // Bottom
        if (p.x <= 0.01) return 3; // Left
        return -1;
    };

    let currentEdge = getEdge(endPoint);
    const startEdge = getEdge(startPoint);
    if (currentEdge === -1 || startEdge === -1) return [];

    if (currentEdge === startEdge && pointKey(startPoint) !== pointKey(endPoint)) {
        // If on the same edge, we need to go all the way around
        for (let i = 0; i < 4; i++) {
            currentEdge = (currentEdge + 1) % 4;
            newPath.push(corners[currentEdge]);
        }
    } else {
        while (currentEdge !== startEdge) {
            currentEdge = (currentEdge + 1) % 4;
            newPath.push(corners[currentEdge]);
        }
    }
    
    newPath.push(startPoint);
    return newPath;
}

function isoFromGridPoint(p: Point, tileData: TileData[][], originX: number, originY: number, tileW: number, tileH: number, pixelStepForStacking: number, quantizationStep: number, getVertexElevation: (vx: number, vy: number) => number): Point {
    const isHorizontal = Math.abs(p.y - Math.round(p.y)) < 0.01;
    let elevation;
    if (isHorizontal) {
        const y = Math.round(p.y);
        elevation = Math.max(getVertexElevation(Math.floor(p.x), y), getVertexElevation(Math.ceil(p.x), y));
    } else {
        const x = Math.round(p.x);
        elevation = Math.max(getVertexElevation(x, Math.floor(p.y)), getVertexElevation(x, Math.ceil(p.y)));
    }
    
    const layers = Math.floor(elevation / quantizationStep);
    const verticalOffset = layers * pixelStepForStacking;
    const isoX = originX + (p.x - p.y) * (tileW / 2);
    const isoY = originY + (p.x + p.y) * (tileH / 2) - verticalOffset + tileH / 2;
    return { x: isoX, y: isoY };
};