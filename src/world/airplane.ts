import * as THREE from 'three';

export class Airplane {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  private speed = 15.0; // speed units per second
  private startX = -300;
  private endX = 300;
  constructor(startX: number, endX: number, altitude: number, zPosition: number, speed: number = 15.0) {
    this.startX = startX;
    this.endX = endX;
    this.speed = speed;

    this.position.set(startX, altitude, zPosition);
    this.mesh.position.copy(this.position);

    this.buildAirplaneMesh();
  }

  private buildAirplaneMesh(): void {
    // White fuselage body
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const redMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
    const blueMat = new THREE.MeshLambertMaterial({ color: 0x3b82f6 });

    // Fuselage: long box
    const body = new THREE.Mesh(new THREE.BoxGeometry(10, 1.8, 1.8), whiteMat);
    this.mesh.add(body);

    // Wings: side box extending along Z axis
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 12), whiteMat);
    this.mesh.add(wings);

    // Tail fin (vertical stabilizer)
    const tailVertical = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.4), redMat);
    tailVertical.position.set(-4.2, 1.5, 0);
    this.mesh.add(tailVertical);

    // Tail horizontal stabilizer
    const tailHorizontal = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 3.2), redMat);
    tailHorizontal.position.set(-4.2, 0.2, 0);
    this.mesh.add(tailHorizontal);

    // Jet Engines (2 cylinders/boxes mounted under wings)
    const engine1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.8), blueMat);
    engine1.position.set(0.5, -0.6, 2.8);
    const engine2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.8), blueMat);
    engine2.position.set(0.5, -0.6, -2.8);
    this.mesh.add(engine1, engine2);

    // Propeller nose / windshield glass
    const cockpitMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85 });
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), cockpitMat);
    windshield.position.set(3.8, 0.5, 0);
    this.mesh.add(windshield);
  }

  public update(dt: number): void {
    this.position.x += this.speed * dt;
    if (this.position.x > this.endX) {
      this.position.x = this.startX; // reset loop
    }
    this.mesh.position.copy(this.position);
  }
}
