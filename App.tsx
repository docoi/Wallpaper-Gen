import React, { useState, useEffect } from 'react';
import { AppMode, GeneratedAsset } from './types';
import EngineA from './components/EngineA';
import EngineB from './components/EngineB';
import AssetPreview from './components/AssetPreview';
import TestManager from './components/TestManager';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.HOME);
  const [finalAsset, setFinalAsset] = useState<GeneratedAsset | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isCheckingKey, setIsCheckingKey] = useState(true);

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    try {
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      } else {
        // Fallback for development environments without the wrapper
        setHasApiKey(!!process.env.API_KEY);
      }
    } catch (e) {
      console.error("Error checking API key", e);
    } finally {
      setIsCheckingKey(false);
    }
  };

  const handleSelectKey = async () => {
    if (window.aistudio && window.aistudio.openSelectKey) {
      await window.aistudio.openSelectKey();
      // Re-check after selection flow closes
      await checkApiKey();
    }
  };

  const handleAssetCreated = (asset: GeneratedAsset) => {
    setFinalAsset(asset);
  };

  const reset = () => {
    setFinalAsset(null);
    setMode(AppMode.HOME);
  };

  if (isCheckingKey) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <div className="animate-pulse">Initializing System...</div>
      </div>
    );
  }

  if (!hasApiKey) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-gray-900 border border-gray-800 rounded-2xl p-8 shadow-2xl">
          <div className="w-16 h-16 bg-gradient-to-tr from-primary to-accent rounded-xl mx-auto mb-6 flex items-center justify-center shadow-lg shadow-primary/20">
             <span className="font-bold text-3xl">L</span>
          </div>
          <h1 className="text-2xl font-bold mb-4">Welcome to Lumina</h1>
          <p className="text-gray-400 mb-8">
            To generate AI visuals and process video, you need to connect your Google AI API Key.
          </p>
          <button 
            onClick={handleSelectKey}
            className="w-full py-3 px-6 rounded-xl font-bold bg-white text-gray-900 hover:bg-gray-100 transition-all transform hover:scale-105"
          >
            Connect API Key
          </button>
          <p className="mt-4 text-xs text-gray-600">
            Uses Gemini 2.5 Flash for code generation. 
            <br/>Standard Google Cloud rates may apply.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans selection:bg-primary selection:text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={reset}>
             <div className="w-8 h-8 bg-gradient-to-tr from-primary to-accent rounded-lg flex items-center justify-center">
                <span className="font-bold text-white text-lg">L</span>
             </div>
             <span className="font-bold text-xl tracking-tight">Lumina</span>
          </div>
          
          <div className="flex gap-4 text-sm font-medium">
             <button 
                onClick={() => setMode(AppMode.VALIDATION)}
                className={`px-3 py-1 rounded-full transition-colors ${mode === AppMode.VALIDATION ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'}`}
             >
                Diagnostics
             </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {finalAsset ? (
          <AssetPreview asset={finalAsset} onReset={reset} />
        ) : (
          <>
            {mode === AppMode.HOME && (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-12 animate-fade-in">
                 <div className="space-y-4">
                    <h1 className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400">
                        Next-Gen Wallpapers
                    </h1>
                    <p className="text-lg text-gray-400 max-w-xl mx-auto">
                        Create seamless, battery-efficient animated wallpapers for iPhone & Android using AI or existing footage.
                    </p>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
                    <button 
                        onClick={() => setMode(AppMode.ENGINE_A)}
                        className="group relative overflow-hidden p-8 rounded-2xl bg-gray-900 border border-gray-800 hover:border-primary transition-all hover:shadow-[0_0_30px_rgba(139,92,246,0.2)] text-left"
                    >
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Upload & Convert</h3>
                        <p className="text-gray-400 text-sm">Transform Sora/VEO clips into 9:16 perfect loops. Auto-cropping and aspect ratio fix.</p>
                    </button>

                    <button 
                        onClick={() => setMode(AppMode.ENGINE_B)}
                        className="group relative overflow-hidden p-8 rounded-2xl bg-gray-900 border border-gray-800 hover:border-accent transition-all hover:shadow-[0_0_30px_rgba(6,182,212,0.2)] text-left"
                    >
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                             <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Generate FX</h3>
                        <p className="text-gray-400 text-sm">Describe a vibe ("Neon Galaxy", "Lo-Fi Waves") and let AI code the visual shader.</p>
                    </button>
                 </div>
              </div>
            )}

            {mode === AppMode.ENGINE_A && (
              <div className="animate-fade-in">
                <button onClick={() => setMode(AppMode.HOME)} className="mb-6 text-sm text-gray-400 hover:text-white flex items-center gap-1">
                    ← Back
                </button>
                <h2 className="text-2xl font-bold mb-8 text-center">Video Converter (9:16)</h2>
                <EngineA onAssetCreated={handleAssetCreated} />
              </div>
            )}

            {mode === AppMode.ENGINE_B && (
              <div className="animate-fade-in h-full">
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => setMode(AppMode.HOME)} className="text-sm text-gray-400 hover:text-white flex items-center gap-1">
                        ← Back
                    </button>
                    <h2 className="text-2xl font-bold">AI FX Generator</h2>
                </div>
                <EngineB onAssetCreated={handleAssetCreated} />
              </div>
            )}

            {mode === AppMode.VALIDATION && (
                 <div className="animate-fade-in">
                    <button onClick={() => setMode(AppMode.HOME)} className="mb-6 text-sm text-gray-400 hover:text-white flex items-center gap-1">
                        ← Back
                    </button>
                    <TestManager />
                 </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;