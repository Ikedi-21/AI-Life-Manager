const fs = require('fs');
const path = require('path');

const sampleRate = 11025; // standard low-bitrate sample rate

function writeWavFile(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples);
  
  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples, 4);
  buffer.write('WAVE', 8);
  
  // fmt chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size
  buffer.writeUInt16LE(1, 20); // AudioFormat (PCM)
  buffer.writeUInt16LE(1, 22); // NumChannels (1)
  buffer.writeUInt32LE(sampleRate, 24); // SampleRate
  buffer.writeUInt32LE(sampleRate, 28); // ByteRate
  buffer.writeUInt16LE(1, 32); // BlockAlign
  buffer.writeUInt16LE(8, 34); // BitsPerSample
  
  // data chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples, 40); // Subchunk2Size
  
  // Write samples
  for (let i = 0; i < numSamples; i++) {
    // Clamp to 0-255
    const val = Math.max(0, Math.min(255, Math.floor(samples[i])));
    buffer.writeUInt8(val, 44 + i);
  }
  
  const destDir = path.join(__dirname, '../public/audio');
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  
  const filePath = path.join(destDir, filename);
  fs.writeFileSync(filePath, buffer);
  console.log(`Successfully generated sound file: ${filePath} (${numSamples} samples)`);
}

// 1. Chime: Exp decaying A5 (880 Hz)
function generateChime() {
  const duration = 1.0; // seconds
  const numSamples = Math.floor(sampleRate * duration);
  const samples = [];
  const freq = 880;
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const amp = Math.exp(-4 * t); // decay envelope
    const s = 128 + 90 * Math.sin(2 * Math.PI * freq * t) * amp;
    samples.push(s);
  }
  
  writeWavFile('chime.wav', samples);
}

// 2. Two Tone: C5 (523Hz) for 0.3s then E5 (659Hz) for 0.7s
function generateTwoTone() {
  const duration = 1.0;
  const numSamples = Math.floor(sampleRate * duration);
  const samples = [];
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let s;
    if (t < 0.3) {
      const amp = Math.exp(-3 * t);
      s = 128 + 80 * Math.sin(2 * Math.PI * 523.25 * t) * amp;
    } else {
      const t2 = t - 0.3;
      const amp = Math.exp(-4 * t2);
      s = 128 + 80 * Math.sin(2 * Math.PI * 659.25 * t2) * amp;
    }
    samples.push(s);
  }
  
  writeWavFile('two_tone.wav', samples);
}

// 3. Click: rapid high frequency transient
function generateClick() {
  const duration = 0.15;
  const numSamples = Math.floor(sampleRate * duration);
  const samples = [];
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const amp = Math.exp(-25 * t);
    const s = 128 + 70 * Math.sin(2 * Math.PI * 1200 * t) * amp;
    samples.push(s);
  }
  
  writeWavFile('click.wav', samples);
}

generateChime();
generateTwoTone();
generateClick();
