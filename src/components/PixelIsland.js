import React from "react";
import { View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { THEMES } from "../constants/theme";

const PIXEL = 3;
const W = 100;
const H = 80;

// ─── Shared drawing helpers ────────────────────────────────────────
function makePixelPusher() {
  const pixels = [];
  let id = 0;
  const px = (x, y, color) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    pixels.push({ key: id++, x: x * PIXEL, y: y * PIXEL, fill: color });
  };
  return { pixels, px };
}

function drawStars(px, t, tick) {
  if (!t.stars) return;
  const positions = [
    [8,5],[22,8],[45,3],[67,7],[88,4],[15,15],[55,12],[78,10],[35,6],[92,14],
    [12,18],[72,2],[40,16],[60,9],[85,17],[28,11],[50,6],[95,8],[5,12],[38,19],
  ];
  positions.forEach(([sx, sy]) => {
    if (Math.sin(tick * 0.003 + sx * 0.5) > 0.3) px(sx, sy, "rgba(255,255,255,0.7)");
  });
}

function drawWater(px, t, tick, baseY) {
  for (let y = baseY + 8; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const wave = Math.sin(x * 0.15 + tick * 0.002 + y * 0.3) * 0.5;
      px(x, y, wave > 0.2 && (y + x) % 7 === 0 ? t.waterHighlight : t.water);
    }
  }
}

function drawShadow(px, baseY) {
  for (let x = 30; x < 72; x++) {
    px(x, baseY + 12, "rgba(0,0,0,0.15)");
    px(x, baseY + 13, "rgba(0,0,0,0.1)");
  }
}

function drawClouds(px, tick) {
  const cloudY = 22 + Math.round(Math.sin(tick * 0.001) * 0.5);
  [((tick * 0.01) % (W + 20)) - 10, ((tick * 0.007 + 60) % (W + 20)) - 10].forEach((cx) => {
    const ix = Math.round(cx);
    for (let dx = -3; dx <= 3; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (Math.abs(dx) + Math.abs(dy) <= 3) px(ix + dx, cloudY + dy, "rgba(255,255,255,0.25)");
      }
    }
  });
}

function drawBaseIsland(px, t, baseY) {
  const layers = [
    { y: baseY + 7, l: 38, r: 63 }, { y: baseY + 6, l: 36, r: 65 },
    { y: baseY + 5, l: 34, r: 67 }, { y: baseY + 4, l: 33, r: 68 },
    { y: baseY + 3, l: 32, r: 69 }, { y: baseY + 2, l: 33, r: 68 },
    { y: baseY + 1, l: 34, r: 67 }, { y: baseY, l: 36, r: 65 },
  ];
  layers.forEach((layer, i) => {
    for (let x = layer.l; x < layer.r; x++) {
      px(x, layer.y, i < 2 ? t.rock[i % t.rock.length] : t.ground[Math.min(i, t.ground.length - 1)]);
    }
  });
}

function drawFlag(px, baseY) {
  px(50, baseY - 2, "#9ca3af");
  px(50, baseY - 3, "#9ca3af");
  px(50, baseY - 4, "#ef4444");
  px(51, baseY - 4, "#ef4444");
}

