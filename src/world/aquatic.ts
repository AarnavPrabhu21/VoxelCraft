import * as THREE from 'three';
import { World } from './world';
import { BlockType } from './block';
import { WATER_LEVEL } from './chunk';

export class AquaticFish {
  public mesh: THREE.Group;
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public type: 'peaceful' | 'shark' | 'jellyfish' | 'starfish' | 'electric';
  public isDead = false;
  
  // Animation/behavior helpers
  private timeOffset = Math.random() * 100;
  private jawMesh: THREE.Mesh | null = null;
  private tentacles: THREE.Mesh[] = [];
  private shockTimer = 0;
  private isChargingShock = false;
  private baseColor: number = 0xffffff;

  constructor(type: 'peaceful' | 'shark' | 'jellyfish' | 'starfish' | 'electric', spawnPos: THREE.Vector3) {
    this.type = type;
    this.position.copy(spawnPos);
    this.mesh = new THREE.Group();
    this.mesh.position.copy(this.position);
    
    this.buildMesh();
  }

  private buildMesh() {
    if (this.type === 'peaceful') {
      // Small colorful fish
      const colors = [0xff7f50, 0x00ffff, 0xffd700, 0xff69b4, 0x32cd32];
      this.baseColor = colors[Math.floor(Math.random() * colors.length)];
      const bodyGeo = new THREE.BoxGeometry(0.2, 0.15, 0.4);
      const bodyMat = new THREE.MeshLambertMaterial({ color: this.baseColor });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      this.mesh.add(body);

      // Tail fin
      const tailGeo = new THREE.BoxGeometry(0.04, 0.12, 0.15);
      const tail = new THREE.Mesh(tailGeo, bodyMat);
      tail.position.set(0, 0, -0.25);
      this.mesh.add(tail);
    } 
    else if (this.type === 'shark') {
      // Big grey Shark
      this.baseColor = 0x475569;
      // Main Body
      const bodyGeo = new THREE.BoxGeometry(0.7, 0.5, 1.4);
      const bodyMat = new THREE.MeshLambertMaterial({ color: this.baseColor });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      this.mesh.add(body);

      // Head
      const headGeo = new THREE.BoxGeometry(0.65, 0.4, 0.5);
      const head = new THREE.Mesh(headGeo, bodyMat);
      head.position.set(0, 0.05, 0.85);
      this.mesh.add(head);

      // Jaw (Bottom teeth & jaw)
      const jawGeo = new THREE.BoxGeometry(0.6, 0.15, 0.45);
      const jawMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
      this.jawMesh = new THREE.Mesh(jawGeo, jawMat);
      this.jawMesh.position.set(0, -0.2, 0.8);
      this.mesh.add(this.jawMesh);

      // Teeth (white line/blocks)
      const teethGeo = new THREE.BoxGeometry(0.55, 0.05, 0.05);
      const teethMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const teeth = new THREE.Mesh(teethGeo, teethMat);
      teeth.position.set(0, 0.08, 0.2);
      this.jawMesh.add(teeth);

      // Dorsal Fin (Top fin)
      const finGeo = new THREE.BoxGeometry(0.12, 0.4, 0.3);
      const fin = new THREE.Mesh(finGeo, bodyMat);
      fin.position.set(0, 0.45, -0.1);
      this.mesh.add(fin);

      // Tail
      const tailGeo = new THREE.BoxGeometry(0.1, 0.6, 0.4);
      const tail = new THREE.Mesh(tailGeo, bodyMat);
      tail.position.set(0, 0, -0.85);
      tail.name = "tail";
      this.mesh.add(tail);

      // Eyes (glowing red)
      const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
      leftEye.position.set(0.31, 0.1, 1.0);
      const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
      rightEye.position.set(-0.31, 0.1, 1.0);
      this.mesh.add(leftEye);
      this.mesh.add(rightEye);
    } 
    else if (this.type === 'jellyfish') {
      // Semi-transparent pink/purple jellyfish
      this.baseColor = 0xf472b6;
      const capGeo = new THREE.BoxGeometry(0.5, 0.35, 0.5);
      const capMat = new THREE.MeshLambertMaterial({ 
        color: this.baseColor, 
        transparent: true, 
        opacity: 0.75 
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      this.mesh.add(cap);

      // Glowing core
      const coreGeo = new THREE.BoxGeometry(0.25, 0.2, 0.25);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffa5d2 });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.set(0, -0.05, 0);
      this.mesh.add(core);

      // 4 dangling tentacles
      const tenGeo = new THREE.BoxGeometry(0.06, 0.6, 0.06);
      const positions = [
        [-0.15, -0.15],
        [0.15, -0.15],
        [-0.15, 0.15],
        [0.15, 0.15]
      ];
      positions.forEach(([tx, tz]) => {
        const ten = new THREE.Mesh(tenGeo, capMat);
        ten.position.set(tx, -0.4, tz);
        this.mesh.add(ten);
        this.tentacles.push(ten);
      });
    } 
    else if (this.type === 'starfish') {
      // Star-shaped crawling fish
      this.baseColor = 0xf97316;
      const centerGeo = new THREE.BoxGeometry(0.28, 0.08, 0.28);
      const centerMat = new THREE.MeshLambertMaterial({ color: this.baseColor });
      const center = new THREE.Mesh(centerGeo, centerMat);
      this.mesh.add(center);

      // 5 arms pointing outward
      const armGeo = new THREE.BoxGeometry(0.12, 0.06, 0.25);
      for (let i = 0; i < 5; i++) {
        const arm = new THREE.Mesh(armGeo, centerMat);
        const angle = (i * 2 * Math.PI) / 5;
        arm.position.set(Math.sin(angle) * 0.22, -0.01, Math.cos(angle) * 0.22);
        arm.rotation.y = angle;
        this.mesh.add(arm);
      }
    } 
    else if (this.type === 'electric') {
      // Cyan/Yellow electric shocker fish
      this.baseColor = 0x06b6d4;
      const bodyGeo = new THREE.BoxGeometry(0.35, 0.25, 0.7);
      const bodyMat = new THREE.MeshLambertMaterial({ color: this.baseColor });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.name = "body";
      this.mesh.add(body);

      // Electric strips/fins (glowing yellow)
      const stripGeo = new THREE.BoxGeometry(0.05, 0.1, 0.5);
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const topStrip = new THREE.Mesh(stripGeo, stripMat);
      topStrip.position.set(0, 0.16, -0.05);
      topStrip.name = "strip";
      this.mesh.add(topStrip);

      // Tail
      const tailGeo = new THREE.BoxGeometry(0.04, 0.2, 0.22);
      const tail = new THREE.Mesh(tailGeo, stripMat);
      tail.position.set(0, 0, -0.42);
      tail.name = "tail";
      this.mesh.add(tail);

      // Eyes (white/cyan glow)
      const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
      const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
      leftEye.position.set(0.16, 0.05, 0.3);
      const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
      rightEye.position.set(-0.16, 0.05, 0.3);
      this.mesh.add(leftEye);
      this.mesh.add(rightEye);
    }
  }

