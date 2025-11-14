import React, { useState, useRef, useEffect } from 'react';
import { useIsometricMap } from './useIsometricMap';
import type { Dimensions, Grid, WorldParams, MapOffset } from './types';
import ControlPanel from './ControlPanel';
import InputGroup from './InputGroup';
import SliderGroup from './SliderGroup';

const describeWorld = (params: WorldParams): string => {
    const { terrainScale, seaLevel, moistureScale, aridity, elevationAmplitude, seed } = params;

    const terrainDescription = terrainScale > 70 ? 'vast and mountainous' : terrainScale > 40 ? 'filled with rolling hills' : 'mostly flat plains';
    const seaDescription = seaLevel > 0.3 ? 'largely oceanic with scattered islands' : seaLevel > -0.1 ? 'balanced with continents and seas' : 'a dry world with few, small seas';
    const moistureDescription = aridity > 0.2 ? 'very arid and desert-like' : aridity < -0.2 ? 'a lush, wet world' : 'a temperate climate';
    const elevationDescription = elevationAmplitude > 150 ? 'dramatic cliffs and deep valleys' : elevationAmplitude > 80 ? 'significant elevation changes' : 'subtle and gentle slopes';

    return `Generate a short, creative, and evocative description for a fantasy world with the following characteristics. Give it a name.
- World Seed: "${seed}"
- Terrain: ${terrainDescription} (scale: ${terrainScale.toFixed(0)})
- Sea Level: ${seaDescription} (level: ${seaLevel.toFixed(2)})
- Climate: ${moistureDescription} (aridity: ${aridity.toFixed(2)}, moisture scale: ${moistureScale.toFixed(0)})
- Topography: ${elevationDescription} (amplitude: ${elevationAmplitude.toFixed(0)})

The description should be a single paragraph, suitable for a fantasy novel or a role-playing game.
`;
};


const App: React.FC = () => {
    const [dimensions, setDimensions] = useState<Dimensions>({ L: 120, H: 60, e: 8, d: 3, e_prime: 4 });
    const [grid, setGrid] = useState<Grid>({ rows: 10, cols: 10 });
    const [worldParams, setWorldParams] = useState<WorldParams>({
        terrainScale: 40,
        seaLevel: -0.20,
        moistureScale: 50,
        aridity: 0.0,
        elevationAmplitude: 100,
        seed: 'react-isometric'
    });
    const [zoomScale, setZoomScale] = useState(1.0);
    const [mapOffset, setMapOffset] = useState<MapOffset>({ x: 0, y: 0 });

    const mapCanvasRef = useRef<HTMLCanvasElement>(null);

    useIsometricMap({
        dimensions,
        grid,
        worldParams,
        zoomScale,
        mapOffset,
        mapCanvasRef
    });

    const handleDimensionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setDimensions(prev => ({ ...prev, [id]: parseFloat(value) || 0 }));
    };

    const handleGridChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setGrid(prev => ({ ...prev, [id]: parseInt(value, 10) || 1 }));
    };

    const handleWorldParamChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setWorldParams(prev => ({ 
            ...prev, 
            [id]: id === 'seed' ? value : parseFloat(value) 
        }));
    };
    
    return (
        <div className="flex flex-col items-center p-4 space-y-4 h-full text-gray-200 overflow-y-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Isometric Map Editor</h1>

            <div className="w-full max-w-7xl flex flex-col space-y-4">
                <ControlPanel title="Map Parameters">
                    <InputGroup label="Width (L)" id="L" value={dimensions.L} onChange={handleDimensionChange} />
                    <InputGroup label="Height (H)" id="H" value={dimensions.H} onChange={handleDimensionChange} />
                    <InputGroup label="e" id="e" value={dimensions.e} onChange={handleDimensionChange} />
                    <InputGroup label="e'" id="e_prime" value={dimensions.e_prime} onChange={handleDimensionChange} />
                    <InputGroup label="d" id="d" value={dimensions.d} onChange={handleDimensionChange} />
                    <InputGroup label="Rows" id="rows" value={grid.rows} onChange={handleGridChange} />
                    <InputGroup label="Columns" id="cols" value={grid.cols} onChange={handleGridChange} />
                </ControlPanel>

                <ControlPanel title="World Generation">
                    <SliderGroup
                        label="Terrain Scale" id="terrainScale" value={worldParams.terrainScale} displayValue={worldParams.terrainScale.toFixed(0)}
                        onChange={handleWorldParamChange} min={10} max={100} step={1} className="md:col-span-1"
                    />
                    <SliderGroup
                        label="Sea Level" id="seaLevel" value={worldParams.seaLevel} displayValue={worldParams.seaLevel.toFixed(2)}
                        onChange={handleWorldParamChange} min={-0.8} max={0.8} step={0.01} className="md:col-span-1"
                    />
                    <SliderGroup
                        label="Moisture Scale" id="moistureScale" value={worldParams.moistureScale} displayValue={worldParams.moistureScale.toFixed(0)}
                        onChange={handleWorldParamChange} min={10} max={100} step={1} className="md:col-span-1"
                    />
                     <SliderGroup
                        label="Aridity" id="aridity" value={worldParams.aridity} displayValue={worldParams.aridity.toFixed(2)}
                        onChange={handleWorldParamChange} min={-0.5} max={0.5} step={0.01} className="md:col-span-1"
                    />
                    <SliderGroup
                        label="Elevation Amp" id="elevationAmplitude" value={worldParams.elevationAmplitude} displayValue={worldParams.elevationAmplitude.toFixed(0)}
                        onChange={handleWorldParamChange} min={0} max={200} step={10} className="md:col-span-1"
                    />
                     <InputGroup
                        label="Seed" id="seed" type="text" value={worldParams.seed}
                        onChange={handleWorldParamChange}
                        className="col-span-2 sm:col-span-3 md:col-span-5"
                    />
                </ControlPanel>

                 <div className="w-full bg-gray-800 border border-gray-700 p-4 rounded-lg shadow-lg flex flex-col md:flex-row items-center gap-4">
                     <div className="flex-grow w-full md:w-auto">
                        <SliderGroup
                            label="Zoom" id="zoom" value={zoomScale} displayValue={`${zoomScale.toFixed(1)}x`}
                            onChange={(e) => setZoomScale(parseFloat(e.target.value))} min={0.2} max={3} step={0.1}
                        />
                     </div>
                     <div className="flex space-x-2">
                        <button onClick={() => setMapOffset({ x: 0, y: 0 })} className="px-4 py-2 bg-indigo-600 text-white rounded-md shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50 transition-colors">
                            Center Map
                        </button>
                    </div>
                 </div>

            </div>

            <div className="w-full max-w-7xl flex-grow overflow-auto border border-gray-700 rounded-lg shadow-inner bg-gray-900/50" style={{ position: 'relative' }}>
                <canvas id="mapCanvas" ref={mapCanvasRef}></canvas>
            </div>
        </div>
    );
};

export default App;