// ─── Standard island (Forest, Tropical, Arctic, Desert) ────────────
function drawStandard(px, t, stage, baseY, tick) {
  drawBaseIsland(px, t, baseY);

  if (stage === 0) { drawFlag(px, baseY); return; }

  // Grass
  if (stage >= 1) {
    for (let x = 36; x < 65; x++) { if (x % 3 === 0) px(x, baseY - 1, t.leaves[0]); }
  }

  // Trees
  if (stage >= 2) {
    const trees = stage >= 4
      ? [[40,baseY-1],[48,baseY-1],[56,baseY-1],[62,baseY-1],[44,baseY-1]]
      : stage >= 3 ? [[42,baseY-1],[50,baseY-1],[58,baseY-1]] : [[46,baseY-1],[54,baseY-1]];
    trees.forEach(([tx, ty], i) => {
      const h = stage >= 4 ? 7 : stage >= 3 ? 5 : 4;
      for (let y = 0; y < h; y++) { px(tx, ty - y, t.trunk); if (stage >= 3) px(tx + 1, ty - y, t.trunk); }
      const cs = stage >= 4 ? 4 : stage >= 3 ? 3 : 2;
      for (let cy = -cs; cy <= cs; cy++) for (let cx = -cs; cx <= cs; cx++) {
        if (Math.abs(cx) + Math.abs(cy) <= cs + 1)
          px(tx + cx, ty - h - cy, t.leaves[(i + Math.abs(cx) + Math.abs(cy)) % t.leaves.length]);
      }
    });
  }

  // Flowers
  if (stage >= 3) {
    [[38,baseY-1],[44,baseY],[60,baseY-1],[64,baseY]].forEach(([fx, fy], i) => {
      if (Math.sin(tick * 0.002 + i) > -0.5) { px(fx, fy - 1, t.flowers[i % t.flowers.length]); px(fx, fy, t.leaves[0]); }
    });
  }

  // Butterfly
  if (stage >= 4) {
    const bx = 50 + Math.round(Math.sin(tick * 0.003) * 12);
    const by = baseY - 10 + Math.round(Math.cos(tick * 0.004) * 3);
    px(bx - 1, by, "#f472b6"); px(bx + 1, by, "#f472b6"); px(bx, by, "#fafafa");
  }
}

// ─── Volcano island ────────────────────────────────────────────────
function drawVolcano(px, t, stage, baseY, tick) {
  // Wider, flatter base
  const layers = [
    { y: baseY + 7, l: 36, r: 66 }, { y: baseY + 6, l: 33, r: 68 },
    { y: baseY + 5, l: 31, r: 70 }, { y: baseY + 4, l: 30, r: 71 },
    { y: baseY + 3, l: 29, r: 72 }, { y: baseY + 2, l: 30, r: 71 },
    { y: baseY + 1, l: 32, r: 69 }, { y: baseY, l: 34, r: 67 },
  ];
  layers.forEach((layer, i) => {
    for (let x = layer.l; x < layer.r; x++) {
      px(x, layer.y, i < 2 ? t.rock[i % t.rock.length] : t.ground[Math.min(i, t.ground.length - 1)]);
    }
  });

  if (stage === 0) { drawFlag(px, baseY); return; }

  // Volcanic cone
  const coneH = stage >= 4 ? 12 : stage >= 3 ? 9 : stage >= 2 ? 6 : 3;
  for (let cy = 0; cy < coneH; cy++) {
    const w = Math.max(1, Math.floor((coneH - cy) * 0.8));
    for (let cx = -w; cx <= w; cx++) {
      const shade = cy < 2 ? t.rock[2] : cy < coneH / 2 ? t.rock[0] : t.rock[1];
      px(50 + cx, baseY - 1 - cy, shade);
    }
  }

  // Crater opening
  if (stage >= 2) {
    const craterW = stage >= 4 ? 3 : 2;
    for (let cx = -craterW; cx <= craterW; cx++) {
      px(50 + cx, baseY - coneH, "#1c1917");
    }
  }

  // Lava streams down sides
  if (stage >= 3) {
    const lava = t.special.lava;
    // Left stream
    for (let ly = 0; ly < coneH - 2; ly++) {
      const lx = 50 - Math.floor(ly * 0.6) - 1;
      const lc = lava[(ly + Math.floor(tick * 0.005)) % lava.length];
      px(lx, baseY - coneH + ly + 2, lc);
    }
    // Right stream
    for (let ly = 0; ly < coneH - 3; ly++) {
      const lx = 50 + Math.floor(ly * 0.5) + 1;
      const lc = lava[(ly + Math.floor(tick * 0.004) + 2) % lava.length];
      px(lx, baseY - coneH + ly + 3, lc);
    }
  }

  // Lava pool at base
  if (stage >= 2) {
    const lava = t.special.lava;
    for (let x = 35; x < 42; x++) {
      const lc = lava[(x + Math.floor(tick * 0.003)) % lava.length];
      px(x, baseY, lc);
    }
  }

  // Smoke particles rising
  if (stage >= 3) {
    const smoke = t.special.smoke;
    for (let s = 0; s < 5; s++) {
      const sx = 50 + Math.round(Math.sin(tick * 0.002 + s * 1.3) * (2 + s));
      const sy = baseY - coneH - 2 - s * 2 - Math.floor((tick * 0.02 + s * 7) % 8);
      if (sy > 0) px(sx, sy, smoke[s % smoke.length]);
    }
  }

  // Ember particles
  if (stage >= 4) {
    const ember = t.special.ember;
    for (let e = 0; e < 4; e++) {
      const ex = 50 + Math.round(Math.sin(tick * 0.004 + e * 2) * 8);
      const ey = baseY - coneH - 4 + Math.round(Math.cos(tick * 0.005 + e) * 5);
      if (ey > 2 && ey < baseY - 2) px(ex, ey, ember[e % ember.length]);
    }
  }
}

