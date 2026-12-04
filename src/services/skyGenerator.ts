// src/services/skyGenerator.ts

export interface SkyPalette {
  horizonColor: string; 
  zenithColor: string;  
  cloudColor: string;  
  cloudOpacity: number; 
}

function createNoise2D(seed: number) {
  const permutation = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = seed;
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) permutation[i] = p[i & 255];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const grad = (hash: number, x: number, y: number) => {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -2 * v : 2 * v);
  };

  return (x: number, y: number) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = fade(x);
    const v = fade(y);
    const A = permutation[X] + Y;
    const B = permutation[X + 1] + Y;
    return lerp(
      lerp(grad(permutation[A], x, y), grad(permutation[B], x - 1, y), u),
      lerp(grad(permutation[A + 1], x, y - 1), grad(permutation[B + 1], x - 1, y - 1), u),
      v
    );
  };
}

export function generateSkyTexture(palette: SkyPalette, seed = 12345): Promise<string> {
  return new Promise((resolve) => {
    const faceSize = 128;
    const cols = 3;
    const rows = 2;
    const canvas = document.createElement('canvas');
    canvas.width = faceSize * cols;
    canvas.height = faceSize * rows;
    const ctx = canvas.getContext('2d')!;

    const gradient = ctx.createLinearGradient(0, faceSize, 0, 0);
    gradient.addColorStop(0, palette.horizonColor);
    gradient.addColorStop(1, palette.zenithColor);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * faceSize;
        const y = row * faceSize;

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, faceSize, faceSize);

        if (palette.cloudOpacity > 0) {
          const noise = createNoise2D(seed + row * 10 + col);
          const imageData = ctx.getImageData(x, y, faceSize, faceSize);
          const data = imageData.data;
          const cloudRGB = hexToRgb(palette.cloudColor);

          for (let py = 0; py < faceSize; py++) {
            for (let px = 0; px < faceSize; px++) {
              let noiseVal = 0;
              let amp = 1;
              let freq = 0.02;
              for (let o = 0; o < 4; o++) {
                noiseVal += noise(px * freq, py * freq) * amp;
                amp *= 0.5;
                freq *= 2;
              }
              noiseVal = (noiseVal + 1) / 2;

              const cloudMask = Math.max(0, (noiseVal - 0.5) * 2);

              if (cloudMask > 0) {
                const idx = (py * faceSize + px) * 4;
                const alpha = cloudMask * palette.cloudOpacity * 255;
                data[idx] = data[idx] * (1 - alpha / 255) + cloudRGB.r * (alpha / 255);
                data[idx + 1] = data[idx + 1] * (1 - alpha / 255) + cloudRGB.g * (alpha / 255);
                data[idx + 2] = data[idx + 2] * (1 - alpha / 255) + cloudRGB.b * (alpha / 255);
              }
            }
          }
          ctx.putImageData(imageData, x, y);
        }
      }
    }

    resolve(canvas.toDataURL('image/png'));
  });
}

function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}