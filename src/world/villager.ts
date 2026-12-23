import * as THREE from 'three';
import { World } from './world';
import { audio } from '../audio/audio';

export class Villager {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  protected velocity = new THREE.Vector3();
  protected isGrounded = false;

  // Friendship / Kingdom stats
  public relationship: number = 0;
  public isBefriended: boolean = false;
  public trainLevel: number = 1;
  public maxHealth: number = 50;
  public health: number = 50;
  public attackDamage: number = 10;
  public attackCooldown: number = 0;
  public lastInteractTime: number = 0;
  public isDead: boolean = false;

  // Wandering AI parameters
  protected speed = 1.3; // Walk slower than zombie
  protected wanderTimer = 0;
  protected wanderDirection = new THREE.Vector3();
  protected gravity = 26.0;

  // Collision box
  private width = 0.6;
  private height = 1.8;

  // Limb swinging animation
  protected leftLeg!: THREE.Group;
  protected rightLeg!: THREE.Group;

  public role: number = 0;
  public expression: number = 0;
  public dialogPhrase: string = "";
  public isAngry: boolean = false;
  public angryTimer: number = 0;

  constructor() {
    this.role = Math.floor(Math.random() * 8);
    this.expression = Math.floor(Math.random() * 5);
    this.buildVillagerMesh();
    this.mesh.name = "villager";
  }

