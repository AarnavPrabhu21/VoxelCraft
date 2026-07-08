import * as THREE from 'three';

export const BlockType = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD: 5,
  LEAVES: 6,
  GLASS: 7,
  COAL: 8,
  IRON: 9,
  DIAMOND: 10,
  BRICK: 11,
  WATER: 12,
  CANDLE: 13,
  SWORD: 14,
  GDHA: 15,
  ARROW: 16,
  FIRE_ARROW: 17,
  GUN: 18,
  RPG: 19,
  AK47: 20,
  TORCH: 21,
  STICKY_BOMB: 22,
  ATOM_BOMB: 23,
  HYDROGEN_BOMB: 24,
  GRENADE: 25,
  TIME_BOMB: 26,
  MASTER_WEAPON: 27,
  AXE: 28
} as const;

export type BlockType = typeof BlockType[keyof typeof BlockType];

export interface BlockConfig {
  id: BlockType;
  name: string;
  solid: boolean;
  transparent: boolean;
  // Face texture indexes in the atlas (0 to 15 in a 4x4 grid)
  textures: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    front: number;
    back: number;
  };
}

export const BLOCKS: Record<BlockType, BlockConfig> = {
  [BlockType.AIR]: {
    id: BlockType.AIR,
    name: 'Air',
    solid: false,
    transparent: true,
    textures: { top: 0, bottom: 0, left: 0, right: 0, front: 0, back: 0 }
  },
  [BlockType.GRASS]: {
    id: BlockType.GRASS,
    name: 'Grass Block',
    solid: true,
    transparent: false,
    textures: { top: 0, bottom: 2, left: 1, right: 1, front: 1, back: 1 }
  },
  [BlockType.DIRT]: {
    id: BlockType.DIRT,
    name: 'Dirt',
    solid: true,
    transparent: false,
    textures: { top: 2, bottom: 2, left: 2, right: 2, front: 2, back: 2 }
  },
  [BlockType.STONE]: {
    id: BlockType.STONE,
    name: 'Stone',
    solid: true,
    transparent: false,
    textures: { top: 3, bottom: 3, left: 3, right: 3, front: 3, back: 3 }
  },
  [BlockType.SAND]: {
    id: BlockType.SAND,
    name: 'Sand',
    solid: true,
    transparent: false,
    textures: { top: 4, bottom: 4, left: 4, right: 4, front: 4, back: 4 }
  },
  [BlockType.WOOD]: {
    id: BlockType.WOOD,
    name: 'Oak Wood',
    solid: true,
    transparent: false,
    textures: { top: 6, bottom: 6, left: 5, right: 5, front: 5, back: 5 }
  },
  [BlockType.LEAVES]: {
    id: BlockType.LEAVES,
    name: 'Oak Leaves',
    solid: true,
    transparent: true, // Semi-transparent (has gaps)
    textures: { top: 7, bottom: 7, left: 7, right: 7, front: 7, back: 7 }
  },
  [BlockType.GLASS]: {
    id: BlockType.GLASS,
    name: 'Glass',
    solid: true,
    transparent: true,
    textures: { top: 8, bottom: 8, left: 8, right: 8, front: 8, back: 8 }
  },
  [BlockType.COAL]: {
    id: BlockType.COAL,
    name: 'Coal Ore',
    solid: true,
    transparent: false,
    textures: { top: 9, bottom: 9, left: 9, right: 9, front: 9, back: 9 }
  },
  [BlockType.IRON]: {
    id: BlockType.IRON,
    name: 'Iron Ore',
    solid: true,
    transparent: false,
    textures: { top: 10, bottom: 10, left: 10, right: 10, front: 10, back: 10 }
  },
  [BlockType.DIAMOND]: {
    id: BlockType.DIAMOND,
    name: 'Diamond Ore',
    solid: true,
    transparent: false,
    textures: { top: 11, bottom: 11, left: 11, right: 11, front: 11, back: 11 }
  },
  [BlockType.BRICK]: {
    id: BlockType.BRICK,
    name: 'Brick',
    solid: true,
    transparent: false,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.WATER]: {
    id: BlockType.WATER,
    name: 'Water',
    solid: false,
    transparent: true,
    textures: { top: 13, bottom: 13, left: 13, right: 13, front: 13, back: 13 }
  },
  [BlockType.CANDLE]: {
    id: BlockType.CANDLE,
    name: 'Candle',
    solid: false,
    transparent: true,
    textures: { top: 14, bottom: 14, left: 14, right: 14, front: 14, back: 14 }
  },
  [BlockType.SWORD]: {
    id: BlockType.SWORD,
    name: 'Sword',
    solid: false,
    transparent: true,
    textures: { top: 16, bottom: 16, left: 16, right: 16, front: 16, back: 16 }
  },
  [BlockType.GDHA]: {
    id: BlockType.GDHA,
    name: 'Gdha (Mace)',
    solid: false,
    transparent: true,
    textures: { top: 17, bottom: 17, left: 17, right: 17, front: 17, back: 17 }
  },
  [BlockType.ARROW]: {
    id: BlockType.ARROW,
    name: 'Bow & Arrow',
    solid: false,
    transparent: true,
    textures: { top: 18, bottom: 18, left: 18, right: 18, front: 18, back: 18 }
  },
  [BlockType.FIRE_ARROW]: {
    id: BlockType.FIRE_ARROW,
    name: 'Fire Bow',
    solid: false,
    transparent: true,
    textures: { top: 19, bottom: 19, left: 19, right: 19, front: 19, back: 19 }
  },
  [BlockType.GUN]: {
    id: BlockType.GUN,
    name: 'Pistol',
    solid: false,
    transparent: true,
    textures: { top: 20, bottom: 20, left: 20, right: 20, front: 20, back: 20 }
  },
  [BlockType.RPG]: {
    id: BlockType.RPG,
    name: 'RPG Launcher',
    solid: false,
    transparent: true,
    textures: { top: 21, bottom: 21, left: 21, right: 21, front: 21, back: 21 }
  },
  [BlockType.AK47]: {
    id: BlockType.AK47,
    name: 'AK-47 Rifle',
    solid: false,
    transparent: true,
    textures: { top: 22, bottom: 22, left: 22, right: 22, front: 22, back: 22 }
  },
  [BlockType.TORCH]: {
    id: BlockType.TORCH,
    name: 'Torch',
    solid: false,
    transparent: true,
    textures: { top: 23, bottom: 23, left: 23, right: 23, front: 23, back: 23 }
  },
  [BlockType.STICKY_BOMB]: {
    id: BlockType.STICKY_BOMB,
    name: 'Sticky Bomb',
    solid: false,
    transparent: true,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.ATOM_BOMB]: {
    id: BlockType.ATOM_BOMB,
    name: 'Atom Bomb',
    solid: false,
    transparent: true,
    textures: { top: 9, bottom: 9, left: 9, right: 9, front: 9, back: 9 }
  },
  [BlockType.HYDROGEN_BOMB]: {
    id: BlockType.HYDROGEN_BOMB,
    name: 'Hydrogen Bomb',
    solid: false,
    transparent: true,
    textures: { top: 10, bottom: 10, left: 10, right: 10, front: 10, back: 10 }
  },
  [BlockType.GRENADE]: {
    id: BlockType.GRENADE,
    name: 'Grenade',
    solid: false,
    transparent: true,
    textures: { top: 7, bottom: 7, left: 7, right: 7, front: 7, back: 7 }
  },
  [BlockType.TIME_BOMB]: {
    id: BlockType.TIME_BOMB,
    name: 'Time Bomb',
    solid: false,
    transparent: true,
    textures: { top: 12, bottom: 12, left: 12, right: 12, front: 12, back: 12 }
  },
  [BlockType.MASTER_WEAPON]: {
    id: BlockType.MASTER_WEAPON,
    name: 'Master Weapon',
    solid: false,
    transparent: true,
    textures: { top: 10, bottom: 10, left: 10, right: 10, front: 10, back: 10 }
  },
  [BlockType.AXE]: {
    id: BlockType.AXE,
    name: 'Axe',
    solid: false,
    transparent: true,
    textures: { top: 5, bottom: 5, left: 5, right: 5, front: 5, back: 5 }
  }
};

