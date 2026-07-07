import * as THREE from 'three';
import { World } from '../world/world';
import { audio } from '../audio/audio';
import { BlockType } from '../world/block';

export class Player {
  public camera: THREE.PerspectiveCamera;
  private world: World;

  // Weapons State
  private currentWeaponType: BlockType | null = null;
  private heldWeaponGroup: THREE.Group | null = null;
  private weaponSwingTimer = 0;
  private isWeaponSwing = false;

  // Physics properties
  public position = new THREE.Vector3(0, 40, 0);
  private velocity = new THREE.Vector3();
  private isGrounded = false;

  // Player Stats & Death (Killing option)
  public health = 20;
  public maxHealth = 20;
  public isDead = false;
  
  // Movement settings
  public flyMode = false;
  private walkSpeed = 5.5;
  private flySpeed = 15.0;
  private jumpForce = 9.5;
  public gravity = 26.0;

  // Collision dimensions
  private width = 0.6; // Player size X/Z
  private height = 1.8; // Player height Y

  // Input states
  private keys: Record<string, boolean> = {};
  private mouseSensitivity = 0.0022;

  // Mouse lock indicator
  public isLocked = false;

  // Camera View Mode (0 = First Person, 1 = Third Person Back, 2 = Third Person Front)
  public cameraMode = 0;

  // Player Mesh (for 3rd person rendering)
  public mesh = new THREE.Group();
  private head!: THREE.Mesh;
  private torso!: THREE.Mesh;
  private leftArm!: THREE.Group;
  private rightArm!: THREE.Group;
  private leftLeg!: THREE.Group;
  private rightLeg!: THREE.Group;

  // Step sound timer
  private stepTimer = 0;
  private lastSpaceTime = 0;

  constructor(camera: THREE.PerspectiveCamera, world: World) {
    this.camera = camera;
    this.world = world;

    // Set camera rotation order to YXZ for FPS controls (avoids gimbal lock)
    this.camera.rotation.order = 'YXZ';

    this.buildPlayerMesh();
    this.setupInputs();
  }