  private buildVillagerMesh(): void {
    // Random Skin Tones
    const skinTones = [0xfdba74, 0xd97706, 0xb45309, 0x78350f, 0x451a03];
    const skinColor = skinTones[Math.floor(Math.random() * skinTones.length)];
    const skinMat = new THREE.MeshLambertMaterial({ color: skinColor });

    // Role Color Palettes
    let topColor = 0x78350f;
    let pantsColor = 0x451a03;
    let accColor = 0xdc2626;

    switch (this.role) {
      case 0: // Executive Suit
        topColor = 0x1e293b; pantsColor = 0x0f172a; accColor = 0xdc2626;
        this.dialogPhrase = "💼 Welcome to Voxel City financial district!";
        break;
      case 1: // Police Officer / Guard
        topColor = 0x1e3a8a; pantsColor = 0x0f172a; accColor = 0xfacc15;
        this.dialogPhrase = "👮 Officer on patrol. Keep the city safe!";
        break;
      case 2: // Hawaiian Beach Tourist
        topColor = 0x06b6d4; pantsColor = 0xd97706; accColor = 0xfde047;
        this.dialogPhrase = "🏖️ Loving the ocean breeze today!";
        break;
      case 3: // Cyberpunk Biker
        topColor = 0x18181b; pantsColor = 0x1d4ed8; accColor = 0xdc2626;
        this.dialogPhrase = "⚡ Nice ride, cyber traveler!";
        break;
      case 4: // Doctor / Scientist
        topColor = 0xf8fafc; pantsColor = 0x06b6d4; accColor = 0x38bdf8;
        this.dialogPhrase = "🥼 Science and health come first!";
        break;
      case 5: // Royal Monarch / Noble
        topColor = 0x7e22ce; pantsColor = 0x991b1b; accColor = 0xfacc15;
        this.dialogPhrase = "👑 All hail the Voxel Kingdom!";
        break;
      case 6: // Street Athlete
        topColor = 0xdc2626; pantsColor = 0x18181b; accColor = 0xffffff;
        this.dialogPhrase = "🏃 Staying fast and athletic!";
        break;
      default: // Merchant Villager
        topColor = 0x78350f; pantsColor = 0x451a03; accColor = 0x15803d;
        this.dialogPhrase = "🪙 Need rare items or trades?";
        break;
    }

    const topMat = new THREE.MeshLambertMaterial({ color: topColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: pantsColor });
    const accMat = new THREE.MeshLambertMaterial({ color: accColor });

    // 1. Torso
    const torsoGeo = new THREE.BoxGeometry(0.6, 0.9, 0.4);
    const torso = new THREE.Mesh(torsoGeo, topMat);
    torso.position.y = 0.75;
    this.mesh.add(torso);

    // Tie / Badge / Stethoscope accent
    if (this.role === 0) {
      // Red Tie
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.04), accMat);
      tie.position.set(0, 0.05, 0.22);
      torso.add(tie);
    } else if (this.role === 1) {
      // Police Badge
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), accMat);
      badge.position.set(-0.16, 0.2, 0.22);
      torso.add(badge);
    } else if (this.role === 4) {
      // Lab coat inner teal shirt
      const scrub = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.04), pantsMat);
      scrub.position.set(0, 0, 0.21);
      torso.add(scrub);
    }

    // 2. Head & Nose
    const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.35;
    this.mesh.add(head);

    // Voxel Nose
    const noseGeo = new THREE.BoxGeometry(0.12, 0.25, 0.14);
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, -0.05, 0.28);
    head.add(nose);

    // Facial Expressions & Glasses
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    if (this.expression === 1 || this.role === 2 || this.role === 3) {
      // Tinted Sunglasses
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      shades.position.set(0, 0.06, 0.25);
      head.add(shades);
    } else {
      // Eyes (Green or Dark pupils)
      const eyeGeo = new THREE.BoxGeometry(0.07, 0.08, 0.02);
      const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
      leftEye.position.set(-0.16, 0.06, 0.26);
      head.add(leftEye);

      const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
      rightEye.position.set(0.16, 0.06, 0.26);
      head.add(rightEye);

      // Smiling mouth line
      if (this.expression === 0 || this.expression === 4) {
        const smile = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0x991b1b }));
        smile.position.set(0, -0.16, 0.26);
        head.add(smile);
      }
    }

    // Hats & Crowns
    if (this.role === 5) {
      // 👑 Golden Royal Crown with Red Ruby Gems
      const crownBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.54), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.1 }));
      crownBase.position.set(0, 0.32, 0);
      head.add(crownBase);

      const ruby = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      ruby.position.set(0, 0, 0.28);
      crownBase.add(ruby);
    } else if (this.role === 1) {
      // 👮 Police Officer Visor Cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.58), new THREE.MeshLambertMaterial({ color: 0x1e3a8a }));
      cap.position.set(0, 0.28, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.2), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      visor.position.set(0, -0.06, 0.28);
      cap.add(visor);
      head.add(cap);
    } else if (this.role === 2 || this.role === 7) {
      // 👒 Straw Hat
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.32, 0.12, 8), new THREE.MeshLambertMaterial({ color: 0xfde047 }));
      hat.position.set(0, 0.3, 0);
      head.add(hat);
    }

    // 3. Crossed Arms
    const armBoxGeo = new THREE.BoxGeometry(0.65, 0.22, 0.35);
    const arms = new THREE.Mesh(armBoxGeo, topMat);
    arms.position.set(0, 0.78, 0.28);
    this.mesh.add(arms);

    // 4. Legs
    const legGeo = new THREE.BoxGeometry(0.2, 0.5, 0.2);

    this.leftLeg = new THREE.Group();
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
    lLegMesh.position.y = -0.25;
    this.leftLeg.add(lLegMesh);
    this.leftLeg.position.set(-0.15, 0.5, 0);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rLegMesh.position.y = -0.25;
    this.rightLeg.add(rLegMesh);
    this.rightLeg.position.set(0.15, 0.5, 0);
    this.mesh.add(this.rightLeg);

    // 5. Functional 3D Overhead Blood / Health Bar
    this.buildHealthBarMesh();
  }

  protected healthBarMesh: THREE.Group | null = null;
  protected healthFillMesh: THREE.Mesh | null = null;

  private buildHealthBarMesh(): void {
    this.healthBarMesh = new THREE.Group();
    this.healthBarMesh.position.set(0, 2.05, 0); // Mounted above head

    // Black border background box
    const bgGeo = new THREE.PlaneGeometry(0.85, 0.14);
    const bgMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    this.healthBarMesh.add(bgMesh);

    // Red blood fill bar
    const fillGeo = new THREE.PlaneGeometry(0.8, 0.10);
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
    this.healthFillMesh = new THREE.Mesh(fillGeo, fillMat);
    this.healthFillMesh.position.set(0, 0, 0.005);
    this.healthBarMesh.add(this.healthFillMesh);

    this.mesh.add(this.healthBarMesh);
  }

  public updateHealthBar(camera: THREE.Camera): void {
    if (!this.healthBarMesh || !this.healthFillMesh) return;

    if (this.isDead) {
      this.healthBarMesh.visible = false;
      return;
    }

    this.healthBarMesh.visible = true;
    
    // Always face camera so blood bar is visible from any angle
    this.healthBarMesh.quaternion.copy(camera.quaternion);

    // Update fill scale based on current health / maxHealth
    const healthPercent = Math.max(0, Math.min(1, this.health / this.maxHealth));
    this.healthFillMesh.scale.x = healthPercent;
    this.healthFillMesh.position.x = -0.4 * (1 - healthPercent); // Left-aligned fill shift
  }

  // Respawn at a specified world position (finds surface below it)
  public respawn(spawnPos: THREE.Vector3, world: World): void {
    const rx = Math.round(spawnPos.x);
    const rz = Math.round(spawnPos.z);

    let ry = 63;
    while (ry > 1 && !world.isSolid(rx, ry, rz)) {
      ry--;
    }
    // Fallback: if surface not found use the passed y
    if (ry <= 1) ry = Math.round(spawnPos.y);

    this.position.set(rx, ry + 1.0, rz);
    this.velocity.set(0, 0, 0);
    this.isDead = false;
    this.health = this.maxHealth;
    this.mesh.position.copy(this.position);
    this.mesh.visible = true;

    // Pick initial wander direction
    this.chooseNewWanderDirection();
  }

  private chooseNewWanderDirection(): void {
    const angle = Math.random() * Math.PI * 2;
    this.wanderDirection.set(Math.cos(angle), 0, Math.sin(angle)).normalize();
    this.wanderTimer = 2.0 + Math.random() * 4.0; // Wander for 2-6 seconds
  }

  public update(dt: number, world: World, playerPos: THREE.Vector3, hostiles: any[]): void {
    if (this.isDead) return;
    dt = Math.min(dt, 0.1);

    if (this.attackCooldown > 0) {
      this.attackCooldown -= dt;
    }

    // 0. ANGRY NPC COUNTER-ATTACK AI (Attacks player back when hit!)
    if (this.isAngry && playerPos) {
      this.angryTimer -= dt;
      if (this.angryTimer <= 0) {
        this.isAngry = false;
      }

      const distToPlayer = this.position.distanceTo(playerPos);
      const angle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      this.mesh.rotation.y = angle;

      const dirX = Math.sin(angle);
      const dirZ = Math.cos(angle);
      this.velocity.x = dirX * this.speed * 2.8; // Charge at player!
      this.velocity.z = dirZ * this.speed * 2.8;

      if (distToPlayer < 1.8 && this.attackCooldown <= 0) {
        this.attackCooldown = 0.8;
        audio.playPunchSound();

        // Punch arm swing animation
        this.leftLeg.rotation.x = -0.8;
        this.rightLeg.rotation.x = 0.8;

        if ((window as any).dealPlayerDamage) {
          (window as any).dealPlayerDamage(2, `Angry ${this.dialogPhrase.split(" ")[0]} NPC Punch`);
        }
      }
    } else {
      const isFighting = this.isBefriended || (window as any).battleModeActive;
      if (isFighting) {
        // 1. Combat AI: search for closest active zombie/villain within 40 blocks
        let target: any = null;
        let minDist = 40.0;
        hostiles.forEach(h => {
          if (!h.isDead) {
            const d = this.position.distanceTo(h.position);
            if (d < minDist) {
              minDist = d;
              target = h;
            }
          }
        });

        if (target) {
          // Move towards target!
          const angle = Math.atan2(target.position.x - this.position.x, target.position.z - this.position.z);
          this.mesh.rotation.y = angle;
          
          const dirX = Math.sin(angle);
          const dirZ = Math.cos(angle);
          this.velocity.x = dirX * this.speed * 2.2; // Run to fight!
          this.velocity.z = dirZ * this.speed * 2.2;

          // Melee Attack on collision
          if (minDist < 1.6 && this.attackCooldown <= 0) {
            this.attackCooldown = 1.0; // 1 attack per second
            // Deal damage
            target.takeDamage(this.attackDamage, new THREE.Vector3(dirX * 2, 0.2, dirZ * 2));
            audio.playPunchSound();
            
            // Arm swing visual punch animation
            this.leftLeg.rotation.x = -0.5;
            this.rightLeg.rotation.x = 0.5;
          }
        } else if (this.isBefriended) {
          // 2. Follow Player AI: follow if player is far away
          const distToPlayer = this.position.distanceTo(playerPos);
          if (distToPlayer > 4.5) {
            const angle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
            this.mesh.rotation.y = angle;
            
            const dirX = Math.sin(angle);
            const dirZ = Math.cos(angle);
            this.velocity.x = dirX * this.speed * 1.5;
            this.velocity.z = dirZ * this.speed * 1.5;
          } else if (distToPlayer < 2.5) {
            // stop near player
            this.velocity.x = 0;
            this.velocity.z = 0;
          } else {
            // drift to stop
            this.velocity.x *= 0.8;
            this.velocity.z *= 0.8;
          }
        } else {
          // Normal wandering/patrol AI if no targets are around
          this.wanderTimer -= dt;
          if (this.wanderTimer <= 0) {
            if (Math.random() > 0.4) {
              this.chooseNewWanderDirection();
            } else {
              this.wanderDirection.set(0, 0, 0);
              this.wanderTimer = 1.0 + Math.random() * 2.0;
            }
          }
          this.velocity.x = this.wanderDirection.x * this.speed;
          this.velocity.z = this.wanderDirection.z * this.speed;
        }
      } else {
        // Normal wandering state
        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0) {
          if (Math.random() > 0.4) {
            this.chooseNewWanderDirection();
          } else {
            this.wanderDirection.set(0, 0, 0);
            this.wanderTimer = 1.0 + Math.random() * 2.0;
          }
        }
        this.velocity.x = this.wanderDirection.x * this.speed;
        this.velocity.z = this.wanderDirection.z * this.speed;
      }
    }

    // Allow villagers to wander freely throughout the entire city & world!
    // Apply gravity
    if (!this.isGrounded) {
      this.velocity.y -= this.gravity * dt;
    }

    // -- Y Axis (Gravity / Ground landing) --
    this.position.y += this.velocity.y * dt;
    this.isGrounded = false;
    if (this.resolveCollisions(world, 'y')) {
      if (this.velocity.y < 0) {
        this.isGrounded = true;
        this.velocity.y = 0;
      } else {
        this.velocity.y = 0; // Hit ceiling
      }
    }

    // -- X Axis --
    this.position.x += this.velocity.x * dt;
    const hitWallX = this.resolveCollisions(world, 'x');

    // -- Z Axis --
    this.position.z += this.velocity.z * dt;
    const hitWallZ = this.resolveCollisions(world, 'z');

    // Pathfinding jumping (if hit block horizontally, jump over it!)
    if ((hitWallX || hitWallZ) && this.isGrounded) {
      this.velocity.y = 6.8; // jump impulse
      this.isGrounded = false;
    }

    // Sync mesh coords
    this.mesh.position.copy(this.position);

    // Look in moving direction
    if (this.velocity.x !== 0 || this.velocity.z !== 0) {
      const angle = Math.atan2(this.velocity.x, this.velocity.z);
      this.mesh.rotation.y = angle;
    }

    // 3. Leg swing animation
    if (this.velocity.x !== 0 || this.velocity.z !== 0) {
      const swingTime = performance.now() * 0.007;
      const legAngle = Math.sin(swingTime) * 0.45;
      this.leftLeg.rotation.x = legAngle;
      this.rightLeg.rotation.x = -legAngle;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
    // Fall-out-of-world guard: reset villager to village if they fall below y=-5
    if (this.position.y < -5) {
      const rx = Math.floor(122 + Math.random() * 56);
      const rz2 = Math.floor(122 + Math.random() * 56);
      let sy = 63;
      while (sy > 0 && !world.isSolid(rx, sy, rz2)) {
        sy--;
      }
      this.position.set(rx, sy + 1.1, rz2);
      this.velocity.set(0, 0, 0);
    }

  }

  public takeDamage(amount: number, knockback: THREE.Vector3): void {
    if (this.isDead) return;
    this.health -= amount;
    this.velocity.add(knockback);
    this.isAngry = true;
    this.angryTimer = 30.0; // Become angry and counter-attack player for 30s!

    // Realistic Blood Splatter Particles for NPCs
    const p = this.position;
    const parentScene = this.mesh.parent;
    
    if (parentScene) {
      for (let i = 0; i < 14; i++) {
        const rx = p.x + (Math.random() - 0.5) * 0.3;
        const ry = p.y + 0.9 + (Math.random() - 0.5) * 0.5;
        const rz = p.z + (Math.random() - 0.5) * 0.3;
        
        // Deep Crimson Blood Box Particles
        const size = 0.06 + Math.random() * 0.08;
        const pGeo = new THREE.BoxGeometry(size, size, size);
        const pMat = new THREE.MeshBasicMaterial({ 
          color: Math.random() < 0.7 ? 0x990000 : 0xcc0000,
          transparent: true,
          opacity: 0.95
        });
        const pMesh = new THREE.Mesh(pGeo, pMat);
        pMesh.position.set(rx, ry, rz);
        parentScene.add(pMesh);
        
        // Explosion velocity outward from hit
        const pVel = new THREE.Vector3(
          knockback.x * 0.3 + (Math.random() - 0.5) * 2.5,
          Math.random() * 2.8 + 1.2,
          knockback.z * 0.3 + (Math.random() - 0.5) * 2.5
        );
        
        (window as any).activeParticles = (window as any).activeParticles || [];
        (window as any).activeParticles.push({
          mesh: pMesh,
          velocity: pVel,
          life: 0.5 + Math.random() * 0.3
        });
      }
    }

    if (this.health <= 0) {
      this.isDead = true;
      this.mesh.rotation.z = Math.PI / 2; // lie down
      this.mesh.position.y -= 0.4;

      // Spawn persistent Blood Pool on ground when NPC dies
      if (parentScene) {
        const poolGeo = new THREE.PlaneGeometry(0.8 + Math.random() * 0.4, 0.8 + Math.random() * 0.4);
        const poolMat = new THREE.MeshBasicMaterial({ 
          color: 0x800000, 
          transparent: true, 
          opacity: 0.85, 
          side: THREE.DoubleSide 
        });
        const poolMesh = new THREE.Mesh(poolGeo, poolMat);
        poolMesh.rotation.x = -Math.PI / 2;
        poolMesh.position.set(this.position.x, this.position.y + 0.02, this.position.z);
        parentScene.add(poolMesh);

        setTimeout(() => {
          parentScene.remove(poolMesh);
          poolGeo.dispose();
          poolMat.dispose();
        }, 12000); // blood pool lingers for 12 seconds
      }

      // Respawn after 5 seconds instead of permanently disappearing
      setTimeout(() => {
        if (!this.mesh.parent) return;
        this.isDead = false;
        this.health = this.maxHealth;
        this.mesh.rotation.set(0, 0, 0);
        // Send back to a random village position
        const rx = Math.floor(122 + Math.random() * 56);
        const rz2 = Math.floor(122 + Math.random() * 56);
        this.position.set(rx, 37, rz2);
        this.mesh.position.copy(this.position);
        this.velocity.set(0, 0, 0);
        this.chooseNewWanderDirection();
      }, 5000);
    }
  }

  protected resolveCollisions(world: World, axis: 'x' | 'y' | 'z'): boolean {
    const minX = Math.floor(this.position.x - this.width / 2);
    const maxX = Math.floor(this.position.x + this.width / 2);
    const minY = Math.floor(this.position.y);
    const maxY = Math.floor(this.position.y + this.height);
    const minZ = Math.floor(this.position.z - this.width / 2);
    const maxZ = Math.floor(this.position.z + this.width / 2);

    let hasCollision = false;

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          if (world.isSolid(x, y, z)) {
            // AABB Collision overlap check
            const overlapX = Math.min(this.position.x + this.width/2, x + 1) - Math.max(this.position.x - this.width/2, x);
            const overlapY = Math.min(this.position.y + this.height, y + 1) - Math.max(this.position.y, y);
            const overlapZ = Math.min(this.position.z + this.width/2, z + 1) - Math.max(this.position.z - this.width/2, z);

            if (overlapX > 0 && overlapY > 0 && overlapZ > 0) {
              hasCollision = true;

              if (axis === 'y') {
                if (this.velocity.y < 0) {
                  this.position.y = y + 1; // Stand on top
                } else {
                  this.position.y = y - this.height; // Head hit block
                }
              } else if (axis === 'x') {
                if (this.velocity.x > 0) {
                  this.position.x = x - this.width / 2;
                } else {
                  this.position.x = x + 1 + this.width / 2;
                }
              } else if (axis === 'z') {
                if (this.velocity.z > 0) {
                  this.position.z = z - this.width / 2;
                } else {
                  this.position.z = z + 1 + this.width / 2;
                }
              }
            }
          }
        }
      }
    }

    return hasCollision;
  }
}

