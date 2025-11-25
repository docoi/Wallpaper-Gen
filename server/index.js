const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
    exposedHeaders: ['X-Live-Photo-Status']
}));

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 50 * 1024 * 1024 }
});

app.post('/api/process-live-photo', upload.fields([{ name: 'video' }, { name: 'image' }]), async (req, res) => {
  try {
    const videoFile = req.files['video']?.[0];
    const imageFile = req.files['image']?.[0];
    const uuid = req.body.uuid;

    if (!videoFile || !imageFile || !uuid) {
      return res.status(400).json({ error: 'Missing video, image, or uuid' });
    }

    // Prepare paths
    const outputDir = path.join(__dirname, 'output', uuid);
    if (fs.existsSync(outputDir)) fs.rmSync(outputDir, { recursive: true, force: true });
    fs.mkdirSync(outputDir, { recursive: true });

    const scriptPath = path.join(__dirname, '../scripts/live_photo_processor.py');
    
    // Check if dependencies exist (Primitive check)
    // Ideally, you'd check this on startup
    
    const command = `python3 "${scriptPath}" "${videoFile.path}" "${imageFile.path}" "${uuid}" --output "${outputDir}"`;

    console.log(`[Server] Processing UUID: ${uuid}`);
    
    exec(command, (error, stdout, stderr) => {
      if (error) {
        console.error(`[Server] Script Failed: ${stderr}`);
        return res.status(500).json({ error: 'Metadata injection failed', details: stderr });
      }

      // Check logs for success
      const successMatch = stdout.match(/Metadata injection complete/);
      
      const zipPath = path.join(outputDir, `${uuid}.zip`);
      
      if (fs.existsSync(zipPath)) {
        if (successMatch) {
            res.setHeader('X-Live-Photo-Status', `Metadata injection complete – UUID: ${uuid}`);
        }
        res.download(zipPath, `LivePhoto_${uuid}.zip`);
      } else {
        res.status(500).json({ error: 'ZIP file was not created.' });
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'LivePhotoProcessor' });
});

app.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] Ensure python3, ffmpeg, and exiftool are installed.`);
});