// ─── Crystal island ────────────────────────────────────────────────
function drawCrystal(px, t, stage, baseY, tick) {
  drawBaseIsland(px, t, baseY);
  if (stage === 0) { drawFlag(px, baseY); return; }

  const cr = t.special.crystals;
  const glow = t.special.glow;
  const sparkle = t.special.sparkle;

  // Small crystals (stage 1)
  if (stage >= 1) {
    const small = [[40, baseY], [55, baseY], [62, baseY]];
    small.forEach(([cx, cy], i) => {
      for (let y = 0; y < 3; y++) {
        px(cx, cy - y, cr[(i + y) % cr.length]);
      }
      px(cx, cy - 3, sparkle[i % sparkle.length]);
    });
  }

  // Medium crystal clusters (stage 2)
  if (stage >= 2) {
    const clusters = [[44, baseY], [58, baseY]];
    clusters.forEach(([cx, cy], ci) => {
      // Main shard
      for (let y = 0; y < 6; y++) {
        px(cx, cy - y, cr[(ci * 2 + y) % cr.length]);
        if (y > 1 && y < 5) px(cx + 1, cy - y, cr[(ci * 2 + y + 1) % cr.length]);
      }
      // Side shards
      for (let y = 0; y < 3; y++) {
        px(cx - 2, cy - y, cr[(ci + y + 3) % cr.length]);
        px(cx + 3, cy - y - 1, cr[(ci + y + 4) % cr.length]);
      }
    });
  }

  // Large crystal tower (stage 3)
  if (stage >= 3) {
    const tx = 50;
    for (let y = 0; y < 10; y++) {
      const w = y < 3 ? 2 : y < 7 ? 1 : 0;
      for (let dx = -w; dx <= w; dx++) {
        px(tx + dx, baseY - y, cr[(y + dx + 10) % cr.length]);
      }
    }
    px(tx, baseY - 10, sparkle[0]);
    px(tx, baseY - 11, sparkle[1]);
  }

  // Glow halos and crystal arch (stage 4)
  if (stage >= 4) {
    // Glow around main clusters
    [[44, baseY - 4], [50, baseY - 8], [58, baseY - 4]].forEach(([gx, gy], i) => {
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
        if (Math.abs(dx) + Math.abs(dy) === 2) {
          px(gx + dx, gy + dy, glow[i % glow.length]);
        }
      }
    });

    // Crystal arch connecting left and right
    for (let a = 0; a < 8; a++) {
      const ax = 43 + a * 2;
      const ay = baseY - 8 - Math.round(Math.sin((a / 7) * Math.PI) * 3);
      px(ax, ay, cr[a % cr.length]);
    }

    // Floating sparkle particles
    for (let s = 0; s < 6; s++) {
      const sx = 38 + Math.round(Math.sin(tick * 0.002 + s * 1.1) * 15);
      const sy = baseY - 4 + Math.round(Math.cos(tick * 0.003 + s * 0.8) * 8);
      if (sy > 5 && sy < baseY) px(sx, sy, sparkle[(s + Math.floor(tick * 0.005)) % sparkle.length]);
    }
  }
}

// ─── Mushroom island ───────────────────────────────────────────────
function drawMushroom(px, t, stage, baseY, tick) {
  // Rounder island base
  const layers = [
    { y: baseY + 7, l: 37, r: 64 }, { y: baseY + 6, l: 34, r: 67 },
    { y: baseY + 5, l: 32, r: 69 }, { y: baseY + 4, l: 31, r: 70 },
    { y: baseY + 3, l: 31, r: 70 }, { y: baseY + 2, l: 32, r: 69 },
    { y: baseY + 1, l: 34, r: 67 }, { y: baseY, l: 36, r: 65 },
  ];
  layers.forEach((layer, i) => {
    for (let x = layer.l; x < layer.r; x++) {
      px(x, layer.y, i < 2 ? t.rock[i % t.rock.length] : t.ground[Math.min(i, t.ground.length - 1)]);
    }
  });

  if (stage === 0) { drawFlag(px, baseY); return; }

  const caps = t.special.caps;
  const spots = t.special.spots;
  const spores = t.special.spores;

  // Moss/grass
  if (stage >= 1) {
    for (let x = 36; x < 65; x++) { if (x % 2 === 0) px(x, baseY - 1, t.leaves[0]); }
    // Tiny mushrooms
    [[39, baseY - 1], [55, baseY - 1], [61, baseY - 1]].forEach(([mx, my], i) => {
      px(mx, my, t.trunk); // stem
      px(mx, my - 1, caps[i % caps.length]); // cap
    });
  }

  // Medium mushrooms (stage 2)
  if (stage >= 2) {
    const shrooms = [[43, baseY - 1], [57, baseY - 1]];
    shrooms.forEach(([mx, my], si) => {
      // Stem (thicker)
      for (let y = 0; y < 4; y++) { px(mx, my - y, t.trunk); px(mx + 1, my - y, t.trunk); }
      // Cap (dome shape)
      const capColor = caps[si % caps.length];
      for (let dx = -3; dx <= 4; dx++) {
        px(mx + dx, my - 4, capColor);
        if (Math.abs(dx - 0.5) < 3) px(mx + dx, my - 5, capColor);
      }
      // Spots
      px(mx - 1, my - 4, spots[0]);
      px(mx + 2, my - 5, spots[1]);
    });
  }

  // Giant mushroom (stage 3)
  if (stage >= 3) {
    const gx = 50;
    // Thick stem
    for (let y = 0; y < 7; y++) {
      px(gx - 1, baseY - 1 - y, t.trunk);
      px(gx, baseY - 1 - y, t.trunk);
      px(gx + 1, baseY - 1 - y, t.trunk);
    }
    // Big dome cap
    const cy = baseY - 8;
    for (let dy = -3; dy <= 0; dy++) {
      const w = dy === -3 ? 3 : dy === -2 ? 5 : dy === -1 ? 6 : 6;
      for (let dx = -w; dx <= w; dx++) {
        px(gx + dx, cy + dy, caps[(Math.abs(dx) + Math.abs(dy)) % caps.length]);
      }
    }
    // Big spots
    px(gx - 3, cy - 1, spots[0]); px(gx + 2, cy - 2, spots[1]);
    px(gx, cy - 3, spots[0]); px(gx + 4, cy, spots[1]);

    // Gills underneath
    for (let dx = -4; dx <= 4; dx += 2) {
      px(gx + dx, cy + 1, "rgba(200,180,180,0.5)");
    }
  }

  // Fairy ring + spores (stage 4)
  if (stage >= 4) {
    // Glowing fairy ring on ground
    const ringPositions = [37, 40, 43, 46, 54, 57, 60, 63];
    ringPositions.forEach((rx, i) => {
      const glow = Math.sin(tick * 0.003 + i * 0.8) > 0;
      if (glow) px(rx, baseY - 1, spores[i % spores.length]);
    });

    // Floating spore particles
    for (let s = 0; s < 8; s++) {
      const sx = 36 + Math.round(Math.sin(tick * 0.001 + s * 0.9) * 15);
      const sy = baseY - 3 - Math.floor((tick * 0.008 + s * 11) % 14);
      if (sy > 10 && sy < baseY - 1) px(sx, sy, spores[s % spores.length]);
    }

    // Mist layer
    const mist = t.special.mist;
    for (let x = 32; x < 70; x += 3) {
      if (Math.sin(tick * 0.001 + x * 0.2) > 0.2)
        px(x, baseY + 1, mist[x % mist.length]);
    }
  }
}