// Generates the texture atlas procedurally on canvas
export function createTextureAtlas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.imageSmoothingEnabled = false;

  // Draws a pixel art square with specified noise and custom colors
  const drawNoiseSquare = (
    x: number,
    y: number,
    baseColor: [number, number, number],
    noiseAmount: number,
    specials?: (cCtx: CanvasRenderingContext2D, cx: number, cy: number) => void
  ) => {
    for (let px = 0; px < 16; px++) {
      for (let py = 0; py < 16; py++) {
        const noise = (Math.random() - 0.5) * noiseAmount;
        const r = Math.min(255, Math.max(0, baseColor[0] + noise));
        const g = Math.min(255, Math.max(0, baseColor[1] + noise));
        const b = Math.min(255, Math.max(0, baseColor[2] + noise));
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},${Math.floor(b)})`;
        ctx.fillRect(x * 16 + px, y * 16 + py, 1, 1);
      }
    }
    if (specials) {
      specials(ctx, x * 16, y * 16);
    }
  };

  // Setup Atlas Grid (4x4 layout)
  // Row 0: Grass Top (0,0), Grass Side (1,0), Dirt (2,0), Stone (3,0)
  // Row 1: Sand (0,1), Wood Side (1,1), Wood Top (2,1), Leaves (3,1)
  // Row 2: Glass (0,2), Coal Ore (1,2), Iron Ore (2,2), Diamond Ore (3,2)
  // Row 3: Brick (0,3), Water (1,3)

  // 0. Grass Top (Bright retro green)
  drawNoiseSquare(0, 0, [92, 166, 46], 12);

  // 1. Grass Side
  drawNoiseSquare(1, 0, [121, 85, 61], 15, (c, cx, cy) => {
    // Add grass hanging down at top
    c.fillStyle = '#5ca62e';
    c.fillRect(cx, cy, 16, 4);
    // Jagged hanging grass
    for (let i = 0; i < 16; i++) {
      if (i % 2 === 0) c.fillRect(cx + i, cy + 4, 1, 1 + (i % 3 === 0 ? 1 : 0));
    }
  });

  // 2. Dirt
  drawNoiseSquare(2, 0, [121, 85, 61], 15);

  // 3. Stone
  drawNoiseSquare(3, 0, [120, 120, 120], 12);

  // 4. Sand
  drawNoiseSquare(0, 1, [225, 211, 165], 8);

  // 5. Wood Side
  drawNoiseSquare(1, 1, [103, 76, 49], 8, (c, cx, cy) => {
    // Vertical dark brown bands
    c.fillStyle = '#4e3822';
    for (let x = 0; x < 16; x += 4) {
      c.fillRect(cx + x + Math.floor(Math.random() * 2), cy, 1, 16);
    }
  });

  // 6. Wood Top
  drawNoiseSquare(2, 1, [178, 148, 107], 5, (c, cx, cy) => {
    // Concentric rings of dark bark brown
    c.fillStyle = '#674c31';
    c.strokeRect(cx + 2, cy + 2, 12, 12);
    c.strokeRect(cx + 5, cy + 5, 6, 6);
  });

  // 7. Leaves (Semi-transparent dark green)
  ctx.fillStyle = 'rgba(0,0,0,0)'; // Clear cell
  ctx.fillRect(3 * 16, 1 * 16, 16, 16);
  for (let px = 0; px < 16; px++) {
    for (let py = 0; py < 16; py++) {
      if (Math.random() > 0.3) {
        const noise = (Math.random() - 0.5) * 20;
        const g = Math.min(255, Math.max(0, 80 + noise));
        const r = Math.min(255, Math.max(0, 40 + noise * 0.5));
        ctx.fillStyle = `rgb(${Math.floor(r)},${Math.floor(g)},40)`;
        ctx.fillRect(3 * 16 + px, 1 * 16 + py, 1, 1);
      }
    }
  }

  // 8. Glass (Mostly transparent)
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(0 * 16, 2 * 16, 16, 16);
  // Highlight border
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(0 * 16, 2 * 16, 16, 16);
  // Diagonal shine
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0 * 16 + 3, 2 * 16 + 3, 1, 1);
  ctx.fillRect(0 * 16 + 4, 2 * 16 + 4, 1, 1);
  ctx.fillRect(0 * 16 + 5, 2 * 16 + 5, 1, 1);
  ctx.fillRect(0 * 16 + 10, 2 * 16 + 10, 2, 1);
  ctx.fillRect(0 * 16 + 11, 2 * 16 + 11, 1, 1);

  // 9. Coal Ore
  drawNoiseSquare(1, 2, [120, 120, 120], 12, (c, cx, cy) => {
    c.fillStyle = '#222222'; // Coal spots
    c.fillRect(cx + 3, cy + 3, 2, 2);
    c.fillRect(cx + 9, cy + 5, 3, 2);
    c.fillRect(cx + 5, cy + 10, 2, 2);
    c.fillRect(cx + 11, cy + 11, 2, 2);
  });

  // 10. Iron Ore
  drawNoiseSquare(2, 2, [120, 120, 120], 12, (c, cx, cy) => {
    c.fillStyle = '#d8af93'; // Peach/orange iron spots
    c.fillRect(cx + 4, cy + 3, 3, 2);
    c.fillRect(cx + 9, cy + 4, 2, 2);
    c.fillRect(cx + 3, cy + 10, 2, 3);
    c.fillRect(cx + 10, cy + 10, 3, 2);
  });

  // 11. Diamond Ore
  drawNoiseSquare(3, 2, [120, 120, 120], 12, (c, cx, cy) => {
    c.fillStyle = '#55e3dd'; // Cyan diamond spots
    c.fillRect(cx + 3, cy + 4, 2, 2);
    c.fillRect(cx + 10, cy + 3, 3, 2);
    c.fillRect(cx + 5, cy + 9, 2, 2);
    c.fillRect(cx + 11, cy + 11, 2, 2);
  });

  // 12. Brick
  drawNoiseSquare(0, 3, [160, 60, 50], 10, (c, cx, cy) => {
    c.fillStyle = '#b0b0b0'; // Mortar lines
    c.fillRect(cx, cy + 4, 16, 1);
    c.fillRect(cx, cy + 9, 16, 1);
    c.fillRect(cx, cy + 14, 16, 1);
    // Vertical seams
    c.fillRect(cx + 4, cy, 1, 4);
    c.fillRect(cx + 12, cy, 1, 4);
    c.fillRect(cx + 8, cy + 5, 1, 4);
    c.fillRect(cx + 4, cy + 10, 1, 4);
    c.fillRect(cx + 12, cy + 10, 1, 4);
  });

  // 13. Water (Semi-transparent Blue)
  ctx.fillStyle = 'rgba(40, 80, 200, 0.6)';
  ctx.fillRect(1 * 16, 3 * 16, 16, 16);
  // Add some light blue wave sparkles
  for (let i = 0; i < 6; i++) {
    const wx = Math.floor(Math.random() * 14);
    const wy = Math.floor(Math.random() * 14);
    ctx.fillStyle = 'rgba(100, 160, 255, 0.8)';
    ctx.fillRect(1 * 16 + wx, 3 * 16 + wy, 2, 1);
  }

  // 14. Candle (Cream Wax & Flame with transparent background)
  const cx = 2 * 16;
  const cy = 3 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(cx, cy, 16, 16);
  // Wax Stick
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx + 6, cy + 7, 4, 9);
  // Wick
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(cx + 7, cy + 5, 2, 2);
  // Flame
  ctx.fillStyle = '#f97316';
  ctx.fillRect(cx + 7, cy + 2, 2, 3);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx + 8, cy + 3, 1, 1);

  // 15. Sword (col 4, row 0)
  const sx = 4 * 16;
  const sy = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(sx, sy, 16, 16);
  ctx.fillStyle = '#d1d5db';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(sx + 3 + i, sy + 12 - i, 2, 2);
  }
  ctx.fillStyle = '#eab308';
  ctx.fillRect(sx + 2, sy + 12, 3, 2);
  ctx.fillRect(sx + 3, sy + 11, 2, 3);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(sx + 1, sy + 14, 2, 2);
  ctx.fillRect(sx, sy + 15, 1, 1);

  // 16. Gdha (col 5, row 0)
  const gx = 5 * 16;
  const gy = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(gx, gy, 16, 16);
  ctx.fillStyle = '#78350f';
  for (let i = 0; i < 11; i++) {
    ctx.fillRect(gx + i, gy + 15 - i, 1, 1);
  }
  ctx.fillStyle = '#eab308';
  ctx.fillRect(gx + 10, gy + 2, 4, 4);
  ctx.fillRect(gx + 9, gy + 3, 6, 2);
  ctx.fillRect(gx + 11, gy + 1, 2, 6);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(gx + 8, gy + 4, 1, 1);
  ctx.fillRect(gx + 15, gy + 4, 1, 1);
  ctx.fillRect(gx + 12, gy + 0, 1, 1);
  ctx.fillRect(gx + 12, gy + 7, 1, 1);

  // 17. Bow (col 6, row 0)
  const bx = 6 * 16;
  const by = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(bx, by, 16, 16);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(bx + 4, by + 1, 8, 1);
  ctx.fillRect(bx + 2, by + 2, 2, 2);
  ctx.fillRect(bx + 1, by + 4, 1, 8);
  ctx.fillRect(bx + 2, by + 12, 2, 2);
  ctx.fillRect(bx + 4, by + 14, 8, 1);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(bx + 11, by + 2, 1, 12);
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(bx + 6, by + 7, 8, 1);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(bx + 5, by + 7, 1, 1);
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(bx + 13, by + 6, 1, 3);

  // 18. Fire Bow (col 7, row 0)
  const fbx = 7 * 16;
  const fby = 0 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(fbx, fby, 16, 16);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(fbx + 4, fby + 1, 8, 1);
  ctx.fillRect(fbx + 2, fby + 2, 2, 2);
  ctx.fillRect(fbx + 1, fby + 4, 1, 8);
  ctx.fillRect(fbx + 2, fby + 12, 2, 2);
  ctx.fillRect(fbx + 4, fby + 14, 8, 1);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(fbx + 11, fby + 2, 1, 12);
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(fbx + 6, fby + 7, 8, 1);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(fbx + 13, fby + 6, 1, 3);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(fbx + 3, fby + 6, 3, 3);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(fbx + 2, fby + 7, 1, 1);

  // 19. Gun (col 4, row 1)
  const gunx = 4 * 16;
  const guny = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(gunx, guny, 16, 16);
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(gunx + 3, guny + 4, 10, 3);
  ctx.fillRect(gunx + 9, guny + 7, 3, 6);
  ctx.fillStyle = '#71717a';
  ctx.fillRect(gunx + 7, guny + 7, 2, 2);

  // 20. RPG Launcher (col 5, row 1)
  const rpgx = 5 * 16;
  const rpgy = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(rpgx, rpgy, 16, 16);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(rpgx + 1, rpgy + 6, 11, 4);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(rpgx + 4, rpgy + 10, 3, 3);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(rpgx + 12, rpgy + 6, 2, 4);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(rpgx + 14, rpgy + 7, 2, 2);

  // 21. AK47 (col 6, row 1)
  const akx = 6 * 16;
  const aky = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(akx, aky, 16, 16);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(akx + 2, aky + 6, 12, 2);
  ctx.fillRect(akx + 14, aky + 6, 2, 1);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(akx, aky + 7, 3, 3);
  ctx.fillRect(akx + 8, aky + 8, 3, 1);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(akx + 6, aky + 8, 2, 5);

  // 22. Torch (col 7, row 1)
  const tx = 7 * 16;
  const ty = 1 * 16;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(tx, ty, 16, 16);
  // Brown shaft stick
  ctx.fillStyle = '#78350f';
  ctx.fillRect(tx + 7, ty + 7, 2, 9);
  // Grey tip charcoal
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(tx + 7, ty + 5, 2, 2);
  // Yellow/Orange Flame
  ctx.fillStyle = '#f97316';
  ctx.fillRect(tx + 6, ty + 2, 4, 3);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(tx + 7, ty + 3, 2, 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;

  return texture;
}

// Helper to get texture coordinate UV array for a specific face of a block type
// The texture atlas is an 8x8 grid (columns index 0 to 7, rows index 0 to 7)
export function getFaceUVs(blockId: BlockType, face: keyof BlockConfig['textures']): number[] {
  const config = BLOCKS[blockId] || BLOCKS[BlockType.DIRT];
  const textureIndex = config.textures[face];

  // Grid width/height is 8 cells (128x128 canvas)
  const totalCols = 8;
  const totalRows = 8;
  
  // Calculate col and row based on our index mapping
  let col = 0;
  let row = 0;
  if (textureIndex < 16) {
    col = textureIndex % 4;
    row = Math.floor(textureIndex / 4);
  } else {
    // Weapons map to grid columns 4-7
    const wIndex = textureIndex - 16;
    col = 4 + (wIndex % 4);
    row = Math.floor(wIndex / 4);
  }

  const uMin = col / totalCols;
  const uMax = (col + 1) / totalCols;
  const vMin = 1 - (row + 1) / totalRows;
  const vMax = 1 - row / totalRows;

  // Return UV mapping for a quad (4 vertices):
  return [
    uMin, vMin,
    uMax, vMin,
    uMin, vMax,
    uMax, vMax
  ];
}
