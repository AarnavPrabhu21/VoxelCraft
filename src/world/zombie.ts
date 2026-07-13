import * as THREE from 'three';
import { World } from './world';
import { audio } from '../audio/audio';

export function isPlayerInZombieZone(x: number, z: number): boolean {
  return x >= -100 && x <= -10 && z >= 10 && z <= 100;
}

export function isPlayerInEnclosedHouse(px: number, py: number, pz: number, world: World): boolean {
  const x = Math.floor(px);
  const y = Math.floor(py);
  const z = Math.floor(pz);

  // 1. Check for a roof directly above player (up to 12 blocks high)
  let hasRoof = false;
  for (let dy = 2; dy < 12; dy++) {
    if (world.isSolid(x, y + dy, z)) {
      hasRoof = true;
      break;
    }
  }
  if (!hasRoof) return false;

  // 2. Check for walls in cardinal directions (within 8 blocks)
  let wallPX = false;
  for (let dx = 1; dx <= 8; dx++) {
    if (world.isSolid(x + dx, y, z) || world.isSolid(x + dx, y + 1, z)) {
      wallPX = true;
      break;
    }
  }
  let wallMX = false;
  for (let dx = 1; dx <= 8; dx++) {
    if (world.isSolid(x - dx, y, z) || world.isSolid(x - dx, y + 1, z)) {
      wallMX = true;
      break;
    }
  }
  let wallPZ = false;
  for (let dz = 1; dz <= 8; dz++) {
    if (world.isSolid(x, y, z + dz) || world.isSolid(x, y + 1, z + dz)) {
      wallPZ = true;
      break;
    }
  }
  let wallMZ = false;
  for (let dz = 1; dz <= 8; dz++) {
    if (world.isSolid(x, y, z - dz) || world.isSolid(x, y + 1, z - dz)) {
      wallMZ = true;
      break;
    }
  }

  return wallPX && wallMX && wallPZ && wallMZ;
}

export class Zombie {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3(0, 40, 0);
  protected velocity = new THREE.Vector3();
  protected isGrounded = false;
  
  // Stats
  public health = 20;
  protected maxHealth = 20;
  public isDead = false;
  protected speed = 2.4;
  protected attackDamage = 4;
  protected attackCooldown = 1.2; // Seconds between hits
  protected lastAttackTime = 0;

  // Fire Damage State
  public fireTimer = 0;
  protected fireTickTimer = 0;

  // Visual parts
  protected head!: THREE.Mesh;
  protected torso!: THREE.Mesh;
  protected fireMesh!: THREE.Mesh;
  protected leftArm!: THREE.Group;
  protected rightArm!: THREE.Group;
  protected leftLeg!: THREE.Group;
  protected rightLeg!: THREE.Group;

  // Collision box
  protected width = 0.6;
  protected height = 1.8;

  constructor() {
    this.buildZombieMesh();
    this.mesh.name = "zombie";
  }

