import React, { useState, useRef, useEffect } from 'react';
import { GeneratedAsset } from '../types';
import { VIDEO_WIDTH, VIDEO_HEIGHT } from '../constants';
import { createUUID } from '../utils/livePhotoGenerator';

interface EngineAProps {
  onAssetCreated: (asset: GeneratedAsset) => void;
}

const EngineA: React.FC<EngineAProps> = ({ onAssetCreated }) => {
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [duration, setDuration] = useState(5000); // Default 5s
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setVideoSrc(URL.createObjectURL(selected));
    }
  };

  const processVideo = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Validation: Check if video is long enough
    if (video.duration * 1000 < duration) {
        alert(`Video is too short for ${duration/1000}s loop. Please upload a longer video.`);
        return;
    }

    setIsProcessing(true);

    // 1. Setup Canvas for 9:16
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 2. Play video to capture stream
    await video.play();
    video.loop = true;

    // 3. Setup Recorder
    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8000000 });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => chunks.push(e.data);
    
    recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        // Capture poster from current canvas state
        const posterUrl = canvas.toDataURL('image/jpeg', 0.95);

        onAssetCreated({
            videoUrl: url,
            posterUrl: posterUrl,
            type: 'upload',
            aspectRatio: '9:16',
            uuid: createUUID() // Generate unique ID for Live Photo matching
        });
        setIsProcessing(false);
        video.pause();
    };

    recorder.start();

    // 4. Draw loop
    const startTime = Date.now();

    const draw = () => {
        if (!ctx || !video) return;
        
        // Center crop logic
        const vRatio = video.videoWidth / video.videoHeight;
        const cRatio = canvas.width / canvas.height;
        let sWidth, sHeight, sx, sy;

        if (vRatio > cRatio) {
            sHeight = video.videoHeight;
            sWidth = sHeight * cRatio;
            sx = (video.videoWidth - sWidth) / 2;
            sy = 0;
        } else {
            sWidth = video.videoWidth;
            sHeight = sWidth / cRatio;
            sx = 0;
            sy = (video.videoHeight - sHeight) / 2;
        }

        ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
        
        if (Date.now() - startTime < duration) {
            requestAnimationFrame(draw);
        } else {
            recorder.stop();
        }
    };

    draw();
  };

  return (
    <div className="flex flex-col items-center gap-6 max-w-md mx-auto">
      <div className="w-full p-6 border-2 border-dashed border-gray-700 rounded-xl hover:border-primary transition-colors bg-gray-900/50">
        <input 
          type="file" 
          accept="video/mp4,video/mov,video/webm" 
          onChange={handleFileChange}
          className="block w-full text-sm text-gray-400
            file:mr-4 file:py-2 file:px-4
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-primary file:text-white
            hover:file:bg-primary-hover
          "
        />
        <p className="mt-2 text-xs text-gray-500 text-center">Supports MP4, MOV (Sora/VEO outputs)</p>
      </div>

      {videoSrc && (
        <div className="space-y-4 w-full">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Source Preview</h3>
            <video 
                ref={videoRef}
                src={videoSrc} 
                className="w-32 mx-auto rounded-lg shadow-lg" 
                muted 
                playsInline
                loop
            />
            
            <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                <label className="block text-xs text-gray-400 mb-2 font-bold uppercase">Loop Duration</label>
                <div className="flex gap-2">
                    {[5000, 10000, 15000].map(d => (
                        <button
                            key={d}
                            onClick={() => setDuration(d)}
                            className={`flex-1 py-2 text-sm rounded ${duration === d ? 'bg-primary text-white' : 'bg-gray-700 text-gray-300'}`}
                        >
                            {d/1000}s
                        </button>
                    ))}
                </div>
            </div>

            <button
                onClick={processVideo}
                disabled={isProcessing}
                className={`w-full py-3 px-6 rounded-lg font-bold text-lg shadow-lg transform transition-all 
                ${isProcessing ? 'bg-gray-700 cursor-wait' : 'bg-gradient-to-r from-accent to-blue-600 hover:scale-105 active:scale-95'}`}
            >
                {isProcessing ? 'Processing 9:16 Loop...' : 'Convert to Wallpaper'}
            </button>
        </div>
      )}

      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default EngineA;