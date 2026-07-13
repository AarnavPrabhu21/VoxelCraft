import * as THREE from 'three';
import { Zombie } from './zombie';
import { World } from './world';
import { audio } from '../audio/audio';

// Active enemy projectiles collection
export const enemyProjectiles: EnemyProjectile[] = [];

// Projectile for Flying Villains (fire-breath) and Raja Boss (RPG fireball)
export class EnemyProjectile {
  public mesh: THREE.Mesh;
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public size: number;
  public damage: number;
  public isRajaRPG: boolean;
  public isDead = false;
  private lifeTimer = 4.0; // Despawns after 4 seconds

  constructor(startPos: THREE.Vector3, targetPos: THREE.Vector3, isRaja = false) {
    this.position.copy(startPos);
    this.isRajaRPG = isRaja;
    this.size = isRaja ? 0.75 : 0.25;
    this.damage = isRaja ? 16 : 5;

    const geo = new THREE.SphereGeometry(this.size, 8, 8);
    // Molten red for RPG, orange flame for bat fire-breath
    const mat = new THREE.MeshBasicMaterial({
      color: isRaja ? 0xef4444 : 0xf97316,
      toneMapped: false
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(this.position);

    // Calculate direction vector to player
    const dir = new THREE.Vector3().subVectors(targetPos, startPos).normalize();
    const speed = isRaja ? 10.0 : 7.0;
    this.velocity.copy(dir).multiplyScalar(speed);
  }

  public update(dt: number, player: any, onHit: () => void): void {
    this.position.addScaledVector(this.velocity, dt);
    this.mesh.position.copy(this.position);

    // Bounding collision check with player body (player height is 2.0, width is 0.8)
    const dx = this.position.x - player.position.x;
    const dz = this.position.z - player.position.z;
    const dy = this.position.y - (player.position.y + 1.0); // compare to player center height
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    if (horizontalDist < (this.size + 0.5) && Math.abs(dy) < 1.1) {
      this.isDead = true;
      player.takeDamage(this.damage);
      onHit();
    }

    this.lifeTimer -= dt;
    if (this.lifeTimer <= 0) {
      this.isDead = true;
    }
  }
}

// 1. MASTER ZOMBIE: 3x Health, 1.5x Damage, 1.2x Speed
export class MasterZombie extends Zombie {
  public tier = 'master';

  constructor() {
    super();
    this.maxHealth = 60;
    this.health = 60;
    this.speed = 2.88; // 2.4 * 1.2
    this.attackDamage = 6; // 4 * 1.5

    // Change shirt visual to shiny golden yellow to denote master tier
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshLambertMaterial;
        // Search for the shirt material (original 0x0ea5e9 teal blue)
        if (mat.color && mat.color.getHex() === 0x0ea5e9) {
          child.material = new THREE.MeshLambertMaterial({ color: 0xeab308 });
        }
      }
    });
  }
}

// 2. SAINIK MINION: Fast, low-health minion spawned by Raja
export class SainikMinion extends Zombie {
  public tier = 'sainik';

  constructor() {
    super();
    this.maxHealth = 20;
    this.health = 20;
    this.speed = 3.6; // Very fast
    this.attackDamage = 3;
    this.width = 0.45;
    this.height = 1.35;

    // Mini scale
    this.mesh.scale.set(0.75, 0.75, 0.75);

    // Change skin to crimson red
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshLambertMaterial;
        // Original skin color is 0x4d7c0f green
        if (mat.color && mat.color.getHex() === 0x4d7c0f) {
          child.material = new THREE.MeshLambertMaterial({ color: 0xd97706 }); // Fiery orange/red
        }
      }
    });
  }
}

// 3. MAHA VILLAIN: Giant Boss, 10x health, heavy slow melee
export class MahaVillain extends Zombie {
  public tier = 'maha';

  constructor() {
    super();
    this.maxHealth = 200;
    this.health = 200;
    this.speed = 1.55; // Slow
    this.attackDamage = 12;
    this.attackCooldown = 2.2;
    this.width = 1.3;
    this.height = 3.6;

    // Heavy scale
    this.mesh.scale.set(2.0, 2.0, 2.0);

    // Dark iron armor colors
    const ironArmorMat = new THREE.MeshLambertMaterial({ color: 0x3f3f46 });
    const purpleEyeMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshBasicMaterial;
        if (mat.color && mat.color.getHex() === 0x0ea5e9) {
          // Torso
          child.material = ironArmorMat;
        } else if (mat.color && mat.color.getHex() === 0x4d7c0f) {
          // Skin
          child.material = new THREE.MeshLambertMaterial({ color: 0x18181b });
        } else if (mat.color && mat.color.getHex() === 0xef4444) {
          // Glowing purple eyes
          child.material = purpleEyeMat;
        }
      }
    });
  }
}

