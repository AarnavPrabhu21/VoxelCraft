import * as THREE from 'three';
import { Chunk, CHUNK_SIZE, CHUNK_HEIGHT } from './chunk';
import { BlockType, BLOCKS, createTextureAtlas } from './block';
import { ImprovedNoise } from '../utils/noise';

export class World {
  private chunks = new Map<string, Chunk>();
  public seed: number;
  public isEmptyMode: boolean;
  public noise: ImprovedNoise;
  private scene: THREE.Scene;

  // Materials
  private textureAtlas: THREE.CanvasTexture;
  private opaqueMaterial: THREE.MeshLambertMaterial;
  private transparentMaterial: THREE.MeshLambertMaterial;

  // Meshing queues to prevent frame drops
  private chunkGenerationQueue: Chunk[] = [];
  private chunkMeshingQueue: Chunk[] = [];

  // Track player chunk location to optimize range updates
  private lastPlayerCX: number | null = null;
  private lastPlayerCZ: number | null = null;
  private lastRenderDistance: number | null = null;

  // Water Fluid Flow simulation variables
  private activeWater: { x: number; y: number; z: number; level: number }[] = [];
  private waterTickTimer = 0;
  private waterLifetimes = new Map<string, number>();

  // Active Torch Point Light sources
  private torchLights = new Map<string, THREE.PointLight>();
  
  // Global persistent block changes
  public onBlockChanged?: (x: number, y: number, z: number, type: BlockType) => void;
  public modifiedBlocks = new Map<string, BlockType>();

  public setChunksVisible(visible: boolean): void {
    this.chunks.forEach(chunk => {
      if (chunk.opaqueMesh) chunk.opaqueMesh.visible = visible;
      if (chunk.transparentMesh) chunk.transparentMesh.visible = visible;
    });
  }

  constructor(scene: THREE.Scene, seed: number = Math.random() * 10000, isEmptyMode: boolean = false) {
    this.scene = scene;
    this.seed = seed;
    this.isEmptyMode = isEmptyMode;
    this.noise = new ImprovedNoise(seed);

    // Initialize procedural texture atlas
    this.textureAtlas = createTextureAtlas();

    // Create materials (use MeshLambertMaterial so blocks respond dynamically to light cycles and shadows!)
    this.opaqueMaterial = new THREE.MeshLambertMaterial({
      map: this.textureAtlas,
      vertexColors: true,
      side: THREE.FrontSide
    });

    this.transparentMaterial = new THREE.MeshLambertMaterial({
      map: this.textureAtlas,
      vertexColors: true,
      transparent: true,
      side: THREE.FrontSide,
      alphaTest: 0.1, // So leaves/glass look clean
      depthWrite: true
    });
  }