  private buildZombieMesh(): void {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x4d7c0f }); // Moss green skin
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x0ea5e9 }); // Teal-blue shirt
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 }); // Blue pants
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Glowing red eyes

    // 1. Head (centered at Y=1.5)
    const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    this.head = new THREE.Mesh(headGeo, skinMat);
    this.head.position.y = 1.5;
    this.mesh.add(this.head);

    // Glowing red eyes on front of head (+Z face)
    const eyeGeo = new THREE.BoxGeometry(0.05, 0.03, 0.02);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.06, 0.04, 0.162);
    this.head.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.06, 0.04, 0.162);
    this.head.add(rightEye);

    // 2. Torso (centered at Y=1.0)
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.6, 0.2);
    this.torso = new THREE.Mesh(torsoGeo, shirtMat);
    this.torso.position.y = 1.0;
    this.mesh.add(this.torso);

    // Flame block overlay (shown when burning)
    this.fireMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.66, 0.26),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.55 })
    );
    this.fireMesh.position.y = 1.0;
    this.fireMesh.visible = false;
    this.mesh.add(this.fireMesh);

    // 3. Arms (extended forward: rotation.x = -Math.PI / 2)
    const armGeo = new THREE.BoxGeometry(0.11, 0.5, 0.11);
    
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.25, 1.25, 0);
    const leftArmMesh = new THREE.Mesh(armGeo, skinMat); // Green skin arm
    leftArmMesh.position.y = -0.25;
    this.leftArm.add(leftArmMesh);
    this.leftArm.rotation.x = -1.4; // Point forward
    this.mesh.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.25, 1.25, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, skinMat);
    rightArmMesh.position.y = -0.25;
    this.rightArm.add(rightArmMesh);
    this.rightArm.rotation.x = -1.4; // Point forward
    this.mesh.add(this.rightArm);

    // 4. Legs (swinging walk cycle)
    const legGeo = new THREE.BoxGeometry(0.13, 0.7, 0.13);
    
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.11, 0.7, 0);
    const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
    leftLegMesh.position.y = -0.35;
    this.leftLeg.add(leftLegMesh);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.11, 0.7, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rightLegMesh.position.y = -0.35;
    this.rightLeg.add(rightLegMesh);
    this.mesh.add(this.rightLeg);
  }

  // Teleport zombie near playerPos (during night) or inside Zombie Zone (during day)
  public respawn(playerPos: THREE.Vector3, world: World): void {
    this.health = this.maxHealth;
    this.isDead = false;
    this.mesh.visible = true;
    this.velocity.set(0, 0, 0);

    const isNight = (window as any).isNight || false;
    let sx = 0;
    let sz = 0;

    if (isNight || !isPlayerInZombieZone(playerPos.x, playerPos.z)) {
      // Spawn near the player (distance 24 to 44 blocks away)
      const angle = Math.random() * Math.PI * 2;
      const dist = 24 + Math.random() * 20;
      sx = Math.floor(playerPos.x + Math.cos(angle) * dist);
      sz = Math.floor(playerPos.z + Math.sin(angle) * dist);
    } else {
      // Spawn inside Zombie Zone
      sx = Math.floor(-100 + Math.random() * 90);
      sz = Math.floor(10 + Math.random() * 90);
    }

    // Search surface Y height
    let sy = 63;
    while (sy > 0 && !world.isSolid(sx, sy, sz)) {
      sy--;
    }
    
    this.position.set(sx, sy + 1.1, sz);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, 0, 0);
  }

  public takeDamage(amount: number, knockbackDir: THREE.Vector3): void {
    if (this.isDead) return;

    this.health -= amount;
    audio.playBreakSound(); // Hit sound

    // Apply knockback
    this.velocity.addScaledVector(knockbackDir.normalize(), 6.5);
    this.velocity.y = 3.5; // Small vertical pop

    // Tint torso red briefly to indicate damage
    const torsoMat = this.torso.material as THREE.MeshBasicMaterial;
    torsoMat.color.setHex(0xef4444);
    setTimeout(() => {
      if (!this.isDead) torsoMat.color.setHex(0x0ea5e9);
    }, 150);

    if (this.health <= 0) {
      this.die();
    }
  }

  private die(): void {
    this.isDead = true;
    audio.playBreakSound();

    // Fall over animation sequence
    const time = 0.25;
    const startTime = performance.now();

    const deathAnim = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed < time) {
        // Fall sideways
        this.mesh.rotation.z = (elapsed / time) * (Math.PI / 2);
        this.mesh.position.y = this.position.y - (elapsed / time) * 0.5;
        requestAnimationFrame(deathAnim);
      } else {
        this.mesh.visible = false;
      }
    };
    deathAnim();
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    world: World,
    villagersList: any[],
    onPlayerHit: (damage: number, knockback: THREE.Vector3) => void
  ): void {
    if (this.isDead) return;

    const isNight = (window as any).isNight || false;

    // Daylight burning logic: if it's day, zombie is not a boss, and is under open sky, catch fire!
    const isBoss = (this as any).tier === 'maha' || (this as any).tier === 'raja';
    if (!isNight && !isBoss) {
      let hasCeiling = false;
      const zx = Math.floor(this.position.x);
      const zy = Math.floor(this.position.y);
      const zz = Math.floor(this.position.z);
      // Scan upwards to see if there is any cover
      for (let y = zy + 2; y < 64; y++) {
        if (world.isSolid(zx, y, zz)) {
          hasCeiling = true;
          break;
        }
      }
      if (!hasCeiling && this.fireTimer <= 0) {
        this.fireTimer = 4.0; // Ignite for 4 seconds
      }
    }

    // Handle Fire Damage Ticks and Visual flickering
    if (this.fireTimer > 0) {
      this.fireTimer -= dt;
      this.fireTickTimer += dt;
      this.fireMesh.visible = true;
      // Flickering scale effect
      const flickerScale = 1.0 + Math.sin(performance.now() * 0.055) * 0.05;
      this.fireMesh.scale.set(flickerScale, flickerScale, flickerScale);

      if (this.fireTickTimer >= 1.0) {
        this.takeDamage(2, new THREE.Vector3()); // deal 2 damage per second
        this.fireTickTimer = 0;
      }
    } else {
      this.fireMesh.visible = false;
    }

    dt = Math.min(dt, 0.1);

    // Track target selection: either player or closest befriended villager
    let trackTarget: THREE.Vector3 = playerPos;
    let targetDist = this.position.distanceTo(playerPos);
    let isPlayerTarget = true;
    let targetVillager: any = null;

    let closestFriend: any = null;
    let minFriendDist = Infinity;
    villagersList.forEach((v: any) => {
      if (v && !v.isDead && (v.isBefriended || (window as any).battleModeActive)) {
        const d = this.position.distanceTo(v.position);
        if (d < minFriendDist) {
          minFriendDist = d;
          closestFriend = v;
        }
      }
    });

    if (closestFriend && minFriendDist < targetDist) {
      trackTarget = closestFriend.position;
      targetDist = minFriendDist;
      isPlayerTarget = false;
      targetVillager = closestFriend;
    }

    // Check if player is inside an enclosed house
    const isPlayerSafe = isPlayerInEnclosedHouse(playerPos.x, playerPos.y, playerPos.z, world);

    // AI Logic: track target if nearby, and (player is in Zombie Zone OR it is night time OR battle mode active), and player is not inside a safe house
    const playerInZone = (window as any).battleModeActive || isPlayerInZombieZone(playerPos.x, playerPos.z) || isNight;
    const shouldTrack = (playerInZone && targetDist < 35 && targetDist > 1.0) && !(isPlayerTarget && isPlayerSafe);

    if (shouldTrack) {
      // Rotate body to face target
      const angle = Math.atan2(trackTarget.x - this.position.x, trackTarget.z - this.position.z);
      this.mesh.rotation.y = angle;

      // Set velocity towards target
      const dirX = Math.sin(angle);
      const dirZ = Math.cos(angle);
      this.velocity.x = dirX * this.speed;
      this.velocity.z = dirZ * this.speed;

      // Leg swing walk animation
      const swingTime = performance.now() * 0.009;
      this.leftLeg.rotation.x = Math.sin(swingTime) * 0.6;
      this.rightLeg.rotation.x = -Math.sin(swingTime) * 0.6;
    } else {
      // Idle/Decelerate
      this.velocity.x += (0 - this.velocity.x) * 8 * dt;
      this.velocity.z += (0 - this.velocity.z) * 8 * dt;
      
      this.leftLeg.rotation.x += (0 - this.leftLeg.rotation.x) * 10 * dt;
      this.rightLeg.rotation.x += (0 - this.rightLeg.rotation.x) * 10 * dt;
    }

    // Gravity
    this.velocity.y -= 26.0 * dt;

    // Apply AABB physics movements
    this.applyPhysics(dt, world);

    // Constrain position within Zombie Zone bounds (X: -100 to -10, Z: 10 to 100)
    // Do not constrain during night time or in battle mode!
    if (!(window as any).battleModeActive && !isNight) {
      if (this.position.x < -100) { this.position.x = -100; this.velocity.x = 0; }
      if (this.position.x > -10) { this.position.x = -10; this.velocity.x = 0; }
      if (this.position.z < 10) { this.position.z = 10; this.velocity.z = 0; }
      if (this.position.z > 100) { this.position.z = 100; this.velocity.z = 0; }
    }

    // Sync mesh position
    this.mesh.position.copy(this.position);

    // Attack target if close
    if (targetDist <= 1.35) {
      const now = performance.now() / 1000;
      if (now - this.lastAttackTime >= this.attackCooldown) {
        // Calculate knockback direction
        const kbDir = new THREE.Vector3().subVectors(trackTarget, this.position).normalize();
        kbDir.y = 0.45; // Upward angle
        
        if (isPlayerTarget) {
          onPlayerHit(this.attackDamage, kbDir);
        } else if (targetVillager) {
          targetVillager.takeDamage(this.attackDamage, kbDir.multiplyScalar(1.5));
          audio.playPunchSound();
        }
        this.lastAttackTime = now;
      }
    }

    // Fall-out-of-world guard: snap zombie back to zombie zone
    if (this.position.y < -5) {
      const rx = Math.floor(-98 + Math.random() * 85);
      const rz2 = Math.floor(12 + Math.random() * 85);
      let sy = 63;
      while (sy > 0 && !world.isSolid(rx, sy, rz2)) {
        sy--;
      }
      this.position.set(rx, sy + 1.1, rz2);
      this.velocity.set(0, 0, 0);
      this.mesh.position.copy(this.position);
    }
  }

  private applyPhysics(dt: number, world: World): void {
    // Y Axis Move & Collide
    this.position.y += this.velocity.y * dt;
    this.resolveCollisions('y', world);

    // X Axis Move & Collide
    this.position.x += this.velocity.x * dt;
    this.resolveCollisions('x', world);

    // Z Axis Move & Collide
    this.position.z += this.velocity.z * dt;
    this.resolveCollisions('z', world);
  }

  private resolveCollisions(axis: 'x' | 'y' | 'z', world: World): void {
    const minX = this.position.x - this.width / 2;
    const maxX = this.position.x + this.width / 2;
    const minY = this.position.y;
    const maxY = this.position.y + this.height;
    const minZ = this.position.z - this.width / 2;
    const maxZ = this.position.z + this.width / 2;

    const xStart = Math.floor(minX);
    const xEnd = Math.floor(maxX);
    const yStart = Math.floor(minY);
    const yEnd = Math.floor(maxY);
    const zStart = Math.floor(minZ);
    const zEnd = Math.floor(maxZ);

    for (let x = xStart; x <= xEnd; x++) {
      for (let y = yStart; y <= yEnd; y++) {
        for (let z = zStart; z <= zEnd; z++) {
          if (world.isSolid(x, y, z)) {
            if (axis === 'y') {
              if (this.velocity.y < 0) {
                this.position.y = y + 1;
                this.isGrounded = true;
                this.velocity.y = 0;
              } else if (this.velocity.y > 0) {
                this.position.y = y - this.height - 0.001;
                this.velocity.y = 0;
              }
              return;
            }

            if (axis === 'x') {
              if (this.velocity.x > 0) {
                this.position.x = x - this.width / 2 - 0.001;
              } else if (this.velocity.x < 0) {
                this.position.x = x + 1 + this.width / 2 + 0.001;
              }
              
              // Zombie pathfinding jump!
              // If zombie hits a block horizontally and is grounded, it jumps!
              if (this.isGrounded && this.velocity.y === 0) {
                this.velocity.y = 7.5;
                this.isGrounded = false;
              }
              
              this.velocity.x = 0;
              return;
            }

            if (axis === 'z') {
              if (this.velocity.z > 0) {
                this.position.z = z - this.width / 2 - 0.001;
              } else if (this.velocity.z < 0) {
                this.position.z = z + 1 + this.width / 2 + 0.001;
              }

              // Pathfinding jump
              if (this.isGrounded && this.velocity.y === 0) {
                this.velocity.y = 7.5;
                this.isGrounded = false;
              }

              this.velocity.z = 0;
              return;
            }
          }
        }
      }
    }

    if (axis === 'y' && this.velocity.y !== 0) {
      this.isGrounded = false;
    }
  }
}
