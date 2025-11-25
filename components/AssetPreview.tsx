
import React, { useState } from 'react';
import { GeneratedAsset } from '../types';
import { generateLivePhotoZip, ProcessResult } from '../utils/livePhotoGenerator';

interface AssetPreviewProps {
  asset: GeneratedAsset;
  onReset: () => void;
}

const AssetPreview: React.FC<AssetPreviewProps> = ({ asset, onReset }) => {
  const [isZipping, setIsZipping] = useState(false);
  const [btnText, setBtnText] = useState('');
  const [diagnosticLog, setDiagnosticLog] = useState<string>('');

  const handleZipDownload = async () => {
    setIsZipping(true);
    setBtnText('Injecting Metadata...');
    setDiagnosticLog('');
    
    try {
        const result: ProcessResult = await generateLivePhotoZip(asset);
        
        if (result.status.includes('Fallback')) {
             setDiagnosticLog(result.status);
             // Optional: Alert user
             // alert("Warning: Server offline. Downloaded ZIP lacks metadata.");
        } else {
             setDiagnosticLog(`✔ ${result.status}`);
        }

        setBtnText('Downloading...');
        const url = URL.createObjectURL(result.blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `LivePhoto_${asset.uuid.split('-')[0]}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setBtnText('Complete!');
        setTimeout(() => setBtnText(''), 2000);

    } catch (e) {
        console.error(e);
        alert("Failed to create ZIP bundle. Is the server running?");
        setBtnText('Error');
        setDiagnosticLog("❌ Processing Failed. Ensure server is active.");
    } finally {
        setIsZipping(false);
    }
  };

  return (
    <div className="flex flex-col items-center animate-fade-in pb-12">
      <h2 className="text-2xl font-bold text-white mb-6">Wallpaper Ready</h2>
      
      <div className="relative w-[280px] aspect-[9/16] rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(139,92,246,0.3)] border-4 border-gray-800">
        <video 
            src={asset.videoUrl} 
            poster={asset.posterUrl}
            autoPlay 
            loop 
            muted 
            playsInline
            className="w-full h-full object-cover"
        />
        <div className="absolute bottom-4 left-0 right-0 text-center">
            <span className="bg-black/50 backdrop-blur-md px-3 py-1 rounded-full text-xs font-mono text-white/80 border border-white/10">
                PREVIEW LOOP
            </span>
        </div>
      </div>

      <div className="mt-8 w-full max-w-md space-y-4">
        
        {/* Android Download Block */}
        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Android Export
            </h3>
            <a 
                href={asset.videoUrl} 
                download="lumina_wallpaper_android.mp4"
                className="flex items-center justify-center gap-2 bg-green-700 hover:bg-green-600 text-white py-3 px-6 rounded-lg font-bold transition-all hover:scale-[1.02] w-full"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                <span>Download Video Wallpaper (.mp4)</span>
            </a>
        </div>

        {/* iPhone Live Photo Block */}
        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                iPhone Live Photo Bundle
            </h3>
            
            <button 
                onClick={handleZipDownload}
                disabled={isZipping}
                className="flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-600 disabled:bg-gray-600 text-white py-3 px-6 rounded-lg font-bold transition-all hover:scale-[1.02] w-full group"
            >
                 {isZipping ? (
                    <span className="animate-pulse flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                        {btnText || 'Bundling...'}
                    </span>
                 ) : (
                    <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
                        <span>Download Live Photo ZIP</span>
                    </>
                 )}
            </button>
            
            {/* Diagnostic Log Output */}
            {diagnosticLog && (
                <div className={`mt-2 text-[10px] font-mono p-2 rounded border text-center ${diagnosticLog.includes('Fallback') ? 'bg-yellow-900/30 text-yellow-500 border-yellow-800' : 'bg-green-900/30 text-green-400 border-green-800'}`}>
                    {diagnosticLog}
                </div>
            )}
            
            <div className="mt-4 text-[11px] text-gray-300 leading-relaxed px-4 py-3 bg-blue-900/20 rounded border border-blue-800/50">
                <strong className="text-blue-400 block mb-2 uppercase tracking-wide">Installation Instructions (Native):</strong>
                <ol className="list-decimal pl-4 space-y-2">
                    <li>Download ZIP and open it in the <strong>Files</strong> app.</li>
                    <li>Tap the ZIP to extract. Open folder.</li>
                    <li>Select <strong>BOTH</strong> the image and video.</li>
                    <li>Share → <strong>"Save 2 Items"</strong> (Save to Photos).</li>
                    <li>Set as Wallpaper. (Touch-to-animate verified)</li>
                </ol>
            </div>
        </div>

      </div>

      <button 
        onClick={onReset}
        className="mt-8 text-gray-400 hover:text-white hover:underline text-sm transition-colors"
      >
        Create Another Wallpaper
      </button>
    </div>
  );
};

export default AssetPreview;