// ─── Sakura island ─────────────────────────────────────────────────
function drawSakura(px, t, stage, baseY, tick) {
  // Island with a slight elevation on one side (garden hill)
  const layers = [
    { y: baseY + 7, l: 36, r: 65 }, { y: baseY + 6, l: 34, r: 67 },
    { y: baseY + 5, l: 32, r: 69 }, { y: baseY + 4, l: 31, r: 70 },
    { y: baseY + 3, l: 30, r: 71 }, { y: baseY + 2, l: 31, r: 70 },
    { y: baseY + 1, l: 33, r: 68 }, { y: baseY, l: 35, r: 66 },
  ];
  layers.forEach((layer, i) => {
    for (let x = layer.l; x < layer.r; x++) {
      px(x, layer.y, i < 2 ? t.rock[i % t.rock.length] : t.ground[Math.min(i, t.ground.length - 1)]);
    }
  });

  if (stage === 0) { drawFlag(px, baseY); return; }

  const petals = t.special.petals;

  // Grass and stepping stones
  if (stage >= 1) {
    for (let x = 35; x < 66; x++) { if (x % 2 === 0) px(x, baseY - 1, t.leaves[0]); }
    // Stepping stones
    [40, 45, 50, 55, 60].forEach((sx) => px(sx, baseY, "#a8a29e"));
  }

  // Sakura saplings (stage 2)
  if (stage >= 2) {
    const saplings = [[42, baseY - 1], [58, baseY - 1]];
    saplings.forEach(([tx, ty], i) => {
      // Curved trunk
      for (let y = 0; y < 5; y++) {
        const lean = Math.round(Math.sin(y * 0.6) * (i === 0 ? -1 : 1));
        px(tx + lean, ty - y, t.trunk);
      }
      // Blossoms
      for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= 2) {
          px(tx + dx, ty - 5 + dy, petals[(i + Math.abs(dx) + Math.abs(dy)) % petals.length]);
        }
      }
    });
  }

  // Grand sakura tree (stage 3)
  if (stage >= 3) {
    const tx = 50;
    // Thick trunk with gentle curve
    for (let y = 0; y < 8; y++) {
      px(tx, baseY - 1 - y, t.trunk);
      px(tx + 1, baseY - 1 - y, t.trunk);
      if (y > 3) px(tx - 1, baseY - 1 - y, t.trunk); // branch left
      if (y > 5) px(tx + 2, baseY - 1 - y, t.trunk); // branch right
    }
    // Massive blossom canopy
    const canopyY = baseY - 9;
    for (let dy = -4; dy <= 1; dy++) {
      const w = dy === -4 ? 3 : dy <= -2 ? 6 : dy <= 0 ? 7 : 5;
      for (let dx = -w; dx <= w; dx++) {
        px(tx + dx, canopyY + dy, petals[(Math.abs(dx) + Math.abs(dy) + 3) % petals.length]);
      }
    }
  }

  // Falling petals + lantern (stage 4)
  if (stage >= 4) {
    // Falling petals
    for (let p = 0; p < 10; p++) {
      const petal_x = 30 + Math.round(Math.sin(tick * 0.001 + p * 1.2) * 20);
      const petal_y = (Math.floor(tick * 0.015 + p * 7) % 30) + 8;
      if (petal_y < baseY && petal_x > 25 && petal_x < 75) {
        px(petal_x, petal_y, petals[p % petals.length]);
      }
    }

    // Paper lantern floating
    const lx = 65 + Math.round(Math.sin(tick * 0.001) * 2);
    const ly = baseY - 6 + Math.round(Math.sin(tick * 0.002) * 1);
    const lantern = t.special.lantern;
    px(lx, ly, lantern[0]); px(lx + 1, ly, lantern[0]);
    px(lx, ly + 1, lantern[1]); px(lx + 1, ly + 1, lantern[1]);
    px(lx, ly - 1, "#ef4444"); px(lx + 1, ly - 1, "#ef4444"); // top

    // Torii gate
    const gx = 37;
    px(gx, baseY - 1, "#ef4444"); px(gx, baseY - 2, "#ef4444"); px(gx, baseY - 3, "#ef4444"); px(gx, baseY - 4, "#ef4444");
    px(gx + 5, baseY - 1, "#ef4444"); px(gx + 5, baseY - 2, "#ef4444"); px(gx + 5, baseY - 3, "#ef4444"); px(gx + 5, baseY - 4, "#ef4444");
    for (let bx = gx - 1; bx <= gx + 6; bx++) { px(bx, baseY - 4, "#ef4444"); px(bx, baseY - 5, "#b91c1c"); }
  }
}