  // Synchronously generate initial spawn area chunks so player lands on terrain immediately
  public generateSpawnChunks(): void {
    // Generate ALL zones that contain gameplay content so isSolid() works from startup:
    //   Spawn area:   cx -2..4,  cz -2..2
    //   Village zone: cx 7..12,  cz 7..12  (X: 112..192, Z: 112..192)
    //   Zombie zone:  cx -7..0,  cz 0..7   (X: -112..0,  Z: 0..112)
    //   City zone:    cx -14..-7,cz -14..-7 (X: -224..-112, Z: -224..-112)

    const ranges: [number, number, number, number][] = [
      [-4, 4, -3, 3],     // Spawn home area (Expanded to cover Hospital and Police)
      [7, 12, 7, 12],     // Village
      [-7, 0, 0, 7],      // Zombie zone
      [-14, -7, -14, -7], // Modern city
    ];

    // 1. Generate chunk data for all zones
    for (const [x0, x1, z0, z1] of ranges) {
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const key = this.getChunkKey(cx, cz);
          if (!this.chunks.has(key)) {
            const chunk = new Chunk(cx, cz, this);
            chunk.generate(this.noise);
            chunk.decorate();
            this.chunks.set(key, chunk);
          }
        }
      }
    }

    // 2. Build pre-made structures (house, car, pond, village, city features)
    if (!this.isEmptyMode) {
      this.buildSpawnStructures();
      this.buildHospital();
      this.buildPoliceStation();
    }

    // 3. Compile WebGL meshes for all zones
    for (const [x0, x1, z0, z1] of ranges) {
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const key = this.getChunkKey(cx, cz);
          const chunk = this.chunks.get(key);
          if (chunk) {
            this.rebuildChunkMeshes(chunk);
            chunk.isDirty = false;
          }
        }
      }
    }
  }

  public loadChunksAroundSync(x: number, z: number, radiusCh: number = 2): void {
    const centerCX = Math.floor(x / CHUNK_SIZE);
    const centerCZ = Math.floor(z / CHUNK_SIZE);
    for (let dx = -radiusCh; dx <= radiusCh; dx++) {
      for (let dz = -radiusCh; dz <= radiusCh; dz++) {
        const cx = centerCX + dx;
        const cz = centerCZ + dz;
        const key = this.getChunkKey(cx, cz);
        if (!this.chunks.has(key)) {
          const chunk = new Chunk(cx, cz, this);
          chunk.generate(this.noise);
          chunk.decorate();
          this.chunks.set(key, chunk);
          this.rebuildChunkMeshes(chunk);
          chunk.isDirty = false;
        }
      }
    }
  }

  // Pre-build a brick-wood house, a red sports car, and a sandbox water pond at spawn
  private buildSpawnStructures(): void {
    // Determine the ground level dynamically at center (0, 0)
    let houseY = 63;
    while (houseY > 0 && !this.isSolid(0, houseY, 0)) {
      houseY--;
    }
    // Fallback if ground Y is too low (e.g. ocean)
    if (houseY < 16) houseY = 32;

    // ==========================================
    // PHASE 1: CLEAR ALL AREAS (SAFE CLEARANCE)
    // ==========================================
    // Clear bungalow region and establish flat stone foundation
    // Clear up to Y = houseY + 13 to accommodate the massive sloped chappar roof!
    for (let x = -18; x <= 18; x++) {
      for (let z = -18; z <= 18; z++) {
        this.setBlock(x, houseY, z, BlockType.STONE);
        
        // Fill downwards to avoid floating
        let fillY = houseY - 1;
        while (fillY > 0 && !this.isSolid(x, fillY, z)) {
          this.setBlock(x, fillY, z, BlockType.STONE);
          fillY--;
        }

        for (let y = houseY + 1; y <= houseY + 13; y++) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    // Clear car driveway region
    for (let x = -22; x <= -16; x++) {
      for (let z = -6; z <= 6; z++) {
        this.setBlock(x, houseY, z, BlockType.STONE);
        
        // Fill downwards to avoid floating
        let fillY = houseY - 1;
        while (fillY > 0 && !this.isSolid(x, fillY, z)) {
          this.setBlock(x, fillY, z, BlockType.STONE);
          fillY--;
        }

        for (let y = houseY + 1; y <= houseY + 4; y++) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    // Clear crops garden region
    for (let x = 16; x <= 22; x++) {
      for (let z = -6; z <= 6; z++) {
        for (let y = houseY + 1; y <= houseY + 4; y++) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    // ==========================================
    // PHASE 2: GENERATE THE POND (Relocated to X=22, Z=22)
    // ==========================================
    let pondY = 63;
    while (pondY > 0 && !this.isSolid(22, pondY, 22)) {
      pondY--;
    }
    
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist <= 4.0) {
          const px = 22 + dx;
          const pz = 22 + dz;

          // Dig pond basin
          this.setBlock(px, pondY + 1, pz, BlockType.AIR);
          this.setBlock(px, pondY, pz, BlockType.AIR);

          if (dist <= 3.0) {
            this.setBlock(px, pondY - 1, pz, BlockType.WATER);
            this.setBlock(px, pondY - 2, pz, BlockType.SAND);
          } else {
            this.setBlock(px, pondY - 1, pz, BlockType.SAND); // Beach trim
          }
        }
      }
    }

    // ==========================================
    // PHASE 3: BUILD THE LUXURY BUNGALOW
    // ==========================================
    
    // A. Wall Foundation (Y = houseY + 1, Stone trim)
    for (let x = -15; x <= 15; x++) {
      for (let z = -15; z <= 15; z++) {
        const isOuterBorder = (x === -15 || x === 15 || z === -15 || z === 15);
        if (isOuterBorder) {
          const isCorner = (x === -15 || x === 15) && (z === -15 || z === 15);
          if (isCorner) {
            this.setBlock(x, houseY + 1, z, BlockType.WOOD);
          } else {
            this.setBlock(x, houseY + 1, z, BlockType.STONE); // Solid stone base trim
          }
        }
      }
    }

    // B. Walls and Windows (Y = houseY + 2 to houseY + 4)
    for (let y = houseY + 2; y <= houseY + 4; y++) {
      for (let x = -15; x <= 15; x++) {
        for (let z = -15; z <= 15; z++) {
          const isOuterBorder = (x === -15 || x === 15 || z === -15 || z === 15);
          if (isOuterBorder) {
            const isCorner = (x === -15 || x === 15) && (z === -15 || z === 15);
            if (isCorner) {
              this.setBlock(x, y, z, BlockType.WOOD); // Wood log columns
            } else {
              // Windows on sides (Z border and X border)
              const isWindow = (y === houseY + 3) && (x % 4 === 0 || z % 4 === 0);
              // Avoid doors and corners
              if (isWindow && x !== 0 && z !== 0 && x !== -1 && z !== 15) {
                this.setBlock(x, y, z, BlockType.GLASS);
                // Place flower box (leaves) under windows on outer side!
                if (z === 15) this.setBlock(x, y - 1, z + 1, BlockType.LEAVES);
                if (z === -15) this.setBlock(x, y - 1, z - 1, BlockType.LEAVES);
                if (x === 15) this.setBlock(x + 1, y - 1, z, BlockType.LEAVES);
                if (x === -15) this.setBlock(x - 1, y - 1, z, BlockType.LEAVES);
              } else {
                this.setBlock(x, y, z, BlockType.BRICK); // Solid bricks
              }
            }
          }
        }
      }
    }

    // C. Veranda / Covered Porch (X = -4 to 3, Z = 15 to 17)
    // Floor
    for (let x = -4; x <= 3; x++) {
      for (let z = 15; z <= 17; z++) {
        this.setBlock(x, houseY, z, BlockType.STONE); // stone porch floor
        this.setBlock(x, houseY + 1, z, BlockType.AIR);
        this.setBlock(x, houseY + 2, z, BlockType.AIR);
        this.setBlock(x, houseY + 3, z, BlockType.AIR);
      }
    }
    // Support pillars
    this.setBlock(-4, houseY + 1, 17, BlockType.WOOD);
    this.setBlock(-4, houseY + 2, 17, BlockType.WOOD);
    this.setBlock(-4, houseY + 3, 17, BlockType.WOOD);
    this.setBlock(3, houseY + 1, 17, BlockType.WOOD);
    this.setBlock(3, houseY + 2, 17, BlockType.WOOD);
    this.setBlock(3, houseY + 3, 17, BlockType.WOOD);
    // Porch canopy roof
    for (let x = -4; x <= 3; x++) {
      for (let z = 15; z <= 17; z++) {
        this.setBlock(x, houseY + 4, z, BlockType.WOOD);
      }
    }

    // D. Room Partition Dividers (Y = houseY + 1 to houseY + 4)
    for (let y = houseY + 1; y <= houseY + 4; y++) {
      for (let z = -14; z <= 14; z++) {
        if (z !== -11 && z !== 11 && z !== 0) { // Doorways
          this.setBlock(-7, y, z, BlockType.WOOD);
          this.setBlock(7, y, z, BlockType.WOOD);
        }
      }
      for (let x = -14; x <= 14; x++) {
        if (x !== -11 && x !== 11 && x !== 0) { // Doorways
          this.setBlock(x, y, -7, BlockType.WOOD);
          this.setBlock(x, y, 7, BlockType.WOOD);
        }
      }
    }

    // E. Front Double Doors (X = 0, Z = 15)
    this.setBlock(0, houseY + 1, 15, BlockType.AIR);
    this.setBlock(0, houseY + 2, 15, BlockType.AIR);
    this.setBlock(-1, houseY + 1, 15, BlockType.AIR);
    this.setBlock(-1, houseY + 2, 15, BlockType.AIR);

    // F. Pitched rustic sloped Chappar Roof (Layers Y = houseY + 5 to houseY + 11)
    // Tier 1: houseY + 5 (extends -17 to 17, -17 to 17 for a wide 2-block overhang!)
    for (let x = -17; x <= 17; x++) {
      for (let z = -17; z <= 17; z++) {
        this.setBlock(x, houseY + 5, z, BlockType.WOOD);
      }
    }
    // Tier 2: houseY + 6 (extends -14 to 14, -14 to 14)
    for (let x = -14; x <= 14; x++) {
      for (let z = -14; z <= 14; z++) {
        this.setBlock(x, houseY + 6, z, BlockType.WOOD);
      }
    }
    // Tier 3: houseY + 7 (extends -11 to 11, -11 to 11)
    for (let x = -11; x <= 11; x++) {
      for (let z = -11; z <= 11; z++) {
        this.setBlock(x, houseY + 7, z, BlockType.WOOD);
      }
    }
    // Tier 4: houseY + 8 (extends -8 to 8, -8 to 8)
    for (let x = -8; x <= 8; x++) {
      for (let z = -8; z <= 8; z++) {
        this.setBlock(x, houseY + 8, z, BlockType.WOOD);
      }
    }
    // Tier 5: houseY + 9 (extends -5 to 5, -5 to 5)
    for (let x = -5; x <= 5; x++) {
      for (let z = -5; z <= 5; z++) {
        this.setBlock(x, houseY + 9, z, BlockType.WOOD);
      }
    }
    // Tier 6: houseY + 10 (extends -2 to 2, -2 to 2)
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        this.setBlock(x, houseY + 10, z, BlockType.WOOD);
      }
    }
    // Tier 7: houseY + 11 (extends -1 to 1, -1 to 1)
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        this.setBlock(x, houseY + 11, z, BlockType.WOOD);
      }
    }

    // ==========================================
    // PHASE 4: FURNITURE AND ROOM LIGHTS
    // ==========================================
    // Fireplace in living room (with tall brick chimney piercing the Chappar roof peak!)
    this.setBlock(-4, houseY + 1, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 2, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 3, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 4, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 5, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 6, -2, BlockType.BRICK); // fireplace chimney stick!
    this.setBlock(-4, houseY + 7, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 8, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 9, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 10, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 11, -2, BlockType.BRICK);
    this.setBlock(-4, houseY + 12, -2, BlockType.BRICK); // pierces top of roof!
    this.setBlock(-4, houseY + 1, -1, BlockType.CANDLE);

    // Living Room Sofa & Table
    this.setBlock(-2, houseY + 1, 2, BlockType.BRICK); // Sofa left
    this.setBlock(-1, houseY + 1, 2, BlockType.BRICK); // Sofa center
    this.setBlock(0, houseY + 1, 2, BlockType.BRICK);  // Sofa right
    this.setBlock(-1, houseY + 1, 0, BlockType.WOOD);   // Central coffee table

    // Master Bed
    this.setBlock(-13, houseY + 1, -13, BlockType.BRICK);
    this.setBlock(-12, houseY + 1, -13, BlockType.BRICK);
    this.setBlock(-13, houseY + 1, -14, BlockType.GLASS);
    this.setBlock(-12, houseY + 1, -14, BlockType.GLASS);

    // Guest Bed
    this.setBlock(13, houseY + 1, -13, BlockType.BRICK);
    this.setBlock(13, houseY + 1, -14, BlockType.GLASS);

    // Kitchen & Dining (Watertight enclosed sink)
    this.setBlock(-14, houseY + 1, 11, BlockType.BRICK);
    this.setBlock(-14, houseY + 1, 12, BlockType.BRICK);
    this.setBlock(-14, houseY + 1, 14, BlockType.BRICK); // Back counter enclosing the sink!
    this.setBlock(-13, houseY + 1, 13, BlockType.BRICK);
    this.setBlock(-12, houseY + 1, 13, BlockType.BRICK);
    this.setBlock(-14, houseY + 1, 13, BlockType.WATER); // Sink

    // Library bookshelves
    this.setBlock(13, houseY + 1, 13, BlockType.WOOD);
    this.setBlock(13, houseY + 2, 13, BlockType.BRICK);
    this.setBlock(12, houseY + 1, 13, BlockType.BRICK);
    this.setBlock(12, houseY + 2, 13, BlockType.WOOD);

    // Torch light points
    this.setBlock(-10, houseY + 3, -14, BlockType.TORCH);
    this.setBlock(10, houseY + 3, -14, BlockType.TORCH);
    this.setBlock(-5, houseY + 3, 0, BlockType.TORCH);
    this.setBlock(5, houseY + 3, 0, BlockType.TORCH);
    this.setBlock(-10, houseY + 3, 14, BlockType.TORCH);
    this.setBlock(10, houseY + 3, 14, BlockType.TORCH);

    // ==========================================
    // PHASE 5: SPORTS CAR AND DRIVEWAY
    // ==========================================
    this.setBlock(-19, houseY + 1, -2, BlockType.COAL);
    this.setBlock(-17, houseY + 1, -2, BlockType.COAL);
    this.setBlock(-19, houseY + 1, 2, BlockType.COAL);
    this.setBlock(-17, houseY + 1, 2, BlockType.COAL);
    for (let x = -19; x <= -17; x++) {
      for (let z = -3; z <= 3; z++) {
        this.setBlock(x, houseY + 2, z, BlockType.BRICK);
      }
    }
    this.setBlock(-18, houseY + 3, 1, BlockType.GLASS);
    this.setBlock(-18, houseY + 3, 0, BlockType.BRICK);
    this.setBlock(-18, houseY + 3, -1, BlockType.BRICK);
    this.setBlock(-19, houseY + 2, -3, BlockType.STONE);
    this.setBlock(-17, houseY + 2, -3, BlockType.STONE);

    // ==========================================
    // PHASE 6: CONNECTING ESTATE HIGHWAY
    // ==========================================
    for (let x = 0; x <= 22; x++) {
      const t = x / 22;
      const z = Math.floor(THREE.MathUtils.lerp(15, 22, t));
      
      // Stop road 5.2 blocks away from pond center (22, 22) to avoid cutting sand border
      const distToPond = Math.sqrt((x - 22) * (x - 22) + (z - 22) * (z - 22));
      if (distToPond < 5.2) continue;

      let sy = houseY;
      while (sy > 0 && !this.isSolid(x, sy, z)) {
        sy--;
      }
      if (sy > 0) {
        this.setBlock(x, sy, z, BlockType.STONE);
        this.setBlock(x, sy + 1, z, BlockType.AIR);
        this.setBlock(x, sy + 2, z, BlockType.AIR);

        if (x % 5 === 0) {
          this.setBlock(x, sy + 1, z + 1, BlockType.WOOD);
          this.setBlock(x, sy + 2, z + 1, BlockType.WOOD);
          this.setBlock(x, sy + 3, z + 1, BlockType.CANDLE);
        }
      }
    }

    // ==========================================
    // PHASE 7: ESTATE CROPS GARDEN
    // ==========================================
    for (let x = 16; x <= 20; x++) {
      for (let z = -4; z <= 4; z++) {
        const isBorder = (x === 16 || x === 20 || z === -4 || z === 4);
        if (isBorder) {
          this.setBlock(x, houseY + 1, z, BlockType.WOOD);
        } else {
          this.setBlock(x, houseY, z, BlockType.SAND);
          if (x === 18 && z === 0) {
            this.setBlock(x, houseY + 1, z, BlockType.WATER);
          }
        }
        
        // Fill downwards
        let fillY = isBorder ? houseY : houseY - 1;
        while (fillY > 0 && !this.isSolid(x, fillY, z)) {
          this.setBlock(x, fillY, z, BlockType.DIRT);
          fillY--;
        }
      }
    }

    // ==========================================
    // PHASE 8: CONNECTING ROAD TO VILLAGE
    // ==========================================
    // A paved stone pathway going from the bungalow front porch (0, 15) to the village entrance (45, 0)
    for (let x = 0; x <= 45; x++) {
      const t = x / 45;
      const z = Math.floor(THREE.MathUtils.lerp(15, 0, t));
      
      let sy = houseY;
      while (sy > 0 && !this.isSolid(x, sy, z)) {
        sy--;
      }
      if (sy > 0) {
        this.setBlock(x, sy, z, BlockType.STONE);
        this.setBlock(x, sy + 1, z, BlockType.AIR);
        this.setBlock(x, sy + 2, z, BlockType.AIR);
      }
    }

    // Build the village structures
    this.buildVillage();
  }

  // Pre-build a rustic village at coordinate offset (55, 0)
  private buildVillage(): void {
    let villageY = 63;
    while (villageY > 0 && !this.isSolid(55, villageY, 0)) {
      villageY--;
    }
    if (villageY < 16) villageY = 32;

    // A. Clear village area (X = 40 to 70, Z = -14 to 14)
    for (let x = 40; x <= 70; x++) {
      for (let z = -14; z <= 14; z++) {
        // Flatten ground to villageY (Grass) and fill downwards to avoid floating
        this.setBlock(x, villageY, z, BlockType.GRASS);
        let fillY = villageY - 1;
        while (fillY > 0 && !this.isSolid(x, fillY, z)) {
          this.setBlock(x, fillY, z, BlockType.DIRT);
          fillY--;
        }

        for (let y = villageY + 1; y <= villageY + 7; y++) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    // B. Pave gravel pathways (using STONE blocks) from well (55, 0) to houses
    for (let x = 46; x <= 64; x++) {
      this.setBlock(x, villageY, 0, BlockType.STONE); // main East-West road
    }
    for (let z = -8; z <= 8; z++) {
      this.setBlock(55, villageY, z, BlockType.STONE); // main North-South road
    }

    // C. Center Village Well (X = 55, Z = 0)
    // 3x3 stone border, middle is water
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const isBorder = (dx !== 0 || dz !== 0);
        if (isBorder) {
          this.setBlock(55 + dx, villageY + 1, 0 + dz, BlockType.STONE);
        } else {
          this.setBlock(55, villageY, 0, BlockType.WATER); // Well water
          this.setBlock(55, villageY - 1, 0, BlockType.STONE); // Bottom
        }
      }
    }
    // Corner posts
    this.setBlock(54, villageY + 2, -1, BlockType.WOOD);
    this.setBlock(54, villageY + 3, -1, BlockType.WOOD);
    this.setBlock(56, villageY + 2, -1, BlockType.WOOD);
    this.setBlock(56, villageY + 3, -1, BlockType.WOOD);
    this.setBlock(54, villageY + 2, 1, BlockType.WOOD);
    this.setBlock(54, villageY + 3, 1, BlockType.WOOD);
    this.setBlock(56, villageY + 2, 1, BlockType.WOOD);
    this.setBlock(56, villageY + 3, 1, BlockType.WOOD);
    // Well roof
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        this.setBlock(55 + dx, villageY + 4, 0 + dz, BlockType.WOOD);
      }
    }

    // D. Village House 1 (North-East: X = 60, Z = 6) - Planks house
    const h1x = 60;
    const h1z = 6;
    // Foundation
    for (let x = h1x; x < h1x + 5; x++) {
      for (let z = h1z; z < h1z + 5; z++) {
        this.setBlock(x, villageY, z, BlockType.STONE);
        for (let y = villageY + 1; y <= villageY + 3; y++) {
          const isWall = (x === h1x || x === h1x + 4 || z === h1z || z === h1z + 4);
          if (isWall) {
            this.setBlock(x, y, z, BlockType.WOOD);
          }
        }
      }
    }
    // Roof
    for (let x = h1x - 1; x <= h1x + 5; x++) {
      for (let z = h1z - 1; z <= h1z + 5; z++) {
        this.setBlock(x, villageY + 4, z, BlockType.LEAVES); // green thatched look
      }
    }
    // Door and window
    this.setBlock(h1x + 2, villageY + 1, h1z + 4, BlockType.AIR); // Doorway facing south road
    this.setBlock(h1x + 2, villageY + 2, h1z + 4, BlockType.AIR);
    this.setBlock(h1x, villageY + 2, h1z + 2, BlockType.GLASS); // window
    this.setBlock(h1x + 4, villageY + 2, h1z + 2, BlockType.GLASS); // window
    // Interior furniture
    this.setBlock(h1x + 1, villageY + 1, h1z + 1, BlockType.CANDLE); // Reading light

    // E. Village House 2 (South-West: X = 46, Z = -10) - Brick house
    const h2x = 46;
    const h2z = -10;
    for (let x = h2x; x < h2x + 5; x++) {
      for (let z = h2z; z < h2z + 5; z++) {
        this.setBlock(x, villageY, z, BlockType.STONE);
        for (let y = villageY + 1; y <= villageY + 3; y++) {
          const isWall = (x === h2x || x === h2x + 4 || z === h2z || z === h2z + 4);
          if (isWall) {
            this.setBlock(x, y, z, BlockType.BRICK);
          }
        }
      }
    }
    // Roof
    for (let x = h2x - 1; x <= h2x + 5; x++) {
      for (let z = h2z - 1; z <= h2z + 5; z++) {
        this.setBlock(x, villageY + 4, z, BlockType.WOOD);
      }
    }
    // Door and window
    this.setBlock(h2x + 2, villageY + 1, h2z, BlockType.AIR); // Doorway facing north road
    this.setBlock(h2x + 2, villageY + 2, h2z, BlockType.AIR);
    this.setBlock(h2x, villageY + 2, h2z + 2, BlockType.GLASS);
    this.setBlock(h2x + 4, villageY + 2, h2z + 2, BlockType.GLASS);
    this.setBlock(h2x + 1, villageY + 1, h2z + 3, BlockType.CANDLE);

    // F. Village House 3 (North-West: X = 46, Z = 6) - Stone house
    const h3x = 46;
    const h3z = 6;
    for (let x = h3x; x < h3x + 5; x++) {
      for (let z = h3z; z < h3z + 5; z++) {
        this.setBlock(x, villageY, z, BlockType.STONE);
        for (let y = villageY + 1; y <= villageY + 3; y++) {
          const isWall = (x === h3x || x === h3x + 4 || z === h3z || z === h3z + 4);
          if (isWall) {
            this.setBlock(x, y, z, BlockType.STONE);
          }
        }
      }
    }
    // Roof
    for (let x = h3x - 1; x <= h3x + 5; x++) {
      for (let z = h3z - 1; z <= h3z + 5; z++) {
        this.setBlock(x, villageY + 4, z, BlockType.LEAVES);
      }
    }
    // Door and window
    this.setBlock(h3x + 2, villageY + 1, h3z + 4, BlockType.AIR); // Doorway facing south road
    this.setBlock(h3x + 2, villageY + 2, h3z + 4, BlockType.AIR);
    this.setBlock(h3x, villageY + 2, h3z + 2, BlockType.GLASS);
    this.setBlock(h3x + 4, villageY + 2, h3z + 2, BlockType.GLASS);
    this.setBlock(h3x + 1, villageY + 1, h3z + 1, BlockType.CANDLE);

    // G. Village Crops Farm (South-East: X = 60, Z = -10)
    const fx = 60;
    const fz = -10;
    for (let x = fx; x < fx + 5; x++) {
      for (let z = fz; z < fz + 5; z++) {
        const isBorder = (x === fx || x === fx + 4 || z === fz || z === fz + 4);
        if (isBorder) {
          this.setBlock(x, villageY + 1, z, BlockType.WOOD); // fencing
        } else {
          this.setBlock(x, villageY, z, BlockType.SAND);
          if (x === fx + 2 && z === fz + 2) {
            this.setBlock(x, villageY + 1, z, BlockType.WATER); // central water
          } else {
            this.setBlock(x, villageY + 1, z, BlockType.LEAVES); // crops
          }
        }
      }
    }

    // H. Spawn extra torches around the roads
    this.setBlock(55, villageY + 1, -2, BlockType.TORCH);
    this.setBlock(55, villageY + 1, 2, BlockType.TORCH);
    this.setBlock(45, villageY + 1, 0, BlockType.TORCH);
    this.setBlock(65, villageY + 1, 0, BlockType.TORCH);
  }

  // Convert global coordinates to chunk key "cx,cz"
  private getChunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  public isChunkLoaded(x: number, z: number): boolean {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    return this.chunks.has(this.getChunkKey(cx, cz));
  }

  public getBlock(x: number, y: number, z: number, forMeshing: boolean = false): BlockType {
    if (y < 0 || y >= CHUNK_HEIGHT) return BlockType.AIR;

    const key = `${x},${y},${z}`;
    if (this.modifiedBlocks.has(key)) {
      return this.modifiedBlocks.get(key) as BlockType;
    }

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);

    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (!chunk || !chunk.isGenerated) {
      if (forMeshing && y <= 15) {
        return BlockType.WATER;
      }
      return BlockType.AIR;
    }

    // Local coordinates inside chunk
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

    return chunk.getBlockLocal(lx, y, lz);
  }

  public getTopBlock(x: number, z: number): BlockType {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

    // Fast top-down scan starting from Y=65 down to 1
    for (let y = 65; y >= 1; y--) {
      const key = `${x},${y},${z}`;
      if (this.modifiedBlocks.has(key)) {
        const bt = this.modifiedBlocks.get(key) as BlockType;
        if (bt !== BlockType.AIR) return bt;
      } else if (chunk && chunk.isGenerated) {
        const bt = chunk.getBlockLocal(lx, y, lz);
        if (bt !== BlockType.AIR) return bt;
      }
    }
    return BlockType.AIR;
  }

  public isSolid(x: number, y: number, z: number): boolean {
    const block = this.getBlock(x, y, z);
    return BLOCKS[block]?.solid ?? false;
  }

  public setBlock(x: number, y: number, z: number, type: BlockType, isFlow: boolean = false, isRemote: boolean = false): void {
    if (y < 0 || y >= CHUNK_HEIGHT) return;

    const key = `${x},${y},${z}`;
    this.modifiedBlocks.set(key, type);

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);

    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (!chunk) return;

    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

    // Clean up any existing light at this block location
    const lightKey = `${x},${y},${z}`;
    const oldLight = this.torchLights.get(lightKey);
    if (oldLight) {
      this.scene.remove(oldLight);
      this.torchLights.delete(lightKey);
    }

    chunk.setBlockLocal(lx, y, lz, type);

    // If placing a Torch block, spawn a point light
    if (type === BlockType.TORCH) {
      const light = new THREE.PointLight(0xffa834, 2.3, 15);
      light.position.set(x + 0.5, y + 0.55, z + 0.5);
      this.scene.add(light);
      this.torchLights.set(lightKey, light);
    } else if (type === BlockType.CANDLE) {
      // Candle light is very much brighter than a torch (intensity 6.5, distance 30)
      const light = new THREE.PointLight(0xffecd1, 6.5, 30);
      light.position.set(x + 0.5, y + 0.55, z + 0.5);
      this.scene.add(light);
      this.torchLights.set(lightKey, light);
    }

    // If update is on a border, dirty the adjacent chunk to update border faces
    if (lx === 0) this.dirtyChunk(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.dirtyChunk(cx + 1, cz);
    if (lz === 0) this.dirtyChunk(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.dirtyChunk(cx, cz + 1);

    // Immediately queue remesh
    this.queueRemesh(chunk);

    // Track water block lifetimes for dynamic evaporation
    if (type === BlockType.WATER) {
      this.waterLifetimes.set(key, 2.0); // 2 seconds evaporation timeout
    } else {
      this.waterLifetimes.delete(key);
    }

    // Dynamic water flow update triggers
    if (type === BlockType.WATER) {
      if (!isFlow) {
        this.activeWater.push({ x, y, z, level: 5 });
      }
    } else if (type === BlockType.AIR) {
      // Check neighbors to propagate adjacent water flows
      const neighbors = [
        { x: x + 1, y, z },
        { x: x - 1, y, z },
        { x, y, z: z + 1 },
        { x, y, z: z - 1 },
        { x, y: y + 1, z }
      ];
      for (const n of neighbors) {
        if (this.getBlock(n.x, n.y, n.z) === BlockType.WATER) {
          this.activeWater.push({ x: n.x, y: n.y, z: n.z, level: 5 });
        }
      }
    }

    // Fire multiplayer sync callback
    if (this.onBlockChanged && !isFlow && !isRemote) {
      this.onBlockChanged(x, y, z, type);
    }
  }

  private dirtyChunk(cx: number, cz: number): void {
    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (chunk) {
      chunk.isDirty = true;
      this.queueRemesh(chunk);
    }
  }

  private queueRemesh(chunk: Chunk): void {
    if (!this.chunkMeshingQueue.includes(chunk)) {
      this.chunkMeshingQueue.push(chunk);
    }
  }

  // Dynamic chunk loading and unloading based on player coordinates
  public update(playerPosition: THREE.Vector3, renderDistance: number): void {
    const playerCX = Math.floor(playerPosition.x / CHUNK_SIZE);
    const playerCZ = Math.floor(playerPosition.z / CHUNK_SIZE);

    // Only recalculate active chunks when player moves to a new chunk or render distance changes
    if (playerCX !== this.lastPlayerCX || playerCZ !== this.lastPlayerCZ || renderDistance !== this.lastRenderDistance) {
      this.lastPlayerCX = playerCX;
      this.lastPlayerCZ = playerCZ;
      this.lastRenderDistance = renderDistance;

      const activeKeys = new Set<string>();

      // 1. Identify and create chunks in range
      for (let dx = -renderDistance; dx <= renderDistance; dx++) {
        for (let dz = -renderDistance; dz <= renderDistance; dz++) {
          const cx = playerCX + dx;
          const cz = playerCZ + dz;
          const key = this.getChunkKey(cx, cz);
          activeKeys.add(key);

          if (!this.chunks.has(key)) {
            const chunk = new Chunk(cx, cz, this);
            this.chunks.set(key, chunk);
            this.chunkGenerationQueue.push(chunk);
          }
        }
      }

      // 2. Unload chunks out of range
      for (const [key, chunk] of this.chunks.entries()) {
        if (!activeKeys.has(key)) {
          this.unloadChunk(chunk);
          this.chunks.delete(key);
        }
      }
    }

    // 3. Process queues incrementally to maintain 60FPS
    this.processQueues();
  }

  private unloadChunk(chunk: Chunk): void {
    if (chunk.opaqueMesh) {
      this.scene.remove(chunk.opaqueMesh);
      chunk.opaqueMesh.geometry.dispose();
      chunk.opaqueMesh = null;
    }
    if (chunk.transparentMesh) {
      this.scene.remove(chunk.transparentMesh);
      chunk.transparentMesh.geometry.dispose();
      chunk.transparentMesh = null;
    }

    // Clean up any torch lights inside the unloaded chunk coordinates
    const minX = chunk.x * CHUNK_SIZE;
    const maxX = minX + CHUNK_SIZE;
    const minZ = chunk.z * CHUNK_SIZE;
    const maxZ = minZ + CHUNK_SIZE;

    for (const [key, light] of this.torchLights.entries()) {
      const coords = key.split(',').map(Number);
      if (coords[0] >= minX && coords[0] < maxX && coords[2] >= minZ && coords[2] < maxZ) {
        this.scene.remove(light);
        this.torchLights.delete(key);
      }
    }

    // Remove from queues if present
    this.chunkGenerationQueue = this.chunkGenerationQueue.filter(c => c !== chunk);
    this.chunkMeshingQueue = this.chunkMeshingQueue.filter(c => c !== chunk);
  }

  private processQueues(): void {
    // Process up to 3 terrain generations per frame
    let genCount = 0;
    while (this.chunkGenerationQueue.length > 0 && genCount < 3) {
      const chunk = this.chunkGenerationQueue.shift()!;
      chunk.generate(this.noise);
      chunk.decorate();
      this.queueRemesh(chunk);
      genCount++;
    }

    // Process up to 3 chunk meshings per frame
    let meshCount = 0;
    while (this.chunkMeshingQueue.length > 0 && meshCount < 3) {
      const chunk = this.chunkMeshingQueue.shift()!;
      if (chunk.isDirty && chunk.isGenerated) {
        this.rebuildChunkMeshes(chunk);
        chunk.isDirty = false;
      }
      meshCount++;
    }
  }

  private rebuildChunkMeshes(chunk: Chunk): void {
    // Rebuild Solid Geometry
    const opaqueGeo = chunk.buildGeometry(false);
    if (opaqueGeo.getAttribute('position').count > 0) {
      if (chunk.opaqueMesh) {
        chunk.opaqueMesh.geometry.dispose();
        chunk.opaqueMesh.geometry = opaqueGeo;
      } else {
        chunk.opaqueMesh = new THREE.Mesh(opaqueGeo, this.opaqueMaterial);
        chunk.opaqueMesh.name = `chunk-opaque-${chunk.x}-${chunk.z}`;
        chunk.opaqueMesh.matrixAutoUpdate = false;
        chunk.opaqueMesh.updateMatrix();
        chunk.opaqueMesh.receiveShadow = true;
        this.scene.add(chunk.opaqueMesh);
      }
    } else {
      if (chunk.opaqueMesh) {
        this.scene.remove(chunk.opaqueMesh);
        chunk.opaqueMesh.geometry.dispose();
        chunk.opaqueMesh = null;
      }
      opaqueGeo.dispose();
    }

    // Rebuild Transparent Geometry
    const transparentGeo = chunk.buildGeometry(true);
    if (transparentGeo.getAttribute('position').count > 0) {
      if (chunk.transparentMesh) {
        chunk.transparentMesh.geometry.dispose();
        chunk.transparentMesh.geometry = transparentGeo;
      } else {
        chunk.transparentMesh = new THREE.Mesh(transparentGeo, this.transparentMaterial);
        chunk.transparentMesh.name = `chunk-transparent-${chunk.x}-${chunk.z}`;
        chunk.transparentMesh.matrixAutoUpdate = false;
        chunk.transparentMesh.updateMatrix();
        chunk.transparentMesh.receiveShadow = true;
        this.scene.add(chunk.transparentMesh);
      }
    } else {
      if (chunk.transparentMesh) {
        this.scene.remove(chunk.transparentMesh);
        chunk.transparentMesh.geometry.dispose();
        chunk.transparentMesh = null;
      }
      transparentGeo.dispose();
    }
  }

  // DDA (Digital Differential Analysis) Voxel Raycasting
  public raycast(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number = 6
  ): {
    hit: boolean;
    point: THREE.Vector3; // Block coordinates
    normal: THREE.Vector3; // Normal vector of hit face
    blockType: BlockType;
  } | null {
    // Current block coordinates
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const dx = direction.x;
    const dy = direction.y;
    const dz = direction.z;

    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;

    // Distances along ray to next voxel boundary
    let tMaxX = dx === 0 ? Infinity : ((dx > 0 ? Math.floor(origin.x) + 1 : Math.ceil(origin.x) - 1) - origin.x) / dx;
    let tMaxY = dy === 0 ? Infinity : ((dy > 0 ? Math.floor(origin.y) + 1 : Math.ceil(origin.y) - 1) - origin.y) / dy;
    let tMaxZ = dz === 0 ? Infinity : ((dz > 0 ? Math.floor(origin.z) + 1 : Math.ceil(origin.z) - 1) - origin.z) / dz;

    // Travel distance for one block unit along ray
    const tDeltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
    const tDeltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
    const tDeltaZ = dz === 0 ? Infinity : Math.abs(1 / dz);

    let normX = 0;
    let normY = 0;
    let normZ = 0;

    let t = 0;

    while (t < maxDistance) {
      // Check if we hit a solid block (excluding Water/Air)
      const block = this.getBlock(x, y, z);
      if (block !== BlockType.AIR && block !== BlockType.WATER) {
        return {
          hit: true,
          point: new THREE.Vector3(x, y, z),
          normal: new THREE.Vector3(normX, normY, normZ),
          blockType: block
        };
      }

      // Step to next voxel
      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          t = tMaxX;
          tMaxX += tDeltaX;
          x += stepX;
          normX = -stepX;
          normY = 0;
          normZ = 0;
        } else {
          t = tMaxZ;
          tMaxZ += tDeltaZ;
          z += stepZ;
          normX = 0;
          normY = 0;
          normZ = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          t = tMaxY;
          tMaxY += tDeltaY;
          y += stepY;
          normX = 0;
          normY = -stepY;
          normZ = 0;
        } else {
          t = tMaxZ;
          tMaxZ += tDeltaZ;
          z += stepZ;
          normX = 0;
          normY = 0;
          normZ = -stepZ;
        }
      }
    }

    return null;
  }

  // Dynamic pixel-level water ripples animation in the texture atlas
  public animateWater(time: number): void {
    const canvas = this.textureAtlas.image as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Water is at Slot 13: col = 1, row = 3 (x: [16..31], y: [48..63])
    ctx.fillStyle = 'rgba(40, 80, 200, 0.6)';
    ctx.fillRect(16, 48, 16, 16);

    // Draw shifting wave pixels
    ctx.fillStyle = 'rgba(100, 160, 255, 0.8)';
    const speed = time * 2.2;
    for (let i = 0; i < 6; i++) {
      const offset = (i * 2.6 + speed) % 16;
      const wx = Math.floor(offset);
      const wy = Math.floor(((Math.sin(speed + i * 1.3) * 3) + 8) % 16);
      ctx.fillRect(16 + wx, 48 + wy, 2, 1);
    }

    this.textureAtlas.needsUpdate = true;
  }

  // Water Physics Tick Simulation: propagates water horizontally/downward
  public tickWater(dt: number): void {
    // 1. Evaporate expired water blocks (placed by player or flowed)
    if (this.waterLifetimes.size > 0) {
      const toEvaporate: string[] = [];
      for (const [key, lifetime] of this.waterLifetimes.entries()) {
        const newLifetime = lifetime - dt;
        if (newLifetime <= 0) {
          toEvaporate.push(key);
        } else {
          this.waterLifetimes.set(key, newLifetime);
        }
      }
      for (const key of toEvaporate) {
        this.waterLifetimes.delete(key);
        const [x, y, z] = key.split(',').map(Number);
        if (this.getBlock(x, y, z) === BlockType.WATER) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    this.waterTickTimer += dt;
    if (this.waterTickTimer < 0.16) return; // Tick ~6 times per second
    this.waterTickTimer = 0;

    if (this.activeWater.length === 0) return;

    const nextQueue: { x: number; y: number; z: number; level: number }[] = [];
    const visited = new Set<string>();

    for (const w of this.activeWater) {
      const key = `${w.x},${w.y},${w.z}`;
      if (visited.has(key)) continue;
      visited.add(key);

      // Verify the target block is still water
      if (this.getBlock(w.x, w.y, w.z) !== BlockType.WATER) continue;

      // 1. Check straight down (water remains 1x1 column, no horizontal spreading)
      const belowType = this.getBlock(w.x, w.y - 1, w.z);
      if (belowType === BlockType.AIR) {
        this.setBlock(w.x, w.y - 1, w.z, BlockType.WATER, true);
        nextQueue.push({ x: w.x, y: w.y - 1, z: w.z, level: 5 });
      }
    }

    this.activeWater = nextQueue;
  }

  // Pre-build a beautiful Hospital at offset (-60, -30)
  private buildHospital(): void {
    let hospitalY = 63;
    while (hospitalY > 0 && !this.isSolid(-60, hospitalY, -30)) {
      hospitalY--;
    }
    if (hospitalY < 16) hospitalY = 32;

    const hx = -60;
    const hz = -30;

    // 1. Clear 11x11 area and fill downwards
    for (let x = hx - 5; x <= hx + 5; x++) {
      for (let z = hz - 5; z <= hz + 5; z++) {
        this.setBlock(x, hospitalY, z, BlockType.SNOW);
        
        let fillY = hospitalY - 1;
        while (fillY > 0 && !this.isSolid(x, fillY, z)) {
          this.setBlock(x, fillY, z, BlockType.STONE);
          fillY--;
        }

        for (let y = hospitalY + 1; y <= hospitalY + 7; y++) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    // 2. Build walls (height 5) using SNOW (white)
    for (let y = hospitalY + 1; y <= hospitalY + 5; y++) {
      for (let x = hx - 4; x <= hx + 4; x++) {
        for (let z = hz - 4; z <= hz + 4; z++) {
          const isWall = (x === hx - 4 || x === hx + 4 || z === hz - 4 || z === hz + 4);
          if (isWall) {
            const isDoor = (x === hx + 4 && (z === hz || z === hz + 1) && y <= hospitalY + 2);
            const isWindow = (y === hospitalY + 3) && ((x % 3 === 0) || (z % 3 === 0)) && !isDoor;
            
            if (isDoor) {
              this.setBlock(x, y, z, BlockType.AIR);
            } else if (isWindow) {
              this.setBlock(x, y, z, BlockType.GLASS);
            } else {
              this.setBlock(x, y, z, BlockType.SNOW);
            }
          }
        }
      }
    }

    // 3. Flat roof
    for (let x = hx - 4; x <= hx + 4; x++) {
      for (let z = hz - 4; z <= hz + 4; z++) {
        this.setBlock(x, hospitalY + 5, z, BlockType.SNOW);
      }
    }

    // 4. Red Cross sign on the Front wall (facing East)
    const fx = hx + 4;
    this.setBlock(fx + 1, hospitalY + 3, hz, BlockType.BRICK);
    this.setBlock(fx + 1, hospitalY + 3, hz - 1, BlockType.BRICK);
    this.setBlock(fx + 1, hospitalY + 3, hz + 1, BlockType.BRICK);
    this.setBlock(fx + 1, hospitalY + 2, hz, BlockType.BRICK);
    this.setBlock(fx + 1, hospitalY + 4, hz, BlockType.BRICK);

    // 5. Medical Beds inside
    this.setBlock(hx - 2, hospitalY + 1, hz - 2, BlockType.SNOW);
    this.setBlock(hx - 2, hospitalY + 1, hz - 3, BlockType.BRICK);
    
    this.setBlock(hx - 2, hospitalY + 1, hz + 2, BlockType.SNOW);
    this.setBlock(hx - 2, hospitalY + 1, hz + 1, BlockType.BRICK);

    this.setBlock(hx + 2, hospitalY + 1, hz - 2, BlockType.CANDLE);
    this.setBlock(hx + 2, hospitalY + 1, hz + 2, BlockType.CANDLE);
  }

  // Pre-build a majestic Police Station at offset (-60, 30)
  private buildPoliceStation(): void {
    let policeY = 63;
    while (policeY > 0 && !this.isSolid(-60, policeY, 30)) {
      policeY--;
    }
    if (policeY < 16) policeY = 32;

    const px = -60;
    const pz = 30;

    // 1. Clear 11x11 area and fill downwards
    for (let x = px - 5; x <= px + 5; x++) {
      for (let z = pz - 5; z <= pz + 5; z++) {
        this.setBlock(x, policeY, z, BlockType.STONE);
        
        let fillY = policeY - 1;
        while (fillY > 0 && !this.isSolid(x, fillY, z)) {
          this.setBlock(x, fillY, z, BlockType.STONE);
          fillY--;
        }

        for (let y = policeY + 1; y <= policeY + 7; y++) {
          this.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }

    // 2. Build walls (height 5) using STONE (gray) and DIAMOND (blue)
    for (let y = policeY + 1; y <= policeY + 5; y++) {
      for (let x = px - 4; x <= px + 4; x++) {
        for (let z = pz - 4; z <= pz + 4; z++) {
          const isWall = (x === px - 4 || x === px + 4 || z === pz - 4 || z === pz + 4);
          if (isWall) {
            const isDoor = (x === px + 4 && (z === pz || z === pz + 1) && y <= policeY + 2);
            const isWindow = (y === policeY + 3) && ((x % 3 === 0) || (z % 3 === 0)) && !isDoor;
            const isBlueBand = (y === policeY + 2) && !isDoor;

            if (isDoor) {
              this.setBlock(x, y, z, BlockType.AIR);
            } else if (isWindow) {
              this.setBlock(x, y, z, BlockType.GLASS);
            } else if (isBlueBand) {
              this.setBlock(x, y, z, BlockType.DIAMOND);
            } else {
              this.setBlock(x, y, z, BlockType.STONE);
            }
          }
        }
      }
    }

    // 3. Flat roof
    for (let x = px - 4; x <= px + 4; x++) {
      for (let z = pz - 4; z <= pz + 4; z++) {
        this.setBlock(x, policeY + 5, z, BlockType.STONE);
      }
    }

    // 4. Blue beacon alarm siren tower on top center
    this.setBlock(px, policeY + 6, pz, BlockType.DIAMOND);
    this.setBlock(px, policeY + 7, pz, BlockType.TORCH);

    // 5. Jail cells inside (Security Glass pane dividers)
    for (let y = policeY + 1; y <= policeY + 4; y++) {
      this.setBlock(px - 1, y, pz - 2, BlockType.GLASS);
      this.setBlock(px - 2, y, pz - 2, BlockType.GLASS);
    }
    this.setBlock(px - 3, policeY + 1, pz - 3, BlockType.WOOD);

    this.setBlock(px + 2, policeY + 1, pz - 2, BlockType.CANDLE);
    this.setBlock(px + 2, policeY + 1, pz + 2, BlockType.CANDLE);
  }

  // Clean up all resources
  public dispose(): void {
    for (const chunk of this.chunks.values()) {
      this.unloadChunk(chunk);
    }
    this.chunks.clear();
    this.textureAtlas.dispose();
    this.opaqueMaterial.dispose();
    this.transparentMaterial.dispose();
  }
}