// 4. RAJA BOSS: Molten Titan, RPG projectile, Minions under 50% HP
export class RajaBoss extends Zombie {
  public tier = 'raja';
  private sceneRef: THREE.Scene;
  private zombiesArrayRef: Zombie[];
  public hasSpawnedMinions = false;
  private lastFireballTime = 0;

  constructor(scene: THREE.Scene, zombiesArray: Zombie[]) {
    super();
    this.sceneRef = scene;
    this.zombiesArrayRef = zombiesArray;

    this.maxHealth = 400;
    this.health = 400;
    this.speed = 1.25; // Slow
    this.attackDamage = 20;
    this.attackCooldown = 3.0;
    this.width = 1.8;
    this.height = 5.0;

    // Titan scale
    this.mesh.scale.set(2.8, 2.8, 2.8);

    // Molten visual theme
    const moltenMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      emissive: 0xea580c,
      roughness: 0.8
    });
    const brightRedMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshBasicMaterial;
        if (mat.color && mat.color.getHex() === 0xef4444) {
          // Glowing molten red eyes
          child.material = brightRedMat;
        } else {
          child.material = moltenMat;
        }
      }
    });

    // Add glowing lava point light in head
    const glow = new THREE.PointLight(0xea580c, 3.0, 8.0);
    glow.position.set(0, 1.5, 0);
    this.mesh.add(glow);
  }

  public override update(
    dt: number,
    playerPos: THREE.Vector3,
    world: World,
    villagersList: any[],
    onPlayerHit: (damage: number, knockback: THREE.Vector3) => void
  ): void {
    if (this.isDead) return;

    super.update(dt, playerPos, world, villagersList, onPlayerHit);

    const now = performance.now() / 1000;

    // Ranged RPG Projectile Attack every 3.5s if player is nearby
    const distToPlayer = this.position.distanceTo(playerPos);
    if (distToPlayer < 24.0 && now - this.lastFireballTime >= 3.5) {
      this.lastFireballTime = now;
      audio.playBowShootSound(); // fire sound

      // Spawn projectile at chest height
      const startPos = this.position.clone().add(new THREE.Vector3(0, 3.5, 0));
      const proj = new EnemyProjectile(startPos, playerPos, true);
      this.sceneRef.add(proj.mesh);
      enemyProjectiles.push(proj);
    }

    // Spawn 2-3 Sainik Minions when health drops below 50%
    if (this.health <= this.maxHealth * 0.5 && !this.hasSpawnedMinions) {
      this.hasSpawnedMinions = true;
      audio.playQuestSuccessSound(); // Summon horn sound

      for (let i = 0; i < 3; i++) {
        const minion = new SainikMinion();
        // Spawn near boss
        minion.position.set(
          this.position.x + (Math.random() - 0.5) * 5,
          this.position.y + 1,
          this.position.z + (Math.random() - 0.5) * 5
        );
        minion.mesh.position.copy(minion.position);
        this.sceneRef.add(minion.mesh);
        this.zombiesArrayRef.push(minion);
      }

      // Display boss warning banner
      let banner = document.getElementById('pet-mode-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'pet-mode-banner';
        document.body.appendChild(banner);
      }
      banner.className = 'stay';
      banner.textContent = `RAJA BOSS: SAINIK MINIONS SPAWNED!`;
      banner.style.opacity = '1';
      setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 3000);
    }
  }
}

// 5. FLYING VILLAIN: Bobbing flight altitude, dive-attacks, ranged fire-breath
export type FlyingState = 'PATROL' | 'DIVE' | 'RETURN';

export class FlyingVillain {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public health = 50;
  public maxHealth = 50;
  public isDead = false;

  private type: 'fire-bat' | 'phantom';
  private state: FlyingState = 'PATROL';
  private patrolAltitude = 76.0;
  private diveSpeed = 9.0;
  private patrolSpeed = 3.0;

  private sceneRef: THREE.Scene;
  private lastFireTime = 0;
  private attackDamage = 6;

  // Visual wings
  private leftWing!: THREE.Mesh;
  private rightWing!: THREE.Mesh;