// ─── Haunted island ────────────────────────────────────────────────
function drawHaunted(px, t, stage, baseY, tick) {
  // Craggy, uneven base
  const layers = [
    { y: baseY + 7, l: 37, r: 62 }, { y: baseY + 6, l: 34, r: 66 },
    { y: baseY + 5, l: 32, r: 68 }, { y: baseY + 4, l: 31, r: 70 },
    { y: baseY + 3, l: 30, r: 71 }, { y: baseY + 2, l: 32, r: 69 },
    { y: baseY + 1, l: 34, r: 67 }, { y: baseY, l: 36, r: 65 },
  ];
  layers.forEach((layer, i) => {
    for (let x = layer.l; x < layer.r; x++) {
      px(x, layer.y, i < 3 ? t.rock[i % t.rock.length] : t.ground[Math.min(i, t.ground.length - 1)]);
    }
  });

  if (stage === 0) { drawFlag(px, baseY); return; }

  // Dead grass patches
  if (stage >= 1) {
    for (let x = 36; x < 65; x += 3) px(x, baseY - 1, "#4b5563");
  }

  // Dead trees (stage 2) — bare branches, no leaves
  if (stage >= 2) {
    const trees = stage >= 3 ? [[40, baseY - 1], [50, baseY - 1], [60, baseY - 1]] : [[44, baseY - 1], [56, baseY - 1]];
    trees.forEach(([dx, dy], i) => {
      // Trunk
      for (let y = 0; y < 6; y++) px(dx, dy - y, t.trunk);
      // Bare branches
      px(dx - 2, dy - 5, t.trunk); px(dx - 3, dy - 6, t.trunk);
      px(dx + 2, dy - 4, t.trunk); px(dx + 3, dy - 5, t.trunk);
      if (i % 2 === 0) { px(dx - 1, dy - 6, t.trunk); px(dx + 1, dy - 6, t.trunk); }
    });
  }

  // Tombstones (stage 2+)
  if (stage >= 2) {
    const stones = t.special.tombstone;
    [[38, baseY], [54, baseY], [63, baseY]].forEach(([sx, sy], i) => {
      px(sx, sy - 1, stones[0]); px(sx + 1, sy - 1, stones[0]);
      px(sx, sy - 2, stones[1]); px(sx + 1, sy - 2, stones[1]);
      px(sx, sy - 3, stones[1]);
    });
  }

  // Pumpkins (stage 3)
  if (stage >= 3) {
    const pumpkin = t.special.pumpkin;
    [[42, baseY], [58, baseY]].forEach(([ppx, ppy]) => {
      px(ppx, ppy - 1, pumpkin[0]); px(ppx + 1, ppy - 1, pumpkin[1]);
      px(ppx, ppy - 2, pumpkin[0]); px(ppx + 1, ppy - 2, pumpkin[0]);
      px(ppx, ppy - 3, pumpkin[2]); // stem
      // Jack-o-lantern face
      px(ppx, ppy - 1, "#fbbf24"); // eye glow
    });
  }

  // Fog layer
  if (stage >= 2) {
    const fog = t.special.fog;
    for (let x = 28; x < 73; x += 2) {
      const fogY = baseY + 1 + Math.round(Math.sin(tick * 0.001 + x * 0.1) * 0.5);
      px(x, fogY, fog[x % fog.length]);
    }
  }

  // Ghosts + bats (stage 3+)
  if (stage >= 3) {
    // Ghost floating
    const ghost = t.special.ghost;
    const gx = 50 + Math.round(Math.sin(tick * 0.002) * 10);
    const gy = baseY - 10 + Math.round(Math.sin(tick * 0.003) * 3);
    px(gx, gy, ghost[0]); px(gx + 1, gy, ghost[0]);
    px(gx, gy + 1, ghost[1]); px(gx + 1, gy + 1, ghost[1]);
    px(gx - 1, gy + 1, ghost[2]); px(gx + 2, gy + 1, ghost[2]);
    // Eyes
    px(gx, gy, "#1c1917"); px(gx + 1, gy, "#1c1917");
  }

  // Bats (stage 4)
  if (stage >= 4) {
    for (let b = 0; b < 3; b++) {
      const bx = 35 + Math.round(Math.sin(tick * 0.004 + b * 2) * 18);
      const by = 12 + Math.round(Math.cos(tick * 0.005 + b * 1.5) * 6);
      const wingUp = Math.sin(tick * 0.01 + b) > 0;
      px(bx, by, t.special.bat);
      px(bx - 1, wingUp ? by - 1 : by, t.special.bat);
      px(bx + 1, wingUp ? by - 1 : by, t.special.bat);
    }

    // Eerie moon glow
    px(82, 8, "rgba(255,255,255,0.5)"); px(83, 8, "rgba(255,255,255,0.5)");
    px(82, 9, "rgba(255,255,255,0.5)"); px(83, 9, "rgba(255,255,255,0.5)");
    px(84, 7, "rgba(255,255,255,0.2)"); px(81, 10, "rgba(255,255,255,0.2)");
  }
}

