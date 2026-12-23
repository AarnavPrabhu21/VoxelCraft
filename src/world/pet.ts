import * as THREE from 'three';
import { World } from './world';
import { Zombie } from './zombie';
import { audio } from '../audio/audio';

export type PetType = 'cat' | 'dog' | 'rat' | 'unicorn' | 'horse' | 'donkey' | 'buffalo';
export type PetMode = 'FOLLOW' | 'STAY';

export class Pet {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  private isGrounded = false;

  // Animal Properties
  public type: PetType;
  public mode: PetMode = 'FOLLOW';
  public isTamed = false;
  
  // Stats
  public health = 30;
  public maxHealth = 30;
  public damage = 4;
  public speed = 3.6;
  public attackCooldown = 0.8;
  private lastAttackTime = 0;
  public level = 1; // Level 1: Baby, Level 2: Adult, Level 3: Mythic Evolution
  public exp = 0;

  // AI navigation & wandering state for wild animals
  public targetZombie: Zombie | null = null;
  private wanderTimer = 0;
  private wanderDirection = new THREE.Vector3();

  // Bounding box
  private width = 0.5;
  private height = 0.6;

  // Leg components for walk animations
  private legs: THREE.Object3D[] = [];
  private head: THREE.Mesh | null = null;

  constructor(type: PetType, spawnX: number, spawnZ: number, isTamed = false) {
    this.type = type;
    this.isTamed = isTamed;
    this.setupStats();
    this.buildPetMesh();
    this.position.set(spawnX, 60, spawnZ);
    this.mesh.position.copy(this.position);
  }

  public respawn(spawnX: number, spawnZ: number, world: World): void {
    let sy = 63;
    while (sy > 0 && !world.isSolid(spawnX, sy, spawnZ)) {
      sy--;
    }
    this.position.set(spawnX, sy + 1.1, spawnZ);
    this.mesh.position.copy(this.position);
    this.velocity.set(0, 0, 0);
    this.targetZombie = null;
    this.isTamed = false;
  }

  private setupStats(): void {
    switch (this.type) {
      case 'cat':
        this.health = 20;
        this.maxHealth = 20;
        this.damage = 3;
        this.speed = 4.2; 
        this.attackCooldown = 0.6; // Fast attack speed
        this.width = 0.4;
        this.height = 0.4;
        break;
      case 'dog':
        this.health = 35;
        this.maxHealth = 35;
        this.damage = 6;
        this.speed = 3.8;
        this.attackCooldown = 0.8; // Medium attack speed
        this.width = 0.5;
        this.height = 0.5;
        break;
      case 'rat':
        this.health = 10;
        this.maxHealth = 10;
        this.damage = 2;
        this.speed = 3.2;
        this.attackCooldown = 0.4; // Very fast attack speed!
        this.width = 0.25;
        this.height = 0.25;
        break;
      case 'unicorn':
        this.health = 100; // Strongest!
        this.maxHealth = 100;
        this.damage = 18; // Massive damage!
        this.speed = 5.2;
        this.attackCooldown = 0.8;
        this.width = 0.8;
        this.height = 1.1;
        break;
      case 'horse':
        this.health = 50;
        this.maxHealth = 50;
        this.damage = 5;
        this.speed = 4.5;
        this.attackCooldown = 1.0;
        this.width = 0.7;
        this.height = 1.0;
        break;
      case 'donkey':
        this.health = 40;
        this.maxHealth = 40;
        this.damage = 4;
        this.speed = 3.5;
        this.attackCooldown = 1.2;
        this.width = 0.6;
        this.height = 0.9;
        break;
      case 'buffalo':
        this.health = 80;
        this.maxHealth = 80;
        this.damage = 10;
        this.speed = 2.5;
        this.attackCooldown = 1.5; // Slow attack speed
        this.width = 0.8;
        this.height = 0.9;
        break;
    }
  }

