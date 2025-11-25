
import JSZip from 'jszip';
import { GeneratedAsset } from '../types';

const SERVER_URL = 'http://localhost:3001/api/process-live-photo';

export interface ProcessResult {
    blob: Blob;
    status: string;
}

export const generateLivePhotoZip = async (asset: GeneratedAsset): Promise<ProcessResult> => {
    // 1. Attempt Server-Side Processing (Mandatory for Metadata)
    try {
        console.log("[Generator] Contacting Metadata Injection Server...");
        const serverResult = await processViaServer(asset);
        if (serverResult) {
            console.log("[Generator] ✅ Server processing successful.");
            return serverResult;
        }
    } catch (e) {
        console.warn("[Generator] Server unavailable.", e);
        // We will throw error here if strict mode is required, but for MVP allow fallback with warning
    }

    // 2. Fallback: Client-Side Bundling
    console.warn("[Generator] Falling back to Client-Side Zip (Missing Metadata).");
    const zip = new JSZip();
    const filenameBase = `IMG_${asset.uuid.split('-')[0].toUpperCase()}`;
    
    const [videoBlob, imageBlob] = await Promise.all([
        fetch(asset.videoUrl).then(r => r.blob()),
        fetch(asset.posterUrl).then(r => r.blob())
    ]);

    zip.file(`${filenameBase}.MOV`, videoBlob);
    zip.file(`${filenameBase}.JPG`, imageBlob);

    const content = await zip.generateAsync({ type: 'blob' });
    
    return {
        blob: content,
        status: "⚠️ Client-Side Bundle (No Metadata) - Fallback"
    };
};

async function processViaServer(asset: GeneratedAsset): Promise<ProcessResult | null> {
    const formData = new FormData();
    
    const [videoBlob, imageBlob] = await Promise.all([
        fetch(asset.videoUrl).then(r => r.blob()),
        fetch(asset.posterUrl).then(r => r.blob())
    ]);

    formData.append('video', videoBlob, 'video.mp4');
    formData.append('image', imageBlob, 'image.jpg');
    formData.append('uuid', asset.uuid);

    try {
        const res = await fetch(SERVER_URL, {
            method: 'POST',
            body: formData
        });

        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        
        const blob = await res.blob();
        const statusHeader = res.headers.get('X-Live-Photo-Status');
        
        return {
            blob,
            status: statusHeader || "Server Processed (Header missing)"
        };
    } catch (e) {
        throw e;
    }
}

export const createUUID = (): string => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};