// 2. Farmer NPC: Fixed position, till animation loop
export class FarmerNPC {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  private hoeMesh!: THREE.Mesh;
  private arms!: THREE.Mesh;

  constructor(x: number, y: number, z: number) {
    this.position.set(x, y, z);
    this.mesh.position.copy(this.position);
    this.buildFarmerMesh();
    this.mesh.name = "farmer";
  }

  private buildFarmerMesh(): void {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
    const clothesMat = new THREE.MeshLambertMaterial({ color: 0x047857 }); // green farmer shirt
    const toolMat = new THREE.MeshLambertMaterial({ color: 0x78350f }); // wooden handle

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.35), clothesMat);
    torso.position.y = 0.7;
    this.mesh.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
    head.position.y = 1.25;
    this.mesh.add(head);

    // Nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.12), skinMat);
    nose.position.set(0, -0.05, 0.22);
    head.add(nose);

    // Arms holding tool
    this.arms = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), clothesMat);
    this.arms.position.set(0, 0.7, 0.22);
    this.mesh.add(this.arms);

    // Farming Hoe Tool
    this.hoeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), toolMat);
    this.hoeMesh.position.set(0, -0.15, 0.16);
    this.hoeMesh.rotation.x = Math.PI / 3;
    this.arms.add(this.hoeMesh);

    // Hoe head
    const ironHead = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.15), new THREE.MeshLambertMaterial({ color: 0xa1a1aa }));
    ironHead.position.set(0, -0.38, 0);
    this.hoeMesh.add(ironHead);
  }

  public update(_dt: number): void {
    // Till animation loop: bob arms/hoe up and down
    const time = performance.now() * 0.007;
    this.arms.rotation.x = Math.sin(time) * 0.35 - 0.1;
  }
}

