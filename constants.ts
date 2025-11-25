import { Preset } from './types';

export const FX_PRESETS: Preset[] = [
  {
    id: 'cyber-city',
    name: 'Cyberpunk Glitch City',
    bpm: 120,
    description: 'Neon rain and digital distortion',
    prompt: 'Create a Cyberpunk aesthetic. Dark background with vertical falling neon rain (green and purple). Add occasional digital glitch artifacts that snap to the beat. High contrast, glowing bloom effect.'
  },
  {
    id: 'liquid-chrome',
    name: 'Liquid Chrome & Bass',
    bpm: 140,
    description: 'Metallic fluid distorting to sound',
    prompt: 'Liquid metal shader. A shiny chrome surface that ripples and distorts like a ferrofluid. The ripples should pulsate intensely with the BPM. Use environmental reflection mapping approximations for a metallic look.'
  },
  {
    id: 'hyper-tunnel',
    name: 'Hyper-Dimensional Tunnel',
    bpm: 128,
    description: 'Fractal geometric tunnel',
    prompt: 'Infinite fractal tunnel using Raymarching. Geometric shapes (squares or hexagons) twisting into the distance. Neon blue and magenta palette. The camera should move forward at a speed synced to BPM.'
  },
  {
    id: 'biolum-deep',
    name: 'Bioluminescent Abyss',
    bpm: 60,
    description: 'Deep sea glowing particles',
    prompt: 'Deep underwater atmosphere. Dark blue gradient. Floating glowing jellyfish-like particles that drift slowly. Use SDFs to create soft, organic glowing shapes. Very slow, calming, ethereal.'
  },
  {
    id: 'retro-grid',
    name: 'Synthwave Sunset Grid',
    bpm: 110,
    description: '80s Retro sun and grid',
    prompt: 'Classic Synthwave style. A perspective grid moving towards a large glowing sun on the horizon. The sun should have horizontal scanlines. Purple grid, orange/yellow sun. Retro glow processing.'
  }
];

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
// Render shaders at slightly lower internal res for performance, then scale up
export const CANVAS_WIDTH = 540; 
export const CANVAS_HEIGHT = 960;
