import { canvasTexture, rng } from './util.js';
import { profile } from './content.js';

// Red and navy rug after the one in the living room.
export function rug() {
  return canvasTexture(512, 768, (g, w, h) => {
    g.fillStyle = '#5a1418';
    g.fillRect(0, 0, w, h);
    const bands = ['#1f2340', '#8b1e24', '#d9c9a8', '#1f2340'];
    bands.forEach((c, i) => {
      const m = 14 + i * 18;
      g.strokeStyle = c;
      g.lineWidth = 10;
      g.strokeRect(m, m, w - 2 * m, h - 2 * m);
    });
    // central medallion
    const cx = w / 2;
    const cy = h / 2;
    const diamond = (rx, ry, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(cx, cy - ry);
      g.lineTo(cx + rx, cy);
      g.lineTo(cx, cy + ry);
      g.lineTo(cx - rx, cy);
      g.closePath();
      g.fill();
    };
    diamond(180, 280, '#1f2340');
    diamond(150, 240, '#a3242b');
    diamond(100, 170, '#d9c9a8');
    diamond(70, 120, '#1f2340');
    diamond(30, 50, '#c8a24a');
    // little motifs
    g.fillStyle = '#d9c9a8';
    const r = rng(3);
    for (let i = 0; i < 60; i++) {
      const x = 90 + r() * (w - 180);
      const y = 90 + r() * (h - 180);
      if (Math.abs(x - cx) / 180 + Math.abs(y - cy) / 280 < 1.05) continue;
      g.fillRect(x, y, 6, 6);
    }
    // fringe
    g.fillStyle = '#e8ddc6';
    for (let x = 0; x < w; x += 6) {
      g.fillRect(x, 0, 2, 8);
      g.fillRect(x, h - 8, 2, 8);
    }
  });
}

// The view out the window: sky, trees, and the neighbor's white garage.
export function outdoors() {
  return canvasTexture(1024, 768, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
    sky.addColorStop(0, '#9cc4ea');
    sky.addColorStop(1, '#dcebf5');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `hsl(${95 + r() * 30}, ${35 + r() * 20}%, ${22 + r() * 18}%)`;
      g.beginPath();
      g.arc(r() * w, h * 0.15 + r() * h * 0.35, 40 + r() * 70, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#6f9a4a';
    g.fillRect(0, h * 0.62, w, h);
    // garage
    g.fillStyle = '#eef0f0';
    g.fillRect(w * 0.2, h * 0.38, w * 0.32, h * 0.26);
    g.beginPath();
    g.moveTo(w * 0.17, h * 0.4);
    g.lineTo(w * 0.36, h * 0.27);
    g.lineTo(w * 0.55, h * 0.4);
    g.fill();
    g.fillStyle = '#c9cfd2';
    g.fillRect(w * 0.27, h * 0.47, w * 0.18, h * 0.17);
    g.fillStyle = '#f4f4f2';
    g.fillRect(w * 0.68, h * 0.46, w * 0.14, h * 0.17);
  });
}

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

// Loose, painterly takes on the prints in the room. All public-domain originals.
export function starryNight() {
  const r = rng(21);
  return canvasTexture(512, 400, (g, w, h) => {
    g.fillStyle = '#1b2f6b';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 6;
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = ['#3d5fb0', '#6c8fd6', '#9bb6e8', '#24408a'][i % 4];
      g.beginPath();
      const x = r() * w;
      const y = r() * h * 0.7;
      g.arc(x, y, 20 + r() * 60, r() * 6, r() * 6 + 2.5);
      g.stroke();
    }
    for (let i = 0; i < 11; i++) {
      const x = 40 + r() * (w - 80);
      const y = 30 + r() * h * 0.5;
      const glow = g.createRadialGradient(x, y, 2, x, y, 30);
      glow.addColorStop(0, '#fff7b0');
      glow.addColorStop(0.4, '#f2d14b');
      glow.addColorStop(1, 'rgba(242,209,75,0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(x, y, 30, 0, Math.PI * 2);
      g.fill();
    }
    // moon
    g.fillStyle = '#ffd84a';
    g.beginPath();
    g.arc(w - 70, 60, 34, 0, Math.PI * 2);
    g.fill();
    // village and hills
    g.fillStyle = '#16244a';
    g.fillRect(0, h * 0.75, w, h);
    g.fillStyle = '#2d3f5c';
    for (let i = 0; i < 14; i++) g.fillRect(120 + i * 24, h * 0.72 + r() * 20, 18, 30);
    // cypress
    g.fillStyle = '#10180e';
    g.beginPath();
    g.moveTo(60, h);
    g.bezierCurveTo(40, h * 0.6, 90, h * 0.4, 80, h * 0.05);
    g.bezierCurveTo(120, h * 0.4, 130, h * 0.7, 120, h);
    g.fill();
  });
}

