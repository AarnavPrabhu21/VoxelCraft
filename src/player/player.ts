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

  // ── First-person hand viewmodels ──────────────────────────
  // These two groups are added directly to the camera so they
  // always render at the bottom of the screen in first-person.
  private fpRightHand: THREE.Group = new THREE.Group();
  private fpLeftHand:  THREE.Group = new THREE.Group();
  private fpRightSwingTimer = 0;
  private fpLeftSwingTimer  = 0;
  private isFpRightSwing = false;
  private isFpLeftSwing  = false;
  // Secondary (left-hand) block type
  public leftHandBlock: BlockType = BlockType.AIR;

  // Physics properties
  public position = new THREE.Vector3(0, 40, 0);
  public velocity = new THREE.Vector3();
  private isGrounded = false;
  public isUnderwater = false;
  
  // Oxygen & Drowning stats
  public oxygen = 20;
  public maxOxygen = 20;
  private drowningTimer = 0;

  // Player Stats & Death (Killing option)
  public health = 20;
  public maxHealth = 20;
  public hunger = 20;
  public maxHunger = 20;
  public entertainment = 0;
  public maxEntertainment = 100;
  public isDead = false;
  
  // Movement settings
  public flyMode = false;
  private walkSpeed = 5.5;
  private flySpeed = 15.0;
  public jumpForce = 9.5;
  public gravity = 26.0;

  // Collision dimensions
  private width = 0.6; // Player size X/Z
  private height = 1.8; // Player height Y

  // Input states
  public keys: Record<string, boolean> = {};
  private mouseSensitivity = 0.0022;

  // Mouse lock indicator
  public isLocked = false;
  public isDriving = false;
  public activeVehicle: any = null;
  private wasInWater = false;

  // Camera View Mode (0 = First Person, 1 = Third Person Back, 2 = Third Person Front)
  public cameraMode = 0;

  // Player Mesh (for 3rd person rendering)
  public mesh = new THREE.Group();
  public head!: THREE.Mesh;
  public torso!: THREE.Mesh;
  public leftArm!: THREE.Group;
  public rightArm!: THREE.Group;
  public leftLeg!: THREE.Group;
  public rightLeg!: THREE.Group;

  public leftArmMesh!: THREE.Mesh;
  public rightArmMesh!: THREE.Mesh;
  public leftLegMesh!: THREE.Mesh;
  public rightLegMesh!: THREE.Mesh;
  public nameTagMesh: THREE.Mesh | null = null;

  public customization = {
    name: "Steve",
    gender: "male" as 'male' | 'female',
    skinColor: 0xffdbac,
    shirtColor: 0x008080,
    pantsColor: 0x3333cc,
    eyeColor: 0x3b82f6,
    mouthType: "happy" as 'happy' | 'sad' | 'neutral',
    hairColor: 0x78350f,
    hasCap: false,
    capType: "baseball" as 'baseball' | 'fedora' | 'crown' | 'wizard',
    capColor: 0xef4444,
    glassesType: "none" as 'none' | 'sunglasses' | 'geek' | 'goggles' | 'cyber',
    backAccessory: "none" as 'none' | 'backpack' | 'jetpack' | 'wings' | 'cape',
    beardType: "none" as 'none' | 'full' | 'mustache' | 'goatee',
    shoesColor: 0x1e293b,
    auraType: "none" as 'none' | 'fire' | 'gold' | 'neon' | 'shadow'
  };

  // Step sound timer
  private stepTimer = 0;
  private lastSpaceTime = 0;

  constructor(camera: THREE.PerspectiveCamera, world: World) {
    this.camera = camera;
    this.world = world;

    // Set camera rotation order to YXZ for FPS controls (avoids gimbal lock)
    this.camera.rotation.order = 'YXZ';

    this.buildPlayerMesh();
    this.buildFPHands();
    this.setupInputs();

    // Run first customization update to set up default face, hair, and nametag
    this.updateCustomization();
  }

  // Construct a detailed 3D blocky avatar (skin, cyan shirt, dark blue pants)
  private buildPlayerMesh(): void {
    const skinMat = new THREE.MeshLambertMaterial({ color: this.customization.skinColor });
    const shirtMat = new THREE.MeshLambertMaterial({ color: this.customization.shirtColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: this.customization.pantsColor });
    
    // Head: centered at Y=1.5 relative to feet, 0.32 size
    const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    this.head = new THREE.Mesh(headGeo, skinMat);
    this.head.position.y = 1.5;
    this.head.castShadow = true;
    this.head.receiveShadow = true;
    this.mesh.add(this.head);

    // Torso: Y=1.0 relative to feet, 0.6 tall, 0.38 wide
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.6, 0.2);
    this.torso = new THREE.Mesh(torsoGeo, shirtMat);
    this.torso.position.y = 1.0;
    this.torso.castShadow = true;
    this.torso.receiveShadow = true;
    this.mesh.add(this.torso);

    // Left Arm Group (Pivot at Y=1.25)
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.25, 1.25, 0);
    const armGeo = new THREE.BoxGeometry(0.11, 0.5, 0.11);
    this.leftArmMesh = new THREE.Mesh(armGeo, shirtMat);
    this.leftArmMesh.position.y = -0.25; // Center of arm 0.25 units below shoulder pivot
    this.leftArmMesh.castShadow = true;
    this.leftArmMesh.receiveShadow = true;
    this.leftArm.add(this.leftArmMesh);
    this.mesh.add(this.leftArm);

    // Right Arm Group (Pivot at Y=1.25)
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.25, 1.25, 0);
    this.rightArmMesh = new THREE.Mesh(armGeo, shirtMat);
    this.rightArmMesh.position.y = -0.25;
    this.rightArmMesh.castShadow = true;
    this.rightArmMesh.receiveShadow = true;
    this.rightArm.add(this.rightArmMesh);
    this.mesh.add(this.rightArm);

    // Left Leg Group (Pivot at Y=0.7)
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.11, 0.7, 0);
    const legGeo = new THREE.BoxGeometry(0.13, 0.7, 0.13);
    this.leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
    this.leftLegMesh.position.y = -0.35; // Center of leg 0.35 units below hip pivot
    this.leftLegMesh.castShadow = true;
    this.leftLegMesh.receiveShadow = true;
    this.leftLeg.add(this.leftLegMesh);
    this.mesh.add(this.leftLeg);

    // Right Leg Group (Pivot at Y=0.7)
    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.11, 0.7, 0);
    this.rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
    this.rightLegMesh.position.y = -0.35;
    this.rightLegMesh.castShadow = true;
    this.rightLegMesh.receiveShadow = true;
    this.rightLeg.add(this.rightLegMesh);
    this.mesh.add(this.rightLeg);
  }

  public updateNameTag(name: string): void {
    if (this.nameTagMesh) {
      this.mesh.remove(this.nameTagMesh);
      this.nameTagMesh = null;
    }

    if (!name) return;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.roundRect(4, 4, 248, 56, 12);
      ctx.fill();

      // border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, 128, 32);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide
    });
    const geo = new THREE.PlaneGeometry(0.8, 0.2);
    this.nameTagMesh = new THREE.Mesh(geo, mat);
    this.nameTagMesh.position.set(0, 1.85, 0);
    this.mesh.add(this.nameTagMesh);
  }

  public updateCustomization(): void {
    if (this.head && this.head.material) {
      (this.head.material as THREE.MeshLambertMaterial).color.setHex(Number(this.customization.skinColor));
    }
    if (this.torso && this.torso.material) {
      (this.torso.material as THREE.MeshLambertMaterial).color.setHex(Number(this.customization.shirtColor));
    }
    if (this.leftArmMesh && this.leftArmMesh.material) {
      (this.leftArmMesh.material as THREE.MeshLambertMaterial).color.setHex(Number(this.customization.shirtColor));
    }
    if (this.rightArmMesh && this.rightArmMesh.material) {
      (this.rightArmMesh.material as THREE.MeshLambertMaterial).color.setHex(Number(this.customization.shirtColor));
    }
    if (this.leftLegMesh && this.leftLegMesh.material) {
      (this.leftLegMesh.material as THREE.MeshLambertMaterial).color.setHex(Number(this.customization.pantsColor));
    }
    if (this.rightLegMesh && this.rightLegMesh.material) {
      (this.rightLegMesh.material as THREE.MeshLambertMaterial).color.setHex(Number(this.customization.pantsColor));
    }

    const removeCustomChildren = (parent: THREE.Object3D) => {
      if (!parent) return;
      for (let i = parent.children.length - 1; i >= 0; i--) {
        if (parent.children[i].name.startsWith("custom_")) {
          parent.remove(parent.children[i]);
        }
      }
    };
    removeCustomChildren(this.head);
    removeCustomChildren(this.torso);
    removeCustomChildren(this.leftLegMesh);
    removeCustomChildren(this.rightLegMesh);
    removeCustomChildren(this.mesh);

    const noseMat = new THREE.MeshLambertMaterial({ color: Number(this.customization.skinColor) });
    noseMat.color.multiplyScalar(0.9);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), noseMat);
    nose.position.set(0, -0.02, -0.17); // Z-inverted to face front (negative Z)
    nose.name = "custom_nose";
    this.head.add(nose);

    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshLambertMaterial({ color: Number(this.customization.eyeColor) });
    const eyeGeo = new THREE.BoxGeometry(0.06, 0.06, 0.02);
    const pupilGeo = new THREE.BoxGeometry(0.04, 0.06, 0.02);

    const lEyeWhite = new THREE.Mesh(eyeGeo, whiteMat);
    lEyeWhite.position.set(-0.07, 0.04, -0.16);
    lEyeWhite.name = "custom_leye_white";
    this.head.add(lEyeWhite);

    const lEyePupil = new THREE.Mesh(pupilGeo, pupilMat);
    lEyePupil.position.set(-0.08, 0.04, -0.165);
    lEyePupil.name = "custom_leye_pupil";
    this.head.add(lEyePupil);

    const rEyeWhite = new THREE.Mesh(eyeGeo, whiteMat);
    rEyeWhite.position.set(0.07, 0.04, -0.16);
    rEyeWhite.name = "custom_reye_white";
    this.head.add(rEyeWhite);

    const rEyePupil = new THREE.Mesh(pupilGeo, pupilMat);
    rEyePupil.position.set(0.08, 0.04, -0.165);
    rEyePupil.name = "custom_reye_pupil";
    this.head.add(rEyePupil);

    const mouthColor = 0xb91c1c;
    const mouthMat = new THREE.MeshLambertMaterial({ color: mouthColor });
    if (this.customization.mouthType === 'happy') {
      const center = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.02), mouthMat);
      center.position.set(0, -0.08, -0.16);
      center.name = "custom_mouth_c";
      this.head.add(center);

      const left = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), mouthMat);
      left.position.set(-0.055, -0.065, -0.16);
      left.name = "custom_mouth_l";
      this.head.add(left);

      const right = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), mouthMat);
      right.position.set(0.055, -0.065, -0.16);
      right.name = "custom_mouth_r";
      this.head.add(right);
    } else if (this.customization.mouthType === 'sad') {
      const center = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.02), mouthMat);
      center.position.set(0, -0.06, -0.16);
      center.name = "custom_mouth_c";
      this.head.add(center);

      const left = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), mouthMat);
      left.position.set(-0.055, -0.075, -0.16);
      left.name = "custom_mouth_l";
      this.head.add(left);

      const right = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), mouthMat);
      right.position.set(0.055, -0.075, -0.16);
      right.name = "custom_mouth_r";
      this.head.add(right);
    } else {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), mouthMat);
      line.position.set(0, -0.07, -0.16);
      line.name = "custom_mouth_line";
      this.head.add(line);
    }

    const hairMat = new THREE.MeshLambertMaterial({ color: Number(this.customization.hairColor) });
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.06), hairMat);
    backHair.position.set(0, 0.06, 0.14); // Hair at the back (positive Z)
    backHair.name = "custom_hair_back";
    this.head.add(backHair);

    const topHair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.34), hairMat);
    topHair.position.set(0, 0.17, 0);
    topHair.name = "custom_hair_top";
    this.head.add(topHair);

    if (this.customization.gender === 'female') {
      const leftLock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.05), hairMat);
      leftLock.position.set(-0.155, -0.08, -0.05); // locks towards front
      leftLock.name = "custom_hair_llock";
      this.head.add(leftLock);

      const rightLock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.05), hairMat);
      rightLock.position.set(0.155, -0.08, -0.05);
      rightLock.name = "custom_hair_rlock";
      this.head.add(rightLock);
    } else {
      const leftLock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), hairMat);
      leftLock.position.set(-0.155, 0.08, -0.05);
      leftLock.name = "custom_hair_llock";
      this.head.add(leftLock);

      const rightLock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), hairMat);
      rightLock.position.set(0.155, 0.08, -0.05);
      rightLock.name = "custom_hair_rlock";
      this.head.add(rightLock);
    }

    if (this.customization.hasCap) {
      const hatMat = new THREE.MeshLambertMaterial({ color: Number(this.customization.capColor) });
      if (this.customization.capType === 'baseball') {
        const dome = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), hatMat);
        dome.position.set(0, 0.19, 0);
        dome.name = "custom_hat_dome";
        this.head.add(dome);

        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.12), hatMat);
        brim.position.set(0, 0.16, -0.21); // Visor pointing forward
        brim.name = "custom_hat_brim";
        this.head.add(brim);
      } else if (this.customization.capType === 'fedora') {
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.44), hatMat);
        brim.position.set(0, 0.16, 0);
        brim.name = "custom_hat_brim";
        this.head.add(brim);

        const dome = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.10, 0.30), hatMat);
        dome.position.set(0, 0.22, 0);
        dome.name = "custom_hat_dome";
        this.head.add(dome);

        const ribbonMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.02, 0.31), ribbonMat);
        ribbon.position.set(0, 0.18, 0);
        ribbon.name = "custom_hat_ribbon";
        this.head.add(ribbon);
      } else if (this.customization.capType === 'crown') {
        const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
        const gemMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });

        const band = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.34), goldMat);
        band.position.set(0, 0.18, 0);
        band.name = "custom_hat_band";
        this.head.add(band);

        const positions = [
          [-0.14, 0.21, -0.14],
          [0.14, 0.21, -0.14],
          [-0.14, 0.21, 0.14],
          [0.14, 0.21, 0.14]
        ];
        positions.forEach((pos, idx) => {
          const spike = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.04), goldMat);
          spike.position.set(pos[0], pos[1], pos[2]);
          spike.name = `custom_hat_spike_${idx}`;
          this.head.add(spike);

          const gem = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.025), gemMat);
          gem.position.set(pos[0], pos[1] + 0.04, pos[2]);
          gem.name = `custom_hat_gem_${idx}`;
          this.head.add(gem);
        });
      } else if (this.customization.capType === 'wizard') {
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.44), hatMat);
        brim.position.set(0, 0.16, 0);
        brim.name = "custom_hat_brim";
        this.head.add(brim);

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), hatMat);
        base.position.set(0, 0.22, 0);
        base.name = "custom_hat_base";
        this.head.add(base);

        const mid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), hatMat);
        mid.position.set(0, 0.32, 0.02); // tip pointing slightly backwards
        mid.name = "custom_hat_mid";
        this.head.add(mid);

        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), hatMat);
        tip.position.set(0, 0.42, 0.05);
        tip.name = "custom_hat_tip";
        this.head.add(tip);
      }
    }

    // ── Glasses / Eyewear ──
    const glassesType = this.customization.glassesType || 'none';
    if (glassesType !== 'none') {
      const glassMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
      if (glassesType === 'sunglasses') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.03), glassMat);
        frame.position.set(0, 0.04, -0.17);
        frame.name = "custom_glasses_frame";
        this.head.add(frame);
      } else if (glassesType === 'geek') {
        const geekMat = new THREE.MeshLambertMaterial({ color: 0x000000 });
        const lFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), geekMat);
        lFrame.position.set(-0.07, 0.04, -0.17);
        lFrame.name = "custom_glasses_l";
        this.head.add(lFrame);

        const rFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), geekMat);
        rFrame.position.set(0.07, 0.04, -0.17);
        rFrame.name = "custom_glasses_r";
        this.head.add(rFrame);

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.02), geekMat);
        bridge.position.set(0, 0.05, -0.17);
        bridge.name = "custom_glasses_bridge";
        this.head.add(bridge);
      } else if (glassesType === 'goggles') {
        const goggMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
        const strapMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
        const gogg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.04), goggMat);
        gogg.position.set(0, 0.04, -0.17);
        gogg.name = "custom_glasses_gogg";
        this.head.add(gogg);

        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.34), strapMat);
        strap.position.set(0, 0.04, 0);
        strap.name = "custom_glasses_strap";
        this.head.add(strap);
      } else if (glassesType === 'cyber') {
        const neonMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), neonMat);
        visor.position.set(0, 0.04, -0.175);
        visor.name = "custom_glasses_visor";
        this.head.add(visor);
      }
    }

    // ── Back Accessory ──
    const backAcc = this.customization.backAccessory || 'none';
    if (backAcc !== 'none') {
      if (backAcc === 'backpack') {
        const packMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.40, 0.12), packMat);
        bag.position.set(0, 0.02, 0.16);
        bag.name = "custom_back_bag";
        this.torso.add(bag);

        const pocketMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.06), pocketMat);
        pocket.position.set(0, -0.06, 0.23);
        pocket.name = "custom_back_pocket";
        this.torso.add(pocket);
      } else if (backAcc === 'jetpack') {
        const metalMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

        const tankL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.45, 0.10), metalMat);
        tankL.position.set(-0.11, 0.02, 0.16);
        tankL.name = "custom_back_tankL";
        this.torso.add(tankL);

        const tankR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.45, 0.10), metalMat);
        tankR.position.set(0.11, 0.02, 0.16);
        tankR.name = "custom_back_tankR";
        this.torso.add(tankR);

        const flameL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.06), flameMat);
        flameL.position.set(-0.11, -0.26, 0.16);
        flameL.name = "custom_back_flameL";
        this.torso.add(flameL);

        const flameR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.06), flameMat);
        flameR.position.set(0.11, -0.26, 0.16);
        flameR.name = "custom_back_flameR";
        this.torso.add(flameR);
      } else if (backAcc === 'wings') {
        const wingMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.35, 0.02), wingMat);
        wingL.position.set(-0.28, 0.10, 0.14);
        wingL.rotation.y = 0.3;
        wingL.name = "custom_back_wingL";
        this.torso.add(wingL);

        const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.35, 0.02), wingMat);
        wingR.position.set(0.28, 0.10, 0.14);
        wingR.rotation.y = -0.3;
        wingR.name = "custom_back_wingR";
        this.torso.add(wingR);
      } else if (backAcc === 'cape') {
        const capeMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
        const cape = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.65, 0.02), capeMat);
        cape.position.set(0, -0.05, 0.12);
        cape.rotation.x = 0.08;
        cape.name = "custom_back_cape";
        this.torso.add(cape);
      }
    }

    // ── Facial Hair / Beard ──
    const beardType = this.customization.beardType || 'none';
    if (beardType !== 'none') {
      const beardMat = new THREE.MeshLambertMaterial({ color: Number(this.customization.hairColor) });
      if (beardType === 'full') {
        const beard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.04), beardMat);
        beard.position.set(0, -0.11, -0.15);
        beard.name = "custom_beard_full";
        this.head.add(beard);
      } else if (beardType === 'mustache') {
        const stache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), beardMat);
        stache.position.set(0, -0.045, -0.165);
        stache.name = "custom_beard_stache";
        this.head.add(stache);
      } else if (beardType === 'goatee') {
        const goatee = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.04), beardMat);
        goatee.position.set(0, -0.12, -0.155);
        goatee.name = "custom_beard_goatee";
        this.head.add(goatee);
      }
    }

    // ── Shoes / Footwear Color ──
    const shoeColor = this.customization.shoesColor || 0x1e293b;
    const shoeMat = new THREE.MeshLambertMaterial({ color: Number(shoeColor) });
    if (this.leftLegMesh) {
      const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.22), shoeMat);
      shoeL.position.set(0, -0.25, -0.01);
      shoeL.name = "custom_shoe_l";
      this.leftLegMesh.add(shoeL);
    }
    if (this.rightLegMesh) {
      const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.22), shoeMat);
      shoeR.position.set(0, -0.25, -0.01);
      shoeR.name = "custom_shoe_r";
      this.rightLegMesh.add(shoeR);
    }

    // ── Aura Glow ──
    const auraType = this.customization.auraType || 'none';
    if (auraType !== 'none') {
      let hexColor = 0xff4500;
      if (auraType === 'gold') hexColor = 0xfacc15;
      else if (auraType === 'neon') hexColor = 0x06b6d4;
      else if (auraType === 'shadow') hexColor = 0x7e22ce;

      const auraMat = new THREE.MeshBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide
      });
      const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.55, 16), auraMat);
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.set(0, 0.02, 0);
      auraRing.name = "custom_aura_box";
      this.mesh.add(auraRing);
    }

    this.updateNameTag(this.customization.name);
  }

  // ── Build the two always-visible first-person hand meshes ──
  private buildFPHands(): void {
    const skinMat  = new THREE.MeshLambertMaterial({ color: 0xffdbac, depthTest: false });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x008080, depthTest: false });

    // Right hand (PRIMARY — lower-right of screen)
    const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.38, 0.10), shirtMat);
    const rHandMesh = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.10), skinMat);
    rHandMesh.position.y = -0.25;
    this.fpRightHand.add(rArmMesh);
    this.fpRightHand.add(rHandMesh);
    // Position: right side, lower screen edge (Minecraft forward-tilted style)
    this.fpRightHand.position.set(0.32, -0.28, -0.42);
    this.fpRightHand.rotation.set(-Math.PI / 4, -Math.PI / 8, Math.PI / 12);
    this.fpRightHand.renderOrder = 999;
    this.camera.add(this.fpRightHand);

    // Left hand (SECONDARY — lower-left of screen)
    const lArmMesh  = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.38, 0.10), shirtMat);
    const lHandMesh = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.10), skinMat);
    lHandMesh.position.y = -0.25;
    this.fpLeftHand.add(lArmMesh);
    this.fpLeftHand.add(lHandMesh);
    // Position: left side, lower screen edge (Minecraft forward-tilted style)
    this.fpLeftHand.position.set(-0.32, -0.28, -0.42);
    this.fpLeftHand.rotation.set(-Math.PI / 4, Math.PI / 8, -Math.PI / 12);
    this.fpLeftHand.renderOrder = 999;
    this.camera.add(this.fpLeftHand);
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

    // Dynamically update first-person hand mesh colors (Steve, Molten Titan, Royal, Stealth, Crimson Warrior)
    this.fpRightHand.traverse(c => {
      if (c instanceof THREE.Mesh) {
        const mat = c.material as THREE.MeshLambertMaterial;
        if (c.geometry instanceof THREE.BoxGeometry) {
          const params = (c.geometry as THREE.BoxGeometry).parameters;
          if (params.height > 0.2) {
            mat.color.setHex(shirtColor);
          } else {
            mat.color.setHex(headColor);
          }
        }
      }
    });

    this.fpLeftHand.traverse(c => {
      if (c instanceof THREE.Mesh) {
        const mat = c.material as THREE.MeshLambertMaterial;
        if (c.geometry instanceof THREE.BoxGeometry) {
          const params = (c.geometry as THREE.BoxGeometry).parameters;
          if (params.height > 0.2) {
            mat.color.setHex(shirtColor);
          } else {
            mat.color.setHex(headColor);
          }
        }
      }
    });
  }

  private setupInputs(): void {
    // Keyboard inputs
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;



      // Cycle camera modes with 'V' key (First -> 3rd Back -> 3rd Front -> 4th Person)
      if (e.code === 'KeyV') {
        e.preventDefault();
        this.cameraMode = (this.cameraMode + 1) % 4;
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
      if (!this.isLocked || (window as any).isJetPilotMode) return;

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

    // Hard Hat damage reduction (40% reduction)
    const hasHardHat = (this.currentWeaponType === BlockType.HARD_HAT) || (this.leftHandBlock === BlockType.HARD_HAT);
    if (hasHardHat) {
      amount = Math.max(1, Math.round(amount * 0.6));
    }

    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.isDead = true;
      document.exitPointerLock(); // Release lock so they can click Respawn
    }
  }

  public update(dt: number, activeBlock: BlockType, leftBlock: BlockType): void {
    if (this.isDead || (window as any).isJetPilotMode) return;
    this.leftHandBlock = leftBlock;
    dt = Math.min(dt, 0.1);

    const px = Math.round(this.position.x);
    const pz = Math.round(this.position.z);
    const blockAtEyes = this.world.getBlock(px, Math.floor(this.position.y + 1.62), pz);
    this.isUnderwater = (blockAtEyes === BlockType.WATER);

    if (this.isDriving) {
      this.updateAvatarMesh(dt);
      this.syncCameraView();
      this.updateHeldWeapon(dt, activeBlock);
      this.updateFPHands(dt);
      return;
    }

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

    // Update first-person hand viewmodels
    this.updateFPHands(dt);

    // Play footstep sounds
    this.handleStepSounds(dt);

    // Out-of-bounds safety check
    if (this.position.y < -15) {
      this.spawnAtSurface(0, 0);
    }

    // Oxygen depletion / regeneration & Drowning logic
    const hasOxygenMask = (activeBlock === BlockType.OXYGEN_MASK) || (leftBlock === BlockType.OXYGEN_MASK);
    const isDrivingSub = this.isDriving && this.activeVehicle && (this.activeVehicle.type === 'submarine');
    if (hasOxygenMask || isDrivingSub) {
      this.oxygen = this.maxOxygen;
      this.drowningTimer = 0;
    } else if (this.isUnderwater) {
      this.oxygen = Math.max(0, this.oxygen - 1.33 * dt); // ~15 seconds of breath
      if (this.oxygen <= 0) {
        this.drowningTimer += dt;
        if (this.drowningTimer >= 1.5) {
          this.drowningTimer = 0;
          this.takeDamage(2);
          audio.playHurtSound();
          (window as any).loginUI?.showToast("💧 Drowning! -2 Health (Equip Oxygen Mask 🤿!)", "error", 1000);
          const flash = document.getElementById('damage-flash');
          if (flash) {
            flash.style.opacity = '0.35';
            setTimeout(() => { flash.style.opacity = '0'; }, 200);
          }
        }
      }
    } else {
      this.oxygen = Math.min(this.maxOxygen, this.oxygen + 5.0 * dt); // quick recovery on land
      this.drowningTimer = 0;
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

    // Check if player is in water column
    const px = Math.round(this.position.x);
    const py = Math.floor(this.position.y);
    const pz = Math.round(this.position.z);
    const blockAtFeet = this.world.getBlock(px, py, pz);
    const blockAtWaist = this.world.getBlock(px, Math.floor(this.position.y + 0.9), pz);
    const blockAtEyes = this.world.getBlock(px, Math.floor(this.position.y + 1.62), pz);
    const inWater = (blockAtFeet === BlockType.WATER || blockAtWaist === BlockType.WATER || blockAtEyes === BlockType.WATER);

    if (inWater && !this.wasInWater) {
      audio.playWaterSplashSound();
    }
    this.wasInWater = inWater;

    if (inWater && !this.flyMode) {
      // Viscosity / fluid drag (x/z slows down, y is damped)
      this.velocity.x += (moveDir.x * this.walkSpeed * 0.55 - this.velocity.x) * 6 * dt;
      this.velocity.z += (moveDir.z * this.walkSpeed * 0.55 - this.velocity.z) * 6 * dt;

      // Buoyancy force (fluid mechanics float)
      // Water level is WATER_LEVEL (15)
      const waterSurfaceY = 15.6;
      const submersion = waterSurfaceY - this.position.y;
      
      const isSwimmingDown = (this.keys['ShiftLeft'] || this.keys['KeyC']);
      
      if (submersion > 0 && !isSwimmingDown) {
        // Upward buoyancy push
        const buoyancyForce = 18.0 * Math.min(submersion, 1.2);
        this.velocity.y += buoyancyForce * dt;
      }
      
      // Gravity pulls down (significantly reduced in fluid)
      if (!isSwimmingDown) {
        this.velocity.y -= this.gravity * 0.35 * dt;
      }

      // Swim controls (Space to swim up, ShiftLeft or KeyC to swim down)
      if (this.keys['Space']) {
        this.velocity.y = 3.2; // instant responsive swim up
        this.isGrounded = false;
      } else if (isSwimmingDown) {
        this.velocity.y = -3.2; // instant responsive swim down (bypasses floatation)
        this.isGrounded = false;
      } else {
        // Fluid drag on vertical velocity (slow hover)
        this.velocity.y *= Math.max(0, 1 - 3.5 * dt);
      }
      return;
    }

    // Scaffolding climbing check
    const bx = Math.round(this.position.x);
    const by = Math.round(this.position.y + 0.1);
    const bz = Math.round(this.position.z);
    const currentBlock = this.world.getBlock(bx, by, bz);
    const insideScaffold = (currentBlock === BlockType.SCAFFOLDING);

    if (insideScaffold) {
      this.velocity.x = moveDir.x * this.walkSpeed * 0.7;
      this.velocity.z = moveDir.z * this.walkSpeed * 0.7;
      if (this.keys['Space']) {
        this.velocity.y = 4.0;
        this.isGrounded = false;
      } else if (this.keys['ShiftLeft'] || this.keys['KeyC']) {
        this.velocity.y = -4.0;
        this.isGrounded = false;
      } else {
        // Slow float hover
        this.velocity.y *= 0.6;
        if (Math.abs(this.velocity.y) < 0.05) this.velocity.y = 0;
      }
      return;
    }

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

    if (this.cameraMode === 3) {
      const horizSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
      if (horizSpeed > 0.05) {
        // Face the direction of horizontal movement
        const targetAngle = Math.atan2(-this.velocity.x, -this.velocity.z);
        let diff = targetAngle - this.mesh.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.mesh.rotation.y += diff * 10 * dt;
      }
      this.head.rotation.x = 0; // head faces straight in 4th person mode
    } else {
      // Rotate player mesh horizontally to face direction camera is looking
      this.mesh.rotation.y = this.camera.rotation.y;
      // Tilt head vertically to face direction camera is pointing
      this.head.rotation.x = this.camera.rotation.x;
    }

    // Visibility in First Person mode
    if (this.cameraMode === 0) {
      this.mesh.visible = false;
    } else {
      this.mesh.visible = true;
    }

    // Walking animation swing (only if moving on ground)
    const horizSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    
    // Check swing states to override arm rotation
    if (this.isFpRightSwing) {
      const sw = Math.sin(this.fpRightSwingTimer * Math.PI);
      this.rightArm.rotation.x = -sw * 1.5;
    } else if (this.isGrounded && horizSpeed > 0.1) {
      const time = performance.now() * 0.0095;
      const swingAngle = Math.sin(time) * 0.55;
      this.rightArm.rotation.x = swingAngle;
    } else {
      this.rightArm.rotation.x += (0 - this.rightArm.rotation.x) * 10 * dt;
    }

    if (this.isFpLeftSwing) {
      const sw = Math.sin(this.fpLeftSwingTimer * Math.PI);
      this.leftArm.rotation.x = -sw * 1.5;
    } else if (this.isGrounded && horizSpeed > 0.1) {
      const time = performance.now() * 0.0095;
      const swingAngle = Math.sin(time) * 0.55;
      this.leftArm.rotation.x = -swingAngle;
    } else {
      this.leftArm.rotation.x += (0 - this.leftArm.rotation.x) * 10 * dt;
    }

    if (this.isGrounded && horizSpeed > 0.1) {
      const time = performance.now() * 0.0095;
      const swingAngle = Math.sin(time) * 0.55;
      this.rightLeg.rotation.x = -swingAngle;
      this.leftLeg.rotation.x = swingAngle;
    } else {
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
    } else if (this.cameraMode === 3) {
      // 4. 4TH PERSON VIEW (High-Angle Orbiting Cinematic Camera)
      const yaw = this.camera.rotation.y;
      // Force a looking-down pitch angle so it always looks at player overhead
      const pitch = Math.min(-0.35, this.camera.rotation.x);
      
      const dir = new THREE.Vector3(
        -Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        -Math.cos(yaw) * Math.cos(pitch)
      ).normalize();
      
      const targetDist = 5.5; // Orbit distance for high-angle follow camera
      const backDir = dir.clone().negate().normalize();
      
      const raycastResult = this.world.raycast(headPos, backDir, targetDist);
      let cameraDistance = targetDist;
      if (raycastResult && raycastResult.hit) {
        cameraDistance = Math.max(0.4, raycastResult.point.distanceTo(headPos) - 0.25);
      }
      
      const camPos = headPos.clone().addScaledVector(backDir, cameraDistance);
      this.camera.position.copy(camPos);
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
  private updateGroupDepthAndRenderOrder(group: THREE.Group, isFirstPerson: boolean): void {
    const depthTestVal = !isFirstPerson;
    const renderOrderVal = isFirstPerson ? 1000 : 0;
    
    group.traverse(c => {
      if (c instanceof THREE.Mesh) {
        c.renderOrder = renderOrderVal;
        if (Array.isArray(c.material)) {
          c.material.forEach(m => {
            m.depthTest = depthTestVal;
            m.depthWrite = depthTestVal;
          });
        } else if (c.material) {
          c.material.depthTest = depthTestVal;
          c.material.depthWrite = depthTestVal;
        }
      }
    });
  }

  public updateHeldWeapon(_dt: number, activeBlock: BlockType): void {
    // 1. Right Hand (Primary) Block/Weapon Mesh Management
    const expectedRight = (activeBlock !== BlockType.AIR) ? activeBlock : null;
    if (this.currentWeaponType !== expectedRight) {
      this.currentWeaponType = expectedRight;
      
      // Clean up previous right held mesh
      if (this.heldWeaponGroup) {
        if (this.heldWeaponGroup.parent) {
          this.heldWeaponGroup.parent.remove(this.heldWeaponGroup);
        }
        this.heldWeaponGroup = null;
      }
      
      if (expectedRight !== null) {
        this.heldWeaponGroup = this.buildItem3DModel(expectedRight);
        const correctParent = (this.cameraMode === 0) ? this.fpRightHand : this.rightArm;
        correctParent.add(this.heldWeaponGroup);
        this.heldWeaponGroup.position.set(0, -0.31, 0.05);
        this.heldWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
        this.updateGroupDepthAndRenderOrder(this.heldWeaponGroup, this.cameraMode === 0);
      }
    }

    // 2. Left Hand (Secondary) Block/Weapon Mesh Management
    const expectedLeft = (this.leftHandBlock !== BlockType.AIR) ? this.leftHandBlock : null;
    if (this.currentLeftWeaponType !== expectedLeft) {
      this.currentLeftWeaponType = expectedLeft;
      
      // Clean up previous left held mesh
      if (this.heldLeftWeaponGroup) {
        if (this.heldLeftWeaponGroup.parent) {
          this.heldLeftWeaponGroup.parent.remove(this.heldLeftWeaponGroup);
        }
        this.heldLeftWeaponGroup = null;
      }
      
      if (expectedLeft !== null) {
        this.heldLeftWeaponGroup = this.buildItem3DModel(expectedLeft);
        const correctParent = (this.cameraMode === 0) ? this.fpLeftHand : this.leftArm;
        correctParent.add(this.heldLeftWeaponGroup);
        this.heldLeftWeaponGroup.position.set(0, -0.31, 0.05);
        this.heldLeftWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
        this.updateGroupDepthAndRenderOrder(this.heldLeftWeaponGroup, this.cameraMode === 0);
      }
    }

    // Sync hand attachments when changing perspective modes
    if (this.heldWeaponGroup) {
      const correctParent = (this.cameraMode === 0) ? this.fpRightHand : this.rightArm;
      if (this.heldWeaponGroup.parent !== correctParent) {
        if (this.heldWeaponGroup.parent) {
          this.heldWeaponGroup.parent.remove(this.heldWeaponGroup);
        }
        correctParent.add(this.heldWeaponGroup);
        this.heldWeaponGroup.position.set(0, -0.31, 0.05);
        this.heldWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
      }
      this.updateGroupDepthAndRenderOrder(this.heldWeaponGroup, this.cameraMode === 0);
    }

    if (this.heldLeftWeaponGroup) {
      const correctParent = (this.cameraMode === 0) ? this.fpLeftHand : this.leftArm;
      if (this.heldLeftWeaponGroup.parent !== correctParent) {
        if (this.heldLeftWeaponGroup.parent) {
          this.heldLeftWeaponGroup.parent.remove(this.heldLeftWeaponGroup);
        }
        correctParent.add(this.heldLeftWeaponGroup);
        this.heldLeftWeaponGroup.position.set(0, -0.31, 0.05);
        this.heldLeftWeaponGroup.rotation.set(-Math.PI / 2, 0, 0);
      }
      this.updateGroupDepthAndRenderOrder(this.heldLeftWeaponGroup, this.cameraMode === 0);
    }
  }

  public triggerWeaponAttack(): void {
    // Trigger right FP hand swing
    this.triggerFpRightSwing();
  }

  /** Trigger right-hand (primary / left-click) swing animation */
  public triggerFpRightSwing(): void {
    this.isFpRightSwing = true;
    this.fpRightSwingTimer = 0;
  }

  /** Trigger left-hand (secondary / right-click) swing animation */
  public triggerFpLeftSwing(): void {
    this.isFpLeftSwing = true;
    this.fpLeftSwingTimer = 0;
  }

  /** Update first-person hand idle bob + swing animation */
  /** Update first-person hand idle bob + swing animation */
  private updateFPHands(dt: number): void {
    const inFirstPerson = this.cameraMode === 0;
    this.fpRightHand.visible = inFirstPerson;
    this.fpLeftHand.visible  = inFirstPerson;
    if (!inFirstPerson) return;

    // Idle gentle bob
    const t = performance.now() * 0.002;
    const bob = Math.sin(t) * 0.004;

    // Walking sway/bob
    const horizSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    let walkBobX = 0;
    let walkBobY = 0;
    let walkBobZ = 0;
    
    if (this.isGrounded && horizSpeed > 0.1) {
      const bobTime = performance.now() * 0.012;
      walkBobX = Math.sin(bobTime) * 0.022; // sway side to side
      walkBobY = Math.abs(Math.sin(bobTime * 2)) * 0.014; // bounce up and down
      walkBobZ = Math.cos(bobTime) * 0.018; // forward-backward shift
    }

    // --- Right hand --- (Minecraft forward-tilted base)
    const baseRX = 0.32;
    const baseRY = -0.28;
    const baseRZ = -0.42;

    if (this.isFpRightSwing) {
      this.fpRightSwingTimer += dt * 8;
      if (this.fpRightSwingTimer >= 1.0) {
        this.isFpRightSwing = false;
        this.fpRightSwingTimer = 0;
      }
      const sw = Math.sin(this.fpRightSwingTimer * Math.PI); // swing curve
      
      // Arc swing position + rotation
      this.fpRightHand.position.set(
        baseRX - sw * 0.08 + walkBobX,
        baseRY - sw * 0.12 + bob + walkBobY,
        baseRZ - sw * 0.18 + walkBobZ
      );
      this.fpRightHand.rotation.set(
        -Math.PI / 4 - sw * 0.9,
        -Math.PI / 8 - sw * 0.5,
        Math.PI / 12 + sw * 0.3
      );
    } else {
      this.fpRightHand.position.set(baseRX + walkBobX, baseRY + bob + walkBobY, baseRZ + walkBobZ);
      this.fpRightHand.rotation.set(-Math.PI / 4, -Math.PI / 8, Math.PI / 12);
    }

    // --- Left hand --- (Minecraft forward-tilted base)
    const baseLX = -0.32;
    const baseLY = -0.28;
    const baseLZ = -0.42;

    if (this.isFpLeftSwing) {
      this.fpLeftSwingTimer += dt * 8;
      if (this.fpLeftSwingTimer >= 1.0) {
        this.isFpLeftSwing = false;
        this.fpLeftSwingTimer = 0;
      }
      const sw = Math.sin(this.fpLeftSwingTimer * Math.PI);
      
      // Arc swing position + rotation
      this.fpLeftHand.position.set(
        baseLX + sw * 0.08 + walkBobX,
        baseLY - sw * 0.12 + bob + walkBobY,
        baseLZ - sw * 0.18 + walkBobZ
      );
      this.fpLeftHand.rotation.set(
        -Math.PI / 4 - sw * 0.9,
        Math.PI / 8 + sw * 0.5,
        -Math.PI / 12 - sw * 0.3
      );
    } else {
      this.fpLeftHand.position.set(baseLX + walkBobX, baseLY + bob + walkBobY, baseLZ + walkBobZ);
      this.fpLeftHand.rotation.set(-Math.PI / 4, Math.PI / 8, -Math.PI / 12);
    }
  }

  private heldLeftWeaponGroup: THREE.Group | null = null;
  private currentLeftWeaponType: BlockType | null = null;

  public buildItem3DModel(type: BlockType): THREE.Group {
    if (this.isWeapon(type)) {
      return this.buildWeapon3DModel(type);
    }

    const group = new THREE.Group();
    let color = 0x888888;
    let transparent = false;
    let opacity = 1.0;

    switch (type) {
      case BlockType.GRASS: color = 0x5c8e32; break;
      case BlockType.DIRT: color = 0x865d36; break;
      case BlockType.STONE: color = 0x808080; break;
      case BlockType.SAND: color = 0xe3c598; break;
      case BlockType.WOOD: color = 0x9c7a59; break;
      case BlockType.LEAVES: color = 0x2e5a1c; break;
      case BlockType.GLASS: 
        color = 0xe0f2fe; 
        transparent = true; 
        opacity = 0.5; 
        break;
      case BlockType.DIAMOND: color = 0x38bdf8; break;
      case BlockType.BRICK: color = 0xb91c1c; break;
      case BlockType.WATER: 
        color = 0x38bdf8; 
        transparent = true; 
        opacity = 99; 
        break;
      case BlockType.CANDLE: color = 0xfef08a; break;
      case BlockType.STICKY_BOMB: color = 0xa855f7; break;
      case BlockType.ATOM_BOMB: color = 0xeab308; break;
      case BlockType.HYDROGEN_BOMB: color = 0x06b6d4; break;
      case BlockType.GRENADE: color = 0x166534; break;
      case BlockType.TIME_BOMB: color = 0xef4444; break;
      case BlockType.MASTER_WEAPON: color = 0xd946ef; break;
      case BlockType.CACTUS: color = 0x2e7d32; break;
      case BlockType.SNOW: color = 0xffffff; break;
      case BlockType.ICE: 
        color = 0x93c5fd; 
        transparent = true; 
        opacity = 0.6; 
        break;
      case BlockType.SNOWY_GRASS: color = 0xfafafa; break;
      case BlockType.SPRUCE_WOOD: color = 0x3e2723; break;
      case BlockType.SPRUCE_LEAVES: color = 0x1b5e20; break;
      case BlockType.RED_FLOWER: color = 0xef4444; break;
      case BlockType.YELLOW_FLOWER: color = 0xfacc15; break;
      case BlockType.DEAD_BUSH: color = 0xa16207; break;
      case BlockType.BIRCH_WOOD: color = 0xf5f5f5; break;
      case BlockType.BIRCH_LEAVES: color = 0xa5d6a7; break;
      case BlockType.OXYGEN_MASK: color = 0x06b6d4; break;
    }

    const geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const mat = new THREE.MeshLambertMaterial({ color, transparent, opacity });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    return group;
  }

  private isWeapon(type: BlockType): boolean {
    return type === BlockType.SWORD ||
           type === BlockType.GDHA ||
           type === BlockType.ARROW ||
           type === BlockType.FIRE_ARROW ||
           type === BlockType.GUN ||
           type === BlockType.RPG ||
           type === BlockType.AK47 ||
           type === BlockType.TORCH ||
           type === BlockType.AXE ||
           type === BlockType.SLEDGEHAMMER ||
           type === BlockType.HARD_HAT;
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
    else if (type === BlockType.AXE) {
      // Wooden shaft
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const metalMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.30, 0.02), woodMat);
      shaft.position.y = -0.05;
      group.add(shaft);
      // Axe head (wide blade)
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.015), metalMat);
      blade.position.set(0.04, 0.14, 0);
      group.add(blade);
      // Blade edge bevel
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.025), metalMat);
      edge.position.set(0.10, 0.14, 0);
      group.add(edge);
    }
    else if (type === BlockType.SLEDGEHAMMER) {
      // Wood shaft
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.38, 0.02), woodMat);
      shaft.position.y = -0.05;
      group.add(shaft);

      // Heavy metal sledgehammer head
      const headMat = new THREE.MeshLambertMaterial({ color: 0x3f3f46 });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.09), headMat);
      head.position.y = 0.16;
      group.add(head);
    }
    else if (type === BlockType.HARD_HAT) {
      // Yellow plastic hard hat dome
      const hatMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.16), hatMat);
      group.add(dome);

      // Brim
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.18), hatMat);
      brim.position.y = -0.04;
      group.add(brim);
    }

    return group;
  }
}