  constructor(type: 'fire-bat' | 'phantom', spawnX: number, spawnZ: number, scene: THREE.Scene) {
    this.type = type;
    this.sceneRef = scene;
    this.position.set(spawnX, this.patrolAltitude, spawnZ);
    this.mesh.position.copy(this.position);

    this.buildMesh();
  }

  private buildMesh(): void {
    const mainColor = this.type === 'fire-bat' ? 0x991b1b : 0x5b21b6; // Deep Crimson or Deep Purple
    const mainMat = new THREE.MeshLambertMaterial({ color: mainColor });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 }); // Glowing yellow eyes

    // Body Core
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), mainMat);
    this.mesh.add(core);

    // Red Eyes
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), eyeMat);
    eye.position.set(-0.15, 0.05, 0.24); this.mesh.add(eye);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), eyeMat);
    eyeR.position.set(0.15, 0.05, 0.24); this.mesh.add(eyeR);

    // Wings
    const wingGeo = new THREE.BoxGeometry(0.8, 0.04, 0.35);
    this.leftWing = new THREE.Mesh(wingGeo, mainMat);
    this.leftWing.position.set(-0.6, 0, 0);
    this.mesh.add(this.leftWing);

    this.rightWing = new THREE.Mesh(wingGeo, mainMat);
    this.rightWing.position.set(0.6, 0, 0);
    this.mesh.add(this.rightWing);

    // Bat ears
    const earGeo = new THREE.ConeGeometry(0.06, 0.2, 4);
    earGeo.rotateX(Math.PI / 2);
    const earL = new THREE.Mesh(earGeo, mainMat);
    earL.position.set(-0.15, 0.35, 0);
    this.mesh.add(earL);
    const earR = new THREE.Mesh(earGeo, mainMat);
    earR.position.set(0.15, 0.35, 0);
    this.mesh.add(earR);
  }

  public takeDamage(amount: number): void {
    if (this.isDead) return;
    this.health -= amount;
    audio.playBreakSound();

    if (this.health <= 0) {
      this.die();
    }
  }

  private die(): void {
    this.isDead = true;
    audio.playBreakSound();

    // Spiral fall animation
    const fallAnim = () => {
      if (this.position.y > 0) {
        this.position.y -= 12.0 * 0.016;
        this.mesh.rotation.y += 0.2;
        this.mesh.rotation.z += 0.05;
        this.mesh.position.copy(this.position);
        requestAnimationFrame(fallAnim);
      } else {
        this.mesh.visible = false;
      }
    };
    fallAnim();
  }

  public update(dt: number, playerPos: THREE.Vector3, onPlayerHit: (damage: number) => void): void {
    if (this.isDead) return;

    // Check if player is inside Zombie Zone (always true in Battle Mode)
    const playerInZone = (window as any).battleModeActive || (playerPos.x >= -100 && playerPos.x <= -10 && playerPos.z >= 10 && playerPos.z <= 100);
    
    // Override target position if player is outside the zone
    const targetPos = playerInZone ? playerPos : new THREE.Vector3(-55, this.patrolAltitude, 55);
    const distToTarget = this.position.distanceTo(targetPos);
    const now = performance.now() / 1000;

    // Wing flap animation
    const flap = Math.sin(performance.now() * 0.012) * 0.45;
    this.leftWing.rotation.z = flap;
    this.rightWing.rotation.z = -flap;

    // 1. STATE MACHINE
    if (this.state === 'PATROL') {
      // Sine wave altitude bobbing
      const targetY = this.patrolAltitude + Math.sin(performance.now() * 0.003) * 1.2;
      this.position.y += (targetY - this.position.y) * 4.0 * dt;

      // Face target
      const angle = Math.atan2(targetPos.x - this.position.x, targetPos.z - this.position.z);
      this.mesh.rotation.y = angle;

      // Patrol movement: circle target at distance
      const patrolTarget = targetPos.clone().add(new THREE.Vector3(
        Math.cos(performance.now() * 0.0004) * 16,
        0,
        Math.sin(performance.now() * 0.0004) * 16
      ));
      const moveDir = new THREE.Vector3().subVectors(patrolTarget, this.position);
      moveDir.y = 0;
      moveDir.normalize();
      this.position.addScaledVector(moveDir, this.patrolSpeed * dt);

      // Trigger DIVE if within range and player is inside zone
      if (playerInZone && distToTarget < 12.0) {
        this.state = 'DIVE';
      }

      // Ranged Fire-Breath Attack (only if player in zone)
      if (playerInZone && distToTarget < 24.0 && now - this.lastFireTime >= 2.5) {
        this.lastFireTime = now;
        audio.playBowShootSound(); // Flame sound

        const startPos = this.position.clone();
        const proj = new EnemyProjectile(startPos, playerPos, false);
        this.sceneRef.add(proj.mesh);
        enemyProjectiles.push(proj);
      }

    } else if (this.state === 'DIVE') {
      // Direct charge towards target position
      const dir = new THREE.Vector3().subVectors(targetPos, this.position).normalize();
      const angle = Math.atan2(dir.x, dir.z);
      this.mesh.rotation.y = angle;

      this.position.addScaledVector(dir, this.diveSpeed * dt);

      // Melee attack hit
      if (playerInZone && distToTarget < 1.3) {
        onPlayerHit(this.attackDamage);
        audio.playHurtSound();
        this.state = 'RETURN';
      }

      // Timeout/miss dive and return
      if (this.position.y <= targetPos.y - 1.0 || !playerInZone) {
        this.state = 'RETURN';
      }

    } else if (this.state === 'RETURN') {
      // Climb back to altitude
      const dir = new THREE.Vector3(targetPos.x - this.position.x, 0, targetPos.z - this.position.z);
      dir.normalize();
      // Move backwards/away while climbing
      this.position.addScaledVector(dir, -this.patrolSpeed * dt);
      this.position.y += (this.patrolAltitude - this.position.y) * 3.0 * dt;

      const angle = Math.atan2(targetPos.x - this.position.x, targetPos.z - this.position.z);
      this.mesh.rotation.y = angle;

      if (Math.abs(this.position.y - this.patrolAltitude) < 0.5) {
        this.state = 'PATROL';
      }
    }

    // Constrain position within Zombie Zone bounds (X: -100 to -10, Z: 10 to 100)
    if (!(window as any).battleModeActive) {
      if (this.position.x < -100) this.position.x = -100;
      if (this.position.x > -10) this.position.x = -10;
      if (this.position.z < 10) this.position.z = 10;
      if (this.position.z > 100) this.position.z = 100;
    }

    this.mesh.position.copy(this.position);
  }
}

