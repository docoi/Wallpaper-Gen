import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../constants';

interface CanvasRendererProps {
  code: string;
  bpm: number;
  isPlaying: boolean;
  onStreamReady?: (stream: MediaStream) => void;
  onError?: (error: string) => void;
}

export interface CanvasRendererHandle {
  startRecording: () => void;
  stopRecording: () => Promise<Blob>;
}

const CanvasRenderer = forwardRef<CanvasRendererHandle, CanvasRendererProps>(({ code, bpm, isPlaying, onStreamReady, onError }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  
  // Safe evaluation of the code
  const renderFunctionRef = useRef<Function | null>(null);

  useEffect(() => {
    if (!code) return;
    try {
      // Create function from string
      // args: ctx, width, height, time, bpm
      const func = new Function('ctx', 'width', 'height', 'time', 'bpm', code);
      renderFunctionRef.current = func;
    } catch (e) {
      console.error("Failed to compile effect code", e);
      if (onError) onError(`Compilation Error: ${(e as Error).message}`);
    }
  }, [code, onError]);

  const animate = (timestamp: number) => {
    if (startTimeRef.current === 0) startTimeRef.current = timestamp;
    const elapsed = (timestamp - startTimeRef.current) / 1000; // seconds

    const canvas = canvasRef.current;
    if (canvas && renderFunctionRef.current) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Clear background
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        try {
          // Execute generated code
          renderFunctionRef.current(ctx, canvas.width, canvas.height, elapsed, bpm);
        } catch (err) {
          // Prevent crash loop by stopping animation and reporting error
          console.error("Runtime error in generated code:", err);
          if (onError) onError(`Runtime Error: ${(err as Error).message}`);
          cancelAnimationFrame(requestRef.current);
          return; 
        }
      }
    }

    if (isPlaying) {
      requestRef.current = requestAnimationFrame(animate);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      startTimeRef.current = 0; // Reset time on play start
      requestRef.current = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(requestRef.current);
    }
    return () => cancelAnimationFrame(requestRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, code, bpm]);

  // Expose recording methods
  useImperativeHandle(ref, () => ({
    startRecording: () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const stream = canvas.captureStream(60); // 60 FPS
      if (onStreamReady) onStreamReady(stream);

      // Prefer H264/MP4 if available (Safari), otherwise WebM (Chrome)
      const mimeType = MediaRecorder.isTypeSupported('video/mp4') 
        ? 'video/mp4' 
        : 'video/webm;codecs=vp9';

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000 // 8Mbps high quality
      });

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      mediaRecorderRef.current = recorder;
      recorder.start();
      console.log(`Recording started using ${mimeType}`);
    },
    stopRecording: () => {
      return new Promise((resolve) => {
        const recorder = mediaRecorderRef.current;
        if (!recorder) {
          resolve(new Blob());
          return;
        }

        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
          chunksRef.current = [];
          resolve(blob);
        };
        recorder.stop();
      });
    }
  }));

  return (
    <div className="relative rounded-xl overflow-hidden shadow-2xl border border-gray-700 w-full h-full">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full h-full object-cover bg-black block"
        style={{ aspectRatio: '9/16' }}
      />
    </div>
  );
});

CanvasRenderer.displayName = 'CanvasRenderer';
export default CanvasRenderer;