import * as THREE from 'three';
import { World } from './world';
import { BlockType } from './block';
import { audio } from '../audio/audio';

export interface CropInfo {
  x: number;
  y: number;
  z: number;
  seedType: BlockType;
  stage: number; // 1 = sprout, 2 = growing, 3 = fully grown
  plantedAt: number;
  wateredAt: number; // timestamp
}

export class FarmingManager {
  private world: World;
  private scene: THREE.Scene;
  public crops = new Map<string, CropInfo>();
  private lastUpdate = 0;

  constructor(world: World, scene: THREE.Scene) {
    this.world = world;
    this.scene = scene;
  }

  public setWorld(newWorld: World) {
    this.world = newWorld;
    this.crops.clear();
  }

  private getCropKey(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  // Plant a seed
  public plantSeed(x: number, y: number, z: number, seedType: BlockType): boolean {
    const key = this.getCropKey(x, y, z);
    
    // Can only plant on Dirt or Grass
    const blockBelow = this.world.getBlock(x, y - 1, z);
    if (blockBelow !== BlockType.DIRT && blockBelow !== BlockType.GRASS) {
      return false;
    }

    // Must be empty air space above tilled block
    const blockCurrent = this.world.getBlock(x, y, z);
    if (blockCurrent !== BlockType.AIR) {
      return false;
    }

    // Place sprout stage block in world
    this.world.setBlock(x, y, z, BlockType.CROP_SPROUT);
    
    const crop: CropInfo = {
      x, y, z,
      seedType,
      stage: 1,
      plantedAt: Date.now(),
      wateredAt: 0
    };

    this.crops.set(key, crop);
    audio.playPlaceSound();
    return true;
  }

  // Water a crop
  public waterCrop(x: number, y: number, z: number): boolean {
    const key = this.getCropKey(x, y, z);
    const crop = this.crops.get(key);
    
    // Verify there is a crop here at stage 1 or 2
    if (!crop || crop.stage >= 3) {
      return false;
    }

    crop.wateredAt = Date.now();
    
    // Spawn watering particles
    this.spawnWateringParticles(x, y, z);
    audio.playPlaceSound();
    return true;
  }

  // Periodic growth check
  public update(_dt: number) {
    const now = Date.now();
    // Update every 3 seconds to preserve performance
    if (now - this.lastUpdate < 3000) {
      return;
    }
    this.lastUpdate = now;

    for (const [key, crop] of this.crops.entries()) {
      // 1. Check if the crop was destroyed from the world
      const currentBlock = this.world.getBlock(crop.x, crop.y, crop.z);
      if (
        currentBlock !== BlockType.CROP_SPROUT &&
        currentBlock !== BlockType.CROP_GROWING &&
        currentBlock !== BlockType.WHEAT &&
        currentBlock !== BlockType.RICE &&
        currentBlock !== BlockType.MANGO &&
        currentBlock !== BlockType.APPLE
      ) {
        // Crop was broken by player, explosion, or other events
        this.crops.delete(key);
        continue;
      }

      // If already fully grown, skip growth calculations
      if (crop.stage >= 3) {
        continue;
      }

      // 2. Growth ticks
      const timeElapsed = (now - crop.plantedAt) / 1000; // in seconds
      const isWatered = (now - crop.wateredAt) < 20000; // Watered state lasts 20 seconds
      
      // Grow twice as fast if watered!
      const growthDurationPerStage = isWatered ? 8.0 : 18.0;

      const expectedStage = 1 + Math.floor(timeElapsed / growthDurationPerStage);

      if (expectedStage > crop.stage) {
        if (crop.stage === 1 && expectedStage === 2) {
          // Grow to stage 2
          crop.stage = 2;
          this.world.setBlock(crop.x, crop.y, crop.z, BlockType.CROP_GROWING);
          this.spawnGrowthParticles(crop.x, crop.y, crop.z, 0x4ade80);
        } 
        else if (crop.stage === 2 && expectedStage >= 3) {
          // Fully grow!
          crop.stage = 3;
          let finalBlock: BlockType = BlockType.WHEAT;
          if (crop.seedType === BlockType.APPLE_SEED) finalBlock = BlockType.APPLE;
          else if (crop.seedType === BlockType.RICE_SEED) finalBlock = BlockType.RICE;
          else if (crop.seedType === BlockType.MANGO_SEED) finalBlock = BlockType.MANGO;

          this.world.setBlock(crop.x, crop.y, crop.z, finalBlock);
          this.spawnGrowthParticles(crop.x, crop.y, crop.z, 0xeab308); // Golden sparks!
        }
      }
    }
  }

  private spawnWateringParticles(x: number, y: number, z: number) {
    const particleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const material = new THREE.MeshBasicMaterial({ color: 0x3b82f6 }); // Blue water drops
    
    for (let i = 0; i < 15; i++) {
      const mesh = new THREE.Mesh(particleGeo, material);
      const px = x + 0.5 + (Math.random() - 0.5) * 0.4;
      const py = y + 0.9 + Math.random() * 0.3;
      const pz = z + 0.5 + (Math.random() - 0.5) * 0.4;
      mesh.position.set(px, py, pz);
      this.scene.add(mesh);

      // Simple gravity/fade animation
      const start = Date.now();
      const fallAnim = () => {
        const elapsed = (Date.now() - start) / 1000;
        if (elapsed > 0.6) {
          this.scene.remove(mesh);
          mesh.geometry.dispose();
          material.dispose();
        } else {
          mesh.position.y -= 1.8 * 0.016; // Fall down
          requestAnimationFrame(fallAnim);
        }
      };
      fallAnim();
    }
  }

  private spawnGrowthParticles(x: number, y: number, z: number, color: number) {
    const particleGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const material = new THREE.MeshBasicMaterial({ color });
    
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(particleGeo, material);
      const px = x + 0.5 + (Math.random() - 0.5) * 0.5;
      const py = y + 0.2 + Math.random() * 0.6;
      const pz = z + 0.5 + (Math.random() - 0.5) * 0.5;
      mesh.position.set(px, py, pz);
      this.scene.add(mesh);

      const start = Date.now();
      const floatAnim = () => {
        const elapsed = (Date.now() - start) / 1000;
        if (elapsed > 0.8) {
          this.scene.remove(mesh);
          mesh.geometry.dispose();
          material.dispose();
        } else {
          mesh.position.y += 0.8 * 0.016; // Float up
          mesh.scale.multiplyScalar(0.95);
          requestAnimationFrame(floatAnim);
        }
      };
      floatAnim();
    }
  }
}
