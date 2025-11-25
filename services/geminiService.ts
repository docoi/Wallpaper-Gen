import { GoogleGenAI } from "@google/genai";

export const generateEffectCode = async (prompt: string, bpm: number): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY not found. Please connect your account.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const systemPrompt = `
    You are a world-class GLSL Shader Artist (Shadertoy Expert).
    Your task is to write a single GLSL ES 3.0 Fragment Shader.
    
    Inputs provided to shader:
    uniform float u_time;       // Time in seconds
    uniform vec2 u_resolution;  // Canvas resolution (pixels)
    uniform float u_bpm;        // Beats per minute
    
    Output:
    out vec4 fragColor;
    
    Requirements:
    1. Return ONLY the GLSL code. No markdown fences if possible, or use standard \`\`\`glsl.
    2. Start with: #version 300 es
    3. Define precision highp float;
    4. Create visuals that loop perfectly if possible, or represent the prompt abstractly and beautifully.
    5. Use Raymarching, SDFs (Signed Distance Functions), Fractals, or Fluid dynamics if appropriate for "Ultra Cool" visuals.
    6. Ensure visuals are Vertical (9:16 aspect ratio friendly).
    7. Use vibrant, high-contrast colors (Neon, Cyberpunk, Glow).
    8. To sync with music, use 'u_bpm'. A beat happens every 60.0/u_bpm seconds.
    
    Example Structure:
    #version 300 es
    precision highp float;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform float u_bpm;
    out vec4 fragColor;
    void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / u_resolution.y;
        float beat = 60.0 / u_bpm;
        // ... cool shader math ...
        fragColor = vec4(uv, 0.5 + 0.5*sin(u_time), 1.0);
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Prompt: ${prompt}. BPM: ${bpm}. Style: High-end, Cinematic, GPU-accelerated.`,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.75, // Higher creativity for art
      }
    });

    const text = response.text;
    console.log("Gemini GLSL Response:", text);

    if (!text) return "";

    // Extract GLSL from markdown if present
    const codeBlockMatch = text.match(/```(?:glsl|c|cpp)?\s*([\s\S]*?)```/);
    if (codeBlockMatch && codeBlockMatch[1]) {
      return codeBlockMatch[1].trim();
    }

    // Fallback cleanup
    return text
      .replace(/^```(glsl)?/i, '')
      .replace(/```$/, '')
      .trim();

  } catch (error) {
    console.error("Gemini Shader Gen Error:", error);
    throw error;
  }
};
