import React, { useState, useRef } from 'react';
import { FX_PRESETS } from '../constants';
import { GeneratedAsset, Preset } from '../types';
import ShaderRenderer, { ShaderRendererHandle } from './ShaderRenderer';
import { generateEffectCode } from '../services/geminiService';
import { createUUID } from '../utils/livePhotoGenerator';

interface EngineBProps {
  onAssetCreated: (asset: GeneratedAsset) => void;
}

const EngineB: React.FC<EngineBProps> = ({ onAssetCreated }) => {
  const [prompt, setPrompt] = useState('');
  const [bpm, setBpm] = useState(120);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [renderingMessage, setRenderingMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  const rendererRef = useRef<ShaderRendererHandle>(null);

  const handleGenerate = async (selectedPrompt: string = prompt, selectedBpm: number = bpm) => {
    if (!selectedPrompt) return;
    setIsGenerating(true);
    setRenderingMessage('Coding GLSL Shaders on GPU...');
    setErrorMessage('');
    setGeneratedCode('');
    
    try {
      const code = await generateEffectCode(selectedPrompt, selectedBpm);
      
      if (!code || code.trim().length === 0) {
          setErrorMessage('The AI returned an empty response. Please try again.');
          return;
      }
      
      setGeneratedCode(code);
      setRenderingMessage('');
    } catch (e) {
      console.error(e);
      const msg = (e as Error).message || "Unknown error";
      if (msg.includes("API_KEY")) {
        setErrorMessage("API Key Error: Please reload and reconnect.");
      } else {
        setErrorMessage('Error generating code. Please try again.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCapture = async (durationSec: number) => {
    if (!rendererRef.current) return;
    
    setRenderingMessage(`Recording ${durationSec}s GPU Render...`);
    setIsGenerating(true);

    rendererRef.current.startRecording();
    
    setTimeout(async () => {
        if (rendererRef.current) {
            const blob = await rendererRef.current.stopRecording();
            const url = URL.createObjectURL(blob);
            
            onAssetCreated({
                videoUrl: url,
                posterUrl: 'https://picsum.photos/1080/1920?blur=10', // Placeholder
                type: 'gen',
                aspectRatio: '9:16',
                uuid: createUUID()
            });
            setRenderingMessage('');
            setIsGenerating(false);
        }
    }, durationSec * 1000);
  };

  const loadPreset = (preset: Preset) => {
    setPrompt(preset.prompt);
    setBpm(preset.bpm);
    handleGenerate(preset.prompt, preset.bpm);
  };

  const handleRendererError = (err: string) => {
      setErrorMessage(err);
      setRenderingMessage(''); 
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      {/* Controls */}
      <div className="space-y-6">
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-lg">
            <h3 className="text-lg font-bold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-accent to-purple-400">
                Generative GPU Engine
            </h3>
            
            <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-1">Visual Prompt</label>
                <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none h-24 resize-none font-mono"
                    placeholder="e.g. Liquid gold waves, dark fractal clouds, neon rain..."
                />
            </div>

            <div className="mb-6">
                <label className="block text-sm text-gray-400 mb-1">Tempo (BPM)</label>
                <input 
                    type="number" 
                    value={bpm}
                    onChange={(e) => setBpm(parseInt(e.target.value))}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-sm focus:border-accent outline-none font-mono"
                />
            </div>

            <button 
                onClick={() => handleGenerate()}
                disabled={isGenerating || !prompt}
                className="w-full py-3 rounded-lg font-bold bg-gradient-to-r from-purple-600 to-accent hover:scale-[1.02] active:scale-95 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isGenerating && !generatedCode ? 'Compiling Shaders...' : 'Generate Visuals'}
            </button>
        </div>

        <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Pro-FX Presets</h3>
            <div className="grid grid-cols-1 gap-2">
                {FX_PRESETS.map(p => (
                    <button 
                        key={p.id}
                        onClick={() => loadPreset(p)}
                        className="text-left px-4 py-3 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-700 hover:border-accent/50 transition-all flex justify-between items-center group"
                    >
                        <span className="font-medium text-gray-200 group-hover:text-accent transition-colors">{p.name}</span>
                        <span className="text-xs text-gray-500 bg-gray-900 px-2 py-1 rounded border border-gray-800">{p.bpm} BPM</span>
                    </button>
                ))}
            </div>
        </div>
      </div>

      {/* Preview */}
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-[300px] aspect-[9/16] bg-black rounded-xl overflow-hidden border-2 border-gray-700 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            {generatedCode && !errorMessage ? (
                <ShaderRenderer 
                    ref={rendererRef}
                    code={generatedCode}
                    bpm={bpm}
                    isPlaying={true}
                    onError={handleRendererError}
                />
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 text-center p-6 bg-gray-950 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10"></div>
                    <span className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-500">🌌</span>
                    <p className="text-sm font-medium text-gray-400 relative z-10">
                        Enter a prompt to spin up the<br/>WebGL Shader Engine.
                    </p>
                </div>
            )}
            
            {errorMessage && (
                <div className="absolute inset-0 bg-black/90 flex items-center justify-center p-6 text-center z-20 backdrop-blur-sm">
                    <div className="text-red-400 text-xs font-mono border border-red-900/50 p-4 rounded bg-red-900/20 w-full overflow-auto max-h-[80%]">
                        <strong className="block mb-2 text-red-300">SHADER ERROR</strong>
                        {errorMessage}
                    </div>
                </div>
            )}
        </div>

        {generatedCode && !errorMessage && (
            <div className="mt-6 w-full max-w-[300px] grid grid-cols-3 gap-2 animate-fade-in">
                 <button 
                    onClick={() => handleCapture(5)}
                    disabled={isGenerating}
                    className="py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg font-mono text-xs text-gray-300 transition-colors"
                 >
                    5s Loop
                 </button>
                 <button 
                    onClick={() => handleCapture(10)}
                    disabled={isGenerating}
                    className="py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg font-mono text-xs text-gray-300 transition-colors"
                 >
                    10s Loop
                 </button>
                 <button 
                    onClick={() => handleCapture(15)}
                    disabled={isGenerating}
                    className="py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg font-mono text-xs text-gray-300 transition-colors"
                 >
                    15s Loop
                 </button>
            </div>
        )}
        
        {renderingMessage && !errorMessage && (
            <div className="mt-4 text-accent animate-pulse font-mono text-xs tracking-wider uppercase">
                {renderingMessage}
            </div>
        )}
      </div>
    </div>
  );
};

export default EngineB;
