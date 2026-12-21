// 다마고치 2D 픽셀 렌더링 엔진 v2
// 아기·어린이·어른 3단계 즉석 픽셀 생성 + 확장 파츠 + 희귀/전설/무지개 오라 + LCD 화면 연출

(function () {
const OUTLINE = "#283024";

function createSpriteGrid(size = 32) {
  const grid = Array.from({ length: size }, () => Array(size).fill(null));

  const set = (x, y, color) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < size && iy >= 0 && iy < size) {
      grid[iy][ix] = color;
    }
  };

  const setSym = (cx, dx, y, color) => {
    set(cx - dx, y, color);
    set(cx + dx, y, color);
  };

  const fillEllipse = (cx, cy, rx, ry, color, highlightColor = null, shadowColor = null) => {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d <= 1.0) {
          let c = color;
          if (highlightColor && nx < -0.15 && ny < -0.25 && d > 0.25) c = highlightColor;
          else if (shadowColor && ny > 0.45) c = shadowColor;
          set(x, y, c);
        }
      }
    }
  };

  const fillRect = (x0, y0, w, h, color) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        set(x, y, color);
      }
    }
  };

  return { size, grid, set, setSym, fillEllipse, fillRect };
}

function drawGridWithOutline(ctx, gridObj, ox, oy, scale = 1, flipX = false, outlineColor = OUTLINE) {
  const { size, grid } = gridObj;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  // 1) 1픽셀 레트로 외곽선
  ctx.fillStyle = outlineColor;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x]) continue;
      let touches = false;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < size && ny >= 0 && ny < size && grid[ny][nx]) {
          touches = true;
          break;
        }
      }
      if (touches) {
        const drawX = flipX ? size - 1 - x : x;
        ctx.fillRect(Math.round(ox + drawX * scale), Math.round(oy + y * scale), scale, scale);
      }
    }
  }

  // 2) 본체 픽셀
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = grid[y][x];
      if (!color) continue;
      const drawX = flipX ? size - 1 - x : x;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(ox + drawX * scale), Math.round(oy + y * scale), scale, scale);
    }
  }
}

// 비밀 알 그리기 (위쪽은 좁고 아래쪽은 통통한 진짜 도트 알!)
function drawMysteryEgg(ctx, ox, oy, scale = 2, crackLevel = 0, wobbleFrame = 0) {
  const g = createSpriteGrid(24);
  const cx = 12;

  for (let y = 4; y <= 20; y++) {
    const t = (y - 4) / 16; // 0(위) ~ 1(아래)
    const halfW = Math.sin(Math.pow(1 - t, 0.78) * Math.PI) * 6.5;
    for (let x = Math.round(cx - halfW); x <= Math.round(cx + halfW); x++) {
      let c = "#fff8e8";
      if (x < cx - 2 && y < 12) c = "#ffffff";
      else if (y > 16 || x > cx + 3) c = "#dfd3b8";
      g.set(x, y, c);
    }
  }

  // 물음표(?) 픽셀 표시
  const qColor = "#6f5bd3";
  const qPixels = [
    [11, 9], [12, 9], [13, 9],
    [10, 10], [14, 10],
    [13, 11], [12, 12], [12, 13],
    [12, 15],
  ];
  for (const [qx, qy] of qPixels) {
    g.set(qx, qy, qColor);
  }

  if (crackLevel >= 1) {
    const crack1 = [[9, 13], [10, 14], [11, 13], [12, 14]];
    for (const [x, y] of crack1) g.set(x, y, OUTLINE);
  }
  if (crackLevel >= 2) {
    const crack2 = [[13, 13], [14, 14], [15, 13], [16, 14], [11, 15], [10, 16]];
    for (const [x, y] of crack2) g.set(x, y, OUTLINE);
  }

  const dx = wobbleFrame === 1 ? -scale : wobbleFrame === 2 ? scale : 0;
  drawGridWithOutline(ctx, g, ox + dx, oy, scale, false);
}

// 유전자(DNA) + 단계(baby / child / adult)로 32x32 도트 펫을 즉석 생성!
function buildCreatureGrid(dna, stage = "baby", options = {}) {
  const {
    frame = 0,
    mood = "normal",
    accessory = "none",
  } = options;

  const g = createSpriteGrid(32);
  const c = dna.colors;
  const cx = 16;
  const isBaby = stage === "baby";
  const isChild = stage === "child";
  const isAdult = stage === "adult";

  const bounce = frame % 2 === 1 ? -1 : 0;
  const cy = (isBaby ? 22 : isChild ? 20 : 18) + bounce;
  const rx = isBaby ? 5.4 : isChild ? 6.8 : 8.1;
  const ry = isBaby ? 4.8 : isChild ? 6.3 : 7.6;

  // 1) 등 장식 (날개·망토·수정가시·불사조날개 등)
  if (!isBaby && dna.backTrait && dna.backTrait !== "none") {
    const flap = frame % 2;
    const bx = Math.round(rx) + 1;
    if (dna.backTrait === "angel") {
      for (let i = 0; i < (isAdult ? 5 : 3); i++) {
        g.setSym(cx, bx + i, cy - 2 - Math.floor(i / 2) + flap, "#ffffff");
        g.setSym(cx, bx + i, cy - 1 - Math.floor(i / 2) + flap, c.light);
        if (isAdult) g.setSym(cx, bx + i, cy + flap, "#ffffff");
      }
    } else if (dna.backTrait === "bat") {
      for (let i = 0; i < (isAdult ? 5 : 3); i++) {
        g.setSym(cx, bx + i, cy - 3 + (i % 2) + flap, c.dark);
        g.setSym(cx, bx + i, cy - 2 + flap, c.dark);
        if (isAdult && i < 4) g.setSym(cx, bx + i, cy - 1 + flap, c.accent);
      }
    } else if (dna.backTrait === "butterfly") {
      const span = isAdult ? 5 : 3;
      for (let i = 0; i < span; i++) {
        g.setSym(cx, bx + i, cy - 3 - Math.floor(i / 2) + flap, c.accent);
        g.setSym(cx, bx + i, cy - 2 + flap, c.cheek);
        g.setSym(cx, bx + i, cy - 1 + flap, i % 2 === 0 ? "#ffffff" : c.accent);
        if (isAdult && i < 4) {
          g.setSym(cx, bx + i, cy + 1 + flap, c.light);
          g.setSym(cx, bx + i, cy + 2 + flap, c.accent);
        }
      }
    } else if (dna.backTrait === "fairy") {
      const span = isAdult ? 5 : 3;
      for (let i = 0; i < span; i++) {
        g.setSym(cx, bx + i, cy - 3 - Math.floor(i / 2) + flap, "#d8f8ff");
        g.setSym(cx, bx + i, cy - 2 + flap, "#a5f3fc");
        if (isAdult && i < 3) {
          g.setSym(cx, bx + i, cy + 1 + flap, "#f5d0fe");
        }
      }
      g.setSym(cx, bx + span - 1, cy - 3 + flap, "#ffffff");
    } else if (dna.backTrait === "phoenix_wings") {
      const span = isAdult ? 6 : 4;
      for (let i = 0; i < span; i++) {
        const wy = cy - 4 - Math.floor(i / 2) + flap;
        g.setSym(cx, bx + i, wy, "#ff4d4d");
        g.setSym(cx, bx + i, wy + 1, "#ff922b");
        g.setSym(cx, bx + i, wy + 2, "#ffe066");
        if (isAdult && i < 5) {
          g.setSym(cx, bx + i, wy + 3, "#ff922b");
        }
      }
    } else if (dna.backTrait === "cape") {
      const len = isAdult ? 6 : 4;
      for (let dy = 0; dy < len; dy++) {
        const spread = Math.round(rx) + Math.floor(dy / 2);
        g.setSym(cx, spread, cy + dy, dy === len - 1 ? "#ffe066" : c.dark);
        if (isAdult) g.setSym(cx, spread - 1, cy + dy, c.accent);
      }
    } else if (dna.backTrait === "crystal_back") {
      const tips = isAdult ? [-3, 0, 3] : [-2, 1];
      for (const dy of tips) {
        g.setSym(cx, bx, cy + dy, "#67e8f9");
        g.setSym(cx, bx + 1, cy + dy - 1, "#e0f2fe");
        if (isAdult) g.setSym(cx, bx + 2, cy + dy - 1, "#ffffff");
      }
    } else if (dna.backTrait === "shell") {
      g.fillEllipse(cx, cy + 1, rx + 1.4, ry - 0.5, c.dark, c.accent, c.dark);
    } else if (dna.backTrait === "spikes") {
      for (let i = -1; i <= 1; i++) {
        g.set(cx + bx, cy + i * 2, c.accent);
        if (isAdult) g.set(cx + bx + 1, cy + i * 2, c.accent);
      }
    } else if (dna.backTrait === "halo") {
      const hy = Math.round(cy - ry) - (isAdult ? 6 : 4) + flap;
      for (let dx = -3; dx <= 3; dx++) {
        if (Math.abs(dx) >= 1) g.set(cx + dx, hy, "#ffe066");
      }
      if (isAdult) {
        g.set(cx, hy - 1, "#ffffff");
        g.setSym(cx, 4, hy, "#fff3a3");
      }
    }
  }

  // 2) 꼬리 (10종 — 어린이·어른 단계에서 뚜렷하게!)
  if (!isBaby) {
    const tx = cx + Math.round(rx) + 1;
    const ty = cy + Math.round(ry * 0.45);
    const wag = frame % 2 === 0 ? 0 : -1;
    if (dna.tailType === "stub") {
      g.set(tx, ty + wag, c.main);
      g.set(tx + 1, ty + wag, c.light);
    } else if (dna.tailType === "fox") {
      g.fillEllipse(tx + 2, ty - 1 + wag, isAdult ? 3.2 : 2.2, isAdult ? 2.4 : 1.7, c.main, c.light, c.dark);
      g.set(tx + (isAdult ? 4 : 3), ty - 2 + wag, "#ffffff");
    } else if (dna.tailType === "dragon") {
      g.set(tx, ty, c.dark);
      g.set(tx + 1, ty - 1 + wag, c.main);
      g.set(tx + 2, ty - 2 + wag, c.main);
      g.set(tx + 3, ty - 3 + wag, c.accent);
      if (isAdult) {
        g.set(tx + 4, ty - 3 + wag, c.accent);
        g.set(tx + 3, ty - 4 + wag, c.accent);
      }
    } else if (dna.tailType === "star") {
      g.set(tx, ty, c.main);
      g.set(tx + 1, ty - 1 + wag, c.main);
      const sx = tx + 2;
      const sy = ty - 2 + wag;
      g.set(sx, sy, "#ffe066");
      g.set(sx + 1, sy, "#ffe066");
      g.set(sx, sy - 1, "#ffe066");
      if (isAdult) {
        g.set(sx, sy + 1, "#ffe066");
        g.set(sx - 1, sy, "#ffe066");
      }
    } else if (dna.tailType === "fin") {
      g.set(tx, ty, c.main);
      g.set(tx + 1, ty - 1 + wag, c.accent);
      g.set(tx + 1, ty + 1 + wag, c.accent);
      g.set(tx + 2, ty - 2 + wag, c.light);
      g.set(tx + 2, ty + 2 + wag, c.light);
    } else if (dna.tailType === "flower") {
      g.set(tx, ty, "#5cb85c");
      g.set(tx + 1, ty - 1 + wag, "#5cb85c");
      g.set(tx + 2, ty - 2 + wag, c.accent);
      g.set(tx + 3, ty - 2 + wag, "#ff85b3");
      g.set(tx + 2, ty - 3 + wag, "#ff85b3");
    } else if (dna.tailType === "devil") {
      g.set(tx, ty, c.dark);
      g.set(tx + 1, ty - 1 + wag, c.dark);
      g.set(tx + 2, ty - 2 + wag, "#ff4d88");
      g.set(tx + 3, ty - 3 + wag, "#ff4d88");
      g.set(tx + 2, ty - 3 + wag, "#ff4d88");
    } else if (dna.tailType === "lightning") {
      g.set(tx, ty, "#ffd43b");
      g.set(tx + 1, ty - 1 + wag, "#ffd43b");
      g.set(tx + 1, ty - 2 + wag, "#fff3a3");
      g.set(tx + 2, ty - 2 + wag, "#ffd43b");
      g.set(tx + 3, ty - 3 + wag, "#fff3a3");
      if (isAdult) g.set(tx + 3, ty - 4 + wag, "#ffffff");
    } else if (dna.tailType === "comet") {
      g.set(tx, ty, "#74c0fc");
      g.set(tx + 1, ty - 1 + wag, "#a5f3fc");
      g.set(tx + 2, ty - 2 + wag, "#ffe066");
      g.set(tx + 3, ty - 2 + wag, "#ffffff");
      g.set(tx + 2, ty - 3 + wag, "#ffe066");
      if (isAdult) {
        g.set(tx + 4, ty - 3 + wag, "#a5f3fc");
        g.set(tx + 3, ty - 4 + wag, "#ffe066");
      }
    } else if (dna.tailType === "phoenix_tail") {
      g.set(tx, ty, "#ff595e");
      g.set(tx + 1, ty - 1 + wag, "#ff922b");
      g.set(tx + 2, ty - 2 + wag, "#ffe066");
      g.set(tx + 2, ty + wag, "#ff595e");
      g.set(tx + 3, ty - 3 + wag, "#ff922b");
      g.set(tx + 3, ty - 1 + wag, "#ffe066");
      if (isAdult) {
        g.set(tx + 4, ty - 4 + wag, "#ffe066");
        g.set(tx + 4, ty - 2 + wag, "#ff595e");
      }
    }
  }

  // 3) 몸통 모양 (10종!)
  if (dna.bodyShape === "round") {
    g.fillEllipse(cx, cy, rx, ry, c.main, c.light, c.dark);
  } else if (dna.bodyShape === "pear") {
    g.fillEllipse(cx, cy + 1, rx * 1.05, ry * 0.85, c.main, c.light, c.dark);
    g.fillEllipse(cx, cy - ry * 0.35, rx * 0.72, ry * 0.7, c.main, c.light, null);
  } else if (dna.bodyShape === "chubby") {
    const w = Math.round(rx * 2);
    const h = Math.round(ry * 1.9);
    const x0 = Math.round(cx - rx);
    const y0 = Math.round(cy - ry + 1);
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if ((x === x0 || x === x0 + w - 1) && (y === y0 || y === y0 + h - 1)) continue;
        let col = c.main;
        if (y <= y0 + 2) col = c.light;
        else if (y >= y0 + h - 2) col = c.dark;
        g.set(x, y, col);
      }
    }
  } else if (dna.bodyShape === "cloud") {
    g.fillEllipse(cx, cy, rx, ry * 0.9, c.main, c.light, c.dark);
    g.fillEllipse(cx - rx * 0.55, cy + 1, rx * 0.52, ry * 0.55, c.main, c.light, c.dark);
    g.fillEllipse(cx + rx * 0.55, cy + 1, rx * 0.52, ry * 0.55, c.main, c.light, c.dark);
    g.fillEllipse(cx, cy - ry * 0.45, rx * 0.58, ry * 0.52, c.main, c.light, null);
  } else if (dna.bodyShape === "star") {
    g.fillEllipse(cx, cy, rx * 0.95, ry * 0.95, c.main, c.light, c.dark);
    g.fillEllipse(cx, cy - ry * 0.65, rx * 0.42, ry * 0.48, c.main, c.light, null);
    g.fillEllipse(cx - rx * 0.75, cy, rx * 0.45, ry * 0.35, c.main, c.light, null);
    g.fillEllipse(cx + rx * 0.75, cy, rx * 0.45, ry * 0.35, c.main, c.light, null);
  } else if (dna.bodyShape === "catbean") {
    g.fillEllipse(cx, cy + 1, rx * 1.12, ry * 0.84, c.main, c.light, c.dark);
    g.fillEllipse(cx, cy - ry * 0.25, rx * 0.9, ry * 0.68, c.main, c.light, null);
  } else if (dna.bodyShape === "ghost") {
    g.fillEllipse(cx, cy - 1, rx * 0.95, ry * 0.92, c.main, c.light, null);
    const bot = Math.round(cy + ry);
    const left = Math.round(cx - rx * 0.9);
    const right = Math.round(cx + rx * 0.9);
    for (let x = left; x <= right; x++) {
      const wave = ((x + frame) % 3 === 0) ? 1 : 0;
      for (let y = Math.round(cy); y <= bot - wave; y++) {
        g.set(x, y, y >= bot - 2 ? c.light : c.main);
      }
    }
  } else if (dna.bodyShape === "crystal") {
    // 보석 마름모 육각 형태
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const dy = Math.abs(y - cy) / ry;
      const halfW = Math.round(rx * (1.05 - dy * 0.65));
      for (let x = cx - halfW; x <= cx + halfW; x++) {
        let col = c.main;
        if (x < cx - 1 && y < cy) col = "#ffffff";
        else if (x < cx) col = c.light;
        else if (y > cy + 2) col = c.dark;
        g.set(x, y, col);
      }
    }
  } else if (dna.bodyShape === "galaxy") {
    // 전설 은하수 몸통 (깊은 밤하늘 + 몸 안 반짝 별빛!)
    g.fillEllipse(cx, cy, rx, ry, "#312e81", "#4f46e5", "#1e1b4b");
    g.fillEllipse(cx, cy, rx * 0.78, ry * 0.72, c.dark, c.main, "#1e1b4b");
    g.set(cx - 3, cy - 2 + (frame % 2), "#ffffff");
    g.set(cx + 4, cy + 2 - (frame % 2), "#ffe066");
    g.set(cx - 1, cy + 3, "#a5f3fc");
    if (isAdult) {
      g.set(cx + 2, cy - 4, "#f9a8d4");
      g.set(cx - 4, cy + 1, "#ffe066");
    }
  } else {
    // dino
    g.fillEllipse(cx, cy + 1, rx, ry * 0.92, c.main, c.light, c.dark);
    g.fillEllipse(cx - 1, cy - ry * 0.48, rx * 0.76, ry * 0.62, c.main, c.light, null);
  }

  // 4) 배 무늬 (9종!)
  if (!isBaby) {
    if (dna.pattern === "belly") {
      g.fillEllipse(cx, cy + ry * 0.32, rx * 0.52, ry * 0.42, c.light);
    } else if (dna.pattern === "stripes") {
      for (let dx = -Math.floor(rx * 0.45); dx <= Math.floor(rx * 0.45); dx++) {
        g.set(cx + dx, cy - Math.floor(ry * 0.55), c.dark);
        if (isAdult) g.set(cx + dx, cy + Math.floor(ry * 0.45), c.accent);
      }
    } else if (dna.pattern === "spots") {
      g.setSym(cx, Math.floor(rx * 0.45), cy + 2, c.accent);
      if (isAdult) g.setSym(cx, Math.floor(rx * 0.35), cy - Math.floor(ry * 0.45), c.accent);
    } else if (dna.pattern === "star") {
      const sy = Math.round(cy + ry * 0.35);
      g.set(cx, sy, c.accent);
      g.set(cx - 1, sy, c.accent);
      g.set(cx + 1, sy, c.accent);
      g.set(cx, sy - 1, c.accent);
      g.set(cx, sy + 1, c.accent);
    } else if (dna.pattern === "heart") {
      const hy = Math.round(cy + ry * 0.35);
      g.set(cx - 1, hy - 1, c.cheek);
      g.set(cx + 1, hy - 1, c.cheek);
      g.set(cx - 1, hy, c.cheek);
      g.set(cx, hy, c.cheek);
      g.set(cx + 1, hy, c.cheek);
      g.set(cx, hy + 1, c.cheek);
    } else if (dna.pattern === "moon") {
      const my = Math.round(cy + ry * 0.32);
      g.set(cx, my - 1, "#ffe066");
      g.set(cx - 1, my, "#ffe066");
      g.set(cx, my + 1, "#ffe066");
      g.set(cx + 1, my + 1, "#ffe066");
    } else if (dna.pattern === "diamond") {
      const dy = Math.round(cy + ry * 0.32);
      g.set(cx, dy - 1, "#67e8f9");
      g.set(cx - 1, dy, "#a5f3fc");
      g.set(cx, dy, "#ffffff");
      g.set(cx + 1, dy, "#67e8f9");
      g.set(cx, dy + 1, "#06b6d4");
    } else if (dna.pattern === "galaxy_dots") {
      g.set(cx - 3, cy + 2, "#ffe066");
      g.set(cx + 3, cy + 3, "#a5f3fc");
      g.set(cx, cy + 4, "#ffffff");
      if (isAdult) g.setSym(cx, 4, cy - 2, "#f9a8d4");
    } else if (dna.pattern === "rainbow_stripe") {
      const ryPos = Math.round(cy + ry * 0.25);
      const colors = ["#ff6b6b", "#ffd43b", "#4dabf7"];
      colors.forEach((col, idx) => {
        for (let dx = -3; dx <= 3; dx++) g.set(cx + dx, ryPos + idx, col);
      });
    }
  }

  // 5) 귀 / 뿔 / 머리 장식 (12종!)
  const topY = Math.round(cy - ry);
  const earScale = isBaby ? 1 : isChild ? 2 : 3;
  if (dna.earType === "bunny") {
    for (let h = 1; h <= earScale + 2; h++) {
      g.setSym(cx, 3, topY - h + 1, c.main);
      g.setSym(cx, 2, topY - h + 1, h <= earScale + 1 ? c.cheek : c.main);
    }
  } else if (dna.earType === "cat") {
    for (let h = 1; h <= earScale + 1; h++) {
      g.setSym(cx, Math.round(rx * 0.55) + 1 - Math.floor(h / 2), topY - h + 2, c.main);
      g.setSym(cx, Math.round(rx * 0.55) - Math.floor(h / 2), topY - h + 2, h === 1 ? c.cheek : c.main);
    }
  } else if (dna.earType === "fox") {
    for (let h = 1; h <= earScale + 2; h++) {
      const ex = Math.round(rx * 0.62) + Math.floor(h / 3);
      g.setSym(cx, ex, topY - h + 2, h >= earScale + 1 ? c.dark : c.main);
      g.setSym(cx, ex - 1, topY - h + 2, h <= 2 ? "#ffffff" : c.main);
    }
  } else if (dna.earType === "bear") {
    const bx = Math.round(rx * 0.62);
    g.setSym(cx, bx, topY, c.main);
    g.setSym(cx, bx + 1, topY, c.main);
    g.setSym(cx, bx, topY - 1, c.main);
    g.setSym(cx, bx + 1, topY - 1, c.light);
    if (isAdult) g.setSym(cx, bx + 1, topY + 1, c.cheek);
  } else if (dna.earType === "horns") {
    for (let h = 1; h <= earScale + 1; h++) {
      g.setSym(cx, 3 + Math.floor(h / 2), topY - h + 2, c.accent);
    }
  } else if (dna.earType === "dragon") {
    for (let h = 1; h <= earScale + 2; h++) {
      g.setSym(cx, 3 + Math.floor(h / 2), topY - h + 2, c.accent);
      if (h > 1) g.setSym(cx, 4 + Math.floor(h / 2), topY - h + 2, c.dark);
    }
  } else if (dna.earType === "unicorn") {
    for (let h = 1; h <= earScale + 3; h++) {
      g.set(cx, topY - h + 2, h % 2 === 0 ? "#ffffff" : "#ffe066");
      if (h <= 2) {
        g.set(cx - 1, topY - h + 2, "#ffd6e8");
        g.set(cx + 1, topY - h + 2, "#ffd6e8");
      }
    }
  } else if (dna.earType === "crownhorn") {
    g.fillRect(cx - 3, topY - 1, 7, 2, "#ffd147");
    g.set(cx - 3, topY - 2, "#ffe066");
    g.set(cx, topY - 2 - (isAdult ? 1 : 0), "#ff4d88");
    g.set(cx + 3, topY - 2, "#ffe066");
    if (isAdult) {
      g.set(cx - 1, topY - 2, "#ffffff");
      g.set(cx + 1, topY - 2, "#ffffff");
    }
  } else if (dna.earType === "flame") {
    const flick = frame % 2;
    g.fillRect(cx - 2, topY - 1, 5, 2, "#ff6b35");
    g.set(cx - 1 + flick, topY - 2, "#ff922b");
    g.set(cx, topY - 2, "#ffe066");
    g.set(cx + 1 - flick, topY - 2, "#ff922b");
    if (!isBaby) g.set(cx + (flick ? 0 : -1), topY - 3, "#ffe066");
    if (isAdult) g.set(cx, topY - 4, "#ffffff");
  } else if (dna.earType === "fin_ear") {
    const fx = Math.round(rx);
    for (let h = 0; h < earScale + 1; h++) {
      g.setSym(cx, fx + 1 + Math.floor(h / 2), topY + 2 + h, h % 2 === 0 ? c.accent : "#a5f3fc");
    }
  } else if (dna.earType === "antenna") {
    for (let h = 1; h <= earScale + 1; h++) g.setSym(cx, 2, topY - h + 1, c.dark);
    g.setSym(cx, 2, topY - earScale - 1, "#ffe066");
    g.setSym(cx, 3, topY - earScale - 1, "#ffe066");
  } else if (dna.earType === "sprout") {
    for (let h = 1; h <= earScale + 1; h++) g.set(cx, topY - h + 1, "#4caf50");
    g.set(cx - 1, topY - earScale, "#76e05b");
    g.set(cx - 2, topY - earScale - 1, "#76e05b");
    g.set(cx + 1, topY - earScale, "#76e05b");
    if (isAdult) {
      g.set(cx + 2, topY - earScale - 1, "#76e05b");
      g.set(cx, topY - earScale - 2, "#ff85b3");
    }
  }

  // 6) 발 & 팔 (유령 몸통은 발 없이 둥둥!)
  if (dna.bodyShape !== "ghost") {
    const footY = Math.round(cy + ry);
    const stepL = frame % 2 === 0 ? 0 : -1;
    const stepR = frame % 2 === 0 ? -1 : 0;
    g.fillRect(cx - Math.round(rx * 0.55) - 1, footY - 1 + stepL, isBaby ? 2 : 3, 2, c.dark);
    g.fillRect(cx + Math.round(rx * 0.55) - 1, footY - 1 + stepR, isBaby ? 2 : 3, 2, c.dark);
  }

  if (!isBaby) {
    const armY = cy + 1;
    const wave = mood === "happy" ? -2 : frame % 2 === 0 ? 0 : 1;
    g.setSym(cx, Math.round(rx) + 1, armY + wave, c.main);
    if (isAdult) g.setSym(cx, Math.round(rx) + 1, armY + 1 + wave, c.dark);
  }

  // 7) 눈, 볼터치, 입
  const eyeY = Math.round(cy - ry * 0.15);
  const eyeDx = isBaby ? 2 : 3;
  g.setSym(cx, eyeDx + 2, eyeY + 2, c.cheek);

  if (mood === "sleep") {
    g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
    g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
  } else if (mood === "happy") {
    g.setSym(cx, eyeDx, eyeY, OUTLINE);
    g.setSym(cx, eyeDx - 1, eyeY + 1, OUTLINE);
    g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
  } else if (mood === "sick") {
    g.setSym(cx, eyeDx, eyeY, OUTLINE);
    g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
    g.setSym(cx, eyeDx + 1, eyeY, OUTLINE);
    g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
  } else {
    if (dna.eyeStyle === "sparkle") {
      g.setSym(cx, eyeDx, eyeY, OUTLINE);
      g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY, "#ffffff");
    } else if (dna.eyeStyle === "happy") {
      g.setSym(cx, eyeDx, eyeY, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY, OUTLINE);
      g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
    } else if (dna.eyeStyle === "cat") {
      g.setSym(cx, eyeDx, eyeY, OUTLINE);
      g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY, "#ffe066");
    } else if (dna.eyeStyle === "star") {
      g.setSym(cx, eyeDx, eyeY, "#ffe066");
      g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
    } else if (dna.eyeStyle === "heart") {
      g.setSym(cx, eyeDx, eyeY, "#ff4d88");
      g.setSym(cx, eyeDx + 1, eyeY, "#ff85b3");
      g.setSym(cx, eyeDx, eyeY + 1, "#ff4d88");
      g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
    } else if (dna.eyeStyle === "cosmic") {
      g.setSym(cx, eyeDx, eyeY, "#7c5cff");
      g.setSym(cx, eyeDx + 1, eyeY, "#ffe066");
      g.setSym(cx, eyeDx, eyeY + 1, "#38bdf8");
      g.setSym(cx, eyeDx + 1, eyeY + 1, "#1e1b4b");
    } else if (dna.eyeStyle === "sleepy") {
      g.setSym(cx, eyeDx, eyeY, c.dark);
      g.setSym(cx, eyeDx + 1, eyeY, c.dark);
      g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
    } else {
      g.setSym(cx, eyeDx, eyeY, "#ffffff");
      g.setSym(cx, eyeDx + 1, eyeY, OUTLINE);
      g.setSym(cx, eyeDx, eyeY + 1, OUTLINE);
      g.setSym(cx, eyeDx + 1, eyeY + 1, OUTLINE);
    }
  }

  const mouthY = eyeY + 3;
  if (mood === "eat") {
    g.set(cx, mouthY, "#ff5c7a");
    g.set(cx - 1, mouthY, "#ff5c7a");
    g.set(cx + 1, mouthY, "#ff5c7a");
    g.set(cx, mouthY + 1, "#ff5c7a");
  } else if (dna.mouthStyle === "smile") {
    g.set(cx - 1, mouthY, OUTLINE);
    g.set(cx, mouthY + 1, OUTLINE);
    g.set(cx + 1, mouthY, OUTLINE);
  } else if (dna.mouthStyle === "cat") {
    g.set(cx - 1, mouthY, OUTLINE);
    g.set(cx, mouthY - 1, OUTLINE);
    g.set(cx + 1, mouthY, OUTLINE);
  } else if (dna.mouthStyle === "beak") {
    g.set(cx - 1, mouthY, "#ffb703");
    g.set(cx, mouthY, "#ffb703");
    g.set(cx + 1, mouthY, "#ffb703");
    g.set(cx, mouthY + 1, "#f59e0b");
  } else if (dna.mouthStyle === "fang") {
    g.set(cx - 1, mouthY, OUTLINE);
    g.set(cx, mouthY, OUTLINE);
    g.set(cx + 1, mouthY, OUTLINE);
    g.set(cx + 1, mouthY + 1, "#ffffff");
  } else {
    g.set(cx, mouthY, OUTLINE);
  }

  // 8) 액세서리
  if (accessory === "ribbon") {
    const ryPos = topY + 1;
    g.set(cx - 2, ryPos, "#ff4d88");
    g.set(cx - 1, ryPos, "#ff85b3");
    g.set(cx, ryPos, "#ff4d88");
    g.set(cx + 1, ryPos, "#ff85b3");
    g.set(cx + 2, ryPos, "#ff4d88");
  } else if (accessory === "crown") {
    const ky = topY - 1;
    g.fillRect(cx - 2, ky, 5, 2, "#ffd166");
    g.set(cx - 2, ky - 1, "#ffd166");
    g.set(cx, ky - 1, "#ff4d88");
    g.set(cx + 2, ky - 1, "#ffd166");
  } else if (accessory === "starpin") {
    g.set(cx + 3, topY + 2, "#ffe066");
    g.set(cx + 4, topY + 2, "#ffe066");
    g.set(cx + 3, topY + 1, "#ffffff");
  } else if (accessory === "sunglasses") {
    for (let dx = -eyeDx - 1; dx <= eyeDx + 1; dx++) g.set(cx + dx, eyeY, "#1e293b");
    g.fillRect(cx - eyeDx - 1, eyeY, 3, 2, "#0f172a");
    g.fillRect(cx + eyeDx - 1, eyeY, 3, 2, "#0f172a");
    g.set(cx - eyeDx, eyeY, "#38bdf8");
    g.set(cx + eyeDx, eyeY, "#38bdf8");
  } else if (accessory === "bowtie") {
    const by = mouthY + 2;
    g.set(cx - 2, by, "#ff4d6d");
    g.set(cx - 1, by, "#ff758f");
    g.set(cx, by, "#ffe066");
    g.set(cx + 1, by, "#ff758f");
    g.set(cx + 2, by, "#ff4d6d");
  } else if (accessory === "flower") {
    const fx = cx - 4;
    const fy = topY + 1;
    g.set(fx, fy, "#ffe066");
    g.set(fx - 1, fy, "#ff85b3");
    g.set(fx + 1, fy, "#ff85b3");
    g.set(fx, fy - 1, "#ff85b3");
    g.set(fx, fy + 1, "#ff85b3");
  }

  return g;
}

function drawCreature(ctx, dna, stage, ox, oy, scale = 2, options = {}) {
  const g = buildCreatureGrid(dna, stage, options);
  const outlineCol = dna.rarity === "legendary" ? "#3b235c" : OUTLINE;
  drawGridWithOutline(ctx, g, ox, oy, scale, !!options.flipX, outlineCol);

  const f = options.frame || 0;
  const shouldDrawAura =
    options.showAura !== false &&
    (stage === "adult" || dna.shiny || dna.rarity === "legendary" || (stage === "child" && dna.rarity === "epic"));

  if (shouldDrawAura) {
    const rainbowCols = ["#ff6b6b", "#ffd43b", "#51cf66", "#38bdf8", "#b794f4", "#ff85b3"];
    const auraColors = {
      sparkle: "#fff07c",
      heart: "#ff6b9d",
      flame: "#ff922b",
      bubble: "#74c0fc",
      petals: "#ffb3d9",
      lightning: "#ffe066",
      rainbow: rainbowCols[f % rainbowCols.length],
    };

    const spots =
      dna.rarity === "legendary" || dna.shiny
        ? [
            [2, 5 + (f % 2)],
            [29, 6 - (f % 2)],
            [3, 15 - (f % 2)],
            [28, 16 + (f % 2)],
            [4, 25 - (f % 2)],
            [27, 24 + (f % 2)],
          ]
        : [
            [3, 6 + (f % 2)],
            [28, 8 - (f % 2)],
            [4, 23 - (f % 2)],
            [27, 22 + (f % 2)],
          ];

    spots.forEach(([sx, sy], idx) => {
      let col = auraColors[dna.auraType] || "#fff07c";
      if (dna.auraType === "rainbow" || dna.rarity === "legendary") {
        col = rainbowCols[(f + idx) % rainbowCols.length];
      } else if (dna.shiny && idx % 2 === 0) {
        col = "#ffffff";
      }
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(ox + sx * scale), Math.round(oy + sy * scale), scale, scale);
      if (dna.rarity === "legendary" && idx < 2) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(ox + (sx + 1) * scale), Math.round(oy + sy * scale), scale, scale);
      }
    });
  }
}