export function greatWave() {
  return canvasTexture(512, 360, (g, w, h) => {
    g.fillStyle = '#efe4cc';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d3b6e';
    g.beginPath();
    g.moveTo(0, h);
    g.bezierCurveTo(60, h * 0.5, 150, h * 0.1, 280, h * 0.15);
    g.bezierCurveTo(340, h * 0.18, 330, h * 0.35, 290, h * 0.38);
    g.bezierCurveTo(320, h * 0.55, 380, h * 0.75, w, h * 0.8);
    g.lineTo(w, h);
    g.fill();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.arc(180 + i * 13, h * 0.13 + Math.sin(i) * 6, 9, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#8ea9c9';
    g.beginPath();
    g.moveTo(330, h * 0.82);
    g.lineTo(370, h * 0.62);
    g.lineTo(410, h * 0.82);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(358, h * 0.68);
    g.lineTo(370, h * 0.62);
    g.lineTo(382, h * 0.68);
    g.fill();
  });
}

export function landscape() {
  return canvasTexture(360, 460, (g, w, h) => {
    g.fillStyle = '#9fc2d8';
    g.fillRect(0, 0, w, h * 0.35);
    const hills = ['#5f8f3a', '#79a845', '#4b7a30', '#a0b94c', '#d38a3a'];
    hills.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, h * (0.3 + i * 0.13));
      g.bezierCurveTo(w * 0.3, h * (0.22 + i * 0.13), w * 0.6, h * (0.4 + i * 0.12), w, h * (0.28 + i * 0.13));
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
    });
    g.fillStyle = '#f1efe6';
    g.fillRect(w * 0.55, h * 0.48, 40, 26);
    g.fillStyle = '#b5482e';
    g.beginPath();
    g.moveTo(w * 0.55 - 6, h * 0.48);
    g.lineTo(w * 0.55 + 20, h * 0.44);
    g.lineTo(w * 0.55 + 46, h * 0.48);
    g.fill();
  });
}

