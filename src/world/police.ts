import * as THREE from 'three';
import { World } from './world';
import { Villager } from './villager';
import { audio } from '../audio/audio';

// Splash damage / particle explosion helper
function triggerExplosionEffects(scene: THREE.Scene, position: THREE.Vector3, radius: number, damage: number, hostiles: any[]) {
  // Play sound
  audio.playExplosionSound();

  // Spawn fire and smoke particles
  const particleCount = 20;
  for (let i = 0; i < particleCount; i++) {
    const geo = new THREE.BoxGeometry(0.2 + Math.random() * 0.2, 0.2 + Math.random() * 0.2, 0.2 + Math.random() * 0.2);
    // Alternate fire (orange/red/yellow) and smoke (grey)
    const color = Math.random() < 0.65 
      ? (Math.random() < 0.5 ? 0xff4500 : 0xffd700) 
      : 0x555555;
    
    const mat = new THREE.MeshBasicMaterial({ color });
    const pMesh = new THREE.Mesh(geo, mat);
    pMesh.position.copy(position);
    scene.add(pMesh);

    // Random velocity vector
    const speed = 4 + Math.random() * 6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    const vel = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * speed,
      (Math.sin(phi) * Math.sin(theta) * speed) + 2.0, // bias upward
      Math.cos(phi) * speed
    );

    // Animate and remove particle
    const startTime = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed >= 0.8) {
        scene.remove(pMesh);
        geo.dispose();
        mat.dispose();
      } else {
        pMesh.position.addScaledVector(vel, 0.016);
        vel.y -= 9.8 * 0.016; // gravity
        pMesh.scale.multiplyScalar(0.94); // shrink
        requestAnimationFrame(tick);
      }
    };
    tick();
  }

  // Deal splash damage to zombies
  hostiles.forEach(z => {
    if (!z.isDead) {
      const dist = position.distanceTo(z.position);
      if (dist <= radius) {
        const falloff = 1.0 - (dist / radius); // full damage at center, zero at edge
        const dmg = Math.round(damage * falloff);
        if (dmg > 5) {
          const knockbackDir = new THREE.Vector3().subVectors(z.position, position).normalize();
          knockbackDir.y = 0.35; // knock upward
          z.takeDamage(dmg, knockbackDir.multiplyScalar(3.0 * falloff));
        }
      }
    }
  });
}

export class RpgRocket {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public isDead = false;

  private scene: THREE.Scene;
  private targetPosition = new THREE.Vector3();
  private lifeTime = 0.0;

  constructor(scene: THREE.Scene, startPos: THREE.Vector3, targetPos: THREE.Vector3) {
    this.scene = scene;
    this.position.copy(startPos);
    this.targetPosition.copy(targetPos);

    // Build rocket visual group (Voxel/RPG rocket design)
    // Red capsule nose cone
    const coneGeo = new THREE.ConeGeometry(0.12, 0.3, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 0.35;
    cone.rotation.x = Math.PI / 2; // align along rocket axis
    this.mesh.add(cone);

    // Yellow cylindrical body
    const bodyGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    this.mesh.add(body);

    // Tail fins
    const finGeo = new THREE.BoxGeometry(0.3, 0.05, 0.2);
    const finMat = new THREE.MeshBasicMaterial({ color: 0x374151 });
    const fin = new THREE.Mesh(finGeo, finMat);
    fin.position.y = -0.2;
    this.mesh.add(fin);

    this.mesh.position.copy(this.position);
    scene.add(this.mesh);

    // Calculate heading direction vector
    const dir = new THREE.Vector3().subVectors(targetPos, startPos).normalize();
    
    // Add inaccuracy
    dir.x += (Math.random() - 0.5) * 0.06;
    dir.y += (Math.random() - 0.5) * 0.04;
    dir.z += (Math.random() - 0.5) * 0.06;
    dir.normalize();

    // Orient rocket mesh along direction
    const axis = new THREE.Vector3(0, 1, 0); // default cylinder axis
    this.mesh.quaternion.setFromUnitVectors(axis, dir);

    // Travel velocity: 22 blocks/sec
    this.velocity.copy(dir).multiplyScalar(22.0);
  }

  public update(dt: number, world: World, hostiles: any[]) {
    if (this.isDead) return;
    this.lifeTime += dt;

    if (this.lifeTime > 4.5) {
      this.explode(hostiles);
      return;
    }

    // Move forward
    this.position.addScaledVector(this.velocity, dt);
    this.mesh.position.copy(this.position);

    // Spawn tiny smoke trail particles
    if (Math.random() < 0.35) {
      const trailGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
      const trailMat = new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.7 });
      const trail = new THREE.Mesh(trailGeo, trailMat);
      trail.position.copy(this.position).addScaledVector(this.velocity, -0.015);
      this.scene.add(trail);
      
      const startTime = performance.now();
      const fade = () => {
        const elapsed = (performance.now() - startTime) / 1000;
        if (elapsed > 0.45) {
          this.scene.remove(trail);
          trailGeo.dispose();
          trailMat.dispose();
        } else {
          trail.scale.multiplyScalar(0.92);
          requestAnimationFrame(fade);
        }
      };
      fade();
    }