  public update(dt: number, player: any, scene: THREE.Scene, world: World): void {
    if (this.isDead) return;

    const elapsed = performance.now() * 0.001 + this.timeOffset;
    const distToPlayer = this.position.distanceTo(player.position);

    // 1. Basic fish movement & Tail animations
    if (this.type === 'peaceful') {
      // Just swim around peacefully
      this.swimWander(dt, elapsed, world);
      const tail = this.mesh.children[1];
      if (tail) {
        tail.rotation.y = Math.sin(elapsed * 12) * 0.4;
      }
    } 
    else if (this.type === 'shark') {
      // Tail swim animation
      const tail = this.mesh.getObjectByName("tail");
      if (tail) {
        tail.rotation.y = Math.sin(elapsed * 15) * 0.55;
      }

      // Shark AI: Chase player if player is in water (Y <= 15.6)
      const playerInWater = player.position.y <= WATER_LEVEL + 0.6;
      if (playerInWater && distToPlayer < 35.0 && !player.isDead && !player.flyMode) {
        // Chase player
        const dir = new THREE.Vector3().subVectors(player.position, this.position).normalize();
        this.velocity.lerp(dir.multiplyScalar(4.8), 2.0 * dt);
        
        // Face player
        const angle = Math.atan2(this.velocity.x, this.velocity.z);
        this.mesh.rotation.y = angle;

        // Bite action
        if (distToPlayer < 2.0) {
          // Open jaw animation
          if (this.jawMesh) {
            this.jawMesh.rotation.x = 0.6; // open wide
          }
          if (Math.random() < 0.15) { // continuous bite attempts
            player.takeDamage(6);
            this.triggerScreenRedFlash();
            (window as any).loginUI?.showToast("🦈 Bitten by a Shark! -6 Health", "error", 1000);
            // Snap jaw back
            setTimeout(() => {
              if (this.jawMesh) this.jawMesh.rotation.x = 0.0;
            }, 200);
          }
        } else {
          if (this.jawMesh) {
            this.jawMesh.rotation.x = Math.sin(elapsed * 3) * 0.1; // slow jaw breathing
          }
        }
      } else {
        this.swimWander(dt, elapsed, world);
        if (this.jawMesh) {
          this.jawMesh.rotation.x = Math.sin(elapsed * 2) * 0.05;
        }
      }
    } 
    else if (this.type === 'jellyfish') {
      // Jellyfish movement: pulse upwards, then drift down
      const pulse = Math.sin(elapsed * 2.5);
      if (pulse > 0) {
        this.velocity.y += 0.8 * dt;
      } else {
        this.velocity.y -= 0.3 * dt;
      }
      this.velocity.x += Math.sin(elapsed) * 0.1 * dt;
      this.velocity.z += Math.cos(elapsed) * 0.1 * dt;
      this.velocity.clampLength(0, 1.2);
      
      this.position.addScaledVector(this.velocity, dt);
      
      // Limit vertical height to water surface
      if (this.position.y > WATER_LEVEL - 0.5) {
        this.position.y = WATER_LEVEL - 0.5;
        this.velocity.y = -0.1;
      }

      // Tentacle animation
      this.tentacles.forEach((ten, index) => {
        ten.rotation.x = Math.sin(elapsed * 4 + index) * 0.25;
        ten.rotation.z = Math.cos(elapsed * 4 + index) * 0.25;
      });

      // Harm player on contact
      const playerInWater = player.position.y <= WATER_LEVEL + 0.6;
      if (playerInWater && distToPlayer < 1.2 && !player.isDead && !player.flyMode) {
        if (Math.random() < 0.08) {
          player.takeDamage(1);
          this.triggerScreenRedFlash();
          (window as any).loginUI?.showToast("🪼 Jellyfish sting! -1 Health", "error", 800);
        }
      }
    } 
    else if (this.type === 'starfish') {
      // Slow bottom crawling
      this.velocity.x = Math.sin(elapsed * 0.5) * 0.15;
      this.velocity.z = Math.cos(elapsed * 0.5) * 0.15;
      this.velocity.y = -2.0; // gravity to sink
      
      this.position.addScaledVector(this.velocity, dt);

      // Keep above seabed
      const bx = Math.round(this.position.x);
      const bz = Math.round(this.position.z);
      let floorY = 1.0;
      for (let y = WATER_LEVEL; y >= 0; y--) {
        if (world.isSolid(bx, y, bz)) {
          floorY = y + 1.05;
          break;
        }
      }
      if (this.position.y < floorY) {
        this.position.y = floorY;
        this.velocity.y = 0;
      }

      // Harm player if stepped on
      const playerInWater = player.position.y <= WATER_LEVEL + 0.6;
      if (playerInWater && distToPlayer < 1.0 && !player.isDead && !player.flyMode) {
        if (Math.random() < 0.05) {
          player.takeDamage(1);
          this.triggerScreenRedFlash();
          (window as any).loginUI?.showToast("⭐ Starfish prick! -1 Health", "error", 800);
        }
      }
    } 
    else if (this.type === 'electric') {
      // Electric Shocker fish update
      const strip = this.mesh.getObjectByName("strip") as THREE.Mesh;
      const tail = this.mesh.getObjectByName("tail") as THREE.Mesh;
      
      if (tail) {
        tail.rotation.y = Math.sin(elapsed * 16) * 0.6;
      }

      const playerInWater = player.position.y <= WATER_LEVEL + 0.6;
      
      if (playerInWater && distToPlayer < 15.0 && !player.isDead && !player.flyMode) {
        // Face player
        const dir = new THREE.Vector3().subVectors(player.position, this.position).normalize();
        const angle = Math.atan2(dir.x, dir.z);
        this.mesh.rotation.y = angle;

        if (distToPlayer < 4.5) {
          // Trigger electric shock sequence!
          this.isChargingShock = true;
          this.velocity.set(0, 0, 0); // Stop to charge

          // Fast vibration/spinning animation while charging
          this.mesh.position.x = this.position.x + Math.sin(performance.now() * 0.1) * 0.08;
          this.mesh.position.y = this.position.y + Math.cos(performance.now() * 0.1) * 0.08;

          // Rapid color flash
          if (strip && strip.material && (strip.material as THREE.MeshBasicMaterial).color) {
            const colors = [0xfacc15, 0x06b6d4, 0xffffff];
            (strip.material as THREE.MeshBasicMaterial).color.setHex(colors[Math.floor(Math.random() * colors.length)]);
          }

          this.shockTimer += dt;
          if (this.shockTimer >= 1.2) {
            // RELEASE SHOCK!
            this.releaseElectricShock(player, scene);
            this.shockTimer = 0;
            this.isChargingShock = false;
          }
        } else {
          this.isChargingShock = false;
          this.shockTimer = 0;
          // Normal Chase
          this.velocity.lerp(dir.multiplyScalar(3.2), 3.0 * dt);
          this.position.addScaledVector(this.velocity, dt);
          this.mesh.position.copy(this.position);
          
          if (strip && strip.material && (strip.material as THREE.MeshBasicMaterial).color) {
            (strip.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15); // reset to normal yellow
          }
        }
      } else {
        this.isChargingShock = false;
        this.shockTimer = 0;
        this.swimWander(dt, elapsed, world);
        if (strip && strip.material && (strip.material as THREE.MeshBasicMaterial).color) {
          (strip.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15);
        }
      }
    }

    // Update 3D position (if not overridden by charge shake)
    if (!this.isChargingShock) {
      this.mesh.position.copy(this.position);
    }
  }