export class Spider extends Zombie {
  public tier = 'spider';
  public spiderLegs: THREE.Group[] = [];
  protected legSwingTimer = 0;
  protected scaleFactor = 1.0;

  constructor(isSmall = false) {
    super();
    
    // Clear zombie meshes
    while (this.mesh.children.length > 0) {
      this.mesh.remove(this.mesh.children[0]);
    }
    
    // Create dummy parts to avoid crashes in super update if called
    this.leftLeg = new THREE.Group();
    this.rightLeg = new THREE.Group();
    this.leftArm = new THREE.Group();
    this.rightArm = new THREE.Group();
    this.fireMesh = new THREE.Mesh(); // dummy

    this.scaleFactor = isSmall ? 0.65 : 1.35;
    this.width = isSmall ? 0.7 : 1.4;
    this.height = isSmall ? 0.5 : 0.9;
    this.maxHealth = isSmall ? 15 : 35;
    this.health = this.maxHealth;
    this.speed = isSmall ? 3.8 : 2.5; // Small spiders are very fast!
    this.attackDamage = isSmall ? 3 : 6;

    this.buildSpiderMesh();
  }

  private buildSpiderMesh(): void {
    const blackMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 }); // dark stone grey/black
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // red glowing eyes

    // 1. Center Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38 * this.scaleFactor, 0.3 * this.scaleFactor, 0.38 * this.scaleFactor), blackMat);
    body.position.y = 0.25 * this.scaleFactor;
    this.mesh.add(body);

    // 2. Abdomen (back segment)
    const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.55 * this.scaleFactor, 0.42 * this.scaleFactor, 0.65 * this.scaleFactor), blackMat);
    abdomen.position.set(0, 0.32 * this.scaleFactor, -0.42 * this.scaleFactor);
    this.mesh.add(abdomen);

    // 3. Head (front segment)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3 * this.scaleFactor, 0.26 * this.scaleFactor, 0.3 * this.scaleFactor), blackMat);
    head.position.set(0, 0.28 * this.scaleFactor, 0.28 * this.scaleFactor);
    this.mesh.add(head);

    // 4. Tiny glowing red eyes (4 eyes: 2 middle, 2 outer)
    const eyeGeo = new THREE.BoxGeometry(0.04 * this.scaleFactor, 0.04 * this.scaleFactor, 0.02 * this.scaleFactor);
    const eye1 = new THREE.Mesh(eyeGeo, redMat); eye1.position.set(-0.08 * this.scaleFactor, 0.04 * this.scaleFactor, 0.152 * this.scaleFactor); head.add(eye1);
    const eye2 = new THREE.Mesh(eyeGeo, redMat); eye2.position.set(0.08 * this.scaleFactor, 0.04 * this.scaleFactor, 0.152 * this.scaleFactor); head.add(eye2);
    const eye3 = new THREE.Mesh(eyeGeo, redMat); eye3.position.set(-0.03 * this.scaleFactor, 0.05 * this.scaleFactor, 0.152 * this.scaleFactor); head.add(eye3);
    const eye4 = new THREE.Mesh(eyeGeo, redMat); eye4.position.set(0.03 * this.scaleFactor, 0.05 * this.scaleFactor, 0.152 * this.scaleFactor); head.add(eye4);

    // 5. Build 8 Legs
    const legLength = 0.55 * this.scaleFactor;
    const legThickness = 0.05 * this.scaleFactor;
    const legGeo = new THREE.BoxGeometry(legLength, legThickness, legThickness);

    for (let i = 0; i < 8; i++) {
      const isLeft = i < 4;
      const legIndex = i % 4; // 0 to 3 front-to-back

      const legPivot = new THREE.Group();
      // Position pivots on the sides of the center body
      const sideSign = isLeft ? -1 : 1;
      legPivot.position.set(sideSign * 0.18 * this.scaleFactor, 0.22 * this.scaleFactor, (0.15 - legIndex * 0.12) * this.scaleFactor);

      // Create the main leg mesh
      const legMesh = new THREE.Mesh(legGeo, blackMat);
      // Offset mesh so it rotates around the pivot connection
      legMesh.position.x = sideSign * (legLength / 2);
      // Angle the leg slightly down
      legMesh.rotation.z = sideSign * (-Math.PI / 8);

      legPivot.add(legMesh);
      
      // Initial horizontal spreading
      const spreadAngles = [Math.PI / 4, Math.PI / 12, -Math.PI / 12, -Math.PI / 4];
      legPivot.rotation.y = sideSign * spreadAngles[legIndex];

      this.mesh.add(legPivot);
      this.spiderLegs.push(legPivot);
    }
  }

  public override update(
    dt: number,
    playerPos: THREE.Vector3,
    world: World,
    villagersList: any[],
    onPlayerHit: (damage: number, knockback: THREE.Vector3) => void
  ): void {
    if (this.isDead) return;

    // Call super.update to handle movement, AABB physics, gravity, and player hits
    super.update(dt, playerPos, world, villagersList, onPlayerHit);

    // Custom Spider leg wiggle animation
    const speedSq = this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z;
    const isMoving = speedSq > 0.05;

    if (isMoving) {
      this.legSwingTimer += dt * 18.0;
      this.spiderLegs.forEach((leg, idx) => {
        const sideFactor = idx < 4 ? 1 : -1;
        const phaseOffset = (idx % 4) * (Math.PI / 2.5);
        // Wiggle leg back and forth (Y rotation) and up/down (Z rotation)
        leg.rotation.y = Math.sin(this.legSwingTimer + phaseOffset) * 0.03 * sideFactor;
        leg.rotation.z = Math.sin(this.legSwingTimer + phaseOffset) * 0.15 * sideFactor;
      });

      // Spiders jump/climb over walls easily!
      // If we are moving and hit a block, or randomly, do a pounce jump
      if (this.isGrounded && Math.random() < 0.015) {
        this.velocity.y = 8.5; // Jump pounce
        this.isGrounded = false;
        audio.playPunchSound();
      }
    } else {
      // Return to base stance
      this.spiderLegs.forEach((leg, idx) => {
        const sideSign = idx < 4 ? -1 : 1;
        const legIndex = idx % 4;
        const spreadAngles = [Math.PI / 4, Math.PI / 12, -Math.PI / 12, -Math.PI / 4];
        leg.rotation.y = sideSign * spreadAngles[legIndex];
        leg.rotation.z = 0;
      });
    }
  }
}

export class SmallSpider extends Spider {
  public override tier = 'small_spider';
  constructor() {
    super(true);
  }
}

export class BigSpider extends Spider {
  public override tier = 'big_spider';
  constructor() {
    super(false);
  }
}
