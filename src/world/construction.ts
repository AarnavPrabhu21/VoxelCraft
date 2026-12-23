import * as THREE from 'three';
import { World } from './world';
import { BlockType } from './block';
import { audio } from '../audio/audio';

export class ElevatorPulley {
  public mesh = new THREE.Group();
  public pulleyPos = new THREE.Vector3();
  public platformMesh = new THREE.Group();
  public cableMesh: THREE.Line;
  public position = new THREE.Vector3();
  public isDead = false;

  private scene: THREE.Scene;
  private targetY: number;
  private currentY: number;
  private speed = 5.0;
  private minY: number;
  private maxY: number;
  private goingUp = false;

  constructor(scene: THREE.Scene, pulleyPos: THREE.Vector3, world: World) {
    this.scene = scene;
    this.pulleyPos.copy(pulleyPos);

    // 1. Build platform mesh (3x3 steel plate with safety borders)
    const baseGeo = new THREE.BoxGeometry(2.8, 0.15, 2.8);
    const baseMat = new THREE.MeshLambertMaterial({ color: 0x4b5563 }); // Dark steel
    const platformBase = new THREE.Mesh(baseGeo, baseMat);
    this.platformMesh.add(platformBase);

    // Yellow safety borders / stripes
    const borderMat = new THREE.MeshLambertMaterial({ color: 0xeab308 }); // yellow
    const borderGeoX = new THREE.BoxGeometry(2.9, 0.25, 0.1);
    const borderGeoZ = new THREE.BoxGeometry(0.1, 0.25, 2.9);

    const b1 = new THREE.Mesh(borderGeoX, borderMat); b1.position.set(0, 0.1, 1.4); this.platformMesh.add(b1);
    const b2 = new THREE.Mesh(borderGeoX, borderMat); b2.position.set(0, 0.1, -1.4); this.platformMesh.add(b2);
    const b3 = new THREE.Mesh(borderGeoZ, borderMat); b3.position.set(1.4, 0.1, 0); this.platformMesh.add(b3);
    const b4 = new THREE.Mesh(borderGeoZ, borderMat); b4.position.set(-1.4, 0.1, 0); this.platformMesh.add(b4);

    // Find ground below the pulley to set minY
    let sy = Math.round(pulleyPos.y - 1);
    while (sy > 1 && !world.isSolid(Math.round(pulleyPos.x), sy, Math.round(pulleyPos.z))) {
      sy--;
    }
    this.minY = sy + 0.1; // Rest Y on surface
    this.maxY = pulleyPos.y - 2.0; // Rest Y just below pulley block

    // If there is too little gap, default to 6 blocks gap
    if (this.maxY - this.minY < 2.0) {
      this.minY = Math.max(1, this.maxY - 8.0);
    }

    this.currentY = this.minY;
    this.targetY = this.minY;
    this.position.set(pulleyPos.x, this.currentY, pulleyPos.z);
    this.platformMesh.position.copy(this.position);
    scene.add(this.platformMesh);

    // 2. Build cable line mesh from pulley to platform
    const points = [
      new THREE.Vector3(pulleyPos.x, pulleyPos.y - 0.5, pulleyPos.z),
      new THREE.Vector3(pulleyPos.x, this.currentY + 0.1, pulleyPos.z)
    ];
    const cableGeo = new THREE.BufferGeometry().setFromPoints(points);
    const cableMat = new THREE.LineBasicMaterial({ color: 0x1f2937, linewidth: 2 }); // dark rope/cable
    this.cableMesh = new THREE.Line(cableGeo, cableMat);
    scene.add(this.cableMesh);
  }