  private swimWander(dt: number, elapsed: number, world: World) {
    // Smooth wandering logic
    if (Math.random() < 0.02) {
      const angle = Math.random() * 2 * Math.PI;
      const speed = this.type === 'shark' ? 2.5 : 1.2;
      this.velocity.set(Math.sin(angle) * speed, (Math.random() - 0.5) * 0.4, Math.cos(angle) * speed);
    }
    
    // Bob gently based on elapsed time to make use of the parameter
    this.velocity.y += Math.sin(elapsed * 2.0) * 0.02 * dt;
    
    this.position.addScaledVector(this.velocity, dt);

    // Stay in water boundaries
    if (this.position.y > WATER_LEVEL - 0.5) {
      this.position.y = WATER_LEVEL - 0.5;
      this.velocity.y = -0.2;
    }
    
    // Check floor
    const bx = Math.round(this.position.x);
    const bz = Math.round(this.position.z);
    let floorY = 2.0;
    for (let y = WATER_LEVEL; y >= 0; y--) {
      if (world.isSolid(bx, y, bz)) {
        floorY = y + 1.2;
        break;
      }
    }
    if (this.position.y < floorY) {
      this.position.y = floorY;
      this.velocity.y = 0.2;
    }

    // Rotation aligns with horizontal velocity direction
    if (Math.abs(this.velocity.x) > 0.05 || Math.abs(this.velocity.z) > 0.05) {
      const angle = Math.atan2(this.velocity.x, this.velocity.z);
      this.mesh.rotation.y = angle;
    }
  }

