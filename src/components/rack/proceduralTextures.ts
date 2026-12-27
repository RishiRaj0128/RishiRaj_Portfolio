import * as THREE from 'three';

// Lightweight offline procedural textures (zero external asset downloads).
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E8EEF8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle horizontal brushed satin grain
  for (let y = 0; y < canvas.height; y++) {
    const shade = 224 + Math.round(((Math.sin(y * 1.7) + Math.cos(y * 4.3)) * 0.5) * 14);
    ctx.fillStyle = `rgb(${shade - 4}, ${shade}, ${Math.min(255, shade + 6)})`;
    ctx.fillRect(0, y, canvas.width, 1);
  }
  for (let i = 0; i < 48; i++) {
    const y = (i * 29) % canvas.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(20,33,61,0.04)';
    ctx.fillRect(0, y, canvas.width, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createFloorTileTexture(isNight: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isNight ? '#0E172C' : '#EBF0F8';
  ctx.fillRect(0, 0, size, size);

  // Raised data-center tile border seams
  ctx.strokeStyle = isNight ? 'rgba(110, 148, 255, 0.22)' : 'rgba(20, 33, 61, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

  // Subtle inner technical crosshair dot grid
  ctx.fillStyle = isNight ? 'rgba(148, 178, 255, 0.16)' : 'rgba(20, 33, 61, 0.08)';
  for (let x = 32; x < size; x += 64) {
    for (let y = 32; y < size; y += 64) {
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 16);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createNightGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(79, 123, 255, 0.42)');
  grad.addColorStop(0.5, 'rgba(36, 71, 216, 0.16)');
  grad.addColorStop(1, 'rgba(12, 20, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