  public update(dt: number, player: any) {
    if (this.isDead) return;

    // Smooth movement towards target Y
    if (Math.abs(this.currentY - this.targetY) > 0.05) {
      const dir = Math.sign(this.targetY - this.currentY);
      this.currentY += dir * this.speed * dt;
      
      // Bounds check
      if ((dir > 0 && this.currentY > this.targetY) || (dir < 0 && this.currentY < this.targetY)) {
        this.currentY = this.targetY;
      }

      this.position.y = this.currentY;
      this.platformMesh.position.copy(this.position);

      // Re-generate cable line
      const points = [
        new THREE.Vector3(this.pulleyPos.x, this.pulleyPos.y - 0.5, this.pulleyPos.z),
        new THREE.Vector3(this.pulleyPos.x, this.currentY + 0.1, this.pulleyPos.z)
      ];
      this.cableMesh.geometry.setFromPoints(points);
    }

    // --- Rider Physics: check if player stands on the platform ---
    const px = player.position.x;
    const py = player.position.y;
    const pz = player.position.z;

    // Check if player is within X/Z limits of the platform (radius ~ 1.5 blocks)
    const insideXZ = Math.abs(px - this.position.x) < 1.45 && Math.abs(pz - this.position.z) < 1.45;
    
    // Check if player is standing on the platform surface
    const standingOnPlatform = py >= this.currentY + 0.9 && py <= this.currentY + 1.4;

    if (insideXZ && standingOnPlatform) {
      // Pin player to platform Y
      player.position.y = this.currentY + 1.05;
      
      // Lock velocity
      if (player.velocity) {
        player.velocity.y = 0;
      }
      player.isGrounded = true;
    }
  }

  public toggleDirection() {
    this.goingUp = !this.goingUp;
    this.targetY = this.goingUp ? this.maxY : this.minY;
    audio.playCountdownBeep(true); // mechanical gear sound click
  }

  public dispose() {
    this.isDead = true;
    this.scene.remove(this.platformMesh);
    this.scene.remove(this.cableMesh);
    
    this.platformMesh.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });

    this.cableMesh.geometry.dispose();
    (this.cableMesh.material as THREE.Material).dispose();
  }
}

export class ConstructionVehicle {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public isDead = false;
  
  public angle = 0.0;
  public type: 'bulldozer' | 'sports_car' | 'helicopter' | 'tank' | 'boat' | 'airplane' | 'submarine' = 'bulldozer';
  
  private speed = 0.0;
  private maxSpeed = 11.0;
  private acceleration = 12.0;
  private deceleration = 8.0;
  private scene: THREE.Scene;

  private leftTread: THREE.Mesh | null = null;
  private rightTread: THREE.Mesh | null = null;

  // Flying/shooting parts
  private mainRotor: THREE.Mesh | null = null;
  private tailRotor: THREE.Mesh | null = null;
  private propeller: THREE.Mesh | null = null;
  private tankTurret: THREE.Mesh | null = null;
  private tankBarrel: THREE.Mesh | null = null;
  private tankShootCooldown = 0;

