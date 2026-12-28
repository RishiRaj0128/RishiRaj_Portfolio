import * as THREE from 'three';
import { type BladeId } from '../../data/rackData';

// Lightweight offline procedural textures (zero external asset downloads).
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E8EEF8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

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

/** Neutral brushed aluminum satin grain multiplied by material color so dark gunmetal reads cleanly. */
export function createDarkBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C8D0DC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y++) {
    const wave = Math.sin(y * 1.3) * 0.5 + Math.cos(y * 3.9) * 0.5;
    const base = 196 + Math.round(wave * 18);
    ctx.fillStyle = `rgb(${base - 4}, ${base}, ${Math.min(255, base + 8)})`;
    ctx.fillRect(0, y, canvas.width, 1);
  }
  for (let i = 0; i < 84; i++) {
    const y = (i * 19 + 5) % canvas.height;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(10,16,28,0.14)';
    ctx.fillRect(0, y, canvas.width, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Petrol Dawn back wall: soft horizontal gradient from #A9C9C9 (left) to #6F9A9E (right). */
export function createPetrolDawnWallTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const horiz = ctx.createLinearGradient(0, 0, w, 0);
  horiz.addColorStop(0.0, '#A9C9C9');
  horiz.addColorStop(0.42, '#92B7B9');
  horiz.addColorStop(0.75, '#6F9A9E');
  horiz.addColorStop(1.0, '#628C90');
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical atmospheric depth toward the baseboard
  const vert = ctx.createLinearGradient(0, 0, 0, h);
  vert.addColorStop(0.0, 'rgba(244, 217, 184, 0.08)');
  vert.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  vert.addColorStop(1.0, 'rgba(38, 66, 72, 0.24)');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, w, h);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createFloorTileTexture(isNight: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Petrol Dawn Day floor: #4E7378 with faint #9FC3C4 grid lines
  ctx.fillStyle = isNight ? '#0E172C' : '#4E7378';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isNight ? 'rgba(110, 148, 255, 0.22)' : 'rgba(159, 195, 196, 0.34)';
  ctx.lineWidth = isNight ? 3 : 2.5;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

  ctx.fillStyle = isNight ? 'rgba(148, 178, 255, 0.16)' : 'rgba(159, 195, 196, 0.24)';
  for (let x = 64; x < size; x += 64) {
    for (let y = 64; y < size; y += 64) {
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 18);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Gentle radial backlight glow (#F4D9B8 for Petrol Dawn Day, blue for Night). */
export function createBackGlowTexture(isNight: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  if (isNight) {
    grad.addColorStop(0, 'rgba(79, 123, 255, 0.44)');
    grad.addColorStop(0.5, 'rgba(36, 71, 216, 0.16)');
    grad.addColorStop(1, 'rgba(12, 20, 38, 0)');
  } else {
    grad.addColorStop(0, 'rgba(244, 217, 184, 0.92)');
    grad.addColorStop(0.36, 'rgba(244, 217, 184, 0.52)');
    grad.addColorStop(0.68, 'rgba(244, 217, 184, 0.16)');
    grad.addColorStop(1, 'rgba(111, 154, 158, 0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft feathered mirrored silhouette texture for the lightweight floor rack reflection (no hard edges). */
export function createFloorReflectionTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(w / 2, 18, 12, w / 2, 72, w * 0.52);
  if (isNight) {
    grad.addColorStop(0.0, 'rgba(79, 123, 255, 0.28)');
    grad.addColorStop(0.45, 'rgba(36, 71, 216, 0.12)');
    grad.addColorStop(1.0, 'rgba(12, 20, 38, 0)');
  } else {
    grad.addColorStop(0.0, 'rgba(20, 33, 61, 0.28)');
    grad.addColorStop(0.5, 'rgba(32, 52, 62, 0.12)');
    grad.addColorStop(1.0, 'rgba(78, 115, 120, 0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** High-DPI dark brushed faceplate texture with large blade code, title, and simple icon. */
export function createBladeLabelTexture(
  id: BladeId,
  code: string,
  title: string,
  highlighted: boolean
): THREE.CanvasTexture {
  const w = 1024;
  const h = 224;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark brushed anodized metal faceplate
  ctx.fillStyle = highlighted ? '#1E2C46' : '#141E30';
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 2) {
    const shade = (highlighted ? 30 : 21) + Math.round(Math.sin(y * 0.9) * 3);
    ctx.fillStyle = `rgb(${shade}, ${shade + 10}, ${shade + 25})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Subtle horizontal bevel lines
  ctx.fillStyle = 'rgba(201, 214, 242, 0.16)';
  ctx.fillRect(0, 2, w, 2);
  ctx.fillStyle = 'rgba(6, 10, 18, 0.55)';
  ctx.fillRect(0, h - 4, w, 4);

  // Subtle left accent strip (blue healthy state)
  ctx.fillStyle = highlighted ? '#5C85FF' : '#2447D8';
  ctx.fillRect(14, 26, 10, h - 52);

  // Draw clean per-blade minimal icon inside subtle framed pill (left side)
  ctx.strokeStyle = highlighted ? '#9EB7FF' : '#6F96FF';
  ctx.fillStyle = highlighted ? '#9EB7FF' : '#6F96FF';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Shift content cleanly right of the left grab handle so zero overlap occurs
  const shiftX = 82;

  // Soft icon enclosure
  ctx.save();
  ctx.fillStyle = 'rgba(36, 71, 216, 0.24)';
  ctx.strokeStyle = highlighted ? 'rgba(122, 162, 255, 0.78)' : 'rgba(92, 133, 255, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(48 + shiftX, 48, 112, 128, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (id === 'cinebook') {
    ctx.beginPath();
    ctx.moveTo(72 + shiftX, 82);
    ctx.quadraticCurveTo(104 + shiftX, 68, 136 + shiftX, 82);
    ctx.stroke();
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(76 + shiftX + c * 21, 104 + r * 24, 14, 15);
      }
    }
  } else if (id === 'url-shortener') {
    ctx.strokeRect(66 + shiftX, 94, 34, 24);
    ctx.strokeRect(108 + shiftX, 108, 34, 24);
    ctx.beginPath();
    ctx.moveTo(92 + shiftX, 106);
    ctx.lineTo(116 + shiftX, 120);
    ctx.stroke();
  } else if (id === 'message-broker') {
    ctx.beginPath();
    ctx.moveTo(104 + shiftX, 84);
    ctx.lineTo(76 + shiftX, 136);
    ctx.moveTo(104 + shiftX, 84);
    ctx.lineTo(132 + shiftX, 136);
    ctx.moveTo(76 + shiftX, 136);
    ctx.lineTo(132 + shiftX, 136);
    ctx.stroke();
    [
      [104 + shiftX, 84, 12],
      [76 + shiftX, 136, 10],
      [132 + shiftX, 136, 10],
    ].forEach(([nx, ny, nr]) => {
      ctx.beginPath();
      ctx.arc(nx, ny, nr, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.beginPath();
    ctx.moveTo(104 + shiftX, 68);
    ctx.lineTo(138 + shiftX, 82);
    ctx.lineTo(134 + shiftX, 122);
    ctx.quadraticCurveTo(128 + shiftX, 146, 104 + shiftX, 156);
    ctx.quadraticCurveTo(80 + shiftX, 146, 74 + shiftX, 122);
    ctx.lineTo(70 + shiftX, 82);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(88 + shiftX, 114);
    ctx.lineTo(100 + shiftX, 126);
    ctx.lineTo(122 + shiftX, 98);
    ctx.stroke();
  }

  // Blade code (01–04)
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 32px "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = highlighted ? '#9EB7FF' : '#7AA2FF';
  ctx.fillText(`BAY ${code}`, 186 + shiftX, 74);

  // Large ultra-readable blade name
  ctx.font = '700 62px "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#F5F8FD';
  ctx.fillText(title, 184 + shiftX, 140);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}