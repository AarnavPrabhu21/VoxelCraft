import * as THREE from 'three';
import { World } from './world';
import { Player } from '../player/player';
import { BlockType } from './block';
import { audio } from '../audio/audio';

export type MobWeaponType = 'katana' | 'rpg' | 'ak47' | 'dual_uzi' | 'axe' | 'sniper' | 'gold_rifle';

export class GangsterMob {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  public health: number;
  public maxHealth: number;
  public isDead = false;
  public isBodyguard = false;
  public type: 'boss' | 'brawler' | 'gunner' | 'bodyguard';
  public factionColor: number;
  public weaponType?: MobWeaponType;

  // Body parts for 3D graphics & animations
  public head!: THREE.Mesh;
  public torso!: THREE.Mesh;
  public leftArm!: THREE.Group;
  public rightArm!: THREE.Group;
  public leftLeg!: THREE.Group;
  public rightLeg!: THREE.Group;

  constructor(
    position: THREE.Vector3,
    type: 'boss' | 'brawler' | 'gunner' | 'bodyguard',
    health: number,
    factionColor = 0x1e293b,
    weaponType?: MobWeaponType
  ) {
    this.position.copy(position);
    this.type = type;
    this.health = health;
    this.maxHealth = health;
    this.isBodyguard = (type === 'bodyguard');
    this.factionColor = factionColor;
    this.weaponType = weaponType;

    this.buildGangsterMesh();
    this.mesh.position.copy(this.position);
  }