// Fan-art "Merge Cop" poster, after Prime's Merge Cop sketches: swept-back
// hair, red aviators, the mustache, a black uniform with the badge and radio.
// Drawn in a 600×840 space and scaled up so it holds up in the close-up.
export function mergeCop() {
  const SCALE = 1.5;
  return canvasTexture(600 * SCALE, 840 * SCALE, (g) => {
    g.scale(SCALE, SCALE);
    const w = 600;
    const h = 840;
    const cx = w / 2;
    const path = (pts) => {
      g.beginPath();
      g.moveTo(...pts[0]);
      for (const p of pts.slice(1)) p.length === 2 ? g.lineTo(...p) : g.bezierCurveTo(...p);
      g.closePath();
    };

    // Backdrop: night-blue to violet with rays behind the head.
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#120c2e');
    bg.addColorStop(1, '#3b1f6b');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(cx, 380);
    for (let i = 0; i < 28; i++) {
      g.rotate((Math.PI * 2) / 28);
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(167,139,250,0.10)';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-38, -700);
      g.lineTo(38, -700);
      g.fill();
    }
    g.restore();
    const halo = g.createRadialGradient(cx, 380, 40, cx, 380, 300);
    halo.addColorStop(0, 'rgba(255,120,120,0.22)');
    halo.addColorStop(1, 'rgba(255,120,120,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);

    const HAIR = '#6a4529';
    const HAIR_DARK = '#432a17';
    const HAIR_LIGHT = '#94683f';
    const SKIN = '#e2ae8a';
    const SKIN_SHADE = '#c08566';
    const SHIRT = '#15171f';
    const SHIRT_EDGE = '#2c3140';

    // Hair behind the head: full at the sides, down to the collar.
    g.fillStyle = HAIR_DARK;
    path([[cx - 120, 330], [cx - 138, 230, cx - 80, 160, cx, 158], [cx + 80, 160, cx + 138, 230, cx + 120, 330], [cx + 124, 380, cx + 120, 420, cx + 104, 450], [cx - 104, 450], [cx - 120, 420, cx - 124, 380, cx - 120, 330]]);
    g.fill();

    // Neck.
    g.fillStyle = SKIN_SHADE;
    g.fillRect(cx - 52, 470, 104, 150);

    // Shirt: shoulders, open collar over a black tee.
    g.fillStyle = SHIRT;
    path([[0, h], [0, 660], [30, 610, 120, 585, cx - 70, 568], [cx - 40, 590], [cx + 40, 590], [cx + 70, 568], [w - 120, 585, w - 30, 610, w, 660], [w, h]]);
    g.fill();
    g.fillStyle = '#0a0b0f'; // the tee in the collar opening
    path([[cx - 52, 585], [cx - 20, 640, cx + 20, 640, cx + 52, 585], [cx + 30, 700], [cx - 30, 700]]);
    g.fill();
    g.fillStyle = SKIN_SHADE;
    path([[cx - 50, 560], [cx - 52, 588], [cx - 20, 625, cx + 20, 625, cx + 52, 588], [cx + 50, 560]]);
    g.fill();
    // Collar points.
    g.fillStyle = '#1d2030';
    g.strokeStyle = SHIRT_EDGE;
    g.lineWidth = 2;
    for (const s of [-1, 1]) {
      path([[cx + s * 58, 560], [cx + s * 110, 585], [cx + s * 78, 668], [cx + s * 36, 640]]);
      g.fill();
      g.stroke();
    }
    // Placket and buttons.
    g.strokeStyle = SHIRT_EDGE;
    g.beginPath();
    g.moveTo(cx + 6, 690);
    g.lineTo(cx + 6, h);
    g.stroke();
    g.fillStyle = '#3a3f50';
    for (const y of [730, 790]) {
      g.beginPath();
      g.arc(cx + 16, y, 4, 0, Math.PI * 2);
      g.fill();
    }
    // Epaulettes and pocket flaps.
    g.fillStyle = '#1d2030';
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx + s * 205, 610);
      g.rotate(s * 0.28);
      g.fillRect(-55, -9, 110, 18);
      g.restore();
      g.fillRect(cx + s * 140 - 55, 720, 110, 30);
      g.strokeRect(cx + s * 140 - 55, 720, 110, 30);
    }
    // Badge on his left chest (our right): a silver shield.
    const bx = cx + 140;
    const by = 680;
    const silver = g.createLinearGradient(bx - 30, by - 40, bx + 30, by + 40);
    silver.addColorStop(0, '#f4f6f8');
    silver.addColorStop(0.5, '#9aa3ad');
    silver.addColorStop(1, '#dfe4e8');
    g.fillStyle = silver;
    path([[bx, by - 42], [bx + 20, by - 30, bx + 32, by - 34, bx + 34, by - 26], [bx + 36, by + 10, bx + 20, by + 30, bx, by + 42], [bx - 20, by + 30, bx - 36, by + 10, bx - 34, by - 26], [bx - 32, by - 34, bx - 20, by - 30, bx, by - 42]]);
    g.fill();
    g.fillStyle = '#5a6470';
    g.beginPath();
    g.arc(bx, by + 2, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#eef1f4';
    g.font = 'bold 13px ui-monospace, monospace';
    g.textAlign = 'center';
    g.fillText(':wq', bx, by + 7);
    // Gold name tag on the other side.
    g.fillStyle = '#d4a63a';
    g.fillRect(cx - 190, 690, 100, 20);
    g.fillStyle = '#2a1c05';
    g.font = 'bold 14px ui-monospace, monospace';
    g.fillText('PRIME', cx - 140, 705);
    // Shoulder radio mic with its coiled cord.
    g.fillStyle = '#0b0c10';
    g.strokeStyle = '#2b2f3b';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(cx - 205, 585, 34, 58, 8);
    g.fill();
    g.stroke();
    g.fillStyle = '#2b2f3b';
    for (let i = 0; i < 4; i++) g.fillRect(cx - 198, 598 + i * 8, 20, 3);
    g.strokeStyle = '#0b0c10';
    g.lineWidth = 4;
    g.beginPath();
    for (let y = 643; y < h; y += 7) g.arc(cx - 188 + Math.sin(y / 30) * 4, y, 6, Math.PI, Math.PI * 3);
    g.stroke();

    // Ears.
    g.fillStyle = SKIN_SHADE;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + s * 106, 395, 15, 30, s * 0.15, 0, Math.PI * 2);
      g.fill();
    }

    // Face: long, with a strong jaw.
    const face = () =>
      path([[cx - 100, 290], [cx - 104, 360, cx - 102, 430, cx - 92, 470], [cx - 78, 505, cx - 40, 530, cx, 532], [cx + 40, 530, cx + 78, 505, cx + 92, 470], [cx + 102, 430, cx + 104, 360, cx + 100, 290], [cx + 70, 250, cx - 70, 250, cx - 100, 290]]);
    const skin = g.createLinearGradient(cx - 100, 0, cx + 100, 0);
    skin.addColorStop(0, SKIN_SHADE);
    skin.addColorStop(0.35, SKIN);
    skin.addColorStop(0.7, SKIN);
    skin.addColorStop(1, SKIN_SHADE);
    g.fillStyle = skin;
    face();
    g.fill();
    // Stubble across the jaw and chin.
    g.save();
    face();
    g.clip();
    const stubble = g.createLinearGradient(0, 410, 0, 532);
    stubble.addColorStop(0, 'rgba(70,45,30,0)');
    stubble.addColorStop(0.4, 'rgba(70,45,30,0.28)');
    stubble.addColorStop(1, 'rgba(70,45,30,0.4)');
    g.fillStyle = stubble;
    g.fillRect(cx - 110, 410, 220, 130);
    const r = rng(77);
    g.fillStyle = 'rgba(60,38,24,0.35)';
    for (let i = 0; i < 900; i++) {
      const x = cx - 100 + r() * 200;
      const y = 430 + r() * 105;
      g.fillRect(x, y, 1.4, 1.4);
    }
    g.restore();

    // Nose: a shadow down one side and the nostrils.
    g.strokeStyle = 'rgba(140,85,60,0.7)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 8, 395);
    g.bezierCurveTo(cx - 12, 415, cx - 18, 425, cx - 16, 432);
    g.stroke();
    g.fillStyle = 'rgba(110,60,40,0.6)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + s * 11, 434, 6, 3, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Mouth, mostly under the mustache.
    g.fillStyle = '#5a2a22';
    g.beginPath();
    g.ellipse(cx, 482, 24, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(180,100,90,0.6)';
    g.beginPath();
    g.ellipse(cx, 492, 20, 5, 0, 0, Math.PI);
    g.fill();

    // THE mustache: thick, wide, the ends drooping past the corners of the mouth.
    g.fillStyle = HAIR_DARK;
    path([[cx, 440], [cx + 30, 434, cx + 58, 440, cx + 68, 458], [cx + 76, 475, cx + 74, 495, cx + 70, 506], [cx + 60, 500, cx + 52, 484, cx + 38, 476], [cx + 22, 470, cx + 8, 472, cx, 470], [cx - 8, 472, cx - 22, 470, cx - 38, 476], [cx - 52, 484, cx - 60, 500, cx - 70, 506], [cx - 74, 495, cx - 76, 475, cx - 68, 458], [cx - 58, 440, cx - 30, 434, cx, 440]]);
    g.fill();
    g.strokeStyle = 'rgba(140,100,65,0.55)';
    g.lineWidth = 1.5;
    for (let i = -9; i <= 9; i++) {
      if (i === 0) continue;
      const x = cx + i * 7;
      g.beginPath();
      g.moveTo(x, 444 + Math.abs(i) * 0.6);
      g.lineTo(x + Math.sign(i) * 6, 466 + Math.abs(i) * 2.2);
      g.stroke();
    }

    // Red aviators: thin wire frames, a double bridge, teardrop lenses.
    const gy = 372;
    const lens = (s) =>
      path([[cx + s * 10, gy - 22], [cx + s * 40, gy - 28, cx + s * 76, gy - 30, cx + s * 92, gy - 24], [cx + s * 100, gy - 4, cx + s * 92, gy + 34, cx + s * 58, gy + 36], [cx + s * 26, gy + 36, cx + s * 8, gy + 8, cx + s * 10, gy - 22]]);
    for (const s of [-1, 1]) {
      const tint = g.createLinearGradient(0, gy - 30, 0, gy + 36);
      tint.addColorStop(0, '#9e1830');
      tint.addColorStop(0.55, '#d63446');
      tint.addColorStop(1, '#f58a7c');
      g.fillStyle = tint;
      lens(s);
      g.fill();
      g.strokeStyle = '#d9dde2';
      g.lineWidth = 3;
      g.stroke();
      // Glare.
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(cx + s * 30, gy - 14);
      g.lineTo(cx + s * 52, gy - 18);
      g.stroke();
      // Temple arms back to the ears.
      g.strokeStyle = '#c9ced4';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx + s * 92, gy - 22);
      g.lineTo(cx + s * 108, gy - 16);
      g.stroke();
    }
    g.strokeStyle = '#d9dde2';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 14, gy - 26);
    g.lineTo(cx + 14, gy - 26);
    g.moveTo(cx - 10, gy - 12);
    g.quadraticCurveTo(cx, gy - 18, cx + 10, gy - 12);
    g.stroke();

    // Hair on top: big, swept back, sideburns down past the glasses.
    g.fillStyle = HAIR;
    const hairTop = () =>
      path([[cx - 104, 400], [cx - 112, 330, cx - 128, 250, cx - 90, 200], [cx - 50, 152, cx + 40, 148, cx + 92, 180], [cx + 132, 210, cx + 126, 300, cx + 104, 400], [cx + 96, 400], [cx + 94, 340, cx + 90, 300, cx + 70, 284], [cx + 30, 262, cx - 30, 262, cx - 72, 284], [cx - 92, 300, cx - 94, 340, cx - 96, 400]]);
    hairTop();
    g.fill();
    g.save();
    hairTop();
    g.clip();
    // Volume: soft clumps, lighter toward the top where the light hits.
    const rh = rng(91);
    for (let i = 0; i < 26; i++) {
      const t = rh();
      const x = cx - 95 + t * 190;
      const y = 175 + rh() * 80 + Math.abs(t - 0.5) * 60;
      g.fillStyle = rh() < 0.5 ? 'rgba(148,104,63,0.35)' : 'rgba(67,42,23,0.35)';
      g.beginPath();
      g.ellipse(x, y, 26 + rh() * 18, 12 + rh() * 8, (t - 0.5) * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    // Strands sweeping up from the hairline and back over the sides.
    g.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const x0 = cx - 78 + t * 156;
      const out = (t - 0.5) * 2; // -1 left .. 1 right
      g.strokeStyle = i % 2 ? 'rgba(160,115,70,0.55)' : 'rgba(60,38,20,0.45)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x0, 278 - Math.sin(t * Math.PI) * 14);
      g.bezierCurveTo(x0 - out * 4, 235, x0 + out * 40, 196, x0 + out * 95, 215 + Math.abs(out) * 40);
      g.stroke();
    }
    g.restore();
    // A highlight across the crown.
    g.strokeStyle = 'rgba(200,150,100,0.35)';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(cx - 70, 205);
    g.quadraticCurveTo(cx, 170, cx + 70, 200);
    g.stroke();
    g.lineCap = 'butt';

    // Title and tagline.
    g.textAlign = 'center';
    g.font = '900 108px Impact, "Arial Black", sans-serif';
    g.lineWidth = 8;
    g.strokeStyle = '#120c2e';
    g.strokeText('MERGE COP', cx, 118, w - 60);
    g.fillStyle = '#ffffff';
    g.fillText('MERGE COP', cx, 118, w - 60);
    g.fillStyle = '#f5c542';
    g.font = 'bold 34px ui-monospace, Menlo, monospace';
    g.lineWidth = 6;
    g.strokeText('SKILL ISSUE DETECTED', cx, h - 38);
    g.fillText('SKILL ISSUE DETECTED', cx, h - 38);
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

export function recordSleeves() {
  const r = rng(31);
  return canvasTexture(512, 128, (g, w, h) => {
    let x = 0;
    while (x < w) {
      const t = 6 + r() * 10;
      g.fillStyle = `hsl(${r() * 360}, ${30 + r() * 40}%, ${25 + r() * 40}%)`;
      g.fillRect(x, 0, t, h);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(x + t - 1, 0, 1, h);
      x += t;
    }
  });
}

// Ski topsheet, tail at the bottom, tip at the top. Bold enough to read as
// skis from across the room.
export function skiTopsheet() {
  return canvasTexture(128, 1024, (g, w, h) => {
    const bg = g.createLinearGradient(0, h, 0, 0);
    bg.addColorStop(0, '#0e3b4a');
    bg.addColorStop(0.55, '#13667a');
    bg.addColorStop(1, '#f2a33a');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // Chevrons climbing toward the tip.
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 7;
    for (let y = 120; y < 420; y += 46) {
      g.beginPath();
      g.moveTo(10, y + 26);
      g.lineTo(w / 2, y);
      g.lineTo(w - 10, y + 26);
      g.stroke();
    }
    // Mountain line under the binding.
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.moveTo(0, 700);
    g.lineTo(30, 640);
    g.lineTo(52, 668);
    g.lineTo(84, 600);
    g.lineTo(w, 690);
    g.lineTo(w, 712);
    g.lineTo(0, 722);
    g.fill();
    // Brand name along the ski, near the tail.
    g.save();
    g.translate(w / 2 + 14, h - 40);
    g.rotate(-Math.PI / 2);
    g.fillStyle = '#ffffff';
    g.font = '900 44px Impact, "Arial Black", sans-serif';
    g.fillText('CHUGACH', 0, 0);
    g.restore();
    // Edges.
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, 0, 4, h);
    g.fillRect(w - 4, 0, 4, h);
  });
}