function renderPreviewToCanvas(canvas, item, forceStage = null) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!item) return;

  if (item.stage === "egg" && !forceStage) {
    const scale = Math.max(1, Math.floor(canvas.width / 26));
    const ox = Math.floor((canvas.width - 24 * scale) / 2);
    const oy = Math.floor((canvas.height - 24 * scale) / 2);
    drawMysteryEgg(ctx, ox, oy, scale, item.growth >= 75 ? 2 : item.growth >= 40 ? 1 : 0, 0);
    return;
  }

  const stage = forceStage || item.stage || "baby";
  const scale = Math.max(1, Math.floor(canvas.width / 34));
  const ox = Math.floor((canvas.width - 32 * scale) / 2);
  const oy = Math.floor((canvas.height - 32 * scale) / 2);
  drawCreature(ctx, item.dna, stage, ox, oy, scale, {
    frame: 0,
    mood: "normal",
    accessory: forceStage ? "none" : item.accessory || "none",
  });
}

function drawPixelHeart(ctx, x, y, color = "#ff4d88") {
  ctx.fillStyle = color;
  const pts = [
    [1, 0], [3, 0],
    [0, 1], [1, 1], [2, 1], [3, 1], [4, 1],
    [1, 2], [2, 2], [3, 2],
    [2, 3],
  ];
  for (const [dx, dy] of pts) ctx.fillRect(x + dx, y + dy, 1, 1);
}