    // Collision Check 1: Solid block
    const bx = Math.round(this.position.x);
    const by = Math.round(this.position.y);
    const bz = Math.round(this.position.z);
    if (world.isSolid(bx, by, bz)) {
      this.explode(hostiles);
      return;
    }

    // Collision Check 2: Near any zombie
    for (let i = 0; i < hostiles.length; i++) {
      const z = hostiles[i];
      if (!z.isDead && this.position.distanceTo(z.position) < 1.3) {
        this.explode(hostiles);
        return;
      }
    }
  }

  private explode(hostiles: any[]) {
    this.isDead = true;
    this.scene.remove(this.mesh);
    this.mesh.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });

    // RPG Explosion: 5.5 blocks radius, 65 max damage
    triggerExplosionEffects(this.scene, this.position, 5.5, 65, hostiles);
  }
}

export class PoliceOfficer extends Villager {
  public policeType: 'ak47' | 'rpg' | 'shield';
  public shieldMesh: THREE.Mesh | null = null;
  public rpgMesh: THREE.Mesh | null = null;

  private fireCooldown = 0.0;
  private burstShotsRemaining = 0;
  private burstTimer = 0.0;
  private scene: THREE.Scene;
  private activeRocketsRef: any[];

  constructor(scene: THREE.Scene, type: 'ak47' | 'rpg' | 'shield', activeRocketsRef: any[]) {
    super();
    this.scene = scene;
    this.policeType = type;
    this.activeRocketsRef = activeRocketsRef;

    this.mesh.name = "police";
    this.isBefriended = true;

    // Enhance HP & Stats
    if (type === 'ak47' || type === 'rpg') {
      this.maxHealth = 250;
      this.health = 250;
      this.speed = 1.6; // slightly faster to maintain range
    } else {
      this.maxHealth = 400; // Tank shield
      this.health = 400;
      this.speed = 1.4;
    }

    // Override Robe to Navy Blue Cop Uniform
    this.mesh.traverse((child: any) => {
      if (child instanceof THREE.Mesh && child.material && child.material.color) {
        if (child.material.color.getHex() === 0x78350f) {
          child.material = new THREE.MeshLambertMaterial({ color: 0x1e3a8a }); // Navy Blue
        }
      }
    });

    this.equipOfficerGear();
  }