  // Construct a detailed 3D blocky avatar (skin, cyan shirt, dark blue pants)
  private buildPlayerMesh(): void {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdbac });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x008080 });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3333cc });
    
    // Head: centered at Y=1.5 relative to feet, 0.32 size
    const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    this.head = new THREE.Mesh(headGeo, skinMat);
    this.head.position.y = 1.5;
    this.mesh.add(this.head);

    // Torso: Y=1.0 relative to feet, 0.6 tall, 0.38 wide
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.6, 0.2);
    this.torso = new THREE.Mesh(torsoGeo, shirtMat);
    this.torso.position.y = 1.0;
    this.mesh.add(this.torso);

    // Left Arm Group (Pivot at Y=1.25)
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.25, 1.25, 0);
    const armGeo = new THREE.BoxGeometry(0.11, 0.5, 0.11);
    const leftArmMesh = new THREE.Mesh(armGeo, shirtMat);
    leftArmMesh.position.y = -0.25; // Center of arm 0.25 units below shoulder pivot
    this.leftArm.add(leftArmMesh);
    this.mesh.add(this.leftArm);

    // Right Arm Group (Pivot at Y=1.25)
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.25, 1.25, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, shirtMat);
    rightArmMesh.position.y = -0.25;
    this.rightArm.add(rightArmMesh);
    this.mesh.add(this.rightArm);

    // Left Leg Group (Pivot at Y=0.7)
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.11, 0.7, 0);
    const legGeo = new THREE.BoxGeometry(0.13, 0.7, 0.13);
    const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
    leftLegMesh.position.y = -0.35; // Center of leg 0.35 units below hip pivot
    this.leftLeg.add(leftLegMesh);
    this.mesh.add(this.leftLeg);

    // Right Leg Group (Pivot at Y=0.7)
    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.11, 0.7, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rightLegMesh.position.y = -0.35;
    this.rightLeg.add(rightLegMesh);
    this.mesh.add(this.rightLeg);
  }

  public setSkin(skinType: string): void {
    let headColor = 0xffdbac; // default skin
    let shirtColor = 0x008080; // default teal shirt
    let pantsColor = 0x3333cc; // default blue pants

    if (skinType === 'warrior') {
      headColor = 0xffcc99;
      shirtColor = 0x991b1b; // crimson red armor shirt
      pantsColor = 0x1f2937; // dark grey pants
    } else if (skinType === 'royal') {
      headColor = 0xffe4e1;
      shirtColor = 0xd97706; // royal gold shirt
      pantsColor = 0x4f46e5; // indigo royal pants
    } else if (skinType === 'stealth') {
      headColor = 0xe5e7eb; // pale face
      shirtColor = 0x111827; // dark black stealth suit shirt
      pantsColor = 0x1f2937; // dark grey stealth pants
    } else if (skinType === 'molten') {
      headColor = 0xea580c; // molten orange skin
      shirtColor = 0x7c2d12; // dark rust torso
      pantsColor = 0x1c1917; // black pants
    }

    // Apply materials
    (this.head.material as THREE.MeshLambertMaterial).color.setHex(headColor);
    (this.torso.material as THREE.MeshLambertMaterial).color.setHex(shirtColor);

    this.leftArm.traverse(c => {
      if (c instanceof THREE.Mesh) (c.material as THREE.MeshLambertMaterial).color.setHex(shirtColor);
    });
    this.rightArm.traverse(c => {
      if (c instanceof THREE.Mesh) (c.material as THREE.MeshLambertMaterial).color.setHex(shirtColor);
    });

    this.leftLeg.traverse(c => {
      if (c instanceof THREE.Mesh) (c.material as THREE.MeshLambertMaterial).color.setHex(pantsColor);
    });
    this.rightLeg.traverse(c => {
      if (c instanceof THREE.Mesh) (c.material as THREE.MeshLambertMaterial).color.setHex(pantsColor);
    });
  }

  private setupInputs(): void {
    // Keyboard inputs
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;



      // Cycle camera modes with 'V' or 'F5' key
      if (e.code === 'KeyV' || e.code === 'F5') {
        e.preventDefault();
        this.cameraMode = (this.cameraMode + 1) % 3;
        audio.playClickSound();
      }

      // Space double-tap detection for fly mode
      if (e.code === 'Space') {
        const now = performance.now();
        if (now - this.lastSpaceTime < 250) {
          this.flyMode = !this.flyMode;
          this.velocity.set(0, 0, 0);
          audio.playClickSound();
        }
        this.lastSpaceTime = now;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Mouse movement
    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;

      this.camera.rotation.y -= e.movementX * this.mouseSensitivity;
      this.camera.rotation.x -= e.movementY * this.mouseSensitivity;

      // Limit vertical lookup angle to 90 degrees
      this.camera.rotation.x = Math.max(
        -Math.PI / 2 + 0.05,
        Math.min(Math.PI / 2 - 0.05, this.camera.rotation.x)
      );
    });

    // Lock states
    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement !== null;
    });
  }

  // Teleport player to the top surface at given X/Z
  public spawnAtSurface(x: number, z: number): void {
    if (x === 0 && z === 0) {
      // Find the houseY dynamically so player spawns inside the bungalow floor
      let houseY = 63;
      while (houseY > 0 && !this.world.isSolid(0, houseY, 0)) {
        houseY--;
      }
      if (houseY < 16) houseY = 32;

      this.position.set(0, houseY + 1.1, 0);
      this.velocity.set(0, 0, 0);
      return;
    }
    let y = 63;
    while (y > 0 && !this.world.isSolid(x, y, z)) {
      y--;
    }
    this.position.set(x, y + 1.1, z);
    this.velocity.set(0, 0, 0);
  }

  public teleport(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
  }

  public takeDamage(amount: number): void {
    if (this.isDead || this.flyMode) return;
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.isDead = true;
      document.exitPointerLock(); // Release lock so they can click Respawn
    }
  }

  public update(dt: number, activeBlock: BlockType): void {
    if (this.isDead) return;
    dt = Math.min(dt, 0.1);

    // Apply movement inputs to velocity
    this.handleMovement(dt);

    // Handle physics and collision
    this.applyPhysics(dt);

    // Update Player Avatar mesh
    this.updateAvatarMesh(dt);

    // Sync camera position based on active Camera Mode with wall collision checks
    this.syncCameraView();

    // Play held weapon meshes & animations
    this.updateHeldWeapon(dt, activeBlock);

    // Play footstep sounds
    this.handleStepSounds(dt);

    // Out-of-bounds safety check
    if (this.position.y < -15) {
      this.spawnAtSurface(0, 0);
    }
  }

  private handleMovement(dt: number): void {
    const yaw = this.camera.rotation.y;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

    const moveDir = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveDir.add(forward);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveDir.sub(forward);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveDir.add(right);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveDir.sub(right);
    moveDir.normalize();

    const speed = this.flyMode ? this.flySpeed : this.walkSpeed;

    if (this.flyMode) {
      const targetVelocity = moveDir.multiplyScalar(speed);
      this.velocity.x += (targetVelocity.x - this.velocity.x) * 12 * dt;
      this.velocity.z += (targetVelocity.z - this.velocity.z) * 12 * dt;

      let flyY = 0;
      if (this.keys['Space']) flyY += speed;
      if (this.keys['ShiftLeft']) flyY -= speed;
      this.velocity.y += (flyY - this.velocity.y) * 10 * dt;
    } else {
      const targetVelocity = moveDir.multiplyScalar(speed);
      const accelerationRate = this.isGrounded ? 15 : 4;
      this.velocity.x += (targetVelocity.x - this.velocity.x) * accelerationRate * dt;
      this.velocity.z += (targetVelocity.z - this.velocity.z) * accelerationRate * dt;

      // Gravity
      this.velocity.y -= this.gravity * dt;

      // Jumping
      if (this.keys['Space'] && this.isGrounded) {
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
        audio.playJumpSound();
      }
    }
  }

  private applyPhysics(dt: number): void {
    // Move Y and check collisions
    this.position.y += this.velocity.y * dt;
    this.resolveCollisions('y');

    // Move X and check collisions
    this.position.x += this.velocity.x * dt;
    this.resolveCollisions('x');

    // Move Z and check collisions
    this.position.z += this.velocity.z * dt;
    this.resolveCollisions('z');
  }

  private resolveCollisions(axis: 'x' | 'y' | 'z'): void {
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
          if (this.world.isSolid(x, y, z)) {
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
              this.velocity.x = 0;
              return;
            }

            if (axis === 'z') {
              if (this.velocity.z > 0) {
                this.position.z = z - this.width / 2 - 0.001;
              } else if (this.velocity.z < 0) {
                this.position.z = z + 1 + this.width / 2 + 0.001;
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

  // Update position, rotation, and leg swinging animations for third-person rendering
  private updateAvatarMesh(dt: number): void {
    // Position mesh at player feet
    this.mesh.position.copy(this.position);

    // Rotate player mesh horizontally to face direction camera is looking
    this.mesh.rotation.y = this.camera.rotation.y;

    // Tilt head vertically to face direction camera is pointing
    this.head.rotation.x = this.camera.rotation.x;

    // Visibility in First Person mode
    if (this.cameraMode === 0) {
      this.mesh.visible = false;
    } else {
      this.mesh.visible = true;
    }

    // Walking animation swing (only if moving on ground)
    const horizSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    if (this.isGrounded && horizSpeed > 0.1) {
      const time = performance.now() * 0.0095;
      // Oscillate rotation angles
      const swingAngle = Math.sin(time) * 0.55;
      
      this.rightArm.rotation.x = swingAngle;
      this.leftArm.rotation.x = -swingAngle;
      this.rightLeg.rotation.x = -swingAngle;
      this.leftLeg.rotation.x = swingAngle;
    } else {
      // Return smoothly to idle pose
      this.rightArm.rotation.x += (0 - this.rightArm.rotation.x) * 10 * dt;
      this.leftArm.rotation.x += (0 - this.leftArm.rotation.x) * 10 * dt;
      this.rightLeg.rotation.x += (0 - this.rightLeg.rotation.x) * 10 * dt;
      this.leftLeg.rotation.x += (0 - this.leftLeg.rotation.x) * 10 * dt;
    }
  }

  // Position the camera based on cameraMode, with raycasting block proximity detection
  private syncCameraView(): void {
    // Player head position (eye height = 1.5 units above feet)
    const headPos = this.position.clone().add(new THREE.Vector3(0, 1.5, 0));

    // Get camera facing direction vector
    const lookDir = new THREE.Vector3();
    this.camera.getWorldDirection(lookDir);

    if (this.cameraMode === 0) {
      // 1. FIRST PERSON
      this.camera.position.copy(headPos);
    } else if (this.cameraMode === 1) {
      // 2. THIRD PERSON BACK
      const backDir = lookDir.clone().negate().normalize();
      const targetDist = 3.2;

      // Raycast to check if camera is clipping inside a solid block
      const raycastResult = this.world.raycast(headPos, backDir, targetDist);
      let cameraDistance = targetDist;
      
      if (raycastResult && raycastResult.hit) {
        // Position camera 0.25 units away from hit block surface to avoid clipping inside geometries
        cameraDistance = Math.max(0.4, raycastResult.point.distanceTo(headPos) - 0.25);
      }

      const camPos = headPos.clone().addScaledVector(backDir, cameraDistance);
      this.camera.position.copy(camPos);
    } else if (this.cameraMode === 2) {
      // 3. THIRD PERSON FRONT
      const frontDir = lookDir.clone().normalize();
      const targetDist = 3.2;

      // Raycast check in front
      const raycastResult = this.world.raycast(headPos, frontDir, targetDist);
      let cameraDistance = targetDist;

      if (raycastResult && raycastResult.hit) {
        cameraDistance = Math.max(0.4, raycastResult.point.distanceTo(headPos) - 0.25);
      }

      const camPos = headPos.clone().addScaledVector(frontDir, cameraDistance);
      this.camera.position.copy(camPos);
      // Force camera to point back at the character's head
      this.camera.lookAt(headPos);
    }
  }

  private handleStepSounds(dt: number): void {
    if (!this.isGrounded || this.flyMode) return;

    const horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    if (horizontalSpeed > 0.2) {
      this.stepTimer += dt;
      const stepInterval = 0.38;
      if (this.stepTimer >= stepInterval) {
        audio.playStepSound();
        this.stepTimer = 0;
      }
    } else {
      this.stepTimer = 0.3;
    }
  }

  // --- WEAPONS MANAGEMENT & ANIMATIONS ---
  public updateHeldWeapon(dt: number, activeBlock: BlockType): void {
    const expectedWeapon = this.isWeapon(activeBlock) ? activeBlock : null;
    
    if (this.currentWeaponType !== expectedWeapon) {
      this.currentWeaponType = expectedWeapon;
      
      // Clean up previous weapon meshes
      if (this.heldWeaponGroup) {
        if (this.heldWeaponGroup.parent) {
          this.heldWeaponGroup.parent.remove(this.heldWeaponGroup);
        }
        this.heldWeaponGroup = null;
      }
      
      if (expectedWeapon !== null) {
        this.heldWeaponGroup = this.buildWeapon3DModel(expectedWeapon);
        
        // Attach based on camera perspective
        if (this.cameraMode === 0) {
          // First person: attach to camera
          this.camera.add(this.heldWeaponGroup);
          this.heldWeaponGroup.position.set(0.22, -0.25, -0.38);
          this.heldWeaponGroup.rotation.set(0.1, -0.35, 0);
        } else {
          // Third person: attach to right arm
          this.rightArm.add(this.heldWeaponGroup);
          this.heldWeaponGroup.position.set(0, -0.45, 0.05);
          this.heldWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
        }
      }
    }

    // Sync hand attachments when changing F5 perspective modes
    if (this.heldWeaponGroup) {
      const correctParent = (this.cameraMode === 0) ? this.camera : this.rightArm;
      if (this.heldWeaponGroup.parent !== correctParent) {
        if (this.heldWeaponGroup.parent) {
          this.heldWeaponGroup.parent.remove(this.heldWeaponGroup);
        }
        correctParent.add(this.heldWeaponGroup);
        
        if (this.cameraMode === 0) {
          this.heldWeaponGroup.position.set(0.22, -0.25, -0.38);
          this.heldWeaponGroup.rotation.set(0.1, -0.35, 0);
        } else {
          this.heldWeaponGroup.position.set(0, -0.45, 0.05);
          this.heldWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
        }
      }
    }

    // Animate weapon swing or firing recoil
    if (this.isWeaponSwing) {
      this.weaponSwingTimer += dt * 7.5; // swing speed
      if (this.weaponSwingTimer >= 1.0) {
        this.weaponSwingTimer = 0;
        this.isWeaponSwing = false;
      }
    }

    // Apply animation transformations to the held weapon group
    if (this.heldWeaponGroup) {
      if (this.cameraMode === 0) {
        // --- First Person ---
        this.heldWeaponGroup.position.set(0.22, -0.25, -0.38);
        this.heldWeaponGroup.rotation.set(0.1, -0.35, 0);

        if (this.isWeaponSwing) {
          const t = this.weaponSwingTimer;
          if (activeBlock === BlockType.SWORD || activeBlock === BlockType.GDHA) {
            // Melee swing: swing arc
            const swingAngle = Math.sin(t * Math.PI);
            this.heldWeaponGroup.rotation.x += swingAngle * -0.95;
            this.heldWeaponGroup.rotation.y += swingAngle * 0.45;
            this.heldWeaponGroup.position.z += swingAngle * 0.12;
          } else {
            // Gun recoil: kick back
            const recoil = Math.sin(t * Math.PI);
            this.heldWeaponGroup.position.z += recoil * 0.12;
            this.heldWeaponGroup.rotation.x += recoil * -0.22;
          }
        }
      } else {
        // --- Third Person ---
        this.heldWeaponGroup.position.set(0, -0.45, 0.05);
        this.heldWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
        
        if (this.isWeaponSwing) {
          const t = this.weaponSwingTimer;
          if (activeBlock === BlockType.SWORD || activeBlock === BlockType.GDHA) {
            const swingAngle = Math.sin(t * Math.PI);
            this.heldWeaponGroup.rotation.x += swingAngle * -0.8;
          } else {
            const recoil = Math.sin(t * Math.PI);
            this.heldWeaponGroup.position.z += recoil * -0.1;
          }
        }
      }
    }
  }

  public triggerWeaponAttack(): void {
    this.isWeaponSwing = true;
    this.weaponSwingTimer = 0;
  }

  private isWeapon(type: BlockType): boolean {
    return type === BlockType.SWORD ||
           type === BlockType.GDHA ||
           type === BlockType.ARROW ||
           type === BlockType.FIRE_ARROW ||
           type === BlockType.GUN ||
           type === BlockType.RPG ||
           type === BlockType.AK47 ||
           type === BlockType.TORCH;
  }

  private buildWeapon3DModel(type: BlockType): THREE.Group {
    const group = new THREE.Group();

    if (type === BlockType.SWORD) {
      // Handle (gold)
      const hGeo = new THREE.BoxGeometry(0.02, 0.1, 0.02);
      const hMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
      const handle = new THREE.Mesh(hGeo, hMat);
      handle.position.y = -0.12;
      group.add(handle);

      // Guard (red brick guard)
      const gGeo = new THREE.BoxGeometry(0.08, 0.02, 0.02);
      const gMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
      const guard = new THREE.Mesh(gGeo, gMat);
      guard.position.y = -0.07;
      group.add(guard);

      // Blade (iron)
      const bGeo = new THREE.BoxGeometry(0.035, 0.32, 0.015);
      const bMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      const blade = new THREE.Mesh(bGeo, bMat);
      blade.position.y = 0.1;
      group.add(blade);
    } 
    else if (type === BlockType.GDHA) {
      // Wood shaft handle
      const sGeo = new THREE.BoxGeometry(0.02, 0.34, 0.02);
      const sMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const shaft = new THREE.Mesh(sGeo, sMat);
      shaft.position.y = -0.05;
      group.add(shaft);

      // Big gold mace head
      const headGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      const headMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.18;
      group.add(head);

      // Accent spikes/studs
      const s2Geo = new THREE.BoxGeometry(0.14, 0.04, 0.04);
      const s2Mat = new THREE.MeshLambertMaterial({ color: 0xca8a04 });
      const spike1 = new THREE.Mesh(s2Geo, s2Mat);
      spike1.position.y = 0.18;
      group.add(spike1);

      const s3Geo = new THREE.BoxGeometry(0.04, 0.04, 0.14);
      const spike2 = new THREE.Mesh(s3Geo, s2Mat);
      spike2.position.y = 0.18;
      group.add(spike2);
    }
    else if (type === BlockType.ARROW || type === BlockType.FIRE_ARROW) {
      // Bow stave (curved wood)
      const bowMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      
      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.025), bowMat);
      group.add(mid);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.025), bowMat);
      top.position.set(0, 0.15, -0.04);
      top.rotation.x = -0.35;
      group.add(top);

      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.025), bowMat);
      bot.position.set(0, -0.15, -0.04);
      bot.rotation.x = 0.35;
      group.add(bot);

      // Bow string
      const strMat = new THREE.MeshLambertMaterial({ color: 0xf3f4f6 });
      const stringGeo = new THREE.BoxGeometry(0.005, 0.35, 0.005);
      const stringMesh = new THREE.Mesh(stringGeo, strMat);
      stringMesh.position.set(0, 0, -0.08);
      group.add(stringMesh);

      // Loaded Arrow
      const arrowShaftGeo = new THREE.BoxGeometry(0.01, 0.01, 0.28);
      const arrowShaftMat = new THREE.MeshLambertMaterial({ color: 0xd1d5db });
      const arrow = new THREE.Mesh(arrowShaftGeo, arrowShaftMat);
      arrow.position.set(0, 0, 0.04);
      group.add(arrow);

      const tipGeo = new THREE.BoxGeometry(0.02, 0.02, 0.03);
      // Flame arrow tip color vs regular arrow tip
      const tipColor = (type === BlockType.FIRE_ARROW) ? 0xf97316 : 0x4b5563;
      const tipMat = new THREE.MeshLambertMaterial({ color: tipColor });
      const tip = new THREE.Mesh(tipGeo, tipMat);
      tip.position.set(0, 0, 0.19);
      group.add(tip);
    }
    else if (type === BlockType.GUN) {
      const gunMat = new THREE.MeshLambertMaterial({ color: 0x27272a });
      // Slide
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 0.16), gunMat);
      slide.position.set(0, 0.02, 0.04);
      group.add(slide);
      // Grip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.035), gunMat);
      grip.position.set(0, -0.03, -0.02);
      grip.rotation.x = 0.25;
      group.add(grip);
    }
    else if (type === BlockType.RPG) {
      const launcherMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
      // Tube
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.45), launcherMat);
      group.add(tube);
      // Handle/Grip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.025), launcherMat);
      grip.position.set(0, -0.05, 0.05);
      group.add(grip);
      // Rocket nose cone sticking out
      const rMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
      const rocket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.12), rMat);
      rocket.position.set(0, 0, 0.25);
      group.add(rocket);
    }
    else if (type === BlockType.AK47) {
      const metalMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      // Barrel
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.32), metalMat);
      barrel.position.set(0, 0.015, 0.06);
      group.add(barrel);
      // Stock
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.05, 0.12), woodMat);
      stock.position.set(0, -0.02, -0.14);
      group.add(stock);
      // Magazine banana clip
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.1, 0.04), metalMat);
      mag.position.set(0, -0.06, 0.04);
      mag.rotation.x = -0.28;
      group.add(mag);
      // Pistol grip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.02), metalMat);
      grip.position.set(0, -0.04, -0.03);
      grip.rotation.x = 0.22;
      group.add(grip);
    }
    else if (type === BlockType.TORCH) {
      // Wood shaft handle
      const handleMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.02), handleMat);
      group.add(handle);

      // Charcoal ember tip
      const coalMat = new THREE.MeshLambertMaterial({ color: 0x27272a });
      const coal = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.024), coalMat);
      coal.position.y = 0.09;
      group.add(coal);

      // Glowing fire flame (MeshBasicMaterial so it glows in the dark!)
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const flame = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.028), flameMat);
      flame.position.y = 0.12;
      group.add(flame);
    }
    else if (type === BlockType.STICKY_BOMB) {
      const sphere = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0xa855f7 }));
      group.add(sphere);
    }
    else if (type === BlockType.ATOM_BOMB) {
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.11), new THREE.MeshLambertMaterial({ color: 0xeab308 }));
      group.add(barrel);
    }
    else if (type === BlockType.HYDROGEN_BOMB) {
      const canister = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.11), new THREE.MeshLambertMaterial({ color: 0x06b6d4 }));
      group.add(canister);
    }
    else if (type === BlockType.GRENADE) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.06), new THREE.MeshLambertMaterial({ color: 0x166534 }));
      group.add(body);
    }
    else if (type === BlockType.TIME_BOMB) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshLambertMaterial({ color: 0xef4444 }));
      group.add(box);
    }
    else if (type === BlockType.MASTER_WEAPON) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.42, 0.02), new THREE.MeshLambertMaterial({ color: 0x06b6d4 }));
      group.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0xd946ef }));
      head.position.y = 0.22;
      group.add(head);
    }

    return group;
  }
}