function drawPixelPoop(ctx, x, y, tick) {
  ctx.fillStyle = "#6b4f35";
  ctx.fillRect(x + 2, y, 2, 1);
  ctx.fillRect(x + 1, y + 1, 4, 2);
  ctx.fillRect(x, y + 3, 6, 2);
  ctx.fillStyle = "#3f2e1d";
  ctx.fillRect(x + 1, y + 5, 4, 1);
  ctx.fillStyle = "#5c6e49";
  const w = tick % 2;
  ctx.fillRect(x + 1 + w, y - 3, 1, 2);
  ctx.fillRect(x + 4 - w, y - 4, 1, 2);
}

function drawPixelStar(ctx, x, y, color = "#f59e0b") {
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y, 1, 5);
  ctx.fillRect(x, y + 2, 5, 1);
  ctx.fillRect(x + 1, y + 1, 3, 3);
  ctx.fillStyle = "#fff8c2";
  ctx.fillRect(x + 2, y + 2, 1, 1);
}

function renderLcdScreen(canvas, state) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width;
  const H = canvas.height;
  const tick = state.tick || 0;

  const isNight = !!state.activePet?.sleeping;

  ctx.fillStyle = isNight ? "#243038" : "#d8e8c0";
  ctx.fillRect(0, 0, W, H);

  if (isNight) {
    ctx.fillStyle = "#e8f0a8";
    ctx.fillRect(22, 22, 2, 2);
    ctx.fillRect(58, 28, 1, 1);
    ctx.fillRect(128, 20, 2, 2);
    ctx.fillRect(142, 34, 1, 1);
    ctx.fillStyle = "#ffe680";
    ctx.fillRect(130, 24, 6, 6);
    ctx.fillStyle = "#243038";
    ctx.fillRect(133, 24, 4, 5);
  } else {
    ctx.fillStyle = "#e8f3d6";
    const cShift = Math.floor(tick / 6) % 180;
    const cx1 = (cShift - 20 + 180) % 180 - 20;
    ctx.fillRect(cx1, 22, 18, 5);
    ctx.fillRect(cx1 + 4, 19, 10, 4);
    const cx2 = (cx1 + 85) % 180 - 20;
    ctx.fillRect(cx2, 30, 14, 4);
    ctx.fillRect(cx2 + 3, 28, 8, 3);
  }

  ctx.fillStyle = isNight ? "#1b242a" : "#c1d6a3";
  ctx.fillRect(0, 92, W, 28);
  ctx.fillStyle = isNight ? "#33424a" : "#96ad77";
  ctx.fillRect(0, 91, W, 2);
  for (let x = 0; x < W; x += 10) ctx.fillRect(x, 96, 4, 1);

  ctx.fillStyle = isNight ? "#172026" : "#b8cc9b";
  ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = isNight ? "#8fb39b" : "#3a4a2e";
  ctx.fillRect(0, 14, W, 1);

  if (state.mode === "starter") {
    ctx.fillStyle = "#2f3d26";
    ctx.font = "bold 9px monospace";
    ctx.fillText("CHOOSE 1 MYSTERY EGG!", 18, 10);
    for (let i = 0; i < 3; i++) {
      const wobble = (tick + i) % 4 === 0 ? 1 : (tick + i) % 4 === 2 ? 2 : 0;
      drawMysteryEgg(ctx, 10 + i * 50, 42, 2, 0, wobble);
    }
    ctx.fillStyle = "#3a4a2e";
    ctx.fillText("???       ???       ???", 26, 106);
    return;
  }

  if (state.mode === "breeding" && state.breedingAnim) {
    const ba = state.breedingAnim;
    ctx.fillStyle = "#2f3d26";
    ctx.font = "bold 9px monospace";
    ctx.fillText("DNA SYNTHESIS...", 34, 10);

    drawCreature(ctx, ba.parentA.dna, "adult", 6, 36, 1.5, { frame: tick % 2, mood: "happy" });
    drawCreature(ctx, ba.parentB.dna, "adult", 106, 36, 1.5, { frame: (tick + 1) % 2, mood: "happy", flipX: true });

    const pulse = tick % 4;
    drawPixelHeart(ctx, 77, 32 - pulse, "#ff4d88");
    drawPixelStar(ctx, 64 + pulse * 2, 48, "#f59e0b");
    drawPixelStar(ctx, 90 - pulse * 2, 54, "#7c5cff");

    if (ba.progress < 0.72) {
      const stages = ["baby", "child", "adult"];
      const st = stages[Math.floor(tick / 2) % 3];
      drawCreature(ctx, ba.previewDna, st, 56, 40, 1.5, { frame: tick % 2, mood: "happy" });
    } else {
      drawMysteryEgg(ctx, 56, 44, 2, 0, tick % 3);
    }

    ctx.fillStyle = "#3a4a2e";
    ctx.fillRect(20, 102, 120, 8);
    ctx.fillStyle = "#7c5cff";
    ctx.fillRect(22, 104, Math.floor(116 * ba.progress), 4);
    return;
  }

  if (state.mode === "minigame" && state.minigame) {
    const mg = state.minigame;
    ctx.fillStyle = "#2f3d26";
    ctx.font = "bold 9px monospace";
    ctx.fillText(`STAR:${mg.score}  TIME:${Math.ceil(mg.timeLeft)}s`, 12, 10);

    for (const s of mg.stars) drawPixelStar(ctx, Math.round(s.x), Math.round(s.y), "#f59e0b");

    const pet = state.activePet;
    drawCreature(ctx, pet.dna, pet.stage, Math.round(mg.playerX - 24), 56, 1.5, {
      frame: tick % 2,
      mood: "happy",
      accessory: pet.accessory,
      flipX: mg.facingLeft,
      showAura: false,
    });
    return;
  }

  const pet = state.activePet;
  if (!pet) return;

  const bondHearts = Math.max(1, Math.min(5, Math.ceil(pet.bond / 20)));
  for (let i = 0; i < bondHearts; i++) {
    drawPixelHeart(ctx, 6 + i * 8, 5, isNight ? "#ff85b3" : "#e11d48");
  }
  ctx.fillStyle = isNight ? "#d8f0c8" : "#2f3d26";
  ctx.font = "bold 8px monospace";
  const stageShort =
    pet.stage === "egg" ? "EGG" : pet.stage === "baby" ? "BABY" : pet.stage === "child" ? "CHILD" : "ADULT";
  ctx.fillText(stageShort, 122, 10);

  for (let i = 0; i < (pet.poops || 0); i++) drawPixelPoop(ctx, 18 + i * 16, 86, tick);

  if (pet.stage === "egg") {
    const crackLevel = pet.growth >= 75 ? 2 : pet.growth >= 40 ? 1 : 0;
    const wobble = state.fx?.type ? (tick % 2 === 0 ? 1 : 2) : tick % 6 === 0 ? 1 : tick % 6 === 3 ? 2 : 0;
    drawMysteryEgg(ctx, 56, 40, 2, crackLevel, wobble);
  } else {
    let mood = "normal";
    if (pet.sleeping) mood = "sleep";
    else if (pet.sick) mood = "sick";
    else if (state.fx?.type === "eat") mood = "eat";
    else if (state.fx?.type === "happy" || state.fx?.type === "pet" || state.fx?.type === "play") mood = "happy";

    const px = Math.round(state.petX ?? 80);
    const py = pet.sleeping ? 38 : 34;
    drawCreature(ctx, pet.dna, pet.stage, px - 32, py, 2, {
      frame: pet.sleeping ? 0 : tick % 2,
      mood,
      accessory: pet.accessory || "none",
      flipX: !!state.petFlipX,
    });

    if (pet.sleeping) {
      ctx.fillStyle = "#e8f0a8";
      ctx.font = "bold 9px monospace";
      const zOff = tick % 4;
      ctx.fillText("Z", px + 18, 36 - zOff);
      ctx.fillText("z", px + 25, 30 - zOff);
    }

    if (pet.sick && !pet.sleeping) {
      ctx.fillStyle = "#be123c";
      ctx.fillRect(px + 20, 34, 7, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px + 23, 35, 1, 5);
      ctx.fillRect(px + 21, 37, 5, 1);
    }
  }

  if (state.fx && state.fx.until > Date.now()) {
    const fType = state.fx.type;
    const step = tick % 4;
    if (fType === "pet" || fType === "happy") {
      drawPixelHeart(ctx, 44, 30 - step * 2, "#ff4d88");
      drawPixelHeart(ctx, 108, 34 - step * 2, "#ff4d88");
    } else if (fType === "warm") {
      ctx.fillStyle = "#f97316";
      ctx.fillRect(48, 46 - step * 2, 4, 4);
      ctx.fillRect(108, 44 - step * 2, 4, 4);
      drawPixelHeart(ctx, 78, 28 - step * 2, "#ff7b54");
    } else if (fType === "eat") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(42, 74, 8, 8);
      ctx.fillStyle = "#283024";
      ctx.fillRect(44, 78, 4, 4);
      drawPixelStar(ctx, 106, 36 - step * 2, "#f59e0b");
    } else if (fType === "clean") {
      ctx.fillStyle = "#7dd3fc";
      ctx.fillRect(42, 36 - step * 2, 5, 5);
      ctx.fillRect(108, 42 - step * 2, 6, 6);
      ctx.fillRect(68, 28 - step * 2, 4, 4);
    } else if (fType === "sing" || fType === "talk") {
      ctx.fillStyle = "#5d40e6";
      ctx.font = "bold 10px monospace";
      ctx.fillText("♪", 46, 36 - step * 2);
      ctx.fillText("♫", 108, 32 - step * 2);
    } else if (fType === "heal") {
      drawPixelStar(ctx, 46, 34 - step * 2, "#10b981");
      drawPixelStar(ctx, 106, 36 - step * 2, "#10b981");
    } else if (fType === "evolve") {
      drawPixelStar(ctx, 36, 30 + step * 2, "#f59e0b");
      drawPixelStar(ctx, 118, 30 + step * 2, "#ff4d88");
      drawPixelStar(ctx, 76, 20 + step, "#7c5cff");
    }
  }

  // 코인 획득 플로팅 픽셀 표시 (+4C 등)
  if (state.coinPop && state.coinPop.until > Date.now()) {
    const rise = Math.min(10, Math.floor((Date.now() - state.coinPop.startedAt) / 110));
    ctx.fillStyle = "#b45309";
    ctx.fillRect(114, 24 - rise, 38, 11);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(115, 25 - rise, 36, 9);
    ctx.fillStyle = "#92400e";
    ctx.font = "bold 8px monospace";
    ctx.fillText(`+${state.coinPop.amount}C`, 118, 32 - rise);
  }

  if (state.bubbleText && state.bubbleUntil > Date.now()) {
    ctx.fillStyle = isNight ? "#33424a" : "#ffffff";
    ctx.fillRect(16, 101, 128, 15);
    ctx.strokeStyle = "#2f3d26";
    ctx.strokeRect(16.5, 101.5, 127, 14);
    ctx.fillStyle = isNight ? "#f0f9e8" : "#222b1c";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.bubbleText, 80, 112);
    ctx.textAlign = "left";
  }
}

window.PocketPet = window.PocketPet || {};
window.PocketPet.renderer = {
  renderLcdScreen,
  renderPreviewToCanvas,
  drawMysteryEgg,
  drawCreature,
};
})();