  private buildGangsterMesh(): void {
    let jacketColor = this.factionColor;
    let pantsColor = 0x0f172a;
    let hatColor = 0x000000;
    let skinColor = 0xdfa175;

    if (this.type === 'boss') {
      jacketColor = this.factionColor;
      pantsColor = 0x450a0a;
      hatColor = 0x000000;
      this.mesh.scale.set(1.45, 1.45, 1.45); // 1.45x Giant Boss Scale!

      // Glowing Red Boss Aura Ring at Feet
      const ringGeo = new THREE.RingGeometry(0.6, 0.85, 16);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.02;
      this.mesh.add(ring);

      // Floating Crimson Boss Crown 👑
      const bossCrownGeo = new THREE.ConeGeometry(0.25, 0.35, 5);
      const bossCrownMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.9, roughness: 0.1 });
      const bossCrown = new THREE.Mesh(bossCrownGeo, bossCrownMat);
      bossCrown.position.y = 2.1;
      this.mesh.add(bossCrown);
    } else if (this.type === 'bodyguard') {
      jacketColor = 0x111827; // Tactical Black SWAT Uniform
      pantsColor = 0x1f2937;
      hatColor = 0xfacc15;    // Golden SWAT Helmet
    }

    const skinMat = new THREE.MeshLambertMaterial({ color: skinColor });
    const jacketMat = new THREE.MeshLambertMaterial({ color: jacketColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: pantsColor });
    const darkMat = new THREE.MeshBasicMaterial({ color: hatColor });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });

    // 1. Head
    const headGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
    this.head = new THREE.Mesh(headGeo, skinMat);
    this.head.position.y = 1.55;
    this.mesh.add(this.head);

    // Visor / Sunglasses
    const glassesGeo = new THREE.BoxGeometry(0.36, 0.09, 0.06);
    const glasses = new THREE.Mesh(glassesGeo, darkMat);
    glasses.position.set(0, 0.04, 0.16);
    this.head.add(glasses);

    if (this.type === 'bodyguard') {
      // 🛡️ Heavy Gold & Black Tactical SWAT Helmet
      const helmetGeo = new THREE.BoxGeometry(0.42, 0.22, 0.42);
      const helmet = new THREE.Mesh(helmetGeo, goldMat);
      helmet.position.y = 0.16;
      this.head.add(helmet);

      const crestGeo = new THREE.BoxGeometry(0.08, 0.12, 0.38);
      const crest = new THREE.Mesh(crestGeo, darkMat);
      crest.position.y = 0.28;
      this.head.add(crest);
    } else if (this.type === 'boss') {
      // Fedora Hat for Boss
      const hatBrimGeo = new THREE.BoxGeometry(0.55, 0.04, 0.55);
      const hatBrim = new THREE.Mesh(hatBrimGeo, darkMat);
      hatBrim.position.y = 0.2;
      this.head.add(hatBrim);

      const hatTopGeo = new THREE.BoxGeometry(0.38, 0.2, 0.38);
      const hatTop = new THREE.Mesh(hatTopGeo, darkMat);
      hatTop.position.y = 0.32;
      this.head.add(hatTop);
    }

    // 2. Torso (Body Armor Vest)
    const torsoGeo = new THREE.BoxGeometry(0.44, 0.65, 0.26);
    this.torso = new THREE.Mesh(torsoGeo, jacketMat);
    this.torso.position.y = 1.05;
    this.mesh.add(this.torso);

    if (this.type === 'bodyguard') {
      // Heavy SWAT Armor Plate
      const plateGeo = new THREE.BoxGeometry(0.36, 0.45, 0.08);
      const plate = new THREE.Mesh(plateGeo, goldMat);
      plate.position.set(0, 1.05, 0.12);
      this.mesh.add(plate);
    } else {
      // Gold Chain Necklace
      const chainGeo = new THREE.BoxGeometry(0.22, 0.04, 0.26);
      const chain = new THREE.Mesh(chainGeo, goldMat);
      chain.position.set(0, 1.25, 0.02);
      this.mesh.add(chain);
    }

    // 3. Arms
    const armGeo = new THREE.BoxGeometry(0.13, 0.58, 0.13);
    this.leftArm = new THREE.Group(); this.leftArm.position.set(-0.29, 1.3, 0);
    const lMesh = new THREE.Mesh(armGeo, jacketMat); lMesh.position.y = -0.28; this.leftArm.add(lMesh);
    this.mesh.add(this.leftArm);

    this.rightArm = new THREE.Group(); this.rightArm.position.set(0.29, 1.3, 0);
    const rMesh = new THREE.Mesh(armGeo, jacketMat); rMesh.position.y = -0.28; this.rightArm.add(rMesh);
    this.mesh.add(this.rightArm);

    if (this.type === 'bodyguard') {
      // SWAT Shield on Left Arm
      const shieldGeo = new THREE.BoxGeometry(0.48, 0.75, 0.06);
      const shield = new THREE.Mesh(shieldGeo, goldMat);
      shield.position.set(-0.15, -0.25, 0.2);
      this.leftArm.add(shield);
    }

    // 4. Incorporate Varied 3D Weapons in Mobs & Guard Hands
    const weaponKind = this.weaponType || (
      this.type === 'bodyguard' ? 'gold_rifle' :
      (this.type === 'boss' ? 'katana' : ['katana', 'rpg', 'dual_uzi', 'axe', 'sniper'][Math.floor(Math.random() * 5)])
    );

    if (weaponKind === 'katana') {
      // 🗡️ Golden Katana Samurai Sword
      const hiltGeo = new THREE.BoxGeometry(0.06, 0.06, 0.2);
      const hilt = new THREE.Mesh(hiltGeo, goldMat);
      hilt.position.set(0, -0.3, 0.1);
      this.rightArm.add(hilt);

      const bladeGeo = new THREE.BoxGeometry(0.04, 0.75, 0.08);
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.05 });
      const blade = new THREE.Mesh(bladeGeo, steelMat);
      blade.rotation.x = Math.PI / 3;
      blade.position.set(0, -0.4, 0.45);
      this.rightArm.add(blade);
    } else if (weaponKind === 'rpg') {
      // 🚀 RPG Rocket Launcher
      const barrelGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.8, 8);
      const barrelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const barrel = new THREE.Mesh(barrelGeo, barrelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, -0.2, 0.3);
      this.rightArm.add(barrel);

      const tipGeo = new THREE.ConeGeometry(0.12, 0.3, 6);
      const redMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
      const tip = new THREE.Mesh(tipGeo, redMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(0, -0.2, 0.75);
      this.rightArm.add(tip);
    } else if (weaponKind === 'dual_uzi') {
      // 🔫 Dual Uzi Submachine Guns in BOTH hands!
      const uziGeo = new THREE.BoxGeometry(0.08, 0.22, 0.32);
      const uziMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
      
      const leftUzi = new THREE.Mesh(uziGeo, uziMat);
      leftUzi.position.set(0, -0.35, 0.18);
      this.leftArm.add(leftUzi);

      const rightUzi = new THREE.Mesh(uziGeo, uziMat);
      rightUzi.position.set(0, -0.35, 0.18);
      this.rightArm.add(rightUzi);
    } else if (weaponKind === 'axe') {
      // 🪓 Heavy Battle Axe
      const handleGeo = new THREE.BoxGeometry(0.05, 0.05, 0.7);
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const handle = new THREE.Mesh(handleGeo, woodMat);
      handle.position.set(0, -0.3, 0.25);
      this.rightArm.add(handle);

      const axeHeadGeo = new THREE.BoxGeometry(0.04, 0.35, 0.22);
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 });
      const axeHead = new THREE.Mesh(axeHeadGeo, steelMat);
      axeHead.position.set(0, -0.3, 0.52);
      this.rightArm.add(axeHead);
    } else if (weaponKind === 'sniper') {
      // 🎯 Long Rifle with Scope
      const barrelGeo = new THREE.BoxGeometry(0.06, 0.06, 0.85);
      const rifleMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
      const barrel = new THREE.Mesh(barrelGeo, rifleMat);
      barrel.position.set(0, -0.35, 0.35);
      this.rightArm.add(barrel);

      const scopeGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.25, 8);
      const scopeMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });
      const scope = new THREE.Mesh(scopeGeo, scopeMat);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, -0.28, 0.35);
      this.rightArm.add(scope);
    } else {
      // 💥 Golden AK-47 Assault Rifle
      const akGeo = new THREE.BoxGeometry(0.08, 0.1, 0.6);
      const akMesh = new THREE.Mesh(akGeo, goldMat);
      akMesh.position.set(0, -0.35, 0.22);
      this.rightArm.add(akMesh);

      // Banana Mag
      const magGeo = new THREE.BoxGeometry(0.06, 0.2, 0.08);
      const magMesh = new THREE.Mesh(magGeo, darkMat);
      magMesh.rotation.x = -Math.PI / 6;
      magMesh.position.set(0, -0.45, 0.2);
      this.rightArm.add(magMesh);
    }

    // 5. Legs
    const legGeo = new THREE.BoxGeometry(0.14, 0.72, 0.14);
    this.leftLeg = new THREE.Group(); this.leftLeg.position.set(-0.12, 0.72, 0);
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat); lLegMesh.position.y = -0.36; this.leftLeg.add(lLegMesh);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group(); this.rightLeg.position.set(0.12, 0.72, 0);
    const rLegMesh = new THREE.Mesh(legGeo, pantsMat); rLegMesh.position.y = -0.36; this.rightLeg.add(rLegMesh);
    this.mesh.add(this.rightLeg);
  }

  public takeDamage(amount: number, knockback?: THREE.Vector3): void {
    if (this.isDead) return;
    this.health -= amount;

    // Flash red on hit
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        const origColor = child.material.color.getHex();
        child.material.color.setHex(0xff0000);
        setTimeout(() => { child.material.color.setHex(origColor); }, 150);
      }
    });

    if (knockback) {
      this.position.addScaledVector(knockback, 0.8);
      this.mesh.position.copy(this.position);
    }

    if (this.health <= 0) {
      this.isDead = true;
    }
  }

  public tick(_dt: number, isMoving: boolean): void {
    if (this.isDead) return;
    this.mesh.position.copy(this.position);

    if (isMoving) {
      const t = performance.now() * 0.012;
      this.leftLeg.rotation.x = Math.sin(t) * 0.6;
      this.rightLeg.rotation.x = -Math.sin(t) * 0.6;
      this.leftArm.rotation.x = -Math.sin(t) * 0.6;
      this.rightArm.rotation.x = Math.sin(t) * 0.6;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
    }
  }
}