// 3. Child NPC: Moves between 3 fixed waypoints inside village
export class ChildNPC {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  private velocity = new THREE.Vector3();
  private isGrounded = true;

  private waypoints: THREE.Vector3[] = [];
  private currentWaypointIdx = 0;
  private waitTimer = 0;
  private speed = 2.0; // Runs fast!

  private width = 0.4;
  private height = 1.1;

  private leftLeg!: THREE.Group;
  private rightLeg!: THREE.Group;

  constructor(x: number, y: number, z: number) {
    this.position.set(x, y, z);
    this.mesh.position.copy(this.position);
    this.mesh.scale.set(0.65, 0.65, 0.65); // Child scale
    this.buildChildMesh();
    this.mesh.name = "child";

    // Define 3 waypoints near spawn
    this.waypoints.push(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x + 10, y, z - 8),
      new THREE.Vector3(x - 8, y, z + 6)
    );
  }

  private buildChildMesh(): void {
    const robeMat = new THREE.MeshLambertMaterial({ color: 0xe11d48 }); // Bright red robe
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x2563eb }); // Blue pants

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.35), robeMat);
    torso.position.y = 0.6;
    this.mesh.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
    head.position.y = 1.1;
    this.mesh.add(head);

    // Nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.1), skinMat);
    nose.position.set(0, -0.05, 0.22);
    head.add(nose);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.18, 0.4, 0.18);
    this.leftLeg = new THREE.Group();
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
    lLegMesh.position.y = -0.2;
    this.leftLeg.add(lLegMesh);
    this.leftLeg.position.set(-0.12, 0.4, 0);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rLegMesh.position.y = -0.2;
    this.rightLeg.add(rLegMesh);
    this.rightLeg.position.set(0.12, 0.4, 0);
    this.mesh.add(this.rightLeg);
  }

  public update(dt: number, world: World): void {
    dt = Math.min(dt, 0.1);

    if (this.waitTimer > 0) {
      this.waitTimer -= dt;
      // decelerate
      this.velocity.x += (0 - this.velocity.x) * 8 * dt;
      this.velocity.z += (0 - this.velocity.z) * 8 * dt;
      // Reset legs
      this.leftLeg.rotation.x += (0 - this.leftLeg.rotation.x) * 10 * dt;
      this.rightLeg.rotation.x += (0 - this.rightLeg.rotation.x) * 10 * dt;
    } else {
      // Move to current target waypoint
      const target = this.waypoints[this.currentWaypointIdx];
      const dist = this.position.distanceTo(target);

      if (dist < 1.0) {
        // Arrived! Wait 1-2 seconds
        this.waitTimer = 1.0 + Math.random() * 1.5;
        this.currentWaypointIdx = (this.currentWaypointIdx + 1) % this.waypoints.length;
      } else {
        const angle = Math.atan2(target.x - this.position.x, target.z - this.position.z);
        this.mesh.rotation.y = angle;

        const dirX = Math.sin(angle);
        const dirZ = Math.cos(angle);
        this.velocity.x = dirX * this.speed;
        this.velocity.z = dirZ * this.speed;

        // Swing legs
        const swingTime = performance.now() * 0.018;
        this.leftLeg.rotation.x = Math.sin(swingTime) * 0.55;
        this.rightLeg.rotation.x = -Math.sin(swingTime) * 0.55;
      }
    }

    // Apply gravity
    this.velocity.y -= 26.0 * dt;

    // Apply simple physics
    this.position.y += this.velocity.y * dt;
    this.resolveCollisions('y', world);

    this.position.x += this.velocity.x * dt;
    this.resolveCollisions('x', world);

    this.position.z += this.velocity.z * dt;
    this.resolveCollisions('z', world);

    this.mesh.position.copy(this.position);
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
              } else {
                this.position.y = y - this.height - 0.001;
                this.velocity.y = 0;
              }
              return;
            }
            if (axis === 'x') {
              this.position.x = this.velocity.x > 0 ? (x - this.width / 2 - 0.001) : (x + 1 + this.width / 2 + 0.001);
              if (this.isGrounded && this.velocity.y === 0) {
                this.velocity.y = 7.5;
                this.isGrounded = false;
              }
              this.velocity.x = 0;
              return;
            }
            if (axis === 'z') {
              this.position.z = this.velocity.z > 0 ? (z - this.width / 2 - 0.001) : (z + 1 + this.width / 2 + 0.001);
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
    if (axis === 'y' && this.velocity.y !== 0) this.isGrounded = false;
  }
}

