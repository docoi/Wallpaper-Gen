import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../constants';

interface ShaderRendererProps {
  code: string;
  bpm: number;
  isPlaying: boolean;
  onError?: (error: string) => void;
}

export interface ShaderRendererHandle {
  startRecording: () => void;
  stopRecording: () => Promise<Blob>;
}

const VERTEX_SHADER = `#version 300 es
in vec4 position;
void main() {
  gl_Position = position;
}`;

// Default fallback shader if code is empty
const DEFAULT_FRAGMENT = `#version 300 es
precision highp float;
out vec4 fragColor;
void main() {
  fragColor = vec4(0.0, 0.0, 0.0, 1.0);
}`;

const ShaderRenderer = forwardRef<ShaderRendererHandle, ShaderRendererProps>(({ code, bpm, isPlaying, onError }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  
  // Recording refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // 1. Initialize WebGL
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2');
    if (!gl) {
      if (onError) onError("WebGL2 not supported on this device.");
      return;
    }
    glRef.current = gl;

    // Compile Vertex Shader (Static)
    const vs = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    if (!vs) return;

    // Cleanup function
    return () => {
       if (programRef.current) gl.deleteProgram(programRef.current);
    };
  }, []);

  // 2. Compile Fragment Shader when code changes
  useEffect(() => {
    const gl = glRef.current;
    if (!gl || !code) return;

    // Reset timer on new code
    startTimeRef.current = performance.now();

    const fs = createShader(gl, gl.FRAGMENT_SHADER, code);
    if (!fs) {
        // Shader compilation failed, error handled in createShader
        return;
    }

    const vs = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    if (!vs) return;

    const program = createProgram(gl, vs, fs);
    if (program) {
        if (programRef.current) gl.deleteProgram(programRef.current);
        programRef.current = program;
        
        // Setup Geometry (Full screen quad)
        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
            -1, -1,
             1, -1,
            -1,  1,
            -1,  1,
             1, -1,
             1,  1,
        ]), gl.STATIC_DRAW);

        const positionLocation = gl.getAttribLocation(program, "position");
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
    }

  }, [code, onError]);

  // 3. Animation Loop
  const render = (time: number) => {
    const gl = glRef.current;
    const program = programRef.current;
    
    if (gl && program) {
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
        gl.useProgram(program);

        // Uniforms
        const uTime = gl.getUniformLocation(program, "u_time");
        const uResolution = gl.getUniformLocation(program, "u_resolution");
        const uBpm = gl.getUniformLocation(program, "u_bpm");

        const elapsed = (time - startTimeRef.current) / 1000.0;

        gl.uniform1f(uTime, elapsed);
        gl.uniform2f(uResolution, gl.canvas.width, gl.canvas.height);
        gl.uniform1f(uBpm, bpm);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (isPlaying) {
        animationRef.current = requestAnimationFrame(render);
    }
  };

  useEffect(() => {
    if (isPlaying) {
        animationRef.current = requestAnimationFrame(render);
    } else {
        cancelAnimationFrame(animationRef.current);
    }
    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, bpm]);


  // Helper: Shader Compilation
  const createShader = (gl: WebGL2RenderingContext, type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    const success = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (success) return shader;

    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    if (type === gl.FRAGMENT_SHADER && onError) {
        onError(`Shader Compile Error: ${info}`);
    }
    console.error(info);
    return null;
  };

  const createProgram = (gl: WebGL2RenderingContext, vs: WebGLShader, fs: WebGLShader) => {
    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    const success = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (success) return program;
    
    console.error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  };

  // Recording Logic
  useImperativeHandle(ref, () => ({
    startRecording: () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const stream = canvas.captureStream(60);
      const mimeType = MediaRecorder.isTypeSupported('video/mp4') 
        ? 'video/mp4' 
        : 'video/webm;codecs=vp9';

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 12000000 // 12Mbps for high quality shader detail
      });

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      mediaRecorderRef.current = recorder;
      recorder.start();
      console.log(`[ShaderRenderer] Recording started: ${mimeType}`);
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
    <div className="relative rounded-xl overflow-hidden shadow-2xl border border-gray-700 w-full h-full bg-black">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full h-full object-cover block"
        style={{ aspectRatio: '9/16' }}
      />
    </div>
  );
});

ShaderRenderer.displayName = 'ShaderRenderer';
export default ShaderRenderer;