export interface GangsterKingdom {
  id: string;
  name: string;
  faction: string;
  color: number;
  hexColor: string;
  icon: string;
  position: THREE.Vector3;
  coinsPer5s: number;
  diamondsPer5s: number;
  isOwner: boolean;
  claimProgress: number; // 0 to 100%
  isClaiming: boolean;
  bossName: string;
  throneGroup?: THREE.Group;
  crownMesh?: THREE.Group | THREE.Mesh;
  waypointArrowMesh?: THREE.Group;
}

export class KingshipManager {
  private scene: THREE.Scene;
  private world: World;
  private player: Player;

  // 5 Gangster Kingdoms Data
  public kingdoms: GangsterKingdom[] = [
    {
      id: 'godfather',
      name: 'Godfather Central Citadel',
      faction: 'Corleone Mafia',
      color: 0xfacc15,
      hexColor: '#facc15',
      icon: '👑',
      position: new THREE.Vector3(-150, 36, -150),
      coinsPer5s: 50,
      diamondsPer5s: 5,
      isOwner: false,
      claimProgress: 0,
      isClaiming: false,
      bossName: 'Don Vito Corleone'
    },
    {
      id: 'bloodhound',
      name: 'Bloodhound Harbor Docks',
      faction: 'Bloodhound Syndicate',
      color: 0xef4444,
      hexColor: '#ef4444',
      icon: '🐺',
      position: new THREE.Vector3(180, 36, -120),
      coinsPer5s: 40,
      diamondsPer5s: 3,
      isOwner: false,
      claimProgress: 0,
      isClaiming: false,
      bossName: 'Capo Franky Steel'
    },
    {
      id: 'triad',
      name: 'Dragon Triad Neon Tower',
      faction: 'Dragon Triad',
      color: 0x10b981,
      hexColor: '#10b981',
      icon: '🐉',
      position: new THREE.Vector3(150, 36, 150),
      coinsPer5s: 45,
      diamondsPer5s: 4,
      isOwner: false,
      claimProgress: 0,
      isClaiming: false,
      bossName: 'Master Sheng Dragon'
    },
    {
      id: 'cartel',
      name: 'Skull Cartel Wasteland',
      faction: 'Skull Cartel',
      color: 0xa855f7,
      hexColor: '#a855f7',
      icon: '💀',
      position: new THREE.Vector3(-120, 36, 180),
      coinsPer5s: 60,
      diamondsPer5s: 6,
      isOwner: false,
      claimProgress: 0,
      isClaiming: false,
      bossName: 'El Diablo Warlord'
    },
    {
      id: 'viper',
      name: 'Viper Industrial Outpost',
      faction: 'Viper Syndicate',
      color: 0x06b6d4,
      hexColor: '#06b6d4',
      icon: '⚡',
      position: new THREE.Vector3(0, 36, 220),
      coinsPer5s: 55,
      diamondsPer5s: 5,
      isOwner: false,
      claimProgress: 0,
      isClaiming: false,
      bossName: 'General Viper'
    }
  ];

  // Battle & Mob State
  public isBattleActive = false;
  public currentBattleKingdom: GangsterKingdom | null = null;
  public waveNumber = 0;
  public totalEnemiesRemaining = 0;
  public activeGangsterMobs: GangsterMob[] = [];
  public loyalBodyguards: GangsterMob[] = [];

  // Tax timer & HUD
  private taxTimer = 0;
  private hudContainer!: HTMLElement;
  private statusText!: HTMLElement;
  private progressBar!: HTMLElement;
  private progressFill!: HTMLElement;

  // Boss Health Bar UI
  private bossHealthContainer!: HTMLElement;
  private bossNameText!: HTMLElement;
  private bossHpFill!: HTMLElement;

  // Turf Map Modal
  private mapModal!: HTMLElement;

  constructor(scene: THREE.Scene, world: World, player: Player) {
    this.scene = scene;
    this.world = world;
    this.player = player;

    this.buildAllKingdomThrones();
    this.createKingshipHUD();
    this.createTurfMapModal();
    this.setupKeybindings();
  }

  private showToast(msg: string, type: 'success' | 'error' | 'info' = 'info', duration = 3000): void {
    (window as any).loginUI?.showToast(msg, type, duration);
  }

  // 1. Build All 5 Kingdom Thrones & 3D Waypoint Arrows
  private buildAllKingdomThrones(): void {
    for (const k of this.kingdoms) {
      const tx = k.position.x;
      const ty = k.position.y;
      const tz = k.position.z;

      // Platform Base
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          this.world.setBlock(tx + x, ty - 1, tz + z, BlockType.DIAMOND);
        }
      }
      for (let z = -2; z <= 2; z++) {
        this.world.setBlock(tx, ty - 1, tz + z, BlockType.RED_FLOWER);
      }

      // Throne Group Mesh
      const throneGroup = new THREE.Group();
      throneGroup.position.set(tx, ty, tz);