  private buildPetMesh(): void {
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const greyMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });
    const darkGreyMat = new THREE.MeshLambertMaterial({ color: 0x52525b });
    const orangeMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
    const pinkMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, roughness: 0.1 });
    const brownMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const darkBrownMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
    const blackMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const greenEyeMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    if (this.type === 'cat') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.32), orangeMat);
      body.position.y = 0.15;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), orangeMat);
      head.position.set(0, 0.22, 0.16);
      this.mesh.add(head);
      this.head = head;

      // Ears
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), orangeMat);
      earL.position.set(-0.05, 0.09, 0); head.add(earL);
      const earR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), orangeMat);
      earR.position.set(0.05, 0.09, 0); head.add(earR);

      // Eyes
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.01), greenEyeMat);
      eyeL.position.set(-0.04, 0.02, 0.071); head.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.01), greenEyeMat);
      eyeR.position.set(0.04, 0.02, 0.071); head.add(eyeR);

      // Tail
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.16), orangeMat);
      tail.position.set(0, 0.2, -0.2);
      tail.rotation.x = Math.PI / 6;
      this.mesh.add(tail);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.04, 0.12, 0.04);
      const leg1 = new THREE.Mesh(legGeo, orangeMat); leg1.position.set(-0.07, 0.06, 0.1); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, orangeMat); leg2.position.set(0.07, 0.06, 0.1); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, orangeMat); leg3.position.set(-0.07, 0.06, -0.1); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, orangeMat); leg4.position.set(0.07, 0.06, -0.1); this.mesh.add(leg4); this.legs.push(leg4);

    } else if (this.type === 'dog') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.36), greyMat);
      body.position.y = 0.18;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), greyMat);
      head.position.set(0, 0.26, 0.18);
      this.mesh.add(head);
      this.head = head;

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), greyMat);
      snout.position.set(0, -0.02, 0.1); head.add(snout);

      // Ears (Floppy)
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), darkGreyMat);
      earL.position.set(-0.09, 0.04, 0); head.add(earL);
      const earR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), darkGreyMat);
      earR.position.set(0.09, 0.04, 0); head.add(earR);

      // Eyes
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), eyeMat);
      eyeL.position.set(-0.04, 0.03, 0.081); head.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), eyeMat);
      eyeR.position.set(0.04, 0.03, 0.081); head.add(eyeR);

      // Tail
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.14), greyMat);
      tail.position.set(0, 0.22, -0.2);
      this.mesh.add(tail);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.05, 0.15, 0.05);
      const leg1 = new THREE.Mesh(legGeo, greyMat); leg1.position.set(-0.08, 0.075, 0.12); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, greyMat); leg2.position.set(0.08, 0.075, 0.12); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, greyMat); leg3.position.set(-0.08, 0.075, -0.12); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, greyMat); leg4.position.set(0.08, 0.075, -0.12); this.mesh.add(leg4); this.legs.push(leg4);

    } else if (this.type === 'rat') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.18), darkGreyMat);
      body.position.y = 0.08;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), darkGreyMat);
      head.position.set(0, 0.11, 0.09);
      this.mesh.add(head);
      this.head = head;

      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), pinkMat);
      nose.position.set(0, -0.01, 0.05); head.add(nose);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.12), pinkMat);
      tail.position.set(0, 0.09, -0.11);
      this.mesh.add(tail);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.03, 0.05, 0.03);
      const leg1 = new THREE.Mesh(legGeo, darkGreyMat); leg1.position.set(-0.04, 0.025, 0.06); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, darkGreyMat); leg2.position.set(0.04, 0.025, 0.06); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, darkGreyMat); leg3.position.set(-0.04, 0.025, -0.06); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, darkGreyMat); leg4.position.set(0.04, 0.025, -0.06); this.mesh.add(leg4); this.legs.push(leg4);

    } else if (this.type === 'unicorn') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.32, 0.55), whiteMat);
      body.position.y = 0.42;
      this.mesh.add(body);

      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 0.15), whiteMat);
      neck.position.set(0, 0.55, 0.22);
      neck.rotation.x = -Math.PI / 10;
      this.mesh.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.24), whiteMat);
      head.position.set(0, 0.72, 0.28);
      this.mesh.add(head);
      this.head = head;

      // Golden Horn
      const hornGeo = new THREE.ConeGeometry(0.03, 0.28, 5);
      hornGeo.rotateX(Math.PI / 2);
      const horn = new THREE.Mesh(hornGeo, goldMat);
      horn.position.set(0, 0.15, 0.1);
      horn.rotation.x = -Math.PI / 6;
      head.add(horn);

      // Light from horn
      const light = new THREE.PointLight(0xfacc15, 1.8, 5.0);
      light.position.set(0, 0.2, 0.2);
      head.add(light);

      // Mane & Tail
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.12), pinkMat);
      mane.position.set(0, 0.04, -0.08); neck.add(mane);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.08), pinkMat);
      tail.position.set(0, 0.42, -0.3);
      tail.rotation.x = Math.PI / 12;
      this.mesh.add(tail);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.08, 0.3, 0.08);
      const leg1 = new THREE.Mesh(legGeo, whiteMat); leg1.position.set(-0.13, 0.15, 0.2); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, whiteMat); leg2.position.set(0.13, 0.15, 0.2); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, whiteMat); leg3.position.set(-0.13, 0.15, -0.2); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, whiteMat); leg4.position.set(0.13, 0.15, -0.2); this.mesh.add(leg4); this.legs.push(leg4);

    } else if (this.type === 'horse') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.52), brownMat);
      body.position.y = 0.4;
      this.mesh.add(body);

      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.13), brownMat);
      neck.position.set(0, 0.52, 0.2);
      neck.rotation.x = -Math.PI / 10;
      this.mesh.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), brownMat);
      head.position.set(0, 0.68, 0.25);
      this.mesh.add(head);
      this.head = head;

      // Mane & Tail
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.1), darkBrownMat);
      mane.position.set(0, 0.04, -0.07); neck.add(mane);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.06), darkBrownMat);
      tail.position.set(0, 0.38, -0.28);
      tail.rotation.x = Math.PI / 12;
      this.mesh.add(tail);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.08, 0.28, 0.08);
      const leg1 = new THREE.Mesh(legGeo, brownMat); leg1.position.set(-0.12, 0.14, 0.18); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, brownMat); leg2.position.set(0.12, 0.14, 0.18); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, brownMat); leg3.position.set(-0.12, 0.14, -0.18); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, brownMat); leg4.position.set(0.12, 0.14, -0.18); this.mesh.add(leg4); this.legs.push(leg4);

    } else if (this.type === 'donkey') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.48), greyMat);
      body.position.y = 0.36;
      this.mesh.add(body);

      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.12), greyMat);
      neck.position.set(0, 0.46, 0.18);
      neck.rotation.x = -Math.PI / 10;
      this.mesh.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.2), greyMat);
      head.position.set(0, 0.6, 0.22);
      this.mesh.add(head);
      this.head = head;

      // Long Ears
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), darkGreyMat);
      earL.position.set(-0.06, 0.1, 0); head.add(earL);
      const earR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), darkGreyMat);
      earR.position.set(0.06, 0.1, 0); head.add(earR);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.05), darkGreyMat);
      tail.position.set(0, 0.34, -0.26);
      this.mesh.add(tail);

      // Legs
      const legGeo = new THREE.BoxGeometry(0.07, 0.24, 0.07);
      const leg1 = new THREE.Mesh(legGeo, greyMat); leg1.position.set(-0.1, 0.12, 0.16); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, greyMat); leg2.position.set(0.1, 0.12, 0.16); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, greyMat); leg3.position.set(-0.1, 0.12, -0.16); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, greyMat); leg4.position.set(0.1, 0.12, -0.16); this.mesh.add(leg4); this.legs.push(leg4);

    } else if (this.type === 'buffalo') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.65), blackMat);
      body.position.y = 0.42;
      this.mesh.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), blackMat);
      head.position.set(0, 0.48, 0.32);
      this.mesh.add(head);
      this.head = head;

      // Curved Horns
      const hornGeo = new THREE.BoxGeometry(0.22, 0.06, 0.06);
      const hornL = new THREE.Mesh(hornGeo, greyMat);
      hornL.position.set(-0.16, 0.08, 0); hornL.rotation.z = Math.PI / 6; head.add(hornL);
      const hornR = new THREE.Mesh(hornGeo, greyMat);
      hornR.position.set(0.16, 0.08, 0); hornR.rotation.z = -Math.PI / 6; head.add(hornR);

      // Legs (Thick)
      const legGeo = new THREE.BoxGeometry(0.12, 0.25, 0.12);
      const leg1 = new THREE.Mesh(legGeo, blackMat); leg1.position.set(-0.15, 0.125, 0.22); this.mesh.add(leg1); this.legs.push(leg1);
      const leg2 = new THREE.Mesh(legGeo, blackMat); leg2.position.set(0.15, 0.125, 0.22); this.mesh.add(leg2); this.legs.push(leg2);
      const leg3 = new THREE.Mesh(legGeo, blackMat); leg3.position.set(-0.15, 0.125, -0.22); this.mesh.add(leg3); this.legs.push(leg3);
      const leg4 = new THREE.Mesh(legGeo, blackMat); leg4.position.set(0.15, 0.125, -0.22); this.mesh.add(leg4); this.legs.push(leg4);
    }
  }

  public toggleMode(): PetMode {
    this.mode = this.mode === 'FOLLOW' ? 'STAY' : 'FOLLOW';
    this.targetZombie = null;
    return this.mode;
  }

  public update(dt: number, playerPos: THREE.Vector3, zombies: Zombie[], world: World): void {
    dt = Math.min(dt, 0.1);

    if (!this.isTamed) {
      // WILD ANIMAL AI: Slow wander
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = 3.0 + Math.random() * 4.0;
        if (Math.random() > 0.4) {
          const angle = Math.random() * Math.PI * 2;
          this.wanderDirection.set(Math.sin(angle), 0, Math.cos(angle)).normalize();
        } else {
          this.wanderDirection.set(0, 0, 0); // Stand still
        }
      }

      const isWandering = this.wanderDirection.lengthSq() > 0.01;
      if (isWandering) {
        const angle = Math.atan2(this.wanderDirection.x, this.wanderDirection.z);
        this.mesh.rotation.y = angle;
        this.velocity.x = this.wanderDirection.x * (this.speed * 0.4);
        this.velocity.z = this.wanderDirection.z * (this.speed * 0.4);
      } else {
        this.velocity.x += (0 - this.velocity.x) * 6 * dt;
        this.velocity.z += (0 - this.velocity.z) * 6 * dt;
      }

      // Boundary: wild pets stay inside village zone (X: 112-190, Z: 112-190)
      const VX0 = 112, VX1 = 190, VZ0 = 112, VZ1 = 190;
      if (this.position.x < VX0) { this.position.x = VX0; this.velocity.x = Math.abs(this.velocity.x); this.wanderDirection.x = Math.abs(this.wanderDirection.x); }
      if (this.position.x > VX1) { this.position.x = VX1; this.velocity.x = -Math.abs(this.velocity.x); this.wanderDirection.x = -Math.abs(this.wanderDirection.x); }
      if (this.position.z < VZ0) { this.position.z = VZ0; this.velocity.z = Math.abs(this.velocity.z); this.wanderDirection.z = Math.abs(this.wanderDirection.z); }
      if (this.position.z > VZ1) { this.position.z = VZ1; this.velocity.z = -Math.abs(this.velocity.z); this.wanderDirection.z = -Math.abs(this.wanderDirection.z); }
    } else {
      // TAMED ANIMAL AI: Follow / Attack
      let targetPos = new THREE.Vector3();

      if (this.mode === 'FOLLOW') {
        // Find closest active Zombie to fight!
        let closestZombie: Zombie | null = null;
        let minZombieDist = 18.0; 

        for (const z of zombies) {
          if (z.isDead) continue;
          const d = this.position.distanceTo(z.position);
          if (d < minZombieDist) {
            minZombieDist = d;
            closestZombie = z;
          }
        }

        if (closestZombie) {
          this.targetZombie = closestZombie;
          targetPos.copy(closestZombie.position);

          // Face zombie and move to attack range
          const angle = Math.atan2(targetPos.x - this.position.x, targetPos.z - this.position.z);
          this.mesh.rotation.y = angle;

          if (minZombieDist > 1.2) {
            const dirX = Math.sin(angle);
            const dirZ = Math.cos(angle);
            this.velocity.x = dirX * this.speed;
            this.velocity.z = dirZ * this.speed;
          } else {
            // Attack Zombie!
            this.velocity.x = 0;
            this.velocity.z = 0;
            const now = performance.now() / 1000;
            if (now - this.lastAttackTime >= this.attackCooldown) {
              const kb = new THREE.Vector3(Math.sin(angle), 0.25, Math.cos(angle)).normalize();
              closestZombie.takeDamage(this.damage, kb);
              
              // Custom attack visual swing
              if (this.head) {
                this.head.rotation.x = -Math.PI / 6;
                setTimeout(() => { if (this.head) this.head.rotation.x = 0; }, 150);
              }
              
              audio.playSwordSwooshSound(); 
              this.lastAttackTime = now;
            }
          }
        } else {
          this.targetZombie = null;
          // Follow Player if further than 3.0 blocks away
          const distToPlayer = this.position.distanceTo(playerPos);
          if (distToPlayer > 3.0) {
            const angle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
            this.mesh.rotation.y = angle;

            const dirX = Math.sin(angle);
            const dirZ = Math.cos(angle);
            this.velocity.x = dirX * this.speed;
            this.velocity.z = dirZ * this.speed;
          } else {
            // Idle decelerate
            this.velocity.x += (0 - this.velocity.x) * 6 * dt;
            this.velocity.z += (0 - this.velocity.z) * 6 * dt;
          }
        }
      } else {
        // STAY MODE: decel
        this.velocity.x += (0 - this.velocity.x) * 8 * dt;
        this.velocity.z += (0 - this.velocity.z) * 8 * dt;
      }
    }

    // Walking animation (Leg swing & Head bob)
    const isMoving = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z) > 0.05;
    if (isMoving) {
      const swingTime = performance.now() * 0.015;
      this.legs.forEach((leg, idx) => {
        leg.rotation.x = Math.sin(swingTime + (idx % 2 === 0 ? 0 : Math.PI)) * 0.45;
      });
    } else {
      this.legs.forEach(leg => {
        leg.rotation.x += (0 - leg.rotation.x) * 10 * dt;
      });
    }

    // Gravity
    this.velocity.y -= 26.0 * dt;

    // Apply movement physics & AABB collisions
    this.applyPhysics(dt, world);

    // Sync mesh position
    this.mesh.position.copy(this.position);

    // Fall-out-of-world guard: snap back to village zone surface
    if (this.position.y < -5) {
      const rx = Math.floor(118 + Math.random() * 64);
      const rz2 = Math.floor(118 + Math.random() * 64);
      let sy = 63;
      while (sy > 0 && !world.isSolid(rx, sy, rz2)) {
        sy--;
      }
      this.position.set(rx, sy + 1.1, rz2);
      this.velocity.set(0, 0, 0);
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

              // Pathfinding jump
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

  public evolve(): boolean {
    if (this.level >= 3) return false;
    this.level++;
    this.maxHealth = Math.round(this.maxHealth * 2.0);
    this.health = this.maxHealth;
    this.damage = Math.round(this.damage * 2.2);
    this.speed = Math.round(this.speed * 1.25 * 10) / 10;

    const scale = this.level === 2 ? 1.4 : 1.85;
    this.mesh.scale.set(scale, scale, scale);

    if (this.level === 3) {
      const crownMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.25), crownMat);
      crown.position.set(0, this.height + 0.2, 0);
      crown.name = "mythic_crown";
      this.mesh.add(crown);
    }
    return true;
  }

  public activateSpecialSkill(_playerPos: THREE.Vector3, zombies: Zombie[]): string {
    if (this.level < 2) return "❌ Pet must be Level 2 or Level 3 (Evolved) to use skills!";

    audio.playQuestSuccessSound();

    if (this.type === 'unicorn') {
      let hitCount = 0;
      zombies.forEach(z => {
        if (!z.isDead && z.position.distanceTo(this.position) < 12) {
          const kb = z.position.clone().sub(this.position).normalize();
          z.takeDamage(45, kb.multiplyScalar(2.0));
          hitCount++;
        }
      });
      return `🌟 UNICORN CELESTIAL WAVE! Damaged ${hitCount} mobs & restored +40 Player HP!`;
    } else if (this.type === 'dog') {
      let hitCount = 0;
      zombies.forEach(z => {
        if (!z.isDead && z.position.distanceTo(this.position) < 10) {
          const kb = z.position.clone().sub(this.position).normalize();
          z.takeDamage(35, kb);
          hitCount++;
        }
      });
      return `🐺 DOG ALPHA HOWL! Pushed back ${hitCount} enemies & boosted attack power!`;
    } else if (this.type === 'cat') {
      const target = zombies.find(z => !z.isDead && z.position.distanceTo(this.position) < 15);
      if (target) {
        this.position.copy(target.position).add(new THREE.Vector3(0, 0.2, 0.5));
        this.mesh.position.copy(this.position);
        target.takeDamage(60, new THREE.Vector3(0, 0.5, -1.0));
        return `🐾 CAT SHADOW POUNCE! Teleported & dealt 60 Critical Damage!`;
      }
      return `🐾 Shadow Pounce ready! No nearby enemies in range.`;
    } else {
      let hitCount = 0;
      zombies.forEach(z => {
        if (!z.isDead && z.position.distanceTo(this.position) < 8) {
          const kb = z.position.clone().sub(this.position).normalize().multiplyScalar(3.5);
          z.takeDamage(30, kb);
          hitCount++;
        }
      });
      return `💥 EARTHQUAKE STOMP! Tremor knocked back ${hitCount} mobs!`;
    }
  }
}