  private triggerScreenRedFlash() {
    const flash = document.getElementById('damage-flash');
    if (flash) {
      flash.classList.add('flash');
      setTimeout(() => {
        flash.classList.remove('flash');
      }, 100);
    }
  }

  private releaseElectricShock(player: any, scene: THREE.Scene) {
    // 1. Shock player
    player.takeDamage(3);
    (window as any).loginUI?.showToast("⚡ Zapped by Shocker Fish! -3 Health & Slowed!", "error", 1200);

    // Apply speed reduction / shock effect temporarily (2 seconds)
    const originalSpeed = player.walkSpeed;
    player.walkSpeed = originalSpeed * 0.45;
    setTimeout(() => {
      player.walkSpeed = originalSpeed;
    }, 2000);

    // 2. Play flash animation on screen (Yellowish/Cyan overlay)
    const shockOverlay = document.getElementById('shock-flash');
    if (shockOverlay) {
      shockOverlay.style.display = 'block';
      let toggle = false;
      const flashInterval = setInterval(() => {
        toggle = !toggle;
        shockOverlay.style.backgroundColor = toggle ? 'rgba(6, 182, 212, 0.6)' : 'rgba(250, 204, 21, 0.6)';
      }, 80);

      setTimeout(() => {
        clearInterval(flashInterval);
        shockOverlay.style.display = 'none';
      }, 600);
    }

    // 3. Create electric particle arc beams in the 3D scene
    const lineCount = 6;
    const lines: THREE.Line[] = [];
    const mat = new THREE.LineBasicMaterial({ color: 0x22d3ee, linewidth: 2 });

    for (let i = 0; i < lineCount; i++) {
      const points: THREE.Vector3[] = [];
      const steps = 8;
      const start = this.position.clone();
      const end = player.position.clone().add(new THREE.Vector3(0, 1.0, 0)); // aim for chest
      
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const pt = new THREE.Vector3().lerpVectors(start, end, t);
        if (s > 0 && s < steps) {
          // Add jagged offset
          pt.x += (Math.random() - 0.5) * 0.5;
          pt.y += (Math.random() - 0.5) * 0.5;
          pt.z += (Math.random() - 0.5) * 0.5;
        }
        points.push(pt);
      }
      
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      lines.push(line);
    }

