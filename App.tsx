import React, { useState, useRef, useEffect } from 'react';
import { useIsometricMap } from './useIsometricMap';
import type { Dimensions, Grid, WorldParams, MapOffset } from './types';
import ControlPanel from './ControlPanel';
import InputGroup from './InputGroup';
import SliderGroup from './SliderGroup';
import { GoogleGenAI, type Chat } from '@google/genai';

interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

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
    const chatHistoryRef = useRef<HTMLDivElement>(null);
    
    const [chat, setChat] = useState<Chat | null>(null);
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useIsometricMap({
        dimensions,
        grid,
        worldParams,
        zoomScale,
        mapOffset,
        mapCanvasRef
    });

    useEffect(() => {
        if (chatHistoryRef.current) {
            chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
        }
    }, [chatHistory]);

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

    const handleGenerateStory = async () => {
        setIsGenerating(true);
        setError(null);
        setChatHistory([]);
        setChat(null);

        try {
            if (!process.env.API_KEY) {
                throw new Error("API key is missing. Please ensure it is configured correctly.");
            }
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const newChat = ai.chats.create({ model: 'gemini-2.5-flash' });
            setChat(newChat);

            const prompt = describeWorld(worldParams);
            const response = await newChat.sendMessage({ message: prompt });
            
            setChatHistory([{ role: 'model', text: response.text }]);
        } catch (e) {
            console.error(e);
            const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
            setError(`Failed to generate story. ${errorMessage}`);
            setChat(null);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSendChatMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatInput.trim() || !chat || isGenerating) return;

        const text = chatInput;
        setChatInput('');
        setChatHistory(prev => [...prev, { role: 'user', text }]);
        setIsGenerating(true);
        setError(null);

        try {
            const response = await chat.sendMessage({ message: text });
            setChatHistory(prev => [...prev, { role: 'model', text: response.text }]);
        } catch (e) {
            console.error(e);
            const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
            setError(`Failed to get response. ${errorMessage}`);
            // Remove the user's message if the call fails
            setChatHistory(prev => prev.slice(0, -1));
        } finally {
            setIsGenerating(false);
        }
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

                <ControlPanel title="World Story">
                    <div className="col-span-full flex flex-col space-y-2">
                        <button 
                            onClick={handleGenerateStory} 
                            disabled={isGenerating}
                            className="w-full px-4 py-2 bg-purple-600 text-white rounded-md shadow-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center"
                            aria-live="polite"
                        >
                            {isGenerating && !chat ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Generating...
                                </>
                            ) : (
                                chat ? '✨ Start New World Story' : '✨ Generate World Story with Gemini'
                            )}
                        </button>
                        
                        {chatHistory.length > 0 && (
                            <div ref={chatHistoryRef} className="h-64 overflow-y-auto flex flex-col space-y-4 p-2 border border-gray-700 rounded-lg bg-gray-900/50">
                                {chatHistory.map((msg, index) => (
                                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`p-3 rounded-lg max-w-xl ${msg.role === 'user' ? 'bg-blue-600' : 'bg-gray-700'}`}>
                                            <p className={`whitespace-pre-wrap ${msg.role === 'user' ? 'text-white' : 'text-gray-200 font-serif'}`}>{msg.text}</p>
                                        </div>
                                    </div>
                                ))}
                                {isGenerating && chat && (
                                    <div className="flex justify-start">
                                        <div className="p-3 rounded-lg bg-gray-700">
                                            <p className="text-gray-400 animate-pulse">Thinking...</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {error && <p className="text-red-400 text-sm" role="alert">{error}</p>}
                        
                        {chat && (
                            <form onSubmit={handleSendChatMessage} className="flex space-x-2 mt-2">
                                <input 
                                    type="text" 
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    className="flex-grow p-2 border border-gray-600 bg-gray-700 text-white rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    placeholder="Ask a follow-up question..."
                                    disabled={isGenerating}
                                    aria-label="Chat input"
                                />
                                <button 
                                    type="submit" 
                                    disabled={isGenerating || !chatInput.trim()}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
                                >
                                    Send
                                </button>
                            </form>
                        )}
                    </div>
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