// ─── Coral reef island ─────────────────────────────────────────────
function drawCoral(px, t, stage, baseY, tick) {
  // Sandy island base (smaller, more of the action is underwater)
  const layers = [
    { y: baseY + 7, l: 40, r: 62 }, { y: baseY + 6, l: 38, r: 64 },
    { y: baseY + 5, l: 36, r: 66 }, { y: baseY + 4, l: 35, r: 67 },
    { y: baseY + 3, l: 34, r: 68 }, { y: baseY + 2, l: 35, r: 67 },
    { y: baseY + 1, l: 37, r: 65 }, { y: baseY, l: 39, r: 63 },
  ];
  layers.forEach((layer, i) => {
    for (let x = layer.l; x < layer.r; x++) {
      px(x, layer.y, i < 2 ? t.rock[i % t.rock.length] : t.ground[Math.min(i, t.ground.length - 1)]);
    }
  });

  if (stage === 0) { drawFlag(px, baseY); return; }

  const coral = t.special.coral;
  const seaweed = t.special.seaweed;
  const fish = t.special.fish;
  const bubbles = t.special.bubbles;

  // Seaweed on top
  if (stage >= 1) {
    [39, 43, 47, 53, 57, 61].forEach((sx, i) => {
      const sway = Math.round(Math.sin(tick * 0.003 + i) * 0.5);
      for (let y = 0; y < 3; y++) {
        px(sx + sway, baseY - 1 - y, seaweed[y % seaweed.length]);
      }
    });
  }

  // Coral formations (underwater, below the island)
  if (stage >= 2) {
    const coralPositions = [[32, baseY + 10], [42, baseY + 9], [55, baseY + 11], [65, baseY + 10]];
    coralPositions.forEach(([cx, cy], i) => {
      // Branch coral
      for (let y = 0; y < 4; y++) {
        px(cx, cy - y, coral[i % coral.length]);
        if (y > 1) { px(cx - 1, cy - y, coral[(i + 1) % coral.length]); px(cx + 1, cy - y, coral[(i + 2) % coral.length]); }
      }
    });
  }

  // Anemones and shells (stage 3)
  if (stage >= 3) {
    const anemone = t.special.anemone;
    [[38, baseY + 12], [48, baseY + 13], [60, baseY + 12]].forEach(([ax, ay], i) => {
      // Anemone body
      for (let y = 0; y < 2; y++) px(ax, ay - y, anemone[i % anemone.length]);
      // Tentacles swaying
      for (let ten = -2; ten <= 2; ten++) {
        const sway = Math.round(Math.sin(tick * 0.003 + ten + i) * 1);
        px(ax + ten + sway, ay - 2, anemone[(i + Math.abs(ten)) % anemone.length]);
      }
    });

    // Shells on sand
    const shell = t.special.shell;
    px(41, baseY, shell[0]); px(42, baseY, shell[1]);
    px(58, baseY, shell[2]); px(59, baseY, shell[0]);
  }

  // Fish swimming + bubbles (stage 2+)
  if (stage >= 2) {
    for (let f = 0; f < (stage >= 4 ? 5 : stage >= 3 ? 3 : 2); f++) {
      const dir = f % 2 === 0 ? 1 : -1;
      const speed = 0.008 + f * 0.002;
      const fx = ((tick * speed + f * 30) % 60) + 22;
      const fy = baseY + 9 + f * 2 + Math.round(Math.sin(tick * 0.004 + f) * 1);
      if (fy < H - 2) {
        // Fish body
        px(Math.round(fx), fy, fish[f % fish.length]);
        px(Math.round(fx) + dir, fy, fish[f % fish.length]);
        px(Math.round(fx) - dir, fy, fish[(f + 1) % fish.length]); // tail
      }
    }
  }

  // Bubbles rising
  if (stage >= 3) {
    for (let b = 0; b < 5; b++) {
      const bx = 35 + Math.round(Math.sin(tick * 0.001 + b * 1.5) * 16);
      const by = baseY + 14 - Math.floor((tick * 0.01 + b * 8) % 12);
      if (by > baseY + 4 && by < H - 2) px(bx, by, bubbles[b % bubbles.length]);
    }
  }

  // Treasure chest (stage 4)
  if (stage >= 4) {
    const chx = 50;
    const chy = baseY + 14;
    // Chest
    px(chx - 1, chy, "#78350f"); px(chx, chy, "#78350f"); px(chx + 1, chy, "#78350f");
    px(chx - 1, chy - 1, "#92400e"); px(chx, chy - 1, "#fbbf24"); px(chx + 1, chy - 1, "#92400e");
    // Sparkle from treasure
    if (Math.sin(tick * 0.004) > 0) px(chx, chy - 2, "#fbbf24");
    if (Math.sin(tick * 0.004 + 1) > 0) px(chx + 1, chy - 2, "#fef08a");
  }
}

// ─── Master render function ────────────────────────────────────────
function generateIslandPixels(theme, stage, floatOffset, tick) {
  const t = THEMES[theme];
  if (!t) return [];

  const { pixels, px } = makePixelPusher();
  const baseY = 38 + Math.round(Math.sin(floatOffset) * 1.5);

  // Background layers (shared)
  drawStars(px, t, tick);
  drawShadow(px, baseY);
  drawWater(px, t, tick, baseY);

  // Theme-specific island
  switch (t.islandType) {
    case "volcano":  drawVolcano(px, t, stage, baseY, tick); break;
    case "crystal":  drawCrystal(px, t, stage, baseY, tick); break;
    case "mushroom": drawMushroom(px, t, stage, baseY, tick); break;
    case "sakura":   drawSakura(px, t, stage, baseY, tick); break;
    case "haunted":  drawHaunted(px, t, stage, baseY, tick); break;
    case "coral":    drawCoral(px, t, stage, baseY, tick); break;
    default:         drawStandard(px, t, stage, baseY, tick); break;
  }

  // Clouds (shared, drawn last for some themes)
  if (t.islandType !== "haunted") drawClouds(px, tick);

  return pixels;
}

// ─── Component ─────────────────────────────────────────────────────
export default function PixelIsland({ theme, stage, floatOffset, tick }) {
  const pixels = generateIslandPixels(theme, stage, floatOffset, tick);

  return (
    <View style={{ width: W * PIXEL, height: H * PIXEL }}>
      <Svg width={W * PIXEL} height={H * PIXEL} viewBox={`0 0 ${W * PIXEL} ${H * PIXEL}`}>
        {pixels.map((p) => (
          <Rect key={p.key} x={p.x} y={p.y} width={PIXEL} height={PIXEL} fill={p.fill} />
        ))}
      </Svg>
    </View>
  );
}