      const goldMat = new THREE.MeshStandardMaterial({ color: k.color, metalness: 0.8, roughness: 0.2 });
      const velvetMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });

      // Seat & Backrest
      const seatGeo = new THREE.BoxGeometry(1.2, 0.4, 1.2);
      const seatMesh = new THREE.Mesh(seatGeo, velvetMat);
      seatMesh.position.y = 0.2;
      throneGroup.add(seatMesh);

      const backGeo = new THREE.BoxGeometry(1.2, 1.8, 0.3);
      const backMesh = new THREE.Mesh(backGeo, goldMat);
      backMesh.position.set(0, 1.1, -0.45);
      throneGroup.add(backMesh);

      // Rotating Crown 👑
      const crownGroup = new THREE.Group();
      const crownBaseGeo = new THREE.CylinderGeometry(0.4, 0.45, 0.25, 8);
      const crownMat = new THREE.MeshStandardMaterial({ color: k.color, metalness: 0.9, roughness: 0.1 });
      const crownBase = new THREE.Mesh(crownBaseGeo, crownMat);
      crownGroup.add(crownBase);

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const spikeGeo = new THREE.ConeGeometry(0.08, 0.35, 4);
        const spike = new THREE.Mesh(spikeGeo, crownMat);
        spike.position.set(Math.sin(angle) * 0.38, 0.25, Math.cos(angle) * 0.38);
        crownGroup.add(spike);
      }

      crownGroup.position.set(0, 2.5, -0.2);
      k.crownMesh = crownGroup;
      throneGroup.add(crownGroup);

      const light = new THREE.PointLight(k.color, 2.5, 12);
      light.position.set(0, 3, 0);
      throneGroup.add(light);

      this.scene.add(throneGroup);
      k.throneGroup = throneGroup;

      // 3D Waypoint Arrow
      const arrowGroup = new THREE.Group();
      const coneGeo = new THREE.ConeGeometry(0.6, 1.2, 4);
      const coneMat = new THREE.MeshBasicMaterial({ color: k.color });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.rotation.x = Math.PI;
      arrowGroup.add(cone);
      arrowGroup.position.set(tx, ty + 6.0, tz);

      this.scene.add(arrowGroup);
      k.waypointArrowMesh = arrowGroup;
    }
  }

  // 2. Create Kingship HUD Header
  private createKingshipHUD(): void {
    this.hudContainer = document.createElement('div');
    this.hudContainer.id = 'kingship-hud';
    this.hudContainer.style.cssText = `
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.92);
      border: 2px solid #facc15;
      border-radius: 16px;
      padding: 10px 24px;
      box-shadow: 0 10px 30px rgba(250, 204, 21, 0.35);
      z-index: 99;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      backdrop-filter: blur(8px);
      pointer-events: auto;
      font-family: system-ui, sans-serif;
      min-width: 360px;
    `;

    this.statusText = document.createElement('div');
    this.statusText.style.cssText = `
      font-size: 13px;
      font-weight: 800;
      color: #fef08a;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      gap: 8px;
    `;
    this.statusText.innerHTML = `👑 GANGSTER KINGDOMS: 0/5 CONTROLLED`;

    this.progressBar = document.createElement('div');
    this.progressBar.style.cssText = `
      width: 100%;
      height: 8px;
      background: rgba(255, 255, 255, 0.15);
      border-radius: 4px;
      overflow: hidden;
      display: none;
    `;

    this.progressFill = document.createElement('div');
    this.progressFill.style.cssText = `
      width: 0%;
      height: 100%;
      background: linear-gradient(90deg, #eab308, #facc15);
      transition: width 0.1s linear;
    `;
    this.progressBar.appendChild(this.progressFill);

    // Rival Boss Health Bar UI Container
    this.bossHealthContainer = document.createElement('div');
    this.bossHealthContainer.style.cssText = `
      width: 100%;
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      margin-top: 4px;
    `;

    this.bossNameText = document.createElement('div');
    this.bossNameText.style.cssText = `
      font-size: 11px;
      font-weight: 900;
      color: #f87171;
      letter-spacing: 1px;
      text-transform: uppercase;
    `;

    const bossHpBar = document.createElement('div');
    bossHpBar.style.cssText = `
      width: 100%;
      height: 10px;
      background: rgba(0, 0, 0, 0.6);
      border: 1px solid #ef4444;
      border-radius: 5px;
      overflow: hidden;
    `;

    this.bossHpFill = document.createElement('div');
    this.bossHpFill.style.cssText = `
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #ef4444, #dc2626);
      transition: width 0.15s ease-out;
    `;
    bossHpBar.appendChild(this.bossHpFill);

    this.bossHealthContainer.appendChild(this.bossNameText);
    this.bossHealthContainer.appendChild(bossHpBar);

    // Action Buttons Container
    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = `display: flex; gap: 8px; margin-top: 4px;`;

    const mapBtn = document.createElement('button');
    mapBtn.innerText = `🗺️ TURF MAP [M]`;
    mapBtn.style.cssText = `
      background: linear-gradient(135deg, #0284c7, #0369a1);
      border: 1px solid #38bdf8;
      color: white;
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 800;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(2, 132, 199, 0.4);
    `;
    mapBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleTurfMapModal();
    });

    const triggerBattleBtn = document.createElement('button');
    triggerBattleBtn.innerText = `⚔️ WAR [B]`;
    triggerBattleBtn.style.cssText = `
      background: linear-gradient(135deg, #dc2626, #991b1b);
      border: 1px solid #f87171;
      color: white;
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 800;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4);
    `;
    triggerBattleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startGangsterWaveBattle();
    });

    const callBodyguardBtn = document.createElement('button');
    callBodyguardBtn.innerText = `🛡️ GUARDS [G]`;
    callBodyguardBtn.style.cssText = `
      background: linear-gradient(135deg, #eab308, #ca8a04);
      border: 1px solid #fef08a;
      color: #000;
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 800;
      border-radius: 8px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(234, 179, 8, 0.4);
    `;
    callBodyguardBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.spawnBodyguards();
    });

    btnContainer.appendChild(mapBtn);
    btnContainer.appendChild(triggerBattleBtn);
    btnContainer.appendChild(callBodyguardBtn);

    this.hudContainer.appendChild(this.statusText);
    this.hudContainer.appendChild(this.progressBar);
    this.hudContainer.appendChild(this.bossHealthContainer);
    this.hudContainer.appendChild(btnContainer);

    const hudParent = document.getElementById('hud') || document.body;
    hudParent.appendChild(this.hudContainer);
  }

  // 3. Create Interactive Gangster Turf Map Modal
  private createTurfMapModal(): void {
    this.mapModal = document.createElement('div');
    this.mapModal.id = 'turf-map-modal';
    this.mapModal.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 520px;
      max-width: 92vw;
      background: rgba(2, 6, 23, 0.95);
      border: 2px solid #facc15;
      border-radius: 20px;
      padding: 20px;
      z-index: 10000;
      display: none;
      flex-direction: column;
      gap: 14px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.8);
      backdrop-filter: blur(12px);
      color: white;
      font-family: system-ui, sans-serif;
    `;

    this.updateTurfMapModalContent();
    document.body.appendChild(this.mapModal);
  }

  public updateTurfMapModalContent(): void {
    const ownedCount = this.kingdoms.filter(k => k.isOwner).length;
    const totalTaxes = this.kingdoms.filter(k => k.isOwner).reduce((acc, k) => acc + k.coinsPer5s, 0);

    let html = `
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 10px;">
        <div>
          <h2 style="margin: 0; color: #facc15; font-size: 18px; font-weight: 900; letter-spacing: 1px;">🗺️ SATELLITE WORLD TERRAIN MAP</h2>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">Click anywhere on Map to set GPS Waypoint 📍 | Control Territories to conquer city!</div>
        </div>
        <button id="close-turf-map-btn" style="background: none; border: none; color: #ef4444; font-size: 20px; font-weight: bold; cursor: pointer;">✕</button>
      </div>

      <!-- Interactive Satellite World Map Canvas -->
      <div style="position: relative; width: 100%; border-radius: 8px; overflow: hidden; border: 1px solid rgba(56,189,248,0.4);">
        <canvas id="fullscreen-world-map-canvas" width="460" height="240" style="width: 100%; height: 240px; background: #020617; display: block; cursor: crosshair;"></canvas>
        <div style="position: absolute; top: 6px; left: 8px; background: rgba(15,23,42,0.85); padding: 3px 8px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.15); font-size: 8px; color: #38bdf8; font-weight: bold; pointer-events: none;">
          📍 Click anywhere on Map to set GPS Waypoint
        </div>
        <button id="map-clear-wp-btn" style="position: absolute; top: 6px; right: 8px; background: rgba(239,68,68,0.25); border: 1px solid #ef4444; color: #f87171; padding: 2px 6px; border-radius: 4px; font-size: 8px; font-weight: bold; cursor: pointer;">
          ✕ Clear Waypoint
        </button>
      </div>

      <div style="display: flex; gap: 12px; background: rgba(15, 23, 42, 0.8); padding: 8px 14px; border-radius: 10px; border: 1px solid rgba(250, 204, 21, 0.3);">
        <div style="flex: 1; text-align: center;">
          <div style="font-size: 9px; color: #94a3b8; font-weight: 800;">KINGDOMS CONTROLLED</div>
          <div style="font-size: 16px; font-weight: 900; color: #facc15;">${ownedCount} / 5</div>
        </div>
        <div style="width: 1px; background: rgba(255,255,255,0.1);"></div>
        <div style="flex: 1; text-align: center;">
          <div style="font-size: 9px; color: #94a3b8; font-weight: 800;">PASSIVE TAX PAYOUT</div>
          <div style="font-size: 16px; font-weight: 900; color: #10b981;">+${totalTaxes} Coins / 5s</div>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; max-height: 30vh; overflow-y: auto; padding-right: 4px;">
    `;

    for (const k of this.kingdoms) {
      const dist = Math.floor(this.player.position.distanceTo(k.position));
      const statusBadge = k.isOwner
        ? `<span style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 8px;">🟢 CONTROLLED</span>`
        : `<span style="background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #f87171; font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 8px;">🔴 RIVAL: ${k.bossName}</span>`;

      html += `
        <div style="background: rgba(15, 23, 42, 0.9); border: 1px solid ${k.hexColor}; border-radius: 10px; padding: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="font-size: 22px;">${k.icon}</div>
            <div>
              <div style="font-weight: 800; font-size: 12px; color: ${k.hexColor};">${k.name}</div>
              <div style="font-size: 10px; color: #94a3b8;">${dist}m away | ${statusBadge}</div>
            </div>
          </div>

          <div style="display: flex; gap: 4px;">
            <button class="set-wp-btn" data-x="${k.position.x}" data-z="${k.position.z}" data-name="${k.name}" style="background: rgba(192, 132, 252, 0.2); border: 1px solid #c084fc; color: #e879f9; padding: 6px 10px; border-radius: 6px; font-size: 10px; font-weight: 800; cursor: pointer;">
              📍 GPS
            </button>

            <button class="tp-turf-btn" data-id="${k.id}" style="background: linear-gradient(135deg, ${k.hexColor}, #000); border: 1px solid ${k.hexColor}; color: white; padding: 6px 10px; border-radius: 6px; font-size: 10px; font-weight: 800; cursor: pointer;">
              🚀 TELEPORT
            </button>
          </div>
        </div>
      `;
    }

    html += `</div>`;
    this.mapModal.innerHTML = html;

    // Render 2D World Satellite Map Canvas
    const canvas = this.mapModal.querySelector('#fullscreen-world-map-canvas') as HTMLCanvasElement;
    if (canvas) {
      this.renderWorldMapCanvas(canvas);

      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        const scale = 0.85;
        const dx = (clickX - canvas.width / 2) / (scale * 4);
        const dz = (clickY - canvas.height / 2) / (scale * 4);

        const targetX = Math.round(this.player.position.x + dx);
        const targetZ = Math.round(this.player.position.z + dz);

        if ((window as any).setGPSWaypoint) {
          (window as any).setGPSWaypoint(targetX, targetZ, "Custom Map Pin");
          this.renderWorldMapCanvas(canvas);
        }
      });
    }

    // Attach Click Listeners
    document.getElementById('close-turf-map-btn')?.addEventListener('click', () => {
      this.mapModal.style.display = 'none';
    });

    document.getElementById('map-clear-wp-btn')?.addEventListener('click', () => {
      if ((window as any).clearGPSWaypoint) {
        (window as any).clearGPSWaypoint();
      }
      if (canvas) this.renderWorldMapCanvas(canvas);
    });

    const wpBtns = this.mapModal.querySelectorAll('.set-wp-btn');
    wpBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const x = Number((e.currentTarget as HTMLElement).getAttribute('data-x'));
        const z = Number((e.currentTarget as HTMLElement).getAttribute('data-z'));
        const name = (e.currentTarget as HTMLElement).getAttribute('data-name') || "Waypoint";
        if ((window as any).setGPSWaypoint) {
          (window as any).setGPSWaypoint(x, z, name);
        }
        this.mapModal.style.display = 'none';
      });
    });

    const tpBtns = this.mapModal.querySelectorAll('.tp-turf-btn');
    tpBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        const k = this.kingdoms.find(item => item.id === id);
        if (k) {
          this.world.loadChunksAroundSync(k.position.x, k.position.z, 2);
          this.player.position.set(k.position.x, k.position.y + 1.0, k.position.z);
          this.player.velocity.set(0, 0, 0);
          this.startConquestBossBattle(k);
          this.mapModal.style.display = 'none';
        }
      });
    });
  }

  private renderWorldMapCanvas(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const centerX = w / 2;
    const centerY = h / 2;

    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, w, h);

    const scale = 0.85;
    const playerBx = Math.floor(this.player.position.x);
    const playerBz = Math.floor(this.player.position.z);

    // Render Voxel Satellite Terrain Grid (70x70 area)
    const range = 45;
    const tileSize = 5;

    for (let bx = -range; bx <= range; bx += 2) {
      for (let bz = -range; bz <= range; bz += 2) {
        const worldX = playerBx + bx;
        const worldZ = playerBz + bz;

        const bt = this.world.getTopBlock(worldX, worldZ);

        let color = "#0f172a";
        if (bt === 1) color = "#15803d";      // Grass
        else if (bt === 2) color = "#854d0e"; // Dirt
        else if (bt === 3) color = "#475569"; // Stone
        else if (bt === 4) color = "#eab308"; // Sand
        else if (bt === 5 || bt === 6) color = "#166534"; // Wood/Leaves
        else if (bt === 7) color = "#38bdf8"; // Glass
        else if (bt === 11) color = "#b91c1c"; // Brick
        else if (bt === 75 || bt === 76) color = "#0284c7"; // Water

        ctx.fillStyle = color;
        const drawX = centerX + bx * scale * 4;
        const drawY = centerY + bz * scale * 4;
        ctx.fillRect(drawX - tileSize / 2, drawY - tileSize / 2, tileSize, tileSize);
      }
    }

    // Grid Overlay
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x += 30) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y < h; y += 30) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    // Draw Territory Control Circles around Kingdoms
    for (const k of this.kingdoms) {
      const dx = (k.position.x - this.player.position.x) * scale * 4;
      const dz = (k.position.z - this.player.position.z) * scale * 4;
      const kX = centerX + dx;
      const kY = centerY + dz;

      ctx.fillStyle = k.hexColor + "33";
      ctx.strokeStyle = k.hexColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(kX, kY, 35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = k.hexColor;
      ctx.beginPath();
      ctx.arc(kX, kY, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(k.icon, kX, kY);

      ctx.font = "bold 8px system-ui, sans-serif";
      ctx.fillStyle = k.isOwner ? "#34d399" : "#f87171";
      ctx.fillText(k.name.toUpperCase(), kX, kY + 16);
    }

    // Draw Active Waypoint Pin & Path
    const wp = (window as any).activeGPSWaypoint;
    if (wp) {
      const dx = (wp.x - this.player.position.x) * scale * 4;
      const dz = (wp.z - this.player.position.z) * scale * 4;
      const wpX = centerX + dx;
      const wpY = centerY + dz;

      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(wpX, wpY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.arc(wpX, wpY, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("📍", wpX, wpY);
    }

    // Draw Player Center Green Dot
    ctx.fillStyle = "#22c55e";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 8px system-ui, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText("YOU 🟢", centerX, centerY - 12);
  }

  public toggleTurfMapModal(): void {
    const isHidden = (this.mapModal.style.display === 'none' || !this.mapModal.style.display);
    if (isHidden) {
      this.updateTurfMapModalContent();
      this.mapModal.style.display = 'flex';
      audio.playClickSound();
    } else {
      this.mapModal.style.display = 'none';
    }
  }

  // 4. Keyboard Shortcuts Setup (Keys M, B, G)
  private setupKeybindings(): void {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'KeyM') {
        this.toggleTurfMapModal();
      } else if (e.code === 'KeyB') {
        this.startGangsterWaveBattle();
      } else if (e.code === 'KeyG') {
        this.spawnBodyguards();
      }
    });
  }

  // 5. Update Loop
  public update(dt: number): void {
    let nearestKingdom: GangsterKingdom | null = null;
    let minThroneDist = Infinity;

    for (const k of this.kingdoms) {
      if (k.crownMesh) {
        k.crownMesh.rotation.y += 1.5 * dt;
        k.crownMesh.position.y = 2.5 + Math.sin(performance.now() * 0.003) * 0.12;
      }

      if (k.waypointArrowMesh) {
        k.waypointArrowMesh.rotation.y += 2.0 * dt;
        k.waypointArrowMesh.position.y = k.position.y + 6.0 + Math.sin(performance.now() * 0.004) * 0.4;
      }

      const dist = this.player.position.distanceTo(k.position);
      if (dist < minThroneDist) {
        minThroneDist = dist;
        nearestKingdom = k;
      }

      // Automatically trigger Conquest Battle when player gets within 22m of an unclaimed Kingdom
      if (dist < 22 && !k.isOwner && (!this.isBattleActive || this.currentBattleKingdom !== k)) {
        this.startConquestBossBattle(k);
      }

      // ── Throne Claiming Logic for Each Kingdom (LOCKED UNTIL BOSS & GUARDS ARE SLAIN) ──
      if (dist < 3.2) {
        if (!k.isOwner) {
          const rivalsAlive = this.activeGangsterMobs.filter(m => !m.isDead && m.health > 0).length;
          if (rivalsAlive > 0) {
            this.progressBar.style.display = 'block';
            this.progressFill.style.width = '0%';
            this.statusText.innerHTML = `🔒 THRONE LOCKED! DEFEAT BOSS ${k.bossName.toUpperCase()} & ${rivalsAlive} ENFORCERS FIRST!`;
          } else {
            k.isClaiming = true;
            this.progressBar.style.display = 'block';
            k.claimProgress = Math.min(100, k.claimProgress + 25 * dt); // 4-second capture
            this.progressFill.style.width = `${k.claimProgress}%`;
            this.statusText.innerHTML = `⏳ CLAIMING ${k.name.toUpperCase()}... ${Math.floor(k.claimProgress)}%`;

            if (k.claimProgress >= 100) {
              this.claimKingdom(k);
            }
          }
        }
      } else {
        if (k.isClaiming && !k.isOwner) {
          k.isClaiming = false;
          k.claimProgress = Math.max(0, k.claimProgress - 40 * dt);
          this.progressFill.style.width = `${k.claimProgress}%`;
          if (k.claimProgress === 0) {
            this.progressBar.style.display = 'none';
          }
        }
      }
    }

    // ── Update Header HUD Text ──
    const ownedCount = this.kingdoms.filter(k => k.isOwner).length;
    if (nearestKingdom && minThroneDist < 30) {
      const distM = Math.floor(minThroneDist);
      const ownerStatus = nearestKingdom.isOwner ? '🟢 YOUR TURF' : `🔴 RIVAL: ${nearestKingdom.bossName}`;
      this.statusText.innerHTML = `${nearestKingdom.icon} ${nearestKingdom.name.toUpperCase()} (${distM}m) - ${ownerStatus}`;
    } else {
      this.statusText.innerHTML = `👑 GANGSTER KINGDOMS: ${ownedCount}/5 CONTROLLED`;
    }

    // ── Update Boss Health Bar UI ──
    const bossMob = this.activeGangsterMobs.find(m => m.type === 'boss' && !m.isDead && m.health > 0);
    if (bossMob && this.currentBattleKingdom) {
      this.bossHealthContainer.style.display = 'flex';
      const pct = Math.max(0, Math.floor((bossMob.health / bossMob.maxHealth) * 100));
      this.bossNameText.innerText = `👑 RIVAL BOSS: ${this.currentBattleKingdom.bossName.toUpperCase()} [${bossMob.health}/${bossMob.maxHealth} HP]`;
      this.bossHpFill.style.width = `${pct}%`;
    } else {
      this.bossHealthContainer.style.display = 'none';
    }

    // ── Active Kingship Passive Tax Payouts ──
    this.taxTimer += dt;
    if (this.taxTimer >= 5.0) {
      this.taxTimer = 0;
      this.collectAllKingdomTaxes();
    }

    // ── 🛡️ Active Bodyguard AI Defense Loop ──
    for (let bIdx = this.loyalBodyguards.length - 1; bIdx >= 0; bIdx--) {
      const bg = this.loyalBodyguards[bIdx];
      if (bg.isDead || bg.health <= 0) {
        this.scene.remove(bg.mesh);
        this.loyalBodyguards.splice(bIdx, 1);
        continue;
      }

      let nearestMob: GangsterMob | null = null;
      let minDist = 30.0;
      for (const mob of this.activeGangsterMobs) {
        if (!mob.isDead && mob.health > 0) {
          const d = bg.position.distanceTo(mob.position);
          if (d < minDist) {
            minDist = d;
            nearestMob = mob;
          }
        }
      }

      if (nearestMob) {
        const dir = new THREE.Vector3().subVectors(nearestMob.position, bg.position).normalize();
        bg.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        bg.tick(dt, minDist > 2.0);

        if (minDist > 2.0) {
          bg.position.addScaledVector(dir, 5.0 * dt);
        } else {
          if (Math.random() < 0.08) {
            nearestMob.takeDamage(15);
            audio.playHurtSound();
          }
        }
      } else {
        const targetPos = nearestKingdom ? nearestKingdom.position : this.kingdoms[0].position;
        const homeDist = bg.position.distanceTo(targetPos);
        bg.tick(dt, homeDist > 4.0);
        if (homeDist > 4.0) {
          const dir = new THREE.Vector3().subVectors(targetPos, bg.position).normalize();
          bg.position.addScaledVector(dir, 3.5 * dt);
          bg.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        }
      }
    }

    // ── Update Active Gangster Mobs in Wave Battle ──
    if (this.isBattleActive) {
      for (let i = this.activeGangsterMobs.length - 1; i >= 0; i--) {
        const mob = this.activeGangsterMobs[i];
        if (mob.isDead || mob.health <= 0) {
          // Spawn blood pool once
          if (typeof (window as any).spawnBloodPool === 'function') {
            (window as any).spawnBloodPool(mob.position);
          }

          // 👑 SLAYING THE RIVAL BOSS INSTANTLY CONQUERS & RULES THE KINGDOM!
          if (mob.type === 'boss' && this.currentBattleKingdom && !this.currentBattleKingdom.isOwner) {
            this.claimKingdom(this.currentBattleKingdom);
          }

          this.scene.remove(mob.mesh);
          this.activeGangsterMobs.splice(i, 1);
          this.totalEnemiesRemaining = Math.max(0, this.totalEnemiesRemaining - 1);

          (window as any).gameUI?.updateCurrency(50, 0);

          if (this.totalEnemiesRemaining === 0) {
            this.onWaveCompleted();
          }
        } else {
          const target = this.player.position;
          const dist = mob.position.distanceTo(target);
          const isMoving = (dist > 2.2);

          mob.tick(dt, isMoving);

          if (isMoving) {
            const dir = new THREE.Vector3().subVectors(target, mob.position).normalize();
            mob.position.addScaledVector(dir, 4.5 * dt);
            mob.mesh.rotation.y = Math.atan2(dir.x, dir.z);
          } else {
            if (Math.random() < 0.05) {
              this.player.takeDamage(2);
              audio.playHurtSound();
            }
          }
        }
      }
    }
  }

  // 6. Claim a Kingdom
  public claimKingdom(k: GangsterKingdom): void {
    k.isOwner = true;
    k.claimProgress = 100;
    this.progressBar.style.display = 'none';
    audio.playQuestSuccessSound();

    const ownedCount = this.kingdoms.filter(item => item.isOwner).length;
    this.showToast(`👑 ${k.name.toUpperCase()} CONQUERED! Defeated ${k.bossName}! (${ownedCount}/5 Controlled)`, "success", 4500);

    if (ownedCount === 5) {
      this.showToast(`👑 SUPREME GODFATHER UNLOCKED! You rule all 5 Underworld Kingdoms!`, "success", 6000);
    }

    this.spawnBodyguards(k);
  }

  // 7. Passive Tax Collection for All Claimed Kingdoms
  private collectAllKingdomTaxes(): void {
    const owned = this.kingdoms.filter(k => k.isOwner);
    if (owned.length === 0) return;

    let totalCoins = 0;
    let totalDiamonds = 0;

    for (const k of owned) {
      totalCoins += k.coinsPer5s;
      totalDiamonds += k.diamondsPer5s;
    }

    (window as any).gameUI?.updateCurrency(totalCoins, totalDiamonds);

    this.showToast(`💰 TURF TAX COLLECTED! +${totalCoins} Coins 🪙, +${totalDiamonds} Diamonds 💎`, "info", 1800);
  }

  // 8. Spawn 3D Bodyguards for Kingdom
  public spawnBodyguards(targetKingdom?: GangsterKingdom): void {
    const k = targetKingdom || this.kingdoms[0];
    this.showToast(`🛡️ GANGSTER BODYGUARDS DEPLOYED! Guarding ${k.name}!`, "success", 2500);
    audio.playClickSound();

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const bx = k.position.x + Math.sin(angle) * 3;
      const bz = k.position.z + Math.cos(angle) * 3;
      
      const bg = new GangsterMob(new THREE.Vector3(bx, k.position.y + 1.0, bz), 'bodyguard', 120, k.color, 'gold_rifle');
      this.scene.add(bg.mesh);
      this.loyalBodyguards.push(bg);
    }
  }

  // 9. Trigger Rival Boss Conquest Battle
  public startConquestBossBattle(k: GangsterKingdom): void {
    if (k.isOwner) return;

    this.isBattleActive = true;
    this.currentBattleKingdom = k;
    this.totalEnemiesRemaining = 6; // 1 Boss + 5 Guards

    this.showToast(`🚨 CONQUEST BATTLE AT ${k.name.toUpperCase()}! Defeat Boss ${k.bossName} & 5 Enforcers to unlock Throne!`, "error", 4500);
    audio.playQuestSuccessSound();

    // Clear old mobs
    this.activeGangsterMobs.forEach(m => this.scene.remove(m.mesh));
    this.activeGangsterMobs = [];

    // 1. Spawn Giant Rival Boss (150 HP) Elevated above Throne Seat Platform with Golden Katana & Sniper
    const boss = new GangsterMob(new THREE.Vector3(k.position.x, k.position.y + 1.2, k.position.z + 1.5), 'boss', 150, k.color, 'katana');
    this.scene.add(boss.mesh);
    this.activeGangsterMobs.push(boss);

    // 2. Spawn 5 Heavy Guard Enforcers with VARIED WEAPONS (Katana, RPG, Dual Uzis, Battle Axe, Sniper Rifle)
    const weapons: MobWeaponType[] = ['katana', 'rpg', 'dual_uzi', 'axe', 'sniper'];
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const gx = k.position.x + Math.sin(angle) * 5.5;
      const gz = k.position.z + Math.cos(angle) * 5.5;

      const guardType = (i % 2 === 0) ? 'gunner' : 'brawler';
      const wType = weapons[i % weapons.length];
      const mob = new GangsterMob(new THREE.Vector3(gx, k.position.y + 1.0, gz), guardType, 60, k.color, wType);
      this.scene.add(mob.mesh);
      this.activeGangsterMobs.push(mob);
    }
  }

  // 10. Start Gangster Turf Wave Battle
  public startGangsterWaveBattle(): void {
    // Find nearest kingdom
    let nearestK = this.kingdoms[0];
    let minDist = Infinity;
    for (const k of this.kingdoms) {
      const d = this.player.position.distanceTo(k.position);
      if (d < minDist) {
        minDist = d;
        nearestK = k;
      }
    }

    this.isBattleActive = true;
    this.currentBattleKingdom = nearestK;
    this.waveNumber++;
    this.totalEnemiesRemaining = 5 + this.waveNumber * 3;

    this.statusText.innerHTML = `⚔️ ${nearestK.name.toUpperCase()} TURF WAR - WAVE ${this.waveNumber}`;
    this.showToast(`🚨 TURF WAR STARTED AT ${nearestK.name.toUpperCase()}! Defeat ${nearestK.bossName}'s Faction!`, "error", 3800);
    audio.playQuestSuccessSound();

    // Clear old mobs
    this.activeGangsterMobs.forEach(m => this.scene.remove(m.mesh));
    this.activeGangsterMobs = [];

    // Spawn 3D Rival Faction Mobs around target kingdom with VARIED WEAPONS
    const weapons: MobWeaponType[] = ['katana', 'rpg', 'dual_uzi', 'axe', 'sniper'];
    for (let i = 0; i < this.totalEnemiesRemaining; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * 12;
      const mx = nearestK.position.x + Math.sin(angle) * dist;
      const mz = nearestK.position.z + Math.cos(angle) * dist;

      const gType = (i === 0) ? 'boss' : ((i % 2 === 0) ? 'gunner' : 'brawler');
      const wType = weapons[i % weapons.length];
      const mob = new GangsterMob(new THREE.Vector3(mx, nearestK.position.y + 1.0, mz), gType, 40 + this.waveNumber * 10, nearestK.color, wType);

      this.scene.add(mob.mesh);
      this.activeGangsterMobs.push(mob);
    }
  }

  // 11. Wave Completion Payout
  private onWaveCompleted(): void {
    this.isBattleActive = false;
    const kName = this.currentBattleKingdom ? this.currentBattleKingdom.name : 'TURF';
    this.statusText.innerHTML = `👑 ${kName.toUpperCase()} - WAVE ${this.waveNumber} CLEARED!`;
    audio.playQuestSuccessSound();

    this.showToast(`🎉 WAVE ${this.waveNumber} VICTORY AT ${kName.toUpperCase()}! Earned +500 Coins & Ammo!`, "success", 4000);

    (window as any).gameUI?.updateCurrency(500, 0);
  }
}
