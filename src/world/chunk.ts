import * as THREE from 'three';
import { BlockType, BLOCKS, getFaceUVs } from './block';
import { ImprovedNoise } from '../utils/noise';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64;
export const WATER_LEVEL = 15;

export interface IWorld {
  getBlock(x: number, y: number, z: number): BlockType;
  isSolid(x: number, y: number, z: number): boolean;
  modifiedBlocks: Map<string, BlockType>;
}

export class Chunk {
  public x: number; // Chunk coordinate X
  public z: number; // Chunk coordinate Z
  public blocks: Uint8Array;
  private world: IWorld;
  
  public opaqueMesh: THREE.Mesh | null = null;
  public transparentMesh: THREE.Mesh | null = null;
  
  public isDirty: boolean = false;
  public isGenerated: boolean = false;

  constructor(x: number, z: number, world: IWorld) {
    this.x = x;
    this.z = z;
    this.world = world;
    this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  }

  // Flattened index
  public getIndex(lx: number, ly: number, lz: number): number {
    return lx + ly * CHUNK_SIZE + lz * CHUNK_SIZE * CHUNK_HEIGHT;
  }

  public getBlockLocal(lx: number, ly: number, lz: number): BlockType {
    if (lx < 0 || lx >= CHUNK_SIZE || ly < 0 || ly >= CHUNK_HEIGHT || lz < 0 || lz >= CHUNK_SIZE) {
      return BlockType.AIR;
    }
    return this.blocks[this.getIndex(lx, ly, lz)] as BlockType;
  }

  public setBlockLocal(lx: number, ly: number, lz: number, type: BlockType): void {
    if (lx >= 0 && lx < CHUNK_SIZE && ly >= 0 && ly < CHUNK_HEIGHT && lz >= 0 && lz < CHUNK_SIZE) {
      const idx = this.getIndex(lx, ly, lz);
      if (this.blocks[idx] !== type) {
        this.blocks[idx] = type;
        this.isDirty = true;
      }
    }
  }