// 4. Ambient Buffalo NPC: Non-tameable, wanders slowly
export class AmbientBuffalo {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  private velocity = new THREE.Vector3();
  private isGrounded = true;
  private speed = 1.2;
  private wanderTimer = 0;
  private wanderDirection = new THREE.Vector3();

  private width = 0.8;
  private height = 0.9;
  private legs: THREE.Mesh[] = [];

  // Animal Type: 0=COW, 1=SHEEP, 2=PIG, 3=CHICKEN, 4=LION, 5=BEAR, 6=DEER, 7=WOLF, 8=HORSE, 9=EAGLE
  public animalType: number;

  constructor(x: number, y: number, z: number, type?: number) {
    this.position.set(x, y, z);
    this.mesh.position.copy(this.position);
    this.animalType = type !== undefined ? type : Math.floor(Math.random() * 10);
    this.buildAnimalMesh();
    this.mesh.name = "ambient-animal";
  }

  private buildAnimalMesh(): void {
    // Clear any existing children
    while (this.mesh.children.length > 0) {
      this.mesh.remove(this.mesh.children[0]);
    }
    this.legs = [];

    const blackMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
    const greyMat = new THREE.MeshLambertMaterial({ color: 0xa1a1aa });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const pinkMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
    const darkPinkMat = new THREE.MeshLambertMaterial({ color: 0xdb2777 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xfbcfe8 });
    const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const redMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
    const brownMat = new THREE.MeshLambertMaterial({ color: 0x5c3d2e });

    if (this.animalType === 0) {
      // COW
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.65), brownMat);
      body.position.y = 0.42;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), brownMat);
      head.position.set(0, 0.48, 0.32);
      this.mesh.add(head);

      const hornGeo = new THREE.BoxGeometry(0.22, 0.06, 0.06);
      const hornL = new THREE.Mesh(hornGeo, greyMat);
      hornL.position.set(-0.16, 0.08, 0); hornL.rotation.z = Math.PI / 6; head.add(hornL);
      const hornR = new THREE.Mesh(hornGeo, greyMat);
      hornR.position.set(0.16, 0.08, 0); hornR.rotation.z = -Math.PI / 6; head.add(hornR);

      const legGeo = new THREE.BoxGeometry(0.12, 0.25, 0.12);
      const leg1 = new THREE.Mesh(legGeo, blackMat); leg1.position.set(-0.15, 0.125, 0.22); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, blackMat); leg2.position.set(0.15, 0.125, 0.22); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, blackMat); leg3.position.set(-0.15, 0.125, -0.22); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, blackMat); leg4.position.set(0.15, 0.125, -0.22); this.mesh.add(leg4); this.legs.push(leg4);
    } 
    else if (this.animalType === 1) {
      // SHEEP
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.62), whiteMat);
      body.position.y = 0.42;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), skinMat);
      head.position.set(0, 0.46, 0.3);
      this.mesh.add(head);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), whiteMat);
      cap.position.set(0, 0.1, -0.02);
      head.add(cap);

      const legGeo = new THREE.BoxGeometry(0.11, 0.25, 0.11);
      const leg1 = new THREE.Mesh(legGeo, whiteMat); leg1.position.set(-0.14, 0.125, 0.2); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, whiteMat); leg2.position.set(0.14, 0.125, 0.2); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, whiteMat); leg3.position.set(-0.14, 0.125, -0.2); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, whiteMat); leg4.position.set(0.14, 0.125, -0.2); this.mesh.add(leg4); this.legs.push(leg4);
    } 
    else if (this.animalType === 2) {
      // PIG
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.58), pinkMat);
      body.position.y = 0.38;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), pinkMat);
      head.position.set(0, 0.42, 0.28);
      this.mesh.add(head);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), darkPinkMat);
      snout.position.set(0, -0.04, 0.11);
      head.add(snout);

      const legGeo = new THREE.BoxGeometry(0.11, 0.21, 0.11);
      const leg1 = new THREE.Mesh(legGeo, pinkMat); leg1.position.set(-0.13, 0.105, 0.18); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, pinkMat); leg2.position.set(0.13, 0.105, 0.18); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, pinkMat); leg3.position.set(-0.13, 0.105, -0.18); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, pinkMat); leg4.position.set(0.13, 0.105, -0.18); this.mesh.add(leg4); this.legs.push(leg4);
    } 
    else if (this.animalType === 3) {
      // CHICKEN
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.26), whiteMat);
      body.position.y = 0.26;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), whiteMat);
      head.position.set(0, 0.38, 0.1);
      this.mesh.add(head);

      const beak = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), yellowMat);
      beak.position.set(0, 0.02, 0.08);
      head.add(beak);

      const wattle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.03), redMat);
      wattle.position.set(0, -0.03, 0.05);
      head.add(wattle);

      const wingGeo = new THREE.BoxGeometry(0.04, 0.12, 0.18);
      const wingL = new THREE.Mesh(wingGeo, whiteMat); wingL.position.set(-0.13, 0.26, 0); this.mesh.add(wingL);
      const wingR = new THREE.Mesh(wingGeo, whiteMat); wingR.position.set(0.13, 0.26, 0); this.mesh.add(wingR);

      const legGeo = new THREE.BoxGeometry(0.05, 0.16, 0.05);
      const leg1 = new THREE.Mesh(legGeo, yellowMat); leg1.position.set(-0.06, 0.08, 0); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, yellowMat); leg2.position.set(0.06, 0.08, 0); this.mesh.add(leg2); this.legs.push(leg2);
    }
    else if (this.animalType === 4) {
      // LION (Golden Savanna Big Cat with Mane)
      const lionGold = new THREE.MeshLambertMaterial({ color: 0xd97706 });
      const maneMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.85), lionGold);
      body.position.y = 0.48;
      this.mesh.add(body);

      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.35), maneMat);
      mane.position.set(0, 0.58, 0.28);
      this.mesh.add(mane);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), lionGold);
      head.position.set(0, 0.6, 0.42);
      this.mesh.add(head);

      const legGeo = new THREE.BoxGeometry(0.15, 0.3, 0.15);
      const leg1 = new THREE.Mesh(legGeo, lionGold); leg1.position.set(-0.18, 0.15, 0.28); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, lionGold); leg2.position.set(0.18, 0.15, 0.28); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, lionGold); leg3.position.set(-0.18, 0.15, -0.28); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, lionGold); leg4.position.set(0.18, 0.15, -0.28); this.mesh.add(leg4); this.legs.push(leg4);
    }
    else if (this.animalType === 5) {
      // GRIZZLY BEAR (Heavy Forest Bear)
      const bearMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
      const snoutMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 1.0), bearMat);
      body.position.y = 0.55;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), bearMat);
      head.position.set(0, 0.68, 0.48);
      this.mesh.add(head);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), snoutMat);
      snout.position.set(0, -0.06, 0.22);
      head.add(snout);

      const legGeo = new THREE.BoxGeometry(0.2, 0.35, 0.2);
      const leg1 = new THREE.Mesh(legGeo, bearMat); leg1.position.set(-0.24, 0.175, 0.32); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, bearMat); leg2.position.set(0.24, 0.175, 0.32); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, bearMat); leg3.position.set(-0.24, 0.175, -0.32); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, bearMat); leg4.position.set(0.24, 0.175, -0.32); this.mesh.add(leg4); this.legs.push(leg4);
    }
    else if (this.animalType === 6) {
      // DEER / STAG (Meadow Stag with Antlers)
      const deerMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
      const antlerMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.78), deerMat);
      body.position.y = 0.52;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.24), deerMat);
      head.position.set(0, 0.72, 0.34);
      this.mesh.add(head);

      // Branching 3D Antlers
      const antlerL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), antlerMat);
      antlerL.position.set(-0.12, 0.22, 0); antlerL.rotation.z = Math.PI / 8; head.add(antlerL);
      const antlerR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), antlerMat);
      antlerR.position.set(0.12, 0.22, 0); antlerR.rotation.z = -Math.PI / 8; head.add(antlerR);

      const legGeo = new THREE.BoxGeometry(0.11, 0.38, 0.11);
      const leg1 = new THREE.Mesh(legGeo, deerMat); leg1.position.set(-0.16, 0.19, 0.28); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, deerMat); leg2.position.set(0.16, 0.19, 0.28); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, deerMat); leg3.position.set(-0.16, 0.19, -0.28); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, deerMat); leg4.position.set(0.16, 0.19, -0.28); this.mesh.add(leg4); this.legs.push(leg4);
    }
    else if (this.animalType === 7) {
      // WILD WOLF / DOG
      const wolfMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
      const darkWolfMat = new THREE.MeshLambertMaterial({ color: 0x334155 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.62), wolfMat);
      body.position.y = 0.42;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.22), wolfMat);
      head.position.set(0, 0.52, 0.28);
      this.mesh.add(head);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), darkWolfMat);
      snout.position.set(0, -0.04, 0.14); head.add(snout);

      const legGeo = new THREE.BoxGeometry(0.11, 0.28, 0.11);
      const leg1 = new THREE.Mesh(legGeo, wolfMat); leg1.position.set(-0.14, 0.14, 0.22); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, wolfMat); leg2.position.set(0.14, 0.14, 0.22); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, wolfMat); leg3.position.set(-0.14, 0.14, -0.22); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, wolfMat); leg4.position.set(0.14, 0.14, -0.22); this.mesh.add(leg4); this.legs.push(leg4);
    }
    else if (this.animalType === 8) {
      // HORSE (Ridable Chestnut Stallion)
      const horseMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const maneMat = new THREE.MeshLambertMaterial({ color: 0x18181b });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.05), horseMat);
      body.position.y = 0.65;
      this.mesh.add(body);

      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 0.3), horseMat);
      neck.position.set(0, 0.9, 0.38); neck.rotation.x = -Math.PI / 8; this.mesh.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.35), horseMat);
      head.position.set(0, 1.15, 0.52); this.mesh.add(head);

      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.12), maneMat);
      mane.position.set(0, 0.92, 0.22); this.mesh.add(mane);

      const legGeo = new THREE.BoxGeometry(0.14, 0.48, 0.14);
      const leg1 = new THREE.Mesh(legGeo, horseMat); leg1.position.set(-0.2, 0.24, 0.38); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, horseMat); leg2.position.set(0.2, 0.24, 0.38); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, horseMat); leg3.position.set(-0.2, 0.24, -0.38); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, horseMat); leg4.position.set(0.2, 0.24, -0.38); this.mesh.add(leg4); this.legs.push(leg4);
    }
    else {
      // FLYING EAGLE / HAWK
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
      const headMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const beakMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.45), bodyMat);
      body.position.y = 12.0; // High in sky!
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), headMat);
      head.position.set(0, 12.08, 0.25); this.mesh.add(head);

      const beak = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.12), beakMat);
      beak.position.set(0, 12.04, 0.36); this.mesh.add(beak);

      const wingGeo = new THREE.BoxGeometry(0.6, 0.04, 0.25);
      const wingL = new THREE.Mesh(wingGeo, bodyMat); wingL.position.set(-0.4, 12.0, 0); this.mesh.add(wingL);
      const wingR = new THREE.Mesh(wingGeo, bodyMat); wingR.position.set(0.4, 12.0, 0); this.mesh.add(wingR);
    }
  }

  public health: number = 45;
  public maxHealth: number = 45;
  public isDead: boolean = false;
  public isAngry: boolean = false;
  public angryTimer: number = 0;
  public attackCooldown: number = 0;
  public soundTimer: number = Math.random() * 4.0;

  public takeDamage(amount: number, knockback: THREE.Vector3): void {
    if (this.isDead) return;
    this.health -= amount;
    this.isAngry = true;
    this.angryTimer = 25.0;
    this.velocity.add(knockback);

    audio.playAnimalSound(this.animalType, 4.0);

    if (this.health <= 0) {
      this.isDead = true;
      this.mesh.rotation.z = Math.PI / 2;
      this.mesh.position.y -= 0.2;
    }
  }

  public update(dt: number, world: World, playerPos?: THREE.Vector3): void {
    if (this.isDead) return;
    dt = Math.min(dt, 0.1);

    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    // Ambient proximity vocalization (plays sound only when player is near!)
    this.soundTimer -= dt;
    if (this.soundTimer <= 0) {
      this.soundTimer = 5.0 + Math.random() * 8.0;
      if (playerPos) {
        const distToPlayer = this.position.distanceTo(playerPos);
        if (distToPlayer <= 22.0) {
          audio.playAnimalSound(this.animalType, distToPlayer);
        }
      }
    }

    if (this.isAngry && playerPos) {
      this.angryTimer -= dt;
      if (this.angryTimer <= 0) this.isAngry = false;

      const distToPlayer = this.position.distanceTo(playerPos);
      const angle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      this.mesh.rotation.y = angle;

      const dirX = Math.sin(angle);
      const dirZ = Math.cos(angle);
      this.velocity.x = dirX * this.speed * 2.5; // Charge at player!
      this.velocity.z = dirZ * this.speed * 2.5;

      if (distToPlayer < 1.8 && this.attackCooldown <= 0) {
        this.attackCooldown = 0.9;
        audio.playPunchSound();
        audio.playHurtSound();

        const animalNames = ["Cow", "Sheep", "Pig", "Chicken", "Lion", "Grizzly Bear", "Forest Stag", "Wolf", "Horse", "Eagle"];
        const aName = animalNames[this.animalType] || "Wild Animal";

        if ((window as any).dealPlayerDamage) {
          (window as any).dealPlayerDamage(2, `Angry ${aName} Attack`);
        }
      }
    } else {
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = 3.0 + Math.random() * 4.0;
        if (Math.random() > 0.4) {
          const angle = Math.random() * Math.PI * 2;
          this.wanderDirection.set(Math.sin(angle), 0, Math.cos(angle)).normalize();
        } else {
          this.wanderDirection.set(0, 0, 0);
        }
      }
    }

    const isMoving = this.wanderDirection.lengthSq() > 0.01;
    if (isMoving) {
      const angle = Math.atan2(this.wanderDirection.x, this.wanderDirection.z);
      this.mesh.rotation.y = angle;
      this.velocity.x = this.wanderDirection.x * this.speed;
      this.velocity.z = this.wanderDirection.z * this.speed;

      // Leg swing swing
      const swingTime = performance.now() * 0.012;
      this.legs.forEach((leg, idx) => {
        leg.rotation.x = Math.sin(swingTime + (idx % 2 === 0 ? 0 : Math.PI)) * 0.35;
      });
    } else {
      this.velocity.x += (0 - this.velocity.x) * 6 * dt;
      this.velocity.z += (0 - this.velocity.z) * 6 * dt;
      this.legs.forEach(leg => {
        leg.rotation.x += (0 - leg.rotation.x) * 10 * dt;
      });
    }

    // Gravity
    this.velocity.y -= 26.0 * dt;

    // Apply movement physics
    this.position.y += this.velocity.y * dt;
    this.resolveCollisions('y', world);

    this.position.x += this.velocity.x * dt;
    this.resolveCollisions('x', world);

    this.position.z += this.velocity.z * dt;
    this.resolveCollisions('z', world);

    this.mesh.position.copy(this.position);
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
              } else {
                this.position.y = y - this.height - 0.001;
                this.velocity.y = 0;
              }
              return;
            }
            if (axis === 'x') {
              this.position.x = this.velocity.x > 0 ? (x - this.width / 2 - 0.001) : (x + 1 + this.width / 2 + 0.001);
              if (this.isGrounded && this.velocity.y === 0) {
                this.velocity.y = 7.5;
                this.isGrounded = false;
              }
              this.velocity.x = 0;
              return;
            }
            if (axis === 'z') {
              this.position.z = this.velocity.z > 0 ? (z - this.width / 2 - 0.001) : (z + 1 + this.width / 2 + 0.001);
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
    if (axis === 'y' && this.velocity.y !== 0) this.isGrounded = false;
  }
}