  constructor(
    scene: THREE.Scene, 
    startPos: THREE.Vector3, 
    type: 'bulldozer' | 'sports_car' | 'helicopter' | 'tank' | 'boat' | 'airplane' | 'submarine' = 'bulldozer'
  ) {
    this.scene = scene;
    this.position.copy(startPos);
    this.type = type;

    // Set properties based on vehicle selection
    if (type === 'sports_car') {
      this.maxSpeed = 22.0;
      this.acceleration = 24.0;
      this.deceleration = 12.0;
    } else if (type === 'helicopter') {
      this.maxSpeed = 16.0;
      this.acceleration = 14.0;
      this.deceleration = 6.0;
    } else if (type === 'tank') {
      this.maxSpeed = 8.0;
      this.acceleration = 8.0;
      this.deceleration = 10.0;
    } else if (type === 'boat') {
      this.maxSpeed = 14.0;
      this.acceleration = 12.0;
      this.deceleration = 5.0;
    } else if (type === 'airplane') {
      this.maxSpeed = 28.0;
      this.acceleration = 20.0;
      this.deceleration = 4.0;
    } else if (type === 'submarine') {
      this.maxSpeed = 10.0;
      this.acceleration = 8.0;
      this.deceleration = 6.0;
    }

    this.buildVehicleMesh();
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  private buildVehicleMesh() {
    const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 }); // yellow
    const redMat = new THREE.MeshLambertMaterial({ color: 0xef4444 }); // red
    const blueMat = new THREE.MeshLambertMaterial({ color: 0x2563eb }); // blue
    const greenMat = new THREE.MeshLambertMaterial({ color: 0x15803d }); // green
    const metalMat = new THREE.MeshLambertMaterial({ color: 0x3f3f46 }); // dark metal
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.5 }); // window glass

    if (this.type === 'bulldozer') {
      // 1. Armored Bulldozer Body
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.8, 3.2), yellowMat);
      body.position.y = 0.55;
      this.mesh.add(body);

      // 2. Cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), yellowMat);
      cabin.position.set(0, 1.55, -0.4);
      this.mesh.add(cabin);

      // Windows
      const winF = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.05), glassMat); winF.position.set(0, 1.7, 0.42); this.mesh.add(winF);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 1.2), glassMat); winL.position.set(-0.82, 1.7, -0.4); this.mesh.add(winL);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 1.2), glassMat); winR.position.set(0.82, 1.7, -0.4); this.mesh.add(winR);

      // Treads
      const treadGeo = new THREE.BoxGeometry(0.45, 0.6, 3.4);
      this.leftTread = new THREE.Mesh(treadGeo, metalMat); this.leftTread.position.set(-1.1, 0.3, 0); this.mesh.add(this.leftTread);
      this.rightTread = new THREE.Mesh(treadGeo, metalMat); this.rightTread.position.set(1.1, 0.3, 0); this.mesh.add(this.rightTread);

      // Demolition Scoop
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.4), metalMat);
      scoop.position.set(0, 0.4, 1.8);
      this.mesh.add(scoop);
    } 
    
    else if (this.type === 'sports_car') {
      // Sleek sports car mesh
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 3.6), redMat);
      body.position.y = 0.4;
      this.mesh.add(body);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.8), glassMat);
      cabin.position.set(0, 0.9, -0.2);
      this.mesh.add(cabin);

      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.4), metalMat);
      spoiler.position.set(0, 0.8, -1.6);
      this.mesh.add(spoiler);

      // 4 wheels
      const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 8);
      wheelGeo.rotateZ(Math.PI / 2);
      const w1 = new THREE.Mesh(wheelGeo, metalMat); w1.position.set(-1.1, 0.4, 1.1); this.mesh.add(w1);
      const w2 = new THREE.Mesh(wheelGeo, metalMat); w2.position.set(1.1, 0.4, 1.1); this.mesh.add(w2);
      const w3 = new THREE.Mesh(wheelGeo, metalMat); w3.position.set(-1.1, 0.4, -1.1); this.mesh.add(w3);
      const w4 = new THREE.Mesh(wheelGeo, metalMat); w4.position.set(1.1, 0.4, -1.1); this.mesh.add(w4);
    } 
    
    else if (this.type === 'helicopter') {
      // Helicopter body mesh
      const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 3.2), blueMat);
      fuselage.position.y = 1.0;
      this.mesh.add(fuselage);

      const glassCockpit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.0), glassMat);
      glassCockpit.position.set(0, 1.1, 1.2);
      this.mesh.add(glassCockpit);

      // Tail boom
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 2.4), blueMat);
      tail.position.set(0, 1.2, -2.4);
      this.mesh.add(tail);

      // Skids
      const skidGeo = new THREE.BoxGeometry(0.1, 0.1, 3.2);
      const skidL = new THREE.Mesh(skidGeo, metalMat); skidL.position.set(-0.8, 0.1, 0); this.mesh.add(skidL);
      const skidR = new THREE.Mesh(skidGeo, metalMat); skidR.position.set(0.8, 0.1, 0); this.mesh.add(skidR);

      // Main rotor
      this.mainRotor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.05, 0.2), metalMat);
      this.mainRotor.position.set(0, 1.8, 0);
      this.mesh.add(this.mainRotor);

      // Tail rotor
      this.tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.15), metalMat);
      this.tailRotor.position.set(0.25, 1.2, -3.5);
      this.mesh.add(this.tailRotor);
    } 
    
    else if (this.type === 'tank') {
      // Heavy Tank mesh
      const tracks = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 3.8), metalMat);
      tracks.position.y = 0.3;
      this.mesh.add(tracks);

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 3.4), greenMat);
      body.position.y = 0.8;
      this.mesh.add(body);

      // Turret
      this.tankTurret = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.6), greenMat);
      this.tankTurret.position.set(0, 1.3, 0);
      this.mesh.add(this.tankTurret);

      // Barrel
      this.tankBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0), metalMat);
      this.tankBarrel.rotateX(Math.PI / 2);
      this.tankBarrel.position.set(0, 1.3, 1.6);
      this.mesh.add(this.tankBarrel);
    } 
    
    else if (this.type === 'boat') {
      // Simple boat hull shape
      const hullMat = new THREE.MeshLambertMaterial({ color: 0x78350f }); // brown wood
      const hullBottom = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 3.4), hullMat);
      hullBottom.position.y = 0.2;
      this.mesh.add(hullBottom);

      // Side rails
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 3.4), hullMat); railL.position.set(-0.9, 0.6, 0); this.mesh.add(railL);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 3.4), hullMat); railR.position.set(0.9, 0.6, 0); this.mesh.add(railR);
      const railB = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.15), hullMat); railB.position.set(0, 0.6, -1.7); this.mesh.add(railB);

      // Cabin windshield
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 0.1), glassMat);
      windshield.position.set(0, 0.9, 0.8);
      this.mesh.add(windshield);
    } 
    
    else if (this.type === 'airplane') {
      // Drivable Airplane mesh
      const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 4.2), redMat);
      fuselage.position.y = 0.8;
      this.mesh.add(fuselage);

      // Wings
      const wings = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.1, 1.2), redMat);
      wings.position.set(0, 0.8, 0.4);
      this.mesh.add(wings);

      // Windshield
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.0), glassMat);
      windshield.position.set(0, 1.4, 0.6);
      this.mesh.add(windshield);

      // Propeller spinner on nose
      this.propeller = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.05), metalMat);
      this.propeller.position.set(0, 0.8, 2.15);
      this.mesh.add(this.propeller);

      // Landing Gear
      const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2), metalMat);
      w1.rotateZ(Math.PI / 2); w1.position.set(-0.6, 0.15, 0.8); this.mesh.add(w1);
      const w2 = w1.clone(); w2.position.set(0.6, 0.15, 0.8); this.mesh.add(w2);
    } 
    
    else if (this.type === 'submarine') {
      // Submarine Hull (Yellow/Orange)
      const subMat = new THREE.MeshLambertMaterial({ color: 0xeab308 }); // yellow
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 4.0), subMat);
      hull.position.y = 0.8;
      this.mesh.add(hull);

      // Conning Tower on top
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 1.4), subMat);
      tower.position.set(0, 2.1, 0.4);
      this.mesh.add(tower);

      // Periscope
      const periStick = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), metalMat);
      periStick.position.set(0, 2.8, 0.7);
      this.mesh.add(periStick);
      const periLens = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.3), metalMat);
      periLens.position.set(0, 3.15, 0.8);
      this.mesh.add(periLens);

      // Portholes (Windows on sides)
      const portGeo = new THREE.BoxGeometry(0.1, 0.4, 0.4);
      const p1 = new THREE.Mesh(portGeo, glassMat); p1.position.set(0.81, 0.8, 0.8); this.mesh.add(p1);
      const p2 = new THREE.Mesh(portGeo, glassMat); p2.position.set(0.81, 0.8, -0.8); this.mesh.add(p2);
      const p3 = new THREE.Mesh(portGeo, glassMat); p3.position.set(-0.81, 0.8, 0.8); this.mesh.add(p3);
      const p4 = new THREE.Mesh(portGeo, glassMat); p4.position.set(-0.81, 0.8, -0.8); this.mesh.add(p4);

      // Back Propeller Screw
      this.propeller = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.1), metalMat);
      this.propeller.position.set(0, 0.8, -2.1);
      this.propeller.name = "propeller";
      this.mesh.add(this.propeller);
    }
  }

  public update(dt: number, keys: Record<string, boolean>, world: World, player: any, hostiles: any[]) {
    if (this.isDead) return;
    dt = Math.min(dt, 0.1);

    const isDriving = player.isDriving && (player.activeVehicle === this);

    // Spin propellers/rotors automatically if running
    if (this.type === 'helicopter') {
      const rotSpeed = isDriving ? 22.0 : (this.speed > 1.0 ? 8.0 : 0.5);
      if (this.mainRotor) this.mainRotor.rotation.y += rotSpeed * dt;
      if (this.tailRotor) this.tailRotor.rotation.z += rotSpeed * dt;
    }
    if ((this.type === 'airplane' || this.type === 'submarine') && this.propeller) {
      const rotSpeed = isDriving ? 28.0 : (this.speed > 1.0 ? 10.0 : 1.0);
      this.propeller.rotation.z += rotSpeed * dt;
    }

    if (isDriving) {
      // --- Driving Controls ---
      // Steer left / right
      if (keys['a'] || keys['A'] || keys['KeyA']) {
        this.angle += (this.type === 'sports_car' ? 3.0 : 2.0) * dt;
      }
      if (keys['d'] || keys['D'] || keys['KeyD']) {
        this.angle -= (this.type === 'sports_car' ? 3.0 : 2.0) * dt;
      }

      // Throttle acceleration W / S + Nitro Boost (2.5x Speed!)
      let nitroMult = 1.0;
      if (keys['ShiftLeft'] || keys['KeyN'] || (window as any).nitroBoostActive) {
        nitroMult = 2.5;
      }

      if (keys['w'] || keys['W'] || keys['KeyW']) {
        this.speed = Math.min(this.maxSpeed * nitroMult, this.speed + this.acceleration * nitroMult * dt);
      } else if (keys['s'] || keys['S'] || keys['KeyS']) {
        this.speed = Math.max(-this.maxSpeed * 0.5, this.speed - this.acceleration * dt);
      } else {
        // Friction deceleration
        if (this.speed > 0) this.speed = Math.max(0, this.speed - this.deceleration * dt);
        else this.speed = Math.min(0, this.speed + this.deceleration * dt);
      }

      // --- Flying Altitude Control (Helicopter & Airplane) ---
      if (this.type === 'helicopter') {
        if (keys['Space']) {
          this.position.y += 8.0 * dt; // Climb
        }
        if (keys['ShiftLeft']) {
          this.position.y = Math.max(1, this.position.y - 8.0 * dt); // Descent
        }
      } else if (this.type === 'airplane') {
        // Plane can climb only if moving fast
        if (Math.abs(this.speed) > 10.0) {
          if (keys['Space']) {
            this.position.y += 10.0 * dt;
            this.mesh.rotation.x = 0.25; // tilt up
          } else if (keys['ShiftLeft']) {
            this.position.y = Math.max(1, this.position.y - 10.0 * dt);
            this.mesh.rotation.x = -0.25; // tilt down
          } else {
            this.mesh.rotation.x = 0;
          }
        }
      } else if (this.type === 'submarine') {
        if (keys['Space']) {
          this.position.y = Math.min(15.0, this.position.y + 4.5 * dt); // Swim up
        }
        if (keys['ShiftLeft'] || keys['KeyC']) {
          this.position.y = Math.max(1.0, this.position.y - 4.5 * dt); // Dive deep
        }
      }

      // --- Shooting Canon Control (Tank) ---
      if (this.type === 'tank') {
        if (this.tankShootCooldown > 0) {
          this.tankShootCooldown -= dt;
        }
        if (keys['Space'] && this.tankShootCooldown <= 0) {
          this.tankShootCooldown = 1.2; // cooldown reload time
          audio.playBreakSound(); // fire sound effect
           // Demolish target blocks in distance (AOE radius blast)
          const targetPos = new THREE.Vector3(Math.sin(this.angle) * 12.0, 1.0, Math.cos(this.angle) * 12.0).add(this.position);
          const bx = Math.round(targetPos.x);
          const by = Math.round(targetPos.y);
          const bz = Math.round(targetPos.z);
          for (let ox = -2; ox <= 2; ox++) {
            for (let oy = -1; oy <= 2; oy++) {
              for (let oz = -2; oz <= 2; oz++) {
                if (world.isSolid(bx + ox, by + oy, bz + oz)) {
                  world.setBlock(bx + ox, by + oy, bz + oz, BlockType.AIR);
                }
              }
            }
          }

          // Damage surrounding hostiles
          hostiles.forEach(z => {
            if (!z.isDead && z.position.distanceTo(targetPos) < 6.5) {
              z.takeDamage(100, new THREE.Vector3(0, 0.4, 0));
            }
          });
        }
      }

      // Update position along heading angle
      const dx = Math.sin(this.angle) * this.speed * dt;
      const dz = Math.cos(this.angle) * this.speed * dt;
      this.position.x += dx;
      this.position.z += dz;

      // Lock player inside vehicle cabin
      player.position.copy(this.position);
      player.position.y += (this.type === 'helicopter' ? 0.4 : (this.type === 'submarine' ? 0.25 : 0.8));
      if (player.velocity) player.velocity.set(0, 0, 0);

      // --- Demolition: bulldozer front demolishing blocks ---
      if (this.type === 'bulldozer' && Math.abs(this.speed) > 1.0) {
        const frontDist = 2.0;
        const fx = Math.round(this.position.x + Math.sin(this.angle) * frontDist);
        const fz = Math.round(this.position.z + Math.cos(this.angle) * frontDist);
        const vehicleY = Math.round(this.position.y);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            for (let oy = 0; oy <= 2; oy++) {
              const bx = fx + ox;
              const bz = fz + oz;
              const by = vehicleY + oy;
              if (world.isSolid(bx, by, bz)) {
                const bType = world.getBlock(bx, by, bz);
                if (bType !== BlockType.AIR && bType !== BlockType.WATER) {
                  world.setBlock(bx, by, bz, BlockType.AIR);
                  audio.playBreakSound();
                  if (player.inventory) {
                    player.inventory[bType] = (player.inventory[bType] || 0) + 1;
                  }
                }
              }
            }
          }
        }
      }

      // Roadkill collision with zombies
      hostiles.forEach(z => {
        if (!z.isDead && this.position.distanceTo(z.position) < (this.type === 'tank' ? 3.4 : 2.5)) {
          audio.playPunchSound();
          const knock = new THREE.Vector3(Math.sin(this.angle), 0.35, Math.cos(this.angle)).normalize();
          z.takeDamage(this.type === 'tank' ? 80 : 40, knock.multiplyScalar(4.0));
        }
      });
    } else {
      // Decelerate if left alone
      if (this.speed > 0) this.speed = Math.max(0, this.speed - this.deceleration * dt);
      else this.speed = Math.min(0, this.speed + this.deceleration * dt);
    }

    // Snapping to ground / float physics
    const rx = Math.round(this.position.x);
    const rz = Math.round(this.position.z);
    let sy = 63;
    while (sy > 1 && !world.isSolid(rx, sy, rz)) {
      sy--;
    }
    const groundY = sy + 0.05;

    if (this.type === 'boat') {
      // Float at water level
      if (world.getBlock(rx, Math.round(this.position.y), rz) === BlockType.WATER || Math.round(this.position.y) <= 15) {
        this.position.y = 15.0; // Rest at water level
      } else {
        this.position.y = groundY;
        this.speed *= 0.85; // Slow down on land!
      }
    } else if (this.type === 'helicopter' || this.type === 'airplane') {
      // Hard boundary snap to ground floor
      if (this.position.y < groundY) {
        this.position.y = groundY;
      }
      // Gravity drag down when not throttled/driven
      if (!isDriving && this.position.y > groundY) {
        this.position.y = Math.max(groundY, this.position.y - 4.0 * dt);
      }
    } else if (this.type === 'submarine') {
      // Snap above seabed
      if (this.position.y < groundY) {
        this.position.y = groundY;
      }
      // Cap at water surface Y = 15.0
      if (this.position.y > 15.0) {
        this.position.y = 15.0;
      }
    } else {
      this.position.y = groundY;
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.angle;

    // Tread/wheel animations
    if (Math.abs(this.speed) > 0.05) {
      const scroll = performance.now() * 0.005 * this.speed;
      if (this.leftTread && this.rightTread) {
        this.leftTread.rotation.x = scroll;
        this.rightTread.rotation.x = scroll;
      }
    }
  }

  public dispose() {
    this.isDead = true;
    this.scene.remove(this.mesh);
    this.mesh.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
  }
}