  // Populate blocks array with procedural terrain
  public generate(noise: ImprovedNoise): void {
    const worldXOffset = this.x * CHUNK_SIZE;
    const worldZOffset = this.z * CHUNK_SIZE;

    // First pass: Generate heightmap, surface layers, stone, and water
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = worldXOffset + lx;
        const wz = worldZOffset + lz;

        // FBM 2D height noise
        // Scale frequency to make smooth hills
        const heightNoise = noise.fbm2D(wx * 0.008, wz * 0.008, 4, 0.5, 2.0);
        let surfaceHeight = Math.floor((heightNoise + 1) * 17 + 10);

        // Flatten the region X:100-200, Z:100-200 for the Village Zone
        if (wx >= 100 && wx <= 200 && wz >= 100 && wz <= 200) {
          surfaceHeight = 35;
        }

        // Flatten the region X:-200 to -100, Z:-200 to -100 for the Modern City Zone
        if (wx >= -200 && wx <= -100 && wz >= -200 && wz <= -100) {
          surfaceHeight = 35;
        }

        // Flatten the region X:-100 to -10, Z:10 to 100 for the Zombie Zone
        if (wx >= -100 && wx <= -10 && wz >= 10 && wz <= 100) {
          surfaceHeight = 35;
        }

        for (let ly = 0; ly < CHUNK_HEIGHT; ly++) {
          let blockType: BlockType = BlockType.AIR;

          if (ly === 0) {
            // Bedrock layer
            blockType = BlockType.STONE;
          } else if (ly < surfaceHeight - 4) {
            // Deep underground is stone
            blockType = BlockType.STONE;

            // Caves: 3D noise check
            const caveNoise = noise.noise3D(wx * 0.05, ly * 0.08, wz * 0.05);
            if (caveNoise > 0.4 && ly < 30) {
              blockType = BlockType.AIR;
            } else {
              // Procedural Ore veins inside stone
              const oreRand = Math.random();
              if (oreRand < 0.015 && ly < 12) {
                blockType = BlockType.DIAMOND;
              } else if (oreRand < 0.04 && ly < 32) {
                blockType = BlockType.IRON;
              } else if (oreRand < 0.08 && ly < 45) {
                blockType = BlockType.COAL;
              }
            }
          } else if (ly < surfaceHeight) {
            // Sub-surface dirt
            blockType = BlockType.DIRT;
          } else if (ly === surfaceHeight) {
            // Surface block
            if (wx >= -200 && wx <= -100 && wz >= -200 && wz <= -100) {
              blockType = BlockType.STONE; // concrete streets!
            } else if (wx >= -100 && wx <= -10 && wz >= 10 && wz <= 100) {
              blockType = BlockType.DIRT; // barren dirt wasteland for Zombie Zone!
            } else if (surfaceHeight <= WATER_LEVEL + 1) {
              // Sand beaches near water
              blockType = BlockType.SAND;
            } else {
              blockType = BlockType.GRASS;
            }
          } else if (ly <= WATER_LEVEL) {
            // Fill water up to WATER_LEVEL
            blockType = BlockType.WATER;
          }

          this.blocks[this.getIndex(lx, ly, lz)] = blockType;
        }
      }
    }

    // Overlay any globally modified blocks for this chunk
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = worldXOffset + lx;
        const wz = worldZOffset + lz;
        for (let ly = 0; ly < CHUNK_HEIGHT; ly++) {
          const key = `${wx},${ly},${wz}`;
          if (this.world.modifiedBlocks.has(key)) {
            this.blocks[this.getIndex(lx, ly, lz)] = this.world.modifiedBlocks.get(key) as BlockType;
          }
        }
      }
    }

    this.isGenerated = true;
    this.isDirty = true;
  }

  // Procedural tree decorator (called after neighboring chunks are generated to avoid leaf cutoffs)
  public decorate(): void {
    const worldXOffset = this.x * CHUNK_SIZE;
    const worldZOffset = this.z * CHUNK_SIZE;

    // Check if chunk overlaps the Village Zone (X: 100-200, Z: 100-200)
    const inVillage = (worldXOffset >= 96 && worldXOffset <= 208 && worldZOffset >= 96 && worldZOffset <= 208);
    if (inVillage) {
      this.generateVillageFeatures();
      return;
    }

    // Check if chunk overlaps the City Zone (X: -200 to -100, Z: -200 to -100)
    const inCity = (worldXOffset >= -208 && worldXOffset <= -96 && worldZOffset >= -208 && worldZOffset <= -96);
    if (inCity) {
      this.generateCityFeatures();
      return;
    }

    // Check if chunk overlaps the Zombie Zone (X: -100 to -10, Z: 10 to 100)
    const inZombieZone = (worldXOffset >= -108 && worldXOffset <= -6 && worldZOffset >= 6 && worldZOffset <= 106);
    if (inZombieZone) {
      return;
    }

    // Use a deterministic seed helper for tree spawning based on chunk coordinates
    const chunkSeed = Math.sin(this.x * 12.9898 + this.z * 78.233) * 43758.5453;
    const rand = (s: number) => {
      const x = Math.sin(s) * 1000;
      return x - Math.floor(x);
    };

    // Try to spawn 0 to 2 trees per chunk
    const treeCount = Math.floor(rand(chunkSeed) * 3);
    for (let t = 0; t < treeCount; t++) {
      const tx = Math.floor(rand(chunkSeed + t * 10) * (CHUNK_SIZE - 4)) + 2;
      const tz = Math.floor(rand(chunkSeed + t * 20) * (CHUNK_SIZE - 4)) + 2;

      // Find top block
      let ty = CHUNK_HEIGHT - 1;
      while (ty > 0 && this.getBlockLocal(tx, ty, tz) === BlockType.AIR) {
        ty--;
      }

      if (this.getBlockLocal(tx, ty, tz) === BlockType.GRASS) {
        // Spawn tree
        const treeHeight = 4 + Math.floor(rand(chunkSeed + t * 30) * 3);
        
        // Replace surface grass with dirt under tree
        this.setBlockLocal(tx, ty, tz, BlockType.DIRT);

        // Trunk
        for (let h = 1; h <= treeHeight; h++) {
          if (ty + h < CHUNK_HEIGHT) {
            this.setBlockLocal(tx, ty + h, tz, BlockType.WOOD);
          }
        }

        // Leaves canopy
        const canopyBase = ty + treeHeight - 2;
        for (let ly = canopyBase; ly <= canopyBase + 3; ly++) {
          if (ly >= CHUNK_HEIGHT) continue;
          
          const isTopLayer = ly === canopyBase + 3;
          const radius = isTopLayer ? 1 : 2;

          for (let lx = tx - radius; lx <= tx + radius; lx++) {
            for (let lz = tz - radius; lz <= tz + radius; lz++) {
              // Avoid corners for rounded look in larger layers
              if (radius === 2 && Math.abs(lx - tx) === 2 && Math.abs(lz - tz) === 2) {
                if (rand(chunkSeed + lx + lz) > 0.5) continue;
              }
              // Don't replace trunk
              if (lx === tx && lz === tz && ly <= ty + treeHeight) continue;
              
              if (this.getBlockLocal(lx, ly, lz) === BlockType.AIR) {
                this.setBlockLocal(lx, ly, lz, BlockType.LEAVES);
              }
            }
          }
        }
      }
    }
  }

  private generateVillageFeatures(): void {
    const worldXOffset = this.x * CHUNK_SIZE;
    const worldZOffset = this.z * CHUNK_SIZE;
    const groundY = 35;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = worldXOffset + lx;
        const wz = worldZOffset + lz;

        // Flatten under ground layers down to base stone just to be clean
        for (let ly = 1; ly < groundY; ly++) {
          this.setBlockLocal(lx, ly, lz, BlockType.DIRT);
        }

        // 1. Central Roads (X = 150 or Z = 150)
        const isRoad = (Math.abs(wx - 150) <= 2 && wz >= 120 && wz <= 180) ||
                       (Math.abs(wz - 150) <= 2 && wx >= 120 && wx <= 180);
        if (isRoad) {
          this.setBlockLocal(lx, groundY, lz, BlockType.SAND); // Sand pathway
          continue;
        }

        // 2. Central Well (Center at 150, 150)
        if (wx >= 148 && wx <= 152 && wz >= 148 && wz <= 152) {
          const isWellWall = (wx === 148 || wx === 152 || wz === 148 || wz === 152);
          if (isWellWall) {
            this.setBlockLocal(lx, groundY + 1, lz, BlockType.STONE);
            this.setBlockLocal(lx, groundY + 2, lz, BlockType.STONE);
          } else {
            this.setBlockLocal(lx, groundY, lz, BlockType.WATER); // water hole
            this.setBlockLocal(lx, groundY - 1, lz, BlockType.WATER);
          }
          continue;
        }

        // 3. Indian Mud Huts (Walled with dirt, roofed with wood thatch)
        this.buildMudHutLocal(lx, lz, wx, wz, 132, 132, groundY);
        this.buildMudHutLocal(lx, lz, wx, wz, 162, 132, groundY);
        this.buildMudHutLocal(lx, lz, wx, wz, 132, 162, groundY);
        this.buildMudHutLocal(lx, lz, wx, wz, 162, 162, groundY);

        // 4. Crop Farms (Soil = sand, water channel in center, crops = leaves on sides, wood fences on border)
        this.buildCropFarmLocal(lx, lz, wx, wz, 142, 122, groundY);
        this.buildCropFarmLocal(lx, lz, wx, wz, 142, 170, groundY);
      }
    }
  }

  private buildMudHutLocal(lx: number, lz: number, wx: number, wz: number, hx: number, hz: number, groundY: number): void {
    if (wx >= hx && wx < hx + 7 && wz >= hz && wz < hz + 7) {
      const isFloor = (wx > hx && wx < hx + 6 && wz > hz && wz < hz + 6);
      if (isFloor) {
        this.setBlockLocal(lx, groundY, lz, BlockType.STONE);
      }
      
      // Walls (Y = groundY + 1 to groundY + 3)
      for (let y = groundY + 1; y <= groundY + 3; y++) {
        const isWall = (wx === hx || wx === hx + 6 || wz === hz || wz === hz + 6);
        if (isWall) {
          // Leave doorway facing the central road
          const isDoorway = (wx === hx + 3 && wz === hz + 6);
          if (isDoorway && y <= groundY + 2) {
            this.setBlockLocal(lx, y, lz, BlockType.AIR);
          } else {
            this.setBlockLocal(lx, y, lz, BlockType.DIRT); // Mud wall
          }
        }
      }

      // Thatched Roof (Y = groundY + 4)
      this.setBlockLocal(lx, groundY + 4, lz, BlockType.WOOD);
      if (wx === hx + 2 && wz === hz + 2) {
        this.setBlockLocal(lx, groundY + 1, lz, BlockType.CANDLE);
      }
    }
  }

  private buildCropFarmLocal(lx: number, lz: number, wx: number, wz: number, fx: number, fz: number, groundY: number): void {
    if (wx >= fx && wx < fx + 6 && wz >= fz && wz < fz + 6) {
      const isBorder = (wx === fx || wx === fx + 5 || wz === fz || wz === fz + 5);
      if (isBorder) {
        this.setBlockLocal(lx, groundY + 1, lz, BlockType.WOOD);
      } else {
        const isWater = (wx === fx + 2 || wz === fz + 2);
        if (isWater) {
          this.setBlockLocal(lx, groundY, lz, BlockType.WATER);
        } else {
          this.setBlockLocal(lx, groundY, lz, BlockType.SAND);
          this.setBlockLocal(lx, groundY + 1, lz, BlockType.LEAVES);
        }
      }
    }
  }

  // Get Ambient Occlusion value for a specific corner on a face
  private getAO(
    bx: number, by: number, bz: number,
    nx: number, ny: number, nz: number,
    cx: number, cy: number, cz: number
  ): number {
    let tx1 = 0, ty1 = 0, tz1 = 0;
    let tx2 = 0, ty2 = 0, tz2 = 0;
    let d1 = 0, d2 = 0;

    if (nx !== 0) { // X face
      ty1 = 1; tz2 = 1;
      d1 = cy === 0 ? -1 : 1;
      d2 = cz === 0 ? -1 : 1;
    } else if (ny !== 0) { // Y face
      tx1 = 1; tz2 = 1;
      d1 = cx === 0 ? -1 : 1;
      d2 = cz === 0 ? -1 : 1;
    } else { // Z face
      tx1 = 1; ty2 = 1;
      d1 = cx === 0 ? -1 : 1;
      d2 = cy === 0 ? -1 : 1;
    }

    const s1_x = bx + nx + tx1 * d1;
    const s1_y = by + ny + ty1 * d1;
    const s1_z = bz + nz + tz1 * d1;

    const s2_x = bx + nx + tx2 * d2;
    const s2_y = by + ny + ty2 * d2;
    const s2_z = bz + nz + tz2 * d2;

    const c_x = bx + nx + tx1 * d1 + tx2 * d2;
    const c_y = by + ny + ty1 * d1 + ty2 * d2;
    const c_z = bz + nz + tz1 * d1 + tz2 * d2;

    const side1 = this.world.isSolid(s1_x, s1_y, s1_z);
    const side2 = this.world.isSolid(s2_x, s2_y, s2_z);
    const corner = this.world.isSolid(c_x, c_y, c_z);

    if (side1 && side2) {
      return 0; // Darkest
    }
    return 3 - ((side1 ? 1 : 0) + (side2 ? 1 : 0) + (corner ? 1 : 0));
  }

  // Build geometry for solid or transparent blocks
  public buildGeometry(buildTransparent: boolean): THREE.BufferGeometry {
    const positions: number[] = [];
    const indices: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    let vertexCount = 0;

    const worldXOffset = this.x * CHUNK_SIZE;
    const worldZOffset = this.z * CHUNK_SIZE;

    // Define 6 faces
    // Each face defines normal, tangent axes, vertex position configurations, and target texture face name
    const facesConfig = [
      { // 0: RIGHT (+X)
        dir: [1, 0, 0],
        uvKey: 'right' as const,
        verts: [
          { pos: [1, 0, 1], uv: [0, 0] },
          { pos: [1, 0, 0], uv: [1, 0] },
          { pos: [1, 1, 1], uv: [0, 1] },
          { pos: [1, 1, 0], uv: [1, 1] }
        ]
      },
      { // 1: LEFT (-X)
        dir: [-1, 0, 0],
        uvKey: 'left' as const,
        verts: [
          { pos: [0, 0, 0], uv: [0, 0] },
          { pos: [0, 0, 1], uv: [1, 0] },
          { pos: [0, 1, 0], uv: [0, 1] },
          { pos: [0, 1, 1], uv: [1, 1] }
        ]
      },
      { // 2: TOP (+Y)
        dir: [0, 1, 0],
        uvKey: 'top' as const,
        verts: [
          { pos: [0, 1, 0], uv: [0, 0] },
          { pos: [1, 1, 0], uv: [1, 0] },
          { pos: [0, 1, 1], uv: [0, 1] },
          { pos: [1, 1, 1], uv: [1, 1] }
        ]
      },
      { // 3: BOTTOM (-Y)
        dir: [0, -1, 0],
        uvKey: 'bottom' as const,
        verts: [
          { pos: [0, 0, 1], uv: [0, 0] },
          { pos: [1, 0, 1], uv: [1, 0] },
          { pos: [0, 0, 0], uv: [0, 1] },
          { pos: [1, 0, 0], uv: [1, 1] }
        ]
      },
      { // 4: FRONT (+Z)
        dir: [0, 0, 1],
        uvKey: 'front' as const,
        verts: [
          { pos: [0, 0, 1], uv: [0, 0] },
          { pos: [1, 0, 1], uv: [1, 0] },
          { pos: [0, 1, 1], uv: [0, 1] },
          { pos: [1, 1, 1], uv: [1, 1] }
        ]
      },
      { // 5: BACK (-Z)
        dir: [0, 0, -1],
        uvKey: 'back' as const,
        verts: [
          { pos: [1, 0, 0], uv: [0, 0] },
          { pos: [0, 0, 0], uv: [1, 0] },
          { pos: [1, 1, 0], uv: [0, 1] },
          { pos: [0, 1, 0], uv: [1, 1] }
        ]
      }
    ];

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let ly = 0; ly < CHUNK_HEIGHT; ly++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          const blockId = this.getBlockLocal(lx, ly, lz);
          if (blockId === BlockType.AIR) continue;

          const blockConfig = BLOCKS[blockId];
          const isBlockTransparent = blockConfig?.transparent ?? false;

          // If we are filtering by transparency type
          if (isBlockTransparent !== buildTransparent) continue;

          const wx = worldXOffset + lx;
          const wy = ly;
          const wz = worldZOffset + lz;

          // Check all 6 faces
          for (const face of facesConfig) {
            const nx = face.dir[0];
            const ny = face.dir[1];
            const nz = face.dir[2];

            const neighborBlock = this.world.getBlock(wx + nx, wy + ny, wz + nz);
            const neighborConfig = BLOCKS[neighborBlock];

            // Decide whether to render the face:
            // Render if neighbor is AIR
            // Render if block is solid and neighbor is transparent
            // Render if block is transparent (water/glass) but neighbor is transparent and of a DIFFERENT block ID (e.g. don't draw water faces between adjacent water blocks)
            let renderFace = false;

            if (neighborBlock === BlockType.AIR) {
              renderFace = true;
            } else if (!isBlockTransparent && (neighborConfig?.transparent ?? false)) {
              renderFace = true;
            } else if (isBlockTransparent) {
              if (neighborConfig?.transparent ?? false) {
                // If it is water, don't render face next to other water
                if (blockId === BlockType.WATER && neighborBlock === BlockType.WATER) {
                  renderFace = false;
                } else if (blockId === BlockType.GLASS && neighborBlock === BlockType.GLASS) {
                  renderFace = false;
                } else {
                  renderFace = true;
                }
              } else {
                renderFace = false; // Neighbor is opaque, hide face
              }
            }

            if (renderFace) {
              // Add face vertices
              const faceUVs = getFaceUVs(blockId, face.uvKey);
              
              // We need to fetch 4 corner positions and their respective AO values
              const facePositions: number[] = [];
              const faceColors: number[] = [];

              for (let i = 0; i < 4; i++) {
                const vert = face.verts[i];
                let cx = vert.pos[0];
                let cy = vert.pos[1];
                let cz = vert.pos[2];

                // If block is a Candle or a Torch, render it as a thin central rod stick
                if (blockId === BlockType.CANDLE || blockId === BlockType.TORCH) {
                  cx = 0.43 + cx * 0.14; // center X, width 0.14
                  cz = 0.43 + cz * 0.14; // center Z, width 0.14
                  cy = cy * 0.65;        // stick height 0.65
                }

                // Vertex World Coordinates
                const vx = wx + cx;
                const vy = wy + cy;
                const vz = wz + cz;
                facePositions.push(vx, vy, vz);

                // Fetch ambient occlusion value for this vertex
                const aoVal = this.getAO(wx, wy, wz, nx, ny, nz, cx, cy, cz);
                // Map AO [0..3] to color shade [0.45..1.0] for visible shading
                const colorShade = 0.45 + (aoVal / 3) * 0.55;

                // Simple directional lighting (Top is brightest, sides are slightly darker)
                let lightMult = 1.0;
                if (ny > 0) lightMult = 1.0; // Top
                else if (ny < 0) lightMult = 0.5; // Bottom
                else if (nx !== 0) lightMult = 0.85; // X-sides
                else if (nz !== 0) lightMult = 0.7; // Z-sides

                // Tint water slightly cyan/blue if vertex coloring
                let r = colorShade * lightMult;
                let g = colorShade * lightMult;
                let b = colorShade * lightMult;

                if (blockId === BlockType.WATER) {
                  r *= 0.8;
                  g *= 0.9;
                  b *= 1.2;
                }

                faceColors.push(r, g, b);
              }

              positions.push(...facePositions);
              colors.push(...faceColors);

              // Add UV coordinates matching vertices (4 UV pairs)
              uvs.push(...faceUVs);

              // Add indices (2 triangles, CCW winding)
              // For vertices [v0, v1, v2, v3]:
              // We must account for Top and Bottom face winding swap to prevent backface culling
              if (face.uvKey === 'top' || face.uvKey === 'bottom') {
                // Triangle 1: 0, 2, 1
                // Triangle 2: 1, 2, 3
                indices.push(
                  vertexCount + 0, vertexCount + 2, vertexCount + 1,
                  vertexCount + 1, vertexCount + 2, vertexCount + 3
                );
              } else {
                // Standard:
                // Triangle 1: 0, 1, 2
                // Triangle 2: 2, 1, 3
                indices.push(
                  vertexCount + 0, vertexCount + 1, vertexCount + 2,
                  vertexCount + 2, vertexCount + 1, vertexCount + 3
                );
              }

              vertexCount += 4;
            }
          }
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
  }

  private generateCityFeatures(): void {
    const worldXOffset = this.x * CHUNK_SIZE;
    const worldZOffset = this.z * CHUNK_SIZE;
    const groundY = 35;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = worldXOffset + lx;
        const wz = worldZOffset + lz;

        // Flatten under ground layers down to base stone
        for (let ly = 1; ly < groundY; ly++) {
          this.setBlockLocal(lx, ly, lz, BlockType.DIRT);
        }

        // Build Skyscraper 1 (Brick skyscraper: X = -135, Z = -135, size 8x8, Y height 54)
        this.buildSkyscraperLocal(lx, lz, wx, wz, -135, -135, 8, 20, BlockType.BRICK, groundY);

        // Build Skyscraper 2 (Stone skyscraper: X = -135, Z = -165, size 8x8, Y height 60)
        this.buildSkyscraperLocal(lx, lz, wx, wz, -135, -165, 8, 26, BlockType.STONE, groundY);

        // Build Skyscraper 3 (Glass skyscraper: X = -165, Z = -135, size 8x8, Y height 48)
        this.buildSkyscraperLocal(lx, lz, wx, wz, -165, -135, 8, 16, BlockType.STONE, groundY);

        // Build the Mega Mall (Stone/Glass structure: X = -168, Z = -168, size 14x14, Y height 10)
        this.buildMallLocal(lx, lz, wx, wz, -168, -168, 14, 10, groundY);
      }
    }
  }

  private buildSkyscraperLocal(
    lx: number, lz: number, wx: number, wz: number,
    sx: number, sz: number, size: number, height: number,
    materialType: BlockType, groundY: number
  ): void {
    if (wx >= sx && wx < sx + size && wz >= sz && wz < sz + size) {
      // Walls
      for (let y = groundY + 1; y <= groundY + height; y++) {
        const isWall = (wx === sx || wx === sx + size - 1 || wz === sz || wz === sz + size - 1);
        if (isWall) {
          // Horizontal window strips every 4 floors
          const isWindowRow = (y % 4 === 0);
          const isCorner = (wx === sx || wx === sx + size - 1) && (wz === sz || wz === sz + size - 1);
          if (isWindowRow && !isCorner) {
            this.setBlockLocal(lx, y, lz, BlockType.GLASS);
          } else {
            this.setBlockLocal(lx, y, lz, materialType);
          }
        }
      }
      // Roof slab
      this.setBlockLocal(lx, groundY + height, lz, BlockType.STONE);
    }
  }

  private buildMallLocal(
    lx: number, lz: number, wx: number, wz: number,
    sx: number, sz: number, size: number, height: number, groundY: number
  ): void {
    if (wx >= sx && wx < sx + size && wz >= sz && wz < sz + size) {
      // Floors and interior
      const isFloor = (wx > sx && wx < sx + size - 1 && wz > sz && wz < sz + size - 1);
      if (isFloor) {
        this.setBlockLocal(lx, groundY, lz, BlockType.STONE);
      }

      // Walls
      for (let y = groundY + 1; y <= groundY + height; y++) {
        const isWall = (wx === sx || wx === sx + size - 1 || wz === sz || wz === sz + size - 1);
        if (isWall) {
          // Big glass windows on facade
          const isWindow = (y >= groundY + 2 && y <= groundY + 8 && (wx % 3 !== 0));
          // Large main entry facing north road
          const isDoorway = (wz === sz && wx >= sx + 5 && wx <= sx + 8 && y <= groundY + 3);
          
          if (isDoorway) {
            this.setBlockLocal(lx, y, lz, BlockType.AIR);
          } else if (isWindow) {
            this.setBlockLocal(lx, y, lz, BlockType.GLASS);
          } else {
            this.setBlockLocal(lx, y, lz, BlockType.STONE);
          }
        }
      }

      // Flat Roof slab
      this.setBlockLocal(lx, groundY + height, lz, BlockType.STONE);

      // --- Changing Room Interior Room inside Mall ---
      const cx = -162;
      const cz = -162;
      const csize = 4;
      if (wx >= cx && wx < cx + csize && wz >= cz && wz < cz + csize) {
        for (let y = groundY + 1; y <= groundY + 3; y++) {
          const isCWall = (wx === cx || wx === cx + csize - 1 || wz === cz || wz === cz + csize - 1);
          if (isCWall) {
            const isCDoor = (wz === cz && wx === cx + 2 && y <= groundY + 2);
            if (isCDoor) {
              this.setBlockLocal(lx, y, lz, BlockType.AIR);
            } else {
              this.setBlockLocal(lx, y, lz, BlockType.BRICK);
            }
          }
        }
        if (wx > cx && wx < cx + csize - 1 && wz > cz && wz < cz + csize - 1) {
          this.setBlockLocal(lx, groundY + 1, lz, BlockType.CANDLE);
        }
      }
    }
  }
}