  private equipOfficerGear() {
    // 1. Police Officer Cap (always equipped)
    const cap = new THREE.Group();
    cap.position.y = 1.62; // rests on head
    
    // Blue visor base
    const capBaseGeo = new THREE.BoxGeometry(0.52, 0.12, 0.52);
    const capBaseMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a });
    const base = new THREE.Mesh(capBaseGeo, capBaseMat);
    cap.add(base);

    // Black peak/visor extending forward
    const visorGeo = new THREE.BoxGeometry(0.42, 0.03, 0.15);
    const visorMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, -0.04, 0.26);
    cap.add(visor);

    // Gold cop badge
    const badgeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.02);
    const badgeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.position.set(0, 0.02, 0.27);
    cap.add(badge);

    this.mesh.add(cap);

    // 2. Specialized Gear
    if (this.policeType === 'ak47') {
      const akGroup = new THREE.Group();
      akGroup.position.set(0.25, 0.85, 0.35); // held in right arm, slightly forward
      
      // Black metal receiver & barrel
      const bodyGeo = new THREE.BoxGeometry(0.06, 0.12, 0.6);
      const metalMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
      const body = new THREE.Mesh(bodyGeo, metalMat);
      akGroup.add(body);
      
      // Barrel extension/muzzle
      const barrelGeo = new THREE.BoxGeometry(0.02, 0.02, 0.35);
      const barrel = new THREE.Mesh(barrelGeo, metalMat);
      barrel.position.set(0, 0.02, 0.45);
      akGroup.add(barrel);

      // Brown wooden stock
      const stockGeo = new THREE.BoxGeometry(0.05, 0.14, 0.24);
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x854d0e }); // Golden brown/wood color
      const stock = new THREE.Mesh(stockGeo, woodMat);
      stock.position.set(0, -0.02, -0.38);
      akGroup.add(stock);

      // Wooden handguard
      const handguardGeo = new THREE.BoxGeometry(0.07, 0.08, 0.22);
      const handguard = new THREE.Mesh(handguardGeo, woodMat);
      handguard.position.set(0, -0.02, 0.15);
      akGroup.add(handguard);

      // Curved magazine
      const magGeo = new THREE.BoxGeometry(0.04, 0.22, 0.07);
      const mag = new THREE.Mesh(magGeo, metalMat);
      mag.position.set(0, -0.15, 0.06);
      mag.rotation.x = -Math.PI / 8; // slight forward slant
      akGroup.add(mag);

      this.rpgMesh = akGroup as any; // reuse variable name for general weapon mesh reference
      this.mesh.add(akGroup);
    }
    else if (this.policeType === 'rpg') {
      // RPG Launcher tube resting on arm/shoulder
      const rpgGroup = new THREE.Group();
      rpgGroup.position.set(0.3, 0.85, 0.2); // Right side
      rpgGroup.rotation.x = Math.PI / 2; // point forward

      const launcherGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.95, 8);
      const launcherMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 }); // dark charcoal
      const launcher = new THREE.Mesh(launcherGeo, launcherMat);
      rpgGroup.add(launcher);

      // Back exhaust cone
      const coneGeo = new THREE.ConeGeometry(0.09, 0.18, 8);
      const cone = new THREE.Mesh(coneGeo, launcherMat);
      cone.position.y = -0.45; // bottom of cylinder is back
      cone.rotation.x = Math.PI; // point backward
      rpgGroup.add(cone);

      this.rpgMesh = rpgGroup as any;
      this.mesh.add(rpgGroup);
    } 
    else if (this.policeType === 'shield') {
      // Large riot shield held in front of arms
      const shieldGeo = new THREE.BoxGeometry(0.6, 1.0, 0.06);
      const shieldMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.9 }); // grey polycarbonate look
      const shield = new THREE.Mesh(shieldGeo, shieldMat);
      shield.position.set(0, 0.8, 0.42); // held directly in front
      
      // Shield visor window
      const windowGeo = new THREE.BoxGeometry(0.38, 0.16, 0.07);
      const windowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 }); // light blue glass
      const visorWin = new THREE.Mesh(windowGeo, windowMat);
      visorWin.position.set(0, 0.3, 0);
      shield.add(visorWin);

      // "POLICE" lettering box
      const letteringGeo = new THREE.BoxGeometry(0.42, 0.12, 0.07);
      const letteringMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
      const lettering = new THREE.Mesh(letteringGeo, letteringMat);
      lettering.position.set(0, -0.2, 0);
      shield.add(lettering);

      // Yellow star badge on shield
      const badgeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
      const badgeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const sBadge = new THREE.Mesh(badgeGeo, badgeMat);
      sBadge.position.set(0, -0.36, 0);
      shield.add(sBadge);

      this.shieldMesh = shield;
      this.mesh.add(shield);
    }
  }

  // Override update loop for advanced combat logic
  public override update(dt: number, world: World, playerPos: THREE.Vector3, hostiles: any[]): void {
    if (this.isDead) return;
    dt = Math.min(dt, 0.1);

    if (this.fireCooldown > 0) {
      this.fireCooldown -= dt;
    }
    if (this.attackCooldown > 0) {
      this.attackCooldown -= dt;
    }

    // 1. Find nearest zombie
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

    if (this.policeType === 'ak47') {
      // --- AK-47 Officer AI ---
      if (target) {
        const angle = Math.atan2(target.position.x - this.position.x, target.position.z - this.position.z);
        this.mesh.rotation.y = angle;

        const dirX = Math.sin(angle);
        const dirZ = Math.cos(angle);

        // Movement: maintain 6 to 16 blocks distance
        if (minDist < 6.0) {
          this.velocity.x = -dirX * this.speed * 1.5;
          this.velocity.z = -dirZ * this.speed * 1.5;
        } else if (minDist > 16.0) {
          this.velocity.x = dirX * this.speed * 1.8;
          this.velocity.z = dirZ * this.speed * 1.8;
        } else {
          this.velocity.x = 0;
          this.velocity.z = 0;
        }

        // Burst firing logic
        if (this.burstShotsRemaining > 0) {
          this.burstTimer += dt;
          if (this.burstTimer >= 0.1) { // 100ms delay between burst shots
            this.burstTimer = 0;
            this.burstShotsRemaining--;
            this.shootAK47(target);
          }
        } else if (this.fireCooldown <= 0 && minDist <= 28.0) {
          // Start a 3-round burst!
          this.burstShotsRemaining = 3;
          this.burstTimer = 0.1; // fire first shot immediately next frame
          this.fireCooldown = 1.4 + Math.random() * 0.4;
        }
      } else {
        this.followPlayer(playerPos, 5.0, 7.5);
      }
    }
    else if (this.policeType === 'rpg') {
      // --- RPG Officer AI ---
      if (target) {
        const angle = Math.atan2(target.position.x - this.position.x, target.position.z - this.position.z);
        this.mesh.rotation.y = angle;

        // RPG Cops keep distance!
        // Run away if zombie gets closer than 9 blocks, stay if between 9-16, run forward if > 16.
        const dirX = Math.sin(angle);
        const dirZ = Math.cos(angle);

        if (minDist < 9.0) {
          // Retreat
          this.velocity.x = -dirX * this.speed * 1.5;
          this.velocity.z = -dirZ * this.speed * 1.5;
        } else if (minDist > 18.0) {
          // Advance
          this.velocity.x = dirX * this.speed * 1.8;
          this.velocity.z = dirZ * this.speed * 1.8;
        } else {
          // Strafe or stand
          this.velocity.x = 0;
          this.velocity.z = 0;
        }

        // Fire RPG
        if (this.fireCooldown <= 0 && minDist >= 6.0) {
          this.fireCooldown = 3.0 + Math.random() * 1.0; // 3-4s cooldown
          audio.playRPGFireSound();

          // Spawn rocket starting from RPG launcher position
          const launcherPos = this.position.clone().add(new THREE.Vector3(0.3, 0.9, 0.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.mesh.rotation.y));
          const rocket = new RpgRocket(this.scene, launcherPos, target.position);
          this.activeRocketsRef.push(rocket);
        }
      } else {
        // Follow player at comfortable distance
        this.followPlayer(playerPos, 5.0, 7.5);
      }
    } 
    else if (this.policeType === 'shield') {
      // --- Shield Defense Officer AI ---
      // Shield cops stay in front of the player (intercept path between player and zombies)
      if (target) {
        // Intercept target: stand 2.5 blocks in front of the player in direction of the target zombie
        const toZombieDir = new THREE.Vector3().subVectors(target.position, playerPos).normalize();
        toZombieDir.y = 0; // lock flat
        
        const interceptTarget = playerPos.clone().addScaledVector(toZombieDir, 2.2);

        // Move to intercept target
        const distToIntercept = this.position.distanceTo(interceptTarget);
        const angleToIntercept = Math.atan2(interceptTarget.x - this.position.x, interceptTarget.z - this.position.z);

        if (distToIntercept > 0.8) {
          this.mesh.rotation.y = angleToIntercept;
          this.velocity.x = Math.sin(angleToIntercept) * this.speed * 1.8;
          this.velocity.z = Math.cos(angleToIntercept) * this.speed * 1.8;
        } else {
          // Arrived! Turn to face the incoming zombie target
          const angleToZombie = Math.atan2(target.position.x - this.position.x, target.position.z - this.position.z);
          this.mesh.rotation.y = angleToZombie;
          this.velocity.x = 0;
          this.velocity.z = 0;
        }

        // Draw zombie aggro: make zombie target the Shield Cop!
        if (minDist < 6.0) {
          target.targetVillager = this; // redirect zombie target
        }

        // Shield Bash on close range (1.8 blocks)
        if (minDist < 1.8 && this.attackCooldown <= 0) {
          this.attackCooldown = 1.2; // cooldown
          audio.playPunchSound();
          audio.playBreakSound(); // metal clang shield bang

          const bashDir = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0.15, Math.cos(this.mesh.rotation.y)).normalize();
          target.takeDamage(12, bashDir.multiplyScalar(4.0)); // high knockback!
          
          // Shield bash animation (push shield forward)
          if (this.shieldMesh) {
            this.shieldMesh.position.z = 0.55;
            setTimeout(() => { if (this.shieldMesh) this.shieldMesh.position.z = 0.42; }, 180);
          }
        }
      } else {
        // No zombies: crowd around player
        this.followPlayer(playerPos, 1.5, 3.0);
      }
    }

    // Apply gravity
    if (!this.isGrounded) {
      this.velocity.y -= this.gravity * dt;
    }

    this.position.y += this.velocity.y * dt;
    this.isGrounded = false;
    if (this.resolveCollisions(world, 'y')) {
      if (this.velocity.y < 0) {
        this.isGrounded = true;
        this.velocity.y = 0;
      } else {
        this.velocity.y = 0;
      }
    }

    this.position.x += this.velocity.x * dt;
    const hitWallX = this.resolveCollisions(world, 'x');

    this.position.z += this.velocity.z * dt;
    const hitWallZ = this.resolveCollisions(world, 'z');

    // Auto-jump over blocks
    if ((hitWallX || hitWallZ) && this.isGrounded) {
      this.velocity.y = 6.8;
      this.isGrounded = false;
    }

    this.mesh.position.copy(this.position);

    // Leg swinging animations
    if (this.velocity.x !== 0 || this.velocity.z !== 0) {
      const swingTime = performance.now() * 0.007;
      const legAngle = Math.sin(swingTime) * 0.45;
      this.leftLeg.rotation.x = legAngle;
      this.rightLeg.rotation.x = -legAngle;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
  }

  private followPlayer(playerPos: THREE.Vector3, minFollow: number, maxFollow: number) {
    const distToPlayer = this.position.distanceTo(playerPos);
    if (distToPlayer > maxFollow) {
      const angle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      this.mesh.rotation.y = angle;
      
      this.velocity.x = Math.sin(angle) * this.speed * 1.5;
      this.velocity.z = Math.cos(angle) * this.speed * 1.5;
    } else if (distToPlayer < minFollow) {
      this.velocity.x = 0;
      this.velocity.z = 0;
    } else {
      this.velocity.x *= 0.8;
      this.velocity.z *= 0.8;
    }
  }

  private shootAK47(target: any) {
    if (target.isDead) return;

    // Play AK sound
    audio.playAKFireSound();

    // Damage & Knockback
    const dir = new THREE.Vector3().subVectors(target.position, this.position).normalize();
    dir.y = 0.1; // slight upward bounce
    target.takeDamage(15, dir.multiplyScalar(1.2)); // 15 damage per shot

    // Draw tracer line from barrel to target
    const startMuzzle = this.position.clone().add(new THREE.Vector3(0.25, 0.85, 0.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.mesh.rotation.y));
    const targetTorso = target.position.clone().add(new THREE.Vector3(0, 0.8, 0));

    const linePoints = [startMuzzle, targetTorso];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 }); // yellow tracer
    const line = new THREE.Line(lineGeo, lineMat);
    this.scene.add(line);

    // Fade tracer
    const startT = performance.now();
    const fadeTracer = () => {
      const elapsed = (performance.now() - startT) / 1000;
      if (elapsed >= 0.06) {
        this.scene.remove(line);
        lineGeo.dispose();
        lineMat.dispose();
      } else {
        requestAnimationFrame(fadeTracer);
      }
    };
    fadeTracer();
  }
}

