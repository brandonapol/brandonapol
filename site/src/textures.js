import { canvasTexture, rng } from './util.js';
import { profile } from './content.js';

function terminalLines(g, lines, { x = 40, y = 100, size = 28, gap = 52 } = {}) {
  g.font = `${size}px ui-monospace, Menlo, monospace`;
  lines.forEach(([color, text], i) => {
    g.fillStyle = color;
    g.fillText(text, x, y + i * gap);
  });
}

export function mainScreen() {
  return canvasTexture(1024, 576, (g, w, h) => {
    g.fillStyle = '#12101c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2540';
    g.fillRect(0, 0, w, 40);
    ['#ff6b6b', '#ffd166', '#5bd18b'].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(24 + i * 26, 20, 8, 0, Math.PI * 2);
      g.fill();
    });
    terminalLines(g, [
      ['#a78bfa', '$ whoami'],
      ['#e9e4f5', profile.name],
      ['#9d93b8', profile.role],
      ['#e9e4f5', ''],
      ['#a78bfa', '$ ls ~/links'],
      ['#e9e4f5', 'resume  autobutler  quark  birchwood'],
      ['#e9e4f5', ''],
      ['#a78bfa', '$ click to log in_'],
    ]);
  });
}

// Portrait monitor full of code, like the left screen in the photos.
export function codeScreen() {
  const r = rng(5);
  return canvasTexture(432, 768, (g, w, h) => {
    g.fillStyle = '#0f1620';
    g.fillRect(0, 0, w, h);
    const palette = ['#7aa2f7', '#9ece6a', '#bb9af7', '#e0af68', '#7dcfff', '#c0caf5'];
    for (let y = 30; y < h - 10; y += 18) {
      let x = 14 + Math.floor(r() * 4) * 16;
      const tokens = 1 + Math.floor(r() * 5);
      for (let t = 0; t < tokens && x < w - 20; t++) {
        const len = 20 + r() * 90;
        g.fillStyle = palette[Math.floor(r() * palette.length)];
        g.fillRect(x, y, len, 7);
        x += len + 10;
      }
    }
  });
}

export function laptopScreen(kind) {
  const r = rng(kind === 'map' ? 13 : 17);
  return canvasTexture(512, 320, (g, w, h) => {
    if (kind === 'map') {
      g.fillStyle = '#cfe0c3';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7fa36b';
      for (let i = 0; i < 40; i++) {
        g.beginPath();
        g.moveTo(r() * w, r() * h);
        g.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h);
        g.stroke();
      }
      g.fillStyle = '#ffffff';
      g.fillRect(16, 16, 150, 110);
    } else {
      g.fillStyle = '#1b2440';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#8fb4ff';
      for (let y = 14; y < h; y += 14) g.fillRect(12, y, 60 + r() * 380, 5);
    }
  });
}

export function plate() {
  return canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#e9c341';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d2c5e';
    g.lineWidth = 6;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#1d2c5e';
    g.font = 'bold 18px sans-serif';
    g.textAlign = 'center';
    g.fillText('NEW YORK', w / 2, 30);
    g.font = 'bold 64px ui-monospace, monospace';
    g.fillText('5261-NY', w / 2, 100);
  });
}

export function photoPlaceholder(i) {
  const hues = [265, 200, 30, 140, 340, 50];
  return canvasTexture(256, 320, (g, w, h) => {
    const hue = hues[i % hues.length];
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, `hsl(${hue}, 35%, 55%)`);
    grad.addColorStop(1, `hsl(${hue + 30}, 40%, 30%)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath();
    g.moveTo(0, h * 0.75);
    g.lineTo(w * 0.35, h * 0.45);
    g.lineTo(w * 0.6, h * 0.65);
    g.lineTo(w * 0.8, h * 0.4);
    g.lineTo(w, h * 0.7);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.beginPath();
    g.arc(w * 0.72, h * 0.22, 18, 0, Math.PI * 2);
    g.fill();
  });
}
