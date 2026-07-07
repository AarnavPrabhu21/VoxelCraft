import * as THREE from 'three';

interface FireParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
}

export class Dragon {
  public mesh = new THREE.Group();
  private scene: THREE.Scene;

  // Flight path parameters
  private angle = 0;
  private radius = 42;
  private height = 46;
  private flightSpeed = 0.28; // Rads per sec
  private position = new THREE.Vector3();

  // Body parts for animation
  private leftWing!: THREE.Mesh;
  private rightWing!: THREE.Mesh;
  private tail!: THREE.Mesh;

  // Fire breathing particles
  private fireParticles: FireParticle[] = [];
  private fireTimer = 0;
  private isBreathingFire = false;
  private breathTimer = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.buildDragonMesh();
    this.mesh.name = "dragon";
  }

  private buildDragonMesh(): void {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 }); // Dark charcoal/stone skin
    const underMat = new THREE.MeshLambertMaterial({ color: 0x991b1b }); // Crimson red underbelly
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 }); // Glowing gold eyes

    // 1. Torso (centered at local origin)
    const torsoGeo = new THREE.BoxGeometry(1.4, 0.7, 0.7);
    const torso = new THREE.Mesh(torsoGeo, skinMat);
    this.mesh.add(torso);

    const bellyGeo = new THREE.BoxGeometry(1.2, 0.1, 0.6);
    const belly = new THREE.Mesh(bellyGeo, underMat);
    belly.position.y = -0.36; // red underbelly
    this.mesh.add(belly);

    // 2. Neck & Head
    const neckGeo = new THREE.BoxGeometry(0.4, 0.4, 0.7);
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.set(0, 0.3, 0.8);
    neck.rotation.x = 0.5; // Angle forward
    this.mesh.add(neck);

    const headGeo = new THREE.BoxGeometry(0.5, 0.4, 0.5);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 0.6, 1.2);
    this.mesh.add(head);

    // Glowing yellow eyes
    const eyeGeo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.26, 0.08, 0.16);
    head.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.26, 0.08, 0.16);
    head.add(rightEye);

    // 3. Wings
    const wingGeo = new THREE.BoxGeometry(1.2, 0.04, 0.6);
    
    // Left Wing (Pivoted)
    this.leftWing = new THREE.Mesh(wingGeo, underMat);
    this.leftWing.geometry.translate(0.6, 0, 0); // Shift mesh so pivot sits at shoulder
    this.leftWing.position.set(-0.6, 0.2, 0);
    this.mesh.add(this.leftWing);

    // Right Wing (Pivoted)
    this.rightWing = new THREE.Mesh(wingGeo, underMat);
    this.rightWing.geometry.translate(-0.6, 0, 0);
    this.rightWing.position.set(0.6, 0.2, 0);
    this.mesh.add(this.rightWing);

    // 4. Tail
    const tailGeo = new THREE.BoxGeometry(0.2, 0.2, 1.0);
    this.tail = new THREE.Mesh(tailGeo, skinMat);
    this.tail.position.set(0, 0, -0.85);
    this.mesh.add(this.tail);
  }

  // Spawns fire falling down from the dragon head
  private spawnFireBreath(): void {
    const headWorldPos = new THREE.Vector3(0, 0.6, 1.2);
    headWorldPos.applyMatrix4(this.mesh.matrixWorld); // Convert to world coordinates

    const fireGeo = new THREE.BoxGeometry(0.25, 0.25, 0.25);
    
    // Fire color variety
    const colors = [0xef4444, 0xf97316, 0xfacc15];
    const randColor = colors[Math.floor(Math.random() * colors.length)];
    const fireMat = new THREE.MeshBasicMaterial({ color: randColor, transparent: true, opacity: 0.9 });

    // Spawn 2-3 fire particles per call
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(fireGeo, fireMat);
      mesh.position.copy(headWorldPos).add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.3
      ));
      this.scene.add(mesh);

      // Fire shoots slightly downwards and out
      const angle = this.angle;
      const velocity = new THREE.Vector3(
        Math.sin(angle) * (1.2 + Math.random() * 2),
        -4.0 - Math.random() * 4.0, // Shoot downwards
        Math.cos(angle) * (1.2 + Math.random() * 2)
      );

      this.fireParticles.push({
        mesh,
        velocity,
        life: 1.2 // Lifetime in seconds
      });
    }
  }

  public update(dt: number): void {
    dt = Math.min(dt, 0.1);

    // 1. Flight Movement (circular path around map)
    this.angle += this.flightSpeed * dt;
    if (this.angle > Math.PI * 2) this.angle -= Math.PI * 2;

    const x = Math.cos(this.angle) * this.radius;
    const z = Math.sin(this.angle) * this.radius;
    const y = this.height + Math.sin(this.angle * 2.0) * 2.5; // gentle bobbing

    this.position.set(x, y, z);
    this.mesh.position.copy(this.position);

    // Rotate dragon to face flight direction (tangent of the circle)
    // facing direction is tangent: dx = -sin(angle), dz = cos(angle)
    const nextAngle = this.angle + 0.01;
    const nx = Math.cos(nextAngle) * this.radius;
    const nz = Math.sin(nextAngle) * this.radius;
    this.mesh.lookAt(new THREE.Vector3(nx, y, nz));

    // 2. Wing flapping animation
    const flapTime = performance.now() * 0.0068;
    const flapAngle = Math.sin(flapTime) * 0.42;
    this.leftWing.rotation.z = flapAngle;
    this.rightWing.rotation.z = -flapAngle;

    // Gentle tail sway
    this.tail.rotation.y = Math.sin(flapTime * 0.5) * 0.15;

    // 3. Fire Breathing trigger loop (breathes fire every 5 seconds for 1.5 seconds)
    this.fireTimer += dt;
    if (this.fireTimer >= 4.5 && !this.isBreathingFire) {
      this.isBreathingFire = true;
      this.fireTimer = 0;
      this.breathTimer = 0;
    }

    if (this.isBreathingFire) {
      this.breathTimer += dt;
      // Spawn fire pixels
      this.spawnFireBreath();

      if (this.breathTimer >= 1.5) {
        this.isBreathingFire = false;
      }
    }

    // 4. Update fire particles physics
    this.updateFireParticles(dt);
  }

  private updateFireParticles(dt: number): void {
    for (let i = this.fireParticles.length - 1; i >= 0; i--) {
      const p = this.fireParticles[i];
      p.life -= dt;

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.fireParticles.splice(i, 1);
      } else {
        // Particles fall down under gravity
        p.velocity.y -= 3.0 * dt;
        p.mesh.position.addScaledVector(p.velocity, dt);

        // Fade and shrink as they decay
        p.mesh.scale.setScalar(p.life / 1.2);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = p.life / 1.2;
      }
    }
  }

  public dispose(): void {
    // Clear fire meshes
    for (const p of this.fireParticles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.fireParticles = [];
  }
}