export class PoliceVan {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  public isDisposed = false;
  
  private velocity = new THREE.Vector3();
  private scene: THREE.Scene;
  private activeRocketsRef: any[];
  
  private isArrived = false;
  private sirenTimer = 0.0;
  private sirenToggle = false;
  private driveTime = 0.0;

  private leftDoor: THREE.Mesh | null = null;
  private rightDoor: THREE.Mesh | null = null;
  private pointLight: THREE.PointLight | null = null;

  constructor(scene: THREE.Scene, startPos: THREE.Vector3, activeRocketsRef: any[]) {
    this.scene = scene;
    this.activeRocketsRef = activeRocketsRef;
    this.position.copy(startPos);

    this.buildVanMesh();
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);

    // Flashing blue/red point light for emergency feel
    this.pointLight = new THREE.PointLight(0x0000ff, 3.0, 15);
    this.pointLight.position.set(0, 1.8, 0);
    this.mesh.add(this.pointLight);
  }

  private buildVanMesh() {
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x111827 }); // matte black armored body
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xffffff }); // white stripes
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 }); // dark wheels
    const windowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }); // glass

    // 1. Armored chassis base
    const baseGeo = new THREE.BoxGeometry(1.6, 0.4, 3.8);
    const base = new THREE.Mesh(baseGeo, bodyMat);
    base.position.y = 0.4;
    this.mesh.add(base);

    // 2. Cabin/Van Box
    const cabinGeo = new THREE.BoxGeometry(1.5, 1.2, 3.5);
    const cabin = new THREE.Mesh(cabinGeo, bodyMat);
    cabin.position.set(0, 1.2, 0);
    this.mesh.add(cabin);

    // 3. White SWAT Stripes
    const stripeGeo = new THREE.BoxGeometry(1.52, 0.25, 3.3);
    const stripe = new THREE.Mesh(stripeGeo, trimMat);
    stripe.position.set(0, 1.1, 0);
    this.mesh.add(stripe);

    // 4. Windows (Front & Side)
    const fWinGeo = new THREE.BoxGeometry(1.3, 0.4, 0.05);
    const fWin = new THREE.Mesh(fWinGeo, windowMat);
    fWin.position.set(0, 1.35, 1.76);
    this.mesh.add(fWin);

    const sWinGeo = new THREE.BoxGeometry(0.05, 0.35, 0.8);
    const sWinL = new THREE.Mesh(sWinGeo, windowMat); sWinL.position.set(-0.76, 1.35, 1.1); this.mesh.add(sWinL);
    const sWinR = new THREE.Mesh(sWinGeo, windowMat); sWinR.position.set(0.76, 1.35, 1.1); this.mesh.add(sWinR);

    // 5. Wheels
    const wheelGeo = new THREE.BoxGeometry(0.4, 0.7, 0.7);
    const wFL = new THREE.Mesh(wheelGeo, wheelMat); wFL.position.set(-0.8, 0.35, 1.2); this.mesh.add(wFL);
    const wFR = new THREE.Mesh(wheelGeo, wheelMat); wFR.position.set(0.8, 0.35, 1.2); this.mesh.add(wFR);
    const wBL = new THREE.Mesh(wheelGeo, wheelMat); wBL.position.set(-0.8, 0.35, -1.2); this.mesh.add(wBL);
    const wBR = new THREE.Mesh(wheelGeo, wheelMat); wBR.position.set(0.8, 0.35, -1.2); this.mesh.add(wBR);

    // 6. Siren Lightbars (Red and Blue)
    const sirenRedGeo = new THREE.BoxGeometry(0.3, 0.12, 0.18);
    const sirenRedMat = new THREE.MeshLambertMaterial({ color: 0xff0000, emissive: 0xff0000 });
    const sirenRed = new THREE.Mesh(sirenRedGeo, sirenRedMat);
    sirenRed.position.set(-0.25, 1.86, 0.6);
    this.mesh.add(sirenRed);

    const sirenBlueGeo = new THREE.BoxGeometry(0.3, 0.12, 0.18);
    const sirenBlueMat = new THREE.MeshLambertMaterial({ color: 0x0000ff, emissive: 0x0000ff });
    const sirenBlue = new THREE.Mesh(sirenBlueGeo, sirenBlueMat);
    sirenBlue.position.set(0.25, 1.86, 0.6);
    this.mesh.add(sirenBlue);

    // 7. Back Rear Doors (swing open visual!)
    const doorGeo = new THREE.BoxGeometry(0.7, 1.0, 0.06);
    this.leftDoor = new THREE.Mesh(doorGeo, bodyMat);
    this.leftDoor.position.set(-0.35, 1.1, -1.76);
    this.mesh.add(this.leftDoor);

    this.rightDoor = new THREE.Mesh(doorGeo, bodyMat);
    this.rightDoor.position.set(0.35, 1.1, -1.76);
    this.mesh.add(this.rightDoor);
  }

  public update(dt: number, world: World, playerPos: THREE.Vector3, scene: THREE.Scene, villagers: any[]) {
    if (this.isArrived) return;
    this.driveTime += dt;

    // Siren lights flash rotation
    this.sirenTimer += dt;
    if (this.sirenTimer > 0.15) {
      this.sirenTimer = 0;
      this.sirenToggle = !this.sirenToggle;
      
      // Alternate light colors
      if (this.pointLight) {
        this.pointLight.color.setHex(this.sirenToggle ? 0xff0000 : 0x0000ff);
        this.pointLight.intensity = this.sirenToggle ? 4.0 : 2.5;
      }
      
      // Siren audio toggle
      if (this.driveTime < 4.5) {
        audio.playCountdownBeep(this.sirenToggle);
      }
    }

    // Heading calculation to player
    const distToPlayer = this.position.distanceTo(playerPos);
    
    if (distToPlayer <= 10.0 || this.driveTime > 7.0) {
      // Arrived! Deploy squad!
      this.deploySquad(scene, villagers);
      return;
    }

    // Move van towards player along ground
    const dir = new THREE.Vector3().subVectors(playerPos, this.position);
    dir.y = 0; // lock height
    dir.normalize();

    // Drive Speed: 15 blocks/sec
    this.velocity.copy(dir).multiplyScalar(15.0);
    this.position.addScaledVector(this.velocity, dt);

    // Snap to ground surface
    const rx = Math.round(this.position.x);
    const rz = Math.round(this.position.z);
    let sy = 63;
    while (sy > 1 && !world.isSolid(rx, sy, rz)) {
      sy--;
    }
    this.position.y = sy + 0.05;

    this.mesh.position.copy(this.position);

    // Look in drive direction
    const angle = Math.atan2(this.velocity.x, this.velocity.z);
    this.mesh.rotation.y = angle;
  }

  private deploySquad(scene: THREE.Scene, villagers: any[]) {
    this.isArrived = true;
    console.log("[Police] Arrived at scene! Deploying 11 officers...");

    // Sound effect
    audio.playBreakSound(); // screech/bang

    // Flashing light remains static
    if (this.pointLight) this.pointLight.intensity = 1.0;

    // Open Rear Doors
    if (this.leftDoor) {
      this.leftDoor.position.set(-0.95, 1.1, -1.9);
      this.leftDoor.rotation.y = Math.PI / 2.2;
    }
    if (this.rightDoor) {
      this.rightDoor.position.set(0.95, 1.1, -1.9);
      this.rightDoor.rotation.y = -Math.PI / 2.2;
    }

    // Spawn 11 police officers: 7 AK-47, 4 Shield
    const squadSizes = { ak47: 7, shield: 4 };

    // AK-47 Officers
    for (let i = 0; i < squadSizes.ak47; i++) {
      const cop = new PoliceOfficer(this.scene, 'ak47', this.activeRocketsRef);
      // Spawn at rear of van with slight offset
      cop.position.copy(this.position).add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.25, -2.5 - i * 0.4));
      cop.mesh.position.copy(cop.position);
      scene.add(cop.mesh);
      villagers.push(cop);
    }

    // Shield/Defense Officers
    for (let i = 0; i < squadSizes.shield; i++) {
      const cop = new PoliceOfficer(this.scene, 'shield', this.activeRocketsRef);
      cop.position.copy(this.position).add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.25, -2.5 - i * 0.4));
      cop.mesh.position.copy(cop.position);
      scene.add(cop.mesh);
      villagers.push(cop);
    }

    // Spawn green particles/smoke indicating arrive
    for (let j = 0; j < 12; j++) {
      const offset = new THREE.Vector3((Math.random() - 0.5) * 3, 0.2, -1.5);
      const spawnP = this.position.clone().add(offset);
      // Spawn gray smoke particles
      const pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      const pMat = new THREE.MeshBasicMaterial({ color: 0x9ca3af });
      const p = new THREE.Mesh(pGeo, pMat);
      p.position.copy(spawnP);
      scene.add(p);
      setTimeout(() => {
        scene.remove(p);
        pGeo.dispose();
        pMat.dispose();
      }, 900);
    }
  }
}