    // Clear electric lines after 300ms
    setTimeout(() => {
      lines.forEach(l => {
        scene.remove(l);
        l.geometry.dispose();
      });
      mat.dispose();
    }, 300);
  }
}

export class AquaticManager {
  private fishes: AquaticFish[] = [];
  private scene: THREE.Scene;
  private world: World;
  private maxFishes = 25;
  private spawnRadius = 40;

  constructor(scene: THREE.Scene, world: World) {
    this.scene = scene;
    this.world = world;
  }

  public update(dt: number, player: any): void {
    // 1. Spawning aquatic creatures in chunks around the player
    if (this.fishes.length < this.maxFishes && Math.random() < 0.1) {
      this.spawnRandomFish(player);
    }

    // 2. Update and clean up fishes
    for (let i = this.fishes.length - 1; i >= 0; i--) {
      const fish = this.fishes[i];
      const dist = fish.position.distanceTo(player.position);
      
      // Despawn fish if too far (like Minecraft) or player is dead
      if (dist > 65.0 || fish.isDead) {
        this.scene.remove(fish.mesh);
        this.fishes.splice(i, 1);
        continue;
      }

      fish.update(dt, player, this.scene, this.world);
    }
  }

  private spawnRandomFish(player: any) {
    // Spawn within radius of player
    const angle = Math.random() * 2 * Math.PI;
    const r = 15 + Math.random() * this.spawnRadius;
    const sx = Math.round(player.position.x + Math.sin(angle) * r);
    const sz = Math.round(player.position.z + Math.cos(angle) * r);
    
    // Check if location is loaded and has water
    if (!this.world.isChunkLoaded(sx, sz)) return;
    
    // Find valid water columns
    const waterYPositions: number[] = [];
    for (let y = 1; y <= WATER_LEVEL; y++) {
      if (this.world.getBlock(sx, y, sz) === BlockType.WATER) {
        waterYPositions.push(y);
      }
    }

    if (waterYPositions.length > 0) {
      const sy = waterYPositions[Math.floor(Math.random() * waterYPositions.length)];
      const types: ('peaceful' | 'shark' | 'jellyfish' | 'starfish' | 'electric')[] = [
        'peaceful', 'peaceful', 'peaceful', 'jellyfish', 'starfish', 'shark', 'electric'
      ];
      const selectedType = types[Math.floor(Math.random() * types.length)];
      const spawnPos = new THREE.Vector3(sx, sy, sz);

      // Starfish spawns specifically at the bottom of the water column
      if (selectedType === 'starfish') {
        let bottomY = waterYPositions[0];
        for (const y of waterYPositions) {
          if (y < bottomY) bottomY = y;
        }
        spawnPos.y = bottomY;
      }

      const fish = new AquaticFish(selectedType, spawnPos);
      this.scene.add(fish.mesh);
      this.fishes.push(fish);
    }
  }

  public clearAll() {
    this.fishes.forEach(fish => {
      this.scene.remove(fish.mesh);
    });
    this.fishes = [];
  }
}
