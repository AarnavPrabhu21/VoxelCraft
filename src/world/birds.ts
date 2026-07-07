import * as THREE from 'three';

class Bird {
  public mesh = new THREE.Group();
  private leftWing!: THREE.Mesh;
  private rightWing!: THREE.Mesh;

  // Orbit path parameters
  private angle: number;
  private radius: number;
  private height: number;
  private center: THREE.Vector3;
  private flightSpeed: number;
  private timeOffset: number;

  constructor(
    centerX: number, centerZ: number,
    radius: number, height: number,
    speed: number, timeOffset: number
  ) {
    this.center = new THREE.Vector3(centerX, height, centerZ);
    this.radius = radius;
    this.height = height;
    this.flightSpeed = speed;
    this.angle = Math.random() * Math.PI * 2;
    this.timeOffset = timeOffset;

    this.buildBirdMesh();
  }

  private buildBirdMesh(): void {
    // Alternate between white (seagulls) and brown (eagles) feathers
    const isEagle = Math.random() > 0.5;
    const bodyColor = isEagle ? 0x451a03 : 0xf1f5f9; // Dark brown vs Light grey-white
    const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
    const beakMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b }); // Golden beak

    // 1. Body
    const bodyGeo = new THREE.BoxGeometry(0.18, 0.08, 0.14);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    this.mesh.add(body);

    // Beak
    const beakGeo = new THREE.BoxGeometry(0.04, 0.04, 0.06);
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.position.set(0, 0, 0.1);
    this.mesh.add(beak);

    // 2. Wings (Translate coordinate center to make rotation swing pivot correctly)
    const wingGeo = new THREE.BoxGeometry(0.22, 0.015, 0.08);

    this.leftWing = new THREE.Mesh(wingGeo, bodyMat);
    this.leftWing.geometry.translate(-0.11, 0, 0); // Pivot at shoulder
    this.leftWing.position.set(-0.09, 0.02, 0);
    this.mesh.add(this.leftWing);

    this.rightWing = new THREE.Mesh(wingGeo, bodyMat);
    this.rightWing.geometry.translate(0.11, 0, 0); // Pivot at shoulder
    this.rightWing.position.set(0.09, 0.02, 0);
    this.mesh.add(this.rightWing);
  }

  public update(dt: number): void {
    // 1. Fly orbit path
    this.angle += this.flightSpeed * dt;
    if (this.angle > Math.PI * 2) this.angle -= Math.PI * 2;

    const x = this.center.x + Math.cos(this.angle) * this.radius;
    const z = this.center.z + Math.sin(this.angle) * this.radius;
    const y = this.height + Math.sin(this.angle * 3.0 + this.timeOffset) * 0.4; // minor flight bobbing

    this.mesh.position.set(x, y, z);

    // Turn bird to face flight tangent
    const nextAngle = this.angle + 0.02;
    const nx = this.center.x + Math.cos(nextAngle) * this.radius;
    const nz = this.center.z + Math.sin(nextAngle) * this.radius;
    this.mesh.lookAt(new THREE.Vector3(nx, y, nz));

    // 2. Wing Flap animation (alternate flap and glide)
    const time = performance.now() * 0.014 + this.timeOffset;
    // Periodic glides (simulate realistic bird flapping)
    const isGliding = Math.sin(time * 0.15) > 0.45;

    if (isGliding) {
      // Hold wings flat/slightly angled up
      this.leftWing.rotation.z += (0.05 - this.leftWing.rotation.z) * 8 * dt;
      this.rightWing.rotation.z += (-0.05 - this.rightWing.rotation.z) * 8 * dt;
    } else {
      // Rapid flap beats
      const flapAngle = Math.sin(time) * 0.58;
      this.leftWing.rotation.z = flapAngle;
      this.rightWing.rotation.z = -flapAngle;
    }
  }
}

export class BirdManager {
  public mesh = new THREE.Group();
  private birds: Bird[] = [];

  constructor() {
    this.mesh.name = "bird-flock";

    // Setup 4 birds flying at different heights, paths, and positions
    this.birds.push(
      new Bird(-15, 10, 16, 32, 0.42, 0),
      new Bird(12, -15, 14, 35, 0.48, 1.5),
      new Bird(0, 20, 20, 30, 0.38, 3.0),
      new Bird(-20, -20, 15, 38, 0.52, 4.5)
    );

    for (const bird of this.birds) {
      this.mesh.add(bird.mesh);
    }
  }

  public update(dt: number): void {
    for (const bird of this.birds) {
      bird.update(dt);
    }
  }
}
