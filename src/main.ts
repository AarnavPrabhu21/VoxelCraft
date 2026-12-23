import * as THREE from 'three';
import { World } from './world/world';
import { Player } from './player/player';
import { UI } from './ui/ui';
import { BlockType } from './world/block';
import { audio } from './audio/audio';
import { Zombie } from './world/zombie';
import { Dragon } from './world/dragon';
import { BirdManager } from './world/birds';
import { Villager, FarmerNPC, ChildNPC, AmbientBuffalo } from './world/villager';
import { BiomeType, getBiome } from './world/chunk';
import { Pet } from './world/pet';
import type { PetType } from './world/pet';
import { 
  enemyProjectiles, 
  MasterZombie, 
  MahaVillain, 
  RajaBoss, 
  FlyingVillain,
  SmallSpider,
  BigSpider
} from './world/enemies';
import { Airplane } from './world/airplane';
import { BattleArena } from './world/battleArena';
import { MultiplayerManager } from './world/multiplayer';
import { FarmingManager } from './world/farming';
import { PoliceVan, RpgRocket } from './world/police';
import { ElevatorPulley, ConstructionVehicle } from './world/construction';
import './style.css';
import { AquaticManager } from './world/aquatic';
import { KingshipManager } from './world/kingship';
import { SpaceRocket, SolarWorld } from './world/spaceRocket';

// Auth / Save system
import {
  auth,
  provider,
  IS_CONFIGURED,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User
} from './auth/firebase';
import { LoginUI } from './auth/loginUI';
import {
  saveGame,
  loadGame,
  deleteGame,
  collectSaveData,
  restoreModifiedBlocks
} from './auth/saveGame';
import { NamePlate } from './world/nameplate';
import type { NameplateData } from './world/nameplate';
import { syncToGoogleSheets, restoreFromGoogleSheets } from './utils/sheetsSync';

// 1. Initial Render Setup
const scene = new THREE.Scene();
const defaultSkyColor = 0x7ec0ee;
scene.background = new THREE.Color(defaultSkyColor);

// Fog initialized
scene.fog = new THREE.Fog(defaultSkyColor, 30, 80);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// HIGH PERFORMANCE GRAPHICS: Clean, vibrant colors without frame drops
renderer.shadowMap.enabled = false;

// ENHANCED GRAPHICS: Filmic color tone mapping for vibrant, high-end colors
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.10;

document.body.appendChild(renderer.domElement);

// 2. Lighting Setup
const ambientLight = new THREE.AmbientLight(0xffffff, 0.60);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfff5ea, 1.0);
sunLight.position.set(100, 150, 50);
sunLight.castShadow = false;

scene.add(sunLight);

// Handheld Torch point light (bright warm glow around player when holding a Torch)
const playerTorchLight = new THREE.PointLight(0xffaa44, 0, 18);
playerTorchLight.castShadow = false;
scene.add(playerTorchLight);

// Dynamic Tactical LED Flashlight Spotlight (Press [F] or Flashlight Button!)
const playerFlashlight = new THREE.SpotLight(0xfffaed, 0, 48, Math.PI / 5, 0.4, 1.1);
scene.add(playerFlashlight);
scene.add(playerFlashlight.target);

// 3. Sky Elements (Sun, Moon, Stars, Clouds)
const skyGroup = new THREE.Group();
scene.add(skyGroup);

// Sun (Yellow glowing block)
const sunGeo = new THREE.BoxGeometry(10, 10, 10);
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe875 });
const sunMesh = new THREE.Mesh(sunGeo, sunMat);
sunMesh.position.set(150, 0, 0);
skyGroup.add(sunMesh);

// Moon (Grey block)
const moonGeo = new THREE.BoxGeometry(8, 8, 8);
const moonMat = new THREE.MeshBasicMaterial({ color: 0xdcdcdc });
const moonMesh = new THREE.Mesh(moonGeo, moonMat);
moonMesh.position.set(-150, 0, 0);
skyGroup.add(moonMesh);

// Starfield (200 random stars in sky)
const starGeo = new THREE.BufferGeometry();
const starPositions: number[] = [];
for (let i = 0; i < 200; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(Math.random() * 2 - 1);
  const r = 160;

  const x = r * Math.sin(phi) * Math.cos(theta);
  const y = Math.abs(r * Math.sin(phi) * Math.sin(theta));
  const z = r * Math.cos(phi);
  starPositions.push(x, y, z);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.8,
  transparent: true,
  opacity: 0
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// Scrolling Cloud Layer
const cloudCanvas = document.createElement('canvas');
cloudCanvas.width = 128;
cloudCanvas.height = 128;
const cloudCtx = cloudCanvas.getContext('2d')!;
cloudCtx.fillStyle = 'rgba(0,0,0,0)';
cloudCtx.fillRect(0, 0, 128, 128);

cloudCtx.fillStyle = 'rgba(255, 255, 255, 0.78)';
for (let i = 0; i < 8; i++) {
  const cx = Math.floor(Math.random() * 100);
  const cy = Math.floor(Math.random() * 100);
  const cw = 20 + Math.floor(Math.random() * 24);
  const ch = 10 + Math.floor(Math.random() * 14);
  cloudCtx.fillRect(cx, cy, cw, ch);
}
const cloudTexture = new THREE.CanvasTexture(cloudCanvas);
cloudTexture.wrapS = THREE.RepeatWrapping;
cloudTexture.wrapT = THREE.RepeatWrapping;
cloudTexture.magFilter = THREE.NearestFilter;
cloudTexture.minFilter = THREE.NearestFilter;
cloudTexture.repeat.set(12, 12);

const cloudGeo = new THREE.PlaneGeometry(1200, 1200);
const cloudMat = new THREE.MeshBasicMaterial({
  map: cloudTexture,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide
});
const clouds = new THREE.Mesh(cloudGeo, cloudMat);
clouds.rotation.x = -Math.PI / 2;
clouds.position.y = 57;
scene.add(clouds);

// Game State Management
// Game State Management
export const GameModeState = {
  MENU: 'MENU',
  FREE_MODE: 'FREE_MODE',
  STORY_AGE_SELECT: 'STORY_AGE_SELECT',
  STORY_8_18: 'STORY_8_18',
  STORY_18_55: 'STORY_18_55',
  STORY_55_100: 'STORY_55_100'
} as const;

export type GameModeState = typeof GameModeState[keyof typeof GameModeState];

export let currentGameState: GameModeState = GameModeState.MENU;

export class CutsceneManager {
  private overlay: HTMLElement;
  private speakerEl: HTMLElement;
  private dialogueEl: HTMLElement;
  private skipBtn: HTMLElement;
  public isActive = false;
  private onComplete: (() => void) | null = null;
  
  constructor() {
    this.overlay = document.getElementById('cutscene-overlay')!;
    this.speakerEl = document.getElementById('cutscene-speaker')!;
    this.dialogueEl = document.getElementById('cutscene-dialogue')!;
    this.skipBtn = document.getElementById('cutscene-skip-btn')!;
    
    this.skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.endCutscene();
    });

    this.overlay.addEventListener('click', () => {
      this.endCutscene();
    });
  }

  playCutscene(speaker: string, dialogue: string, onComplete: () => void) {
    this.isActive = true;
    this.onComplete = onComplete;
    this.overlay.style.display = 'flex';
    this.speakerEl.textContent = speaker;
    this.dialogueEl.textContent = dialogue;
  }

  endCutscene() {
    if (!this.isActive) return;
    this.isActive = false;
    this.overlay.style.display = 'none';
    if (this.onComplete) {
      const cb = this.onComplete;
      this.onComplete = null;
      cb();
    }
  }
}

export class StoryManager {
  public cutsceneManager = new CutsceneManager();
  public currentTask = 1;
  public blocksPlaced = 0;
  public zombiesKilled = 0;
  public isCutsceneActive = false;
  public cutsceneTimer = 0;
  public cutscenePhase = 0;
  
  public fatherNPC: Villager | null = null;
  private questHud: HTMLElement;
  private questActionBtn: HTMLElement;
  private spawnY = 60;

  constructor() {
    this.questHud = document.getElementById('story-quest-hud')!;
    this.questActionBtn = document.getElementById('story-quest-action-btn')!;
    
    this.questActionBtn.addEventListener('click', () => {
      this.handleActionClick();
    });
  }
  
  private flattenAreaAroundSpawn(sy: number) {
    for (let x = -15; x <= 15; x++) {
      for (let z = -15; z <= 15; z++) {
        // Floor grass
        world.setBlock(x, sy, z, BlockType.GRASS);
        // Fill dirt below
        for (let y = 1; y < sy; y++) {
          if (!world.isSolid(x, y, z)) {
            world.setBlock(x, y, z, BlockType.DIRT);
          }
        }
        // Clear air above
        for (let y = sy + 1; y <= sy + 12; y++) {
          world.setBlock(x, y, z, BlockType.AIR);
        }
      }
    }
  }

  start() {
    this.currentTask = 1;
    this.blocksPlaced = 0;
    this.zombiesKilled = 0;
    this.updateHUD();
    this.questHud.style.display = 'block';
    
    // Pick clean Y height and clear 30x30 yard
    this.spawnY = 28;
    this.flattenAreaAroundSpawn(this.spawnY);
    this.buildStartingHouse(this.spawnY);

    // Spawn Father NPC inside house
    if (this.fatherNPC) {
      scene.remove(this.fatherNPC.mesh);
    }
    this.fatherNPC = new Villager();
    this.fatherNPC.position.set(0, this.spawnY + 1, -4);
    this.fatherNPC.mesh.position.copy(this.fatherNPC.position);
    scene.add(this.fatherNPC.mesh);

    // Position Player (Son) inside house
    player.position.set(0, this.spawnY + 1, -5);
    player.mesh.position.copy(player.position);

    this.startTaskCutscene(1);
  }

  private buildStartingHouse(sy: number) {
    for (let x = -2; x <= 2; x++) {
      for (let z = -6; z <= -2; z++) {
        // Floor
        world.setBlock(x, sy, z, BlockType.BRICK);
        // Walls & Hollow Interior
        for (let y = 1; y <= 3; y++) {
          const isEdge = x === -2 || x === 2 || z === -6 || z === -2;
          const isDoor = x === 0 && z === -2 && (y === 1 || y === 2);
          if (isEdge && !isDoor) {
            world.setBlock(x, sy + y, z, BlockType.BRICK);
          } else {
            world.setBlock(x, sy + y, z, BlockType.AIR);
          }
        }
        // Roof
        world.setBlock(x, sy + 4, z, BlockType.BRICK);
      }
    }
  }

  startTaskCutscene(taskNum: number) {
    this.currentTask = taskNum;
    this.isCutsceneActive = true;
    this.cutsceneTimer = 0;
    this.cutscenePhase = 0;
    ui.setLockStatus(false, true);

    let speaker = "";
    let dialogue = "";

    if (taskNum === 1) {
      speaker = "Father";
      dialogue = "This is yours now. Build it on your own.";
    } else if (taskNum === 2) {
      speaker = "Father";
      dialogue = "Good work. Now make it feel like home.";
      // Spawn father near player
      if (!this.fatherNPC) {
        this.fatherNPC = new Villager();
        scene.add(this.fatherNPC.mesh);
      }
      this.fatherNPC.position.set(player.position.x + 6, player.position.y, player.position.z + 6);
      this.fatherNPC.mesh.position.copy(this.fatherNPC.position);
    } else if (taskNum === 3) {
      speaker = "Father";
      dialogue = "Something's not right out there. Find a weapon.";
      if (!this.fatherNPC) {
        this.fatherNPC = new Villager();
        scene.add(this.fatherNPC.mesh);
      }
      this.fatherNPC.position.set(player.position.x + 6, player.position.y, player.position.z + 6);
      this.fatherNPC.mesh.position.copy(this.fatherNPC.position);
    } else if (taskNum === 4) {
      speaker = "Unknown";
      dialogue = "*Growls in the distance...*";
    } else if (taskNum === 5) {
      speaker = "Father";
      dialogue = "They're coming in numbers. Hold your ground!";
    }

    this.cutsceneManager.playCutscene(speaker, dialogue, () => {
      this.onCutsceneEnd();
    });
  }

  updateCutscene(dt: number) {
    this.cutsceneTimer += dt;

    if (this.currentTask === 1) {
      // Phase 0: Father and Son walk out of the house
      if (this.cutscenePhase === 0) {
        const speed = 1.8;
        if (this.fatherNPC && this.fatherNPC.position.z < 0.2) {
          this.fatherNPC.position.z += speed * dt;
          this.fatherNPC.mesh.position.copy(this.fatherNPC.position);
        }
        if (player.position.z < 0.2) {
          player.position.z += speed * dt;
          player.mesh.position.copy(player.position);
        }

        // Camera stays outside facing doorway
        camera.position.set(0, this.spawnY + 2.5, 3.5);
        camera.lookAt(0, this.spawnY + 1.4, -1.0);

        if (this.cutsceneTimer >= 2.5) {
          this.cutscenePhase = 1;
          if (this.fatherNPC) {
            this.fatherNPC.mesh.rotation.y = Math.PI * 0.75;
          }
        }
      } else if (this.cutscenePhase === 1) {
        // Standing & talking
        camera.position.set(2.0, this.spawnY + 2.2, 2.5);
        camera.lookAt(0, this.spawnY + 1.5, 0);
      } else if (this.cutscenePhase === 2) {
        // Father walking away
        if (this.fatherNPC) {
          this.fatherNPC.position.z += 3.0 * dt;
          this.fatherNPC.mesh.position.copy(this.fatherNPC.position);
          this.fatherNPC.mesh.rotation.y = 0;
        }
        camera.position.copy(player.position).add(new THREE.Vector3(0, 1.6, -2.5));
        camera.lookAt(player.position.x, player.position.y + 1.5, player.position.z + 5);

        if (this.cutsceneTimer > 2.5) {
          if (this.fatherNPC) {
            scene.remove(this.fatherNPC.mesh);
            this.fatherNPC = null;
          }
          this.finishCutscene();
        }
      }
    } else if (this.currentTask === 2 || this.currentTask === 3) {
      if (this.fatherNPC) {
        this.fatherNPC.mesh.lookAt(player.position);
      }
      camera.position.copy(player.position).add(new THREE.Vector3(3, 2, 3));
      camera.lookAt(player.position);

      if (this.cutscenePhase === 2) {
        if (this.fatherNPC) {
          this.fatherNPC.position.x += 3.0 * dt;
          this.fatherNPC.mesh.position.copy(this.fatherNPC.position);
        }
        if (this.cutsceneTimer > 2.0) {
          if (this.fatherNPC) {
            scene.remove(this.fatherNPC.mesh);
            this.fatherNPC = null;
          }
          this.finishCutscene();
        }
      }
    } else if (this.currentTask === 4) {
      const zPos = new THREE.Vector3(player.position.x + 10, player.position.y + 1.5, player.position.z + 10);
      camera.position.copy(player.position).add(new THREE.Vector3(0, 3, -3));
      camera.lookAt(zPos);

      if (this.cutscenePhase === 2) {
        this.finishCutscene();
      }
    } else if (this.currentTask === 5) {
      camera.position.copy(player.position).add(new THREE.Vector3(0, 6, -6));
      camera.lookAt(player.position);

      if (this.cutscenePhase === 2) {
        this.finishCutscene();
      }
    }
  }

  onCutsceneEnd() {
    this.cutscenePhase = 2;
    this.cutsceneTimer = 0;
  }

  finishCutscene() {
    this.isCutsceneActive = false;
    this.updateHUD();
    ui.setLockStatus(true);

    if (this.currentTask === 3) {
      world.setBlock(Math.floor(player.position.x) + 5, Math.floor(player.position.y) + 1, Math.floor(player.position.z) + 5, BlockType.AK47);
    } else if (this.currentTask === 4) {
      const zomb = new Zombie();
      zomb.position.set(player.position.x + 10, player.position.y + 2, player.position.z + 10);
      zomb.mesh.position.copy(zomb.position);
      zombies.push(zomb);
      scene.add(zomb.mesh);
    } else if (this.currentTask === 5) {
      for (let i = 0; i < 10; i++) {
        setTimeout(() => {
          if (currentGameState === GameModeState.STORY_8_18) {
            const zomb = new Zombie();
            zomb.position.set(player.position.x + (Math.random() * 20 - 10), player.position.y + 2, player.position.z + (Math.random() * 20 - 10));
            zomb.mesh.position.copy(zomb.position);
            zombies.push(zomb);
            scene.add(zomb.mesh);
          }
        }, i * 1200);
      }
    }
  }

  updateHUD() {
    const textEl = this.questHud.querySelector('p') || document.createElement('p');
    textEl.style.margin = '0';
    if (!this.questHud.contains(textEl)) {
      this.questHud.insertBefore(textEl, this.questActionBtn);
    }
    
    this.questActionBtn.style.display = 'none';

    if (this.currentTask === 1) {
      textEl.innerHTML = `<b>Task 1:</b> Build a house.<br>Blocks: ${this.blocksPlaced}/20`;
      if (this.blocksPlaced >= 20) {
        this.questActionBtn.style.display = 'block';
        this.questActionBtn.textContent = 'Mark house complete';
      }
    } else if (this.currentTask === 2) {
      textEl.innerHTML = `<b>Task 2:</b> Decorate the house.<br>Decor Blocks: ${this.blocksPlaced}/5`;
      if (this.blocksPlaced >= 5) {
        this.questActionBtn.style.display = 'block';
        this.questActionBtn.textContent = 'Mark decoration complete';
      }
    } else if (this.currentTask === 3) {
      textEl.innerHTML = `<b>Task 3:</b> Find an AK-47.<br>Search around x+5, z+5.`;
    } else if (this.currentTask === 4) {
      textEl.innerHTML = `<b>Task 4:</b> Kill 1 Zombie.<br>Killed: ${this.zombiesKilled}/1`;
    } else if (this.currentTask === 5) {
      textEl.innerHTML = `<b>Task 5:</b> Kill 10 Zombies.<br>Killed: ${this.zombiesKilled}/10`;
    } else {
      textEl.innerHTML = `<b>🎉 STORY MODE PHASE 1 COMPLETED!</b>`;
      setTimeout(() => {
        this.questHud.style.display = 'none';
      }, 5000);
    }
  }

  handleActionClick() {
    if (this.currentTask === 1 && this.blocksPlaced >= 20) {
      this.advanceTask();
    } else if (this.currentTask === 2 && this.blocksPlaced >= 5) {
      this.advanceTask();
    }
  }

  advanceTask() {
    this.currentTask++;
    this.blocksPlaced = 0;
    this.zombiesKilled = 0;
    this.startTaskCutscene(this.currentTask);
  }

  onBlockPlaced(_type: number) {
    if (this.currentTask === 1 || this.currentTask === 2) {
      this.blocksPlaced++;
      this.updateHUD();
    }
  }

  onItemPickup(type: number) {
    if (this.currentTask === 3 && type === BlockType.AK47) {
      this.advanceTask();
    }
  }

  onZombieKill() {
    if (this.currentTask === 4) {
      this.zombiesKilled++;
      if (this.zombiesKilled >= 1) {
        this.advanceTask();
      } else {
        this.updateHUD();
      }
    } else if (this.currentTask === 5) {
      this.zombiesKilled++;
      if (this.zombiesKilled >= 10) {
        this.advanceTask();
      } else {
        this.updateHUD();
      }
    }
  }
}

export let storyManager: StoryManager | null = null;

export function setupStory818World() {
  console.log("Setting up Story 8-18 World");
  // 1. Create a new empty world
  world.dispose();
  world = new World(scene, Math.random() * 10000, true); // true = isEmptyMode
  
  // 2. Clear out zombies/villagers
  zombies.forEach(z => scene.remove(z.mesh));
  zombies.length = 0;
  villagers.forEach(v => scene.remove(v.mesh));
  villagers.length = 0;

  // 3. Reset player position
  (player as any).world = world;
  world.generateSpawnChunks();
  player.spawnAtSurface(0, 0);

  // 4. Implement Story Task / Cutscene Placeholder
  console.log("Task 1: Build a house.");
  if (!storyManager) {
    storyManager = new StoryManager();
  }
  storyManager.start();
}

export function setGameState(newStateStr: string, restart: boolean = false) {
  const newState = newStateStr as GameModeState;
  currentGameState = newState;
  
  if (newState === GameModeState.MENU) {
    document.getElementById('menu-overlay')!.style.display = 'flex';
    document.getElementById('story-age-selection-overlay')!.style.display = 'none';
  } else if (newState === GameModeState.STORY_AGE_SELECT) {
    document.getElementById('menu-overlay')!.style.display = 'none';
    document.getElementById('story-age-selection-overlay')!.style.display = 'flex';
  } else if (newState === GameModeState.FREE_MODE) {
    document.getElementById('menu-overlay')!.style.display = 'none';
    document.getElementById('story-age-selection-overlay')!.style.display = 'none';
    
    if (restart) {
      localStorage.setItem('autoStartGameMode', 'FREE');
      window.location.reload();
    } else {
      ui.setLockStatus(true);
      if (!isAnimating) animate();
    }
  } else if (newState === GameModeState.STORY_8_18) {
    document.getElementById('menu-overlay')!.style.display = 'none';
    document.getElementById('story-age-selection-overlay')!.style.display = 'none';
    
    if (restart) {
      localStorage.setItem('autoStartGameMode', 'STORY_8_18');
      window.location.reload();
    } else {
      setupStory818World();
      ui.setLockStatus(true);
      if (!isAnimating) animate();
    }
  }
}
(window as any).setGameState = setGameState;

// 4. Initialize Core Components
const ui = new UI();
(window as any).gameUI = ui;
let world = new World(scene, ui.settings.seed);
const player = new Player(camera, world);
(window as any).dealPlayerDamage = (amount: number, reason: string) => {
  if (player.isDead) return;
  player.health = Math.max(0, player.health - amount);
  audio.playHurtSound();
  audio.playPunchSound();
  loginUI.showToast(`💥 BEATEN! Taken -${amount} HP damage from ${reason}! (${Math.round(player.health)}/${player.maxHealth} HP)`, "error", 1800);

  const flash = document.getElementById('damage-flash');
  if (flash) {
    flash.style.opacity = '0.5';
    setTimeout(() => { flash.style.opacity = '0'; }, 200);
  }
};
let mpManager: MultiplayerManager;
let farmingManager: FarmingManager;
let aquaticManager: AquaticManager;
let kingshipManager: KingshipManager;

let isZoomed = false;
interface RemoteBomb {
  x: number;
  y: number;
  z: number;
  range: number;
}
let activeRemoteBombs: RemoteBomb[] = [];
let pendingBombPos: { x: number; y: number; z: number } | null = null;
const activePoliceVans: PoliceVan[] = [];
const activeRockets: RpgRocket[] = [];
const activeElevators: ElevatorPulley[] = [];
const activeConstructionVehicles: ConstructionVehicle[] = [];
const activeNameplates: NamePlate[] = [];

// Add the Player Avatar mesh to the scene for third-person rendering
scene.add(player.mesh);

interface BloodPool {
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  harvested: boolean;
  timer: number;
}
const bloodPools: BloodPool[] = [];

export function spawnBloodPool(pos: THREE.Vector3) {
  const geom = new THREE.PlaneGeometry(1.8, 1.8);
  // Red color with transparency for blood
  const mat = new THREE.MeshBasicMaterial({ color: 0x8a0303, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  // Get terrain height at position to snap to ground
  const yPos = world.getTopBlock(Math.floor(pos.x), Math.floor(pos.z));
  mesh.position.set(pos.x, yPos + 0.05, pos.z);
  scene.add(mesh);
  bloodPools.push({ mesh, position: mesh.position.clone(), harvested: false, timer: 0 });
}
(window as any).spawnBloodPool = spawnBloodPool;

// Spawn 100 easy (standard) zombies!
const zombies: Zombie[] = [];
for (let i = 0; i < 100; i++) {
  const z = new Zombie();
  scene.add(z.mesh);
  zombies.push(z);
}

// Spawn 50 Maha Villain Bosses!
const mahaVillains: MahaVillain[] = [];
for (let i = 0; i < 50; i++) {
  const boss = new MahaVillain();
  const rx = Math.floor(-90 + Math.random() * 70);
  const rz = Math.floor(20 + Math.random() * 70);
  boss.position.set(rx, 40, rz);
  boss.mesh.position.copy(boss.position);
  scene.add(boss.mesh);
  zombies.push(boss);
  mahaVillains.push(boss);
}

// Spawn 10 Raja Bosses!
for (let i = 0; i < 10; i++) {
  const rj = new RajaBoss(scene, zombies);
  const rx = Math.floor(-90 + Math.random() * 70);
  const rz = Math.floor(20 + Math.random() * 70);
  rj.position.set(rx, 40, rz);
  rj.mesh.position.copy(rj.position);
  scene.add(rj.mesh);
  zombies.push(rj);
}

// Spawn 2 Flying Villains (bobbing batting altitude)
const flyingVillains: FlyingVillain[] = [];
const fv1 = new FlyingVillain('fire-bat', -70, 45, scene);
const fv2 = new FlyingVillain('phantom', -40, 75, scene);
scene.add(fv1.mesh);
scene.add(fv2.mesh);
flyingVillains.push(fv1, fv2);

// Boss Spawn state triggers
let rajaSpawned = false;
let masterZombiesKilledCount = 0;
let timeOfDay = Math.PI * 0.15; // Dawn
let lastHealTime = 0;

// Spawn friendly Villager NPCs! (200 entities)
const villagers: Villager[] = [];
for (let i = 0; i < 200; i++) {
  const v = new Villager();
  scene.add(v.mesh);
  villagers.push(v);
}

// Spawn Indian Village NPCs
const farmers: FarmerNPC[] = [];
const children: ChildNPC[] = [];
const ambientBuffaloes: AmbientBuffalo[] = [];

// Spawn Farmer NPCs at fixed crop farms
farmers.push(new FarmerNPC(143, 35, 123));
farmers.push(new FarmerNPC(143, 35, 171));
farmers.forEach(f => scene.add(f.mesh));

// Spawn Child NPCs playing near central roads
children.push(new ChildNPC(148, 35, 142));
children.push(new ChildNPC(152, 35, 158));
children.forEach(c => scene.add(c.mesh));

// Spawn 50 Ambient Wildlife Animals across all 10 species!
for (let i = 0; i < 50; i++) {
  const type = i % 10;
  const rx = Math.floor((Math.random() - 0.5) * 240);
  const rz = Math.floor((Math.random() - 0.5) * 240);
  const b = new AmbientBuffalo(rx, 35, rz, type);
  scene.add(b.mesh);
  ambientBuffaloes.push(b);
}

// Spawn tameable wild animals! (Cat, Dog, Rat, Unicorn, Horse, Donkey, Buffalo) - 5 of each!
const pets: Pet[] = [];
const petTypes: PetType[] = ['cat', 'dog', 'rat', 'unicorn', 'horse', 'donkey', 'buffalo'];
petTypes.forEach((type) => {
  for (let i = 0; i < 5; i++) {
    const p = new Pet(type, 0, 0, false);
    scene.add(p.mesh);
    pets.push(p);
  }
});

// Spawn the Fire Dragon!
const dragon = new Dragon(scene);
scene.add(dragon.mesh);

// SpaceX Saturn V Space Rocket Vehicle & Solar System World
const spaceRocket = new SpaceRocket(25, 63, 25);
scene.add(spaceRocket.mesh);
scene.add(spaceRocket.launchPadMesh);

const solarWorld = new SolarWorld();
solarWorld.buildSolarSystem(scene);

// Spawn Earth Showcase Alien Flying Saucer UFO
const earthUfoGroup = new THREE.Group();
const discMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
const domeMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8 });
const beamMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35, side: THREE.DoubleSide });

const disc = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1.2, 16), discMat);
earthUfoGroup.add(disc);

const dome = new THREE.Mesh(new THREE.SphereGeometry(3.5, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
dome.position.y = 0.6;
earthUfoGroup.add(dome);

const beam = new THREE.Mesh(new THREE.ConeGeometry(8, 25, 16, 1, true), beamMat);
beam.position.y = -13;
beam.rotation.x = Math.PI;
earthUfoGroup.add(beam);

earthUfoGroup.position.set(8, 78, 8);
scene.add(earthUfoGroup);

// Spawn the flying Birds flock!
const birdManager = new BirdManager();
scene.add(birdManager.mesh);

// Spawn ambient airplanes!
const airplanes: Airplane[] = [];
airplanes.push(new Airplane(-300, 300, 68, -130, 20.0));
airplanes.push(new Airplane(-200, 400, 72, -170, 16.0));
airplanes.forEach(a => scene.add(a.mesh));

// Spawn chunks synchronously at center
world.generateSpawnChunks();
player.spawnAtSurface(0, 0);

// Create Teleport HUD Buttons
const tpContainer = document.createElement('div');
tpContainer.id = 'teleport-hud';
tpContainer.innerHTML = `
  <button class="tp-btn" id="tp-toggle-btn" style="background: rgba(6, 182, 212, 0.85); border-color: var(--color-accent); font-weight: bold; text-align: center; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
    <span>📍 Teleport Menu</span> <span id="tp-arrow-indicator">▾</span>
  </button>
  <div id="tp-dropdown-content" style="display: none; flex-direction: column; gap: 8px; margin-top: 6px;">
    <button class="tp-btn" id="tp-btn-spawn">🏡 Spawn / Home</button>
    <button class="tp-btn" id="tp-btn-village">🌾 Indian Village</button>
    <button class="tp-btn" id="tp-btn-city">🏢 Modern City</button>
    <button class="tp-btn" id="tp-btn-kingship" style="background: rgba(234, 179, 8, 0.95); border-color: #fef08a; color: #000; font-weight: bold;">👑 Kingship Throne</button>
    <button class="tp-btn" id="tp-btn-zombies">🧟 Zombie Zone</button>
    <button class="tp-btn" id="tp-btn-friend" style="background: rgba(16, 185, 129, 0.85); border-color: rgba(52, 211, 153, 0.4); text-align: center; font-weight: bold;">👥 Teleport to Friend</button>
    <button class="tp-btn" id="btn-battle-mode" style="background: rgba(185, 28, 28, 0.85); border-color: rgba(239, 68, 68, 0.4); text-align: center; font-weight: bold;">⚔️ Battle Mode: OFF</button>
    <button class="tp-btn" id="btn-time-teleport" style="background: rgba(217, 119, 6, 0.85); border-color: rgba(245, 158, 11, 0.4); text-align: center; font-weight: bold;">⏳ Time: Day ➔ Night</button>
    <button class="tp-btn" id="btn-mixture-box" style="background: rgba(147, 51, 234, 0.85); border-color: rgba(168, 85, 247, 0.4); text-align: center; font-weight: bold;">🧪 Mixture Box</button>
  </div>
`;
document.body.appendChild(tpContainer);

document.getElementById('tp-toggle-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const content = document.getElementById('tp-dropdown-content');
  const indicator = document.getElementById('tp-arrow-indicator');
  if (content) {
    const isHidden = content.style.display === 'none';
    content.style.display = isHidden ? 'flex' : 'none';
    if (indicator) indicator.textContent = isHidden ? '▴' : '▾';
  }
});

// Create Mixture Box overlay
const mixOverlay = document.createElement('div');
mixOverlay.id = 'mixture-box-overlay';
mixOverlay.style.cssText = `
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 380px;
  background: rgba(15, 15, 25, 0.9);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(147, 51, 234, 0.6);
  border-radius: 12px;
  padding: 20px;
  color: #fff;
  z-index: 10000;
  font-family: sans-serif;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  display: none;
  flex-direction: column;
  gap: 15px;
  pointer-events: auto;
`;
mixOverlay.innerHTML = `
  <div style="display: flex; justify-content: space-between; align-items: center;">
    <h3 style="margin: 0; color: #c084fc; font-size: 16px;">🧪 Alchemy Mixture Box</h3>
    <button id="close-mix-btn" style="background: none; border: none; color: #f43f5e; font-size: 18px; cursor: pointer; font-weight: bold;">✕</button>
  </div>
  <p style="font-size: 12px; margin: 0; opacity: 0.85; line-height: 1.4;">Select 4 materials to fuse into a Master Weapon:</p>
  <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;">
    <select class="mix-select" style="background: #111; color: #fff; border: 1px solid #444; border-radius: 4px; padding: 6px 4px; font-size: 11px;"></select>
    <select class="mix-select" style="background: #111; color: #fff; border: 1px solid #444; border-radius: 4px; padding: 6px 4px; font-size: 11px;"></select>
    <select class="mix-select" style="background: #111; color: #fff; border: 1px solid #444; border-radius: 4px; padding: 6px 4px; font-size: 11px;"></select>
    <select class="mix-select" style="background: #111; color: #fff; border: 1px solid #444; border-radius: 4px; padding: 6px 4px; font-size: 11px;"></select>
  </div>
  <button id="mix-button" style="
    background: linear-gradient(135deg, #a855f7, #ec4899);
    border: none;
    border-radius: 6px;
    color: #fff;
    padding: 10px;
    font-weight: bold;
    font-size: 13px;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(168, 85, 247, 0.4);
    transition: all 0.2s ease;
  ">🔮 FUSE BLOCKS</button>
  <div id="mix-result" style="text-align: center; font-weight: bold; color: #10b981; font-size: 13px; min-height: 18px;"></div>
`;
document.body.appendChild(mixOverlay);

const mixOptionsList = [
  { value: BlockType.GRASS, name: 'Grass' },
  { value: BlockType.DIRT, name: 'Dirt' },
  { value: BlockType.STONE, name: 'Stone' },
  { value: BlockType.SAND, name: 'Sand' },
  { value: BlockType.WOOD, name: 'Wood' },
  { value: BlockType.LEAVES, name: 'Leaves' },
  { value: BlockType.GLASS, name: 'Glass' },
  { value: BlockType.COAL, name: 'Coal' },
  { value: BlockType.IRON, name: 'Iron' },
  { value: BlockType.DIAMOND, name: 'Diamond' },
  { value: BlockType.BRICK, name: 'Brick' },
  { value: BlockType.CANDLE, name: 'Candle' }
];

const mixSelects = mixOverlay.querySelectorAll('.mix-select');
mixSelects.forEach((sel) => {
  mixOptionsList.forEach(opt => {
    const o = document.createElement('option');
    o.value = opt.value.toString();
    o.textContent = opt.name;
    sel.appendChild(o);
  });
});

document.getElementById('btn-mixture-box')?.addEventListener('click', () => {
  const overlay = document.getElementById('mixture-box-overlay');
  if (overlay) {
    if (overlay.style.display === 'none' || overlay.style.display === '') {
      overlay.style.display = 'flex';
      if (document.pointerLockElement === document.body) {
        document.exitPointerLock();
      }
    } else {
      overlay.style.display = 'none';
      document.body.requestPointerLock();
    }
  }
});

document.getElementById('close-mix-btn')?.addEventListener('click', () => {
  const overlay = document.getElementById('mixture-box-overlay');
  if (overlay) {
    overlay.style.display = 'none';
    document.body.requestPointerLock();
  }
});

document.getElementById('mix-button')?.addEventListener('click', () => {
  const vals = Array.from(mixSelects).map(sel => parseInt((sel as HTMLSelectElement).value));
  const hasDiamond = vals.includes(BlockType.DIAMOND);
  const hasIron = vals.includes(BlockType.IRON);
  const hasCoal = vals.includes(BlockType.COAL);
  const hasWater = vals.includes(BlockType.WATER);
  const hasBrick = vals.includes(BlockType.BRICK);
  const hasLeaves = vals.includes(BlockType.LEAVES);
  const hasWood = vals.includes(BlockType.WOOD);
  const hasStone = vals.includes(BlockType.STONE);

  let targetBlock: BlockType = BlockType.STICKY_BOMB;
  let name = "Sticky Bomb";

  if (hasDiamond && hasIron) {
    targetBlock = BlockType.MASTER_WEAPON;
    name = "Master Weapon";
  }
  else if (hasDiamond && hasWater) {
    targetBlock = BlockType.HYDROGEN_BOMB;
    name = "Hydrogen Bomb";
  }
  else if (hasDiamond && hasCoal) {
    targetBlock = BlockType.ATOM_BOMB;
    name = "Atom Bomb";
  }
  else if (hasCoal && hasStone) {
    targetBlock = BlockType.TIME_BOMB;
    name = "Time Bomb";
  }
  else if (hasLeaves && hasWood) {
    targetBlock = BlockType.GRENADE;
    name = "Grenade";
  }
  else if (hasBrick && hasCoal) {
    targetBlock = BlockType.STICKY_BOMB;
    name = "Sticky Bomb";
  }

  // Swap block into active hotbar slot
  ui.setSlot(ui.getActiveSlotIndex(), targetBlock);

  // Play chimes and particles
  audio.playQuestSuccessSound();
  for (let i = 0; i < 20; i++) {
    spawnBreakParticles(
      player.position.x + (Math.random() - 0.5) * 1.5,
      player.position.y + 0.8 + (Math.random() - 0.5) * 1.0,
      player.position.z + (Math.random() - 0.5) * 1.5,
      targetBlock === BlockType.MASTER_WEAPON ? BlockType.DIAMOND : BlockType.BRICK
    );
  }

  const resDiv = document.getElementById('mix-result');
  if (resDiv) {
    resDiv.textContent = `🔮 SUCCESS! Synthesized the ${name.toUpperCase()}!`;
    resDiv.style.color = '#10b981';
  }
});

// Initialize battle mode state
(window as any).battleModeActive = false;

// BattleArena instance (created on first battle, destroyed on end)
let battleArenaInstance: BattleArena | null = null;

document.getElementById('btn-battle-mode')?.addEventListener('click', () => {
  const btn = document.getElementById('btn-battle-mode');

  // If battle is in countdown phase, don't re-enter — but if it's 'over' or not started, allow restart
  if (battleArenaInstance && battleArenaInstance.isActive()) {
    // Force-stop current battle so it can be restarted
    battleArenaInstance.destroy();
    battleArenaInstance = null;
    (window as any).battleModeActive = false;
    if (btn) {
      btn.textContent = '⚔️ Battle Mode: OFF';
      btn.style.background = 'rgba(185, 28, 28, 0.85)';
      btn.style.boxShadow  = 'none';
    }
    return; // User must click again to re-enter
  }

  // Mark active
  (window as any).battleModeActive = true;
  if (btn) {
    btn.textContent = '⚔️ Battle Mode: ACTIVE! ⚔️';
    btn.style.background = 'rgba(239, 68, 68, 0.95)';
    btn.style.boxShadow  = '0 0 15px rgba(239, 68, 68, 0.8)';
  }

  // Gather all current enemy arrays
  // Raja Bosses and Master Zombies are mixed into the main zombies[] array
  const allZombies   = zombies;
  const allMasters:  any[] = [];   // pulled from zombies by type
  const allMahas     = mahaVillains;
  const allRajas:    any[] = [];   // pulled from zombies by type
  const allFlyings   = flyingVillains;
  const allVillagers = villagers;
  const allPets      = pets;

  // Separate out bosses from the main array for formation positioning
  zombies.forEach((z: any) => {
    if (z instanceof RajaBoss) allRajas.push(z);
    else if (z instanceof MasterZombie) allMasters.push(z);
  });

  // Destroy any previous arena
  if (battleArenaInstance) battleArenaInstance.destroy();

  battleArenaInstance = new BattleArena({
    scene,
    player,
    world,
    zombies:   allZombies,
    masters:   allMasters,
    mahas:     allMahas,
    rajas:     allRajas,
    flyings:   allFlyings,
    villagers: allVillagers,
    pets:      allPets,

    onBattleStart: () => {
      // Make all enemies go fully aggressive toward the player
      allZombies.forEach((z: any)  => { z.isAggressive = true; z.targetPlayer = true; });
      allMasters.forEach((z: any)  => { z.isAggressive = true; z.targetPlayer = true; });
      allMahas.forEach((z: any)    => { z.isAggressive = true; z.targetPlayer = true; });
      allRajas.forEach((z: any)    => { z.isAggressive = true; z.targetPlayer = true; });
      allFlyings.forEach((z: any)  => { z.isAggressive = true; z.targetPlayer = true; });
    },

    onBattleEnd: () => {
      // Reset battle mode flag and button
      (window as any).battleModeActive = false;
      if (btn) {
        btn.textContent = '⚔️ Battle Mode: OFF';
        btn.style.background = 'rgba(185, 28, 28, 0.85)';
        btn.style.boxShadow  = 'none';
      }
      battleArenaInstance = null;
    }
  });

  battleArenaInstance.enter();
});

document.getElementById('btn-time-teleport')?.addEventListener('click', () => {
  const sinT = Math.sin(timeOfDay);
  const isNight = sinT < -0.6;
  if (isNight) {
    timeOfDay = Math.PI * 0.5; // Noon
    audio.playQuestSuccessSound();
    const btn = document.getElementById('btn-time-teleport');
    if (btn) btn.textContent = '⏳ Time: Day ➔ Night';
    showTpBanner("☀️ TIME TRAVEL: DAY! ☀️");
  } else {
    timeOfDay = Math.PI * 1.5; // Midnight
    audio.playQuestSuccessSound();
    const btn = document.getElementById('btn-time-teleport');
    if (btn) btn.textContent = '⏳ Time: Night ➔ Day';
    showTpBanner("🌙 TIME TRAVEL: NIGHT! 🌙");
  }
});

function showTpBanner(name: string) {
  let banner = document.getElementById('pet-mode-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'pet-mode-banner';
    document.body.appendChild(banner);
  }
  banner.className = 'stay';
  banner.textContent = `🚀 TELEPORTED TO ${name}!`;
  banner.style.opacity = '1';
  setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 3000);
}

document.getElementById('tp-btn-spawn')?.addEventListener('click', () => {
  world.loadChunksAroundSync(0, 0, 2);
  const sy = findSurfaceY(0, 0, 42);
  player.teleport(0, sy + 2, 0);
  player.flyMode = false;
  audio.playClickSound();
  showTpBanner("🏡 SPAWN / HOME");
});
document.getElementById('tp-btn-village')?.addEventListener('click', () => {
  world.loadChunksAroundSync(150, 150, 2);
  const sy = findSurfaceY(150, 150, 37);
  player.teleport(150, sy + 2, 150);
  player.flyMode = false;
  audio.playClickSound();
  showTpBanner("🌾 INDIAN VILLAGE");
});
document.getElementById('tp-btn-city')?.addEventListener('click', () => {
  world.loadChunksAroundSync(-150, -150, 2);
  const sy = findSurfaceY(-150, -150, 37);
  player.teleport(-150, sy + 2, -150);
  player.flyMode = false;
  audio.playClickSound();
  showTpBanner("🏢 MODERN CITY");
});
document.getElementById('tp-btn-kingship')?.addEventListener('click', () => {
  world.loadChunksAroundSync(-150, -150, 2);
  player.teleport(-150, 37, -150);
  player.flyMode = false;
  audio.playClickSound();
  showTpBanner("👑 GODFATHER KINGSHIP THRONE");
});
document.getElementById('tp-btn-zombies')?.addEventListener('click', () => {
  world.loadChunksAroundSync(-55, 55, 2);
  const sy = findSurfaceY(-55, 55, 37);
  player.teleport(-55, sy + 2, 55);
  player.flyMode = false;
  audio.playClickSound();
  showTpBanner("🧟 ZOMBIE ZONE");
});
document.getElementById('tp-btn-friend')?.addEventListener('click', () => {
  audio.playClickSound();
  if (mpManager && mpManager.remotePlayer) {
    const pos = mpManager.remotePlayer.position;
    world.loadChunksAroundSync(pos.x, pos.z, 2);
    player.teleport(pos.x, pos.y + 2, pos.z);
    player.flyMode = false;
    showTpBanner("👥 FRIEND LOCATION");
  } else {
    loginUI.showToast("❌ No friend connected currently!", "error", 2000);
  }
});

// Place zombies in the Zombie Zone (X: -100 to -10, Z: 10 to 100)
zombies.forEach((z) => {
  const tier = (z as any).tier;
  if (tier === 'maha' || tier === 'raja') {
    // Snap boss to ground at its already-set coordinate (chunks now pre-generated)
    const bx = Math.round(z.position.x), bz = Math.round(z.position.z);
    let sy = 63;
    while (sy > 1 && !world.isSolid(bx, sy, bz)) sy--;
    z.position.y = sy > 1 ? sy + 1.1 : 37;
    z.mesh.position.copy(z.position);
    return;
  }
  // Regular zombie — scatter in zombie zone; chunks now pre-generated so isSolid works
  const rx = Math.floor(-98 + Math.random() * 85);
  const rz = Math.floor(12 + Math.random() * 85);
  let sy2 = 63;
  while (sy2 > 1 && !world.isSolid(rx, sy2, rz)) sy2--;
  const ry = sy2 > 1 ? sy2 + 1.1 : 37;
  z.position.set(rx, ry, rz);
  z.mesh.position.copy(z.position);
  (z as any).velocity?.set(0, 0, 0);
});

// Helper: find surface Y at (wx, wz) scanning downward from top
function findSurfaceY(wx: number, wz: number, fallbackY: number = 36): number {
  for (let sy = 63; sy >= 1; sy--) {
    if (world.isSolid(wx, sy, wz)) return sy + 1;
  }
  return fallbackY;
}

// Place 200 diverse NPCs scattered around player spawn area (X: -120 to +120, Z: -120 to +120)
for (const v of villagers) {
  const rx = Math.floor((Math.random() - 0.5) * 240);
  const rz = Math.floor((Math.random() - 0.5) * 240);
  const ry = findSurfaceY(rx, rz, 35);
  v.position.set(rx, ry, rz);
  v.mesh.position.copy(v.position);
}

// Spawn a showcase group of 8 diverse NPCs (Executive, Police, Tourist, Biker, Doctor, King, Athlete, Merchant) right near player spawn!
for (let r = 0; r < 8; r++) {
  const showcaseNPC = new Villager();
  showcaseNPC.role = r;
  showcaseNPC.expression = r % 5;
  (showcaseNPC as any).buildVillagerMesh?.();
  const sx = 4 + (r % 4) * 2.5;
  const sz = 4 + Math.floor(r / 4) * 2.5;
  const sy = findSurfaceY(sx, sz, 35);
  showcaseNPC.position.set(sx, sy, sz);
  showcaseNPC.mesh.position.copy(showcaseNPC.position);
  scene.add(showcaseNPC.mesh);
  villagers.push(showcaseNPC);
}

// Spawn a showcase group of 6 wild animals (Lion, Bear, Deer, Wolf, Horse, Eagle) right near player spawn!
for (let a = 4; a < 10; a++) {
  const ax = -4 - (a - 4) * 3.0;
  const az = 6;
  const ay = findSurfaceY(ax, az, 35);
  const showcaseAnimal = new AmbientBuffalo(ax, ay, az, a);
  scene.add(showcaseAnimal.mesh);
  ambientBuffaloes.push(showcaseAnimal);
}

// Place pets scattered around player spawn
for (const p of pets) {
  const rx = Math.floor((Math.random() - 0.5) * 200);
  const rz = Math.floor((Math.random() - 0.5) * 200);
  const ry = findSurfaceY(rx, rz, 35);
  p.position.set(rx, ry, rz);
  p.mesh.position.copy(p.position);
  p.velocity.set(0, 0, 0);
}

// Place Indian Village & Ambient Wildlife NPCs on ground
farmers.forEach(f => {
  let sy = 63;
  while (sy > 0 && !world.isSolid(f.position.x, sy, f.position.z)) sy--;
  f.position.y = sy + 1.1;
  f.mesh.position.copy(f.position);
});
children.forEach(c => {
  let sy = 63;
  while (sy > 0 && !world.isSolid(c.position.x, sy, c.position.z)) sy--;
  c.position.y = sy + 1.1;
  c.mesh.position.copy(c.position);
});
ambientBuffaloes.forEach(b => {
  let sy = 63;
  while (sy > 0 && !world.isSolid(b.position.x, sy, b.position.z)) sy--;
  b.position.y = sy + 1.1;
  b.mesh.position.copy(b.position);
});

// Setup fog distances matching render settings
function updateFogDistance() {
  const dist = ui.settings.renderDistance * 16;
  if (scene.fog && scene.fog instanceof THREE.Fog) {
    scene.fog.near = dist - 16;
    scene.fog.far = dist + 16;
  }
}
updateFogDistance();

// 5. Block Selected Outline Box
const blockOutlineGeo = new THREE.BoxGeometry(1.002, 1.002, 1.002);
const blockOutlineEdges = new THREE.EdgesGeometry(blockOutlineGeo);
const blockOutline = new THREE.LineSegments(
  blockOutlineEdges,
  new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 })
);
scene.add(blockOutline);
blockOutline.visible = false;

// 6. Block Break Particles
interface BlockParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
}
const activeParticles: BlockParticle[] = [];

function spawnBreakParticles(x: number, y: number, z: number, blockType: BlockType) {
  const particleGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  
  let color = 0x888888;
  if (blockType === BlockType.GRASS) color = 0x5ca62e;
  else if (blockType === BlockType.DIRT) color = 0x79553d;
  else if (blockType === BlockType.STONE) color = 0x808080;
  else if (blockType === BlockType.SAND) color = 0xe1d3a5;
  else if (blockType === BlockType.WOOD) color = 0x674c31;
  else if (blockType === BlockType.LEAVES) color = 0x2d5a1e;
  else if (blockType === BlockType.GLASS) color = 0xffffff;
  else if (blockType === BlockType.DIAMOND) color = 0x55e3dd;
  else if (blockType === BlockType.BRICK) color = 0xa03c32;
  else if (blockType === BlockType.WATER) color = 0x2850c8;
  else if (blockType === BlockType.CANDLE) color = 0xfef08a;
  else if (blockType === BlockType.CACTUS) color = 0x2e7d32;
  else if (blockType === BlockType.SNOW) color = 0xffffff;
  else if (blockType === BlockType.ICE) color = 0x93c5fd;
  else if (blockType === BlockType.SNOWY_GRASS) color = 0xfafafa;
  else if (blockType === BlockType.SPRUCE_WOOD) color = 0x3e2723;
  else if (blockType === BlockType.SPRUCE_LEAVES) color = 0x1b5e20;
  else if (blockType === BlockType.RED_FLOWER) color = 0xef4444;
  else if (blockType === BlockType.YELLOW_FLOWER) color = 0xfacc15;
  else if (blockType === BlockType.DEAD_BUSH) color = 0xa16207;
  else if (blockType === BlockType.BIRCH_WOOD) color = 0xf5f5f5;
  else if (blockType === BlockType.BIRCH_LEAVES) color = 0xa5d6a7;

  const mat = new THREE.MeshBasicMaterial({ color: color });

  for (let i = 0; i < 12; i++) {
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.set(
      x + 0.5 + (Math.random() - 0.5) * 0.4,
      y + 0.5 + (Math.random() - 0.5) * 0.4,
      z + 0.5 + (Math.random() - 0.5) * 0.4
    );
    scene.add(mesh);

    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 2.2,
      Math.random() * 2.8 + 1.8,
      (Math.random() - 0.5) * 2.2
    );

    activeParticles.push({
      mesh,
      velocity,
      life: 0.5
    });
  }
}

function updateParticles(dt: number) {
  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    p.life -= dt;

    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
      activeParticles.splice(i, 1);
    } else {
      p.velocity.y -= 13.0 * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.scale.setScalar(p.life / 0.5);
    }
  }
}

// Camera Screen Shake variables
let shakeIntensity = 0;

// --- QUEST STATE VARIABLES ---
let questExploreCompleted = false;
let questZombiesCount = 0;
let questZombiesCompleted = false;
let questDiamondsCount = 0;
let questDiamondsCompleted = false;
let questAllCompleted = false;

function checkQuestCompletion() {
  if (questAllCompleted) return;
  if (questExploreCompleted && questZombiesCompleted && questDiamondsCompleted) {
    questAllCompleted = true;
    ui.showQuestVictory();
  }
}

function incrementZombieQuest() {
  if (questZombiesCompleted) return;
  questZombiesCount++;
  if (questZombiesCount >= 5) {
    questZombiesCount = 5;
    questZombiesCompleted = true;
  }
  ui.updateQuestZombies(questZombiesCount, questZombiesCompleted);
  checkQuestCompletion();
}

function incrementDiamondQuest() {
  if (questDiamondsCompleted) return;
  questDiamondsCount++;
  if (questDiamondsCount >= 3) {
    questDiamondsCount = 3;
    questDiamondsCompleted = true;
  }
  ui.updateQuestDiamonds(questDiamondsCount, questDiamondsCompleted);
  checkQuestCompletion();
}

// --- WEAPONS AND PROJECTILES STATE & HELPERS ---
let isMouseDown = false;
let weaponCooldown = 0;

interface Projectile {
  mesh: THREE.Mesh;
  type: BlockType;
  velocity: THREE.Vector3;
  gravity: number;
  life: number;
}
const projectiles: Projectile[] = [];

function isWeapon(type: BlockType): boolean {
  return type === BlockType.SWORD ||
         type === BlockType.GDHA ||
         type === BlockType.ARROW ||
         type === BlockType.FIRE_ARROW ||
         type === BlockType.GUN ||
         type === BlockType.RPG ||
         type === BlockType.AK47 ||
         type === BlockType.TORCH ||
         type === BlockType.STICKY_BOMB ||
         type === BlockType.ATOM_BOMB ||
         type === BlockType.HYDROGEN_BOMB ||
         type === BlockType.GRENADE ||
         type === BlockType.TIME_BOMB ||
         type === BlockType.MASTER_WEAPON ||
         type === BlockType.SNIPER ||
         type === BlockType.AXE ||
         type === BlockType.SLEDGEHAMMER;
}

function meleeHitCheck(reach: number, damage: number, shake: number, isHeavyKnockback: boolean) {
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);

  for (const z of zombies) {
    if (z.isDead) continue;

    const zCenter = z.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    const toZombie = new THREE.Vector3().subVectors(zCenter, camera.position);
    const projection = toZombie.dot(lookDir);

    if (projection > 0 && projection < reach) {
      const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
      const distanceToRay = zCenter.distanceTo(closestPointOnRay);

      if (distanceToRay < 1.25) {
        const kb = lookDir.clone().normalize();
        if (isHeavyKnockback) {
          kb.y = 0.45; // smash upwards
          kb.multiplyScalar(2.2); // extra heavy knockback
        } else {
          kb.y = 0.25;
        }

        z.takeDamage(damage, kb);
        spawnBreakParticles(z.position.x, z.position.y + 0.8, z.position.z, BlockType.DIRT);
        shakeIntensity = shake;
        return; // Hit one target per swing
      }
    }
  }

  // Melee attack check against Villagers & Police Officers
  for (const v of villagers) {
    if (v.isDead) continue;

    const vCenter = v.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    const toV = new THREE.Vector3().subVectors(vCenter, camera.position);
    const projection = toV.dot(lookDir);

    if (projection > 0 && projection < reach) {
      const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
      const distanceToRay = vCenter.distanceTo(closestPointOnRay);

      if (distanceToRay < 1.25) {
        const kb = lookDir.clone().normalize();
        if (isHeavyKnockback) {
          kb.y = 0.45;
          kb.multiplyScalar(2.2);
        } else {
          kb.y = 0.25;
        }

        v.takeDamage(2, kb);
        shakeIntensity = shake;
        return; // Hit one target per swing
      }
    }
  }

  // Melee attack check against Active Gangster Mobs
  if (kingshipManager && kingshipManager.activeGangsterMobs) {
    for (const g of kingshipManager.activeGangsterMobs) {
      if (g.isDead) continue;
      const gCenter = g.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const toG = new THREE.Vector3().subVectors(gCenter, camera.position);
      const projection = toG.dot(lookDir);

      if (projection > 0 && projection < reach) {
        const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
        const distanceToRay = gCenter.distanceTo(closestPointOnRay);

        if (distanceToRay < 1.25) {
          const kb = lookDir.clone().normalize();
          kb.y = 0.25;
          g.takeDamage(damage, kb);
          audio.playHurtSound();
          spawnBreakParticles(g.position.x, g.position.y + 0.8, g.position.z, BlockType.RED_FLOWER);
          shakeIntensity = shake;
          return;
        }
      }
    }
  }

  // Hit test Ambient Animals
  for (const b of ambientBuffaloes) {
    if ((b as any).isDead) continue;
    const bCenter = b.position.clone().add(new THREE.Vector3(0, 0.4, 0));
    const toB = new THREE.Vector3().subVectors(bCenter, camera.position);
    const projection = toB.dot(lookDir);

    if (projection > 0 && projection < reach) {
      const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
      const distanceToRay = bCenter.distanceTo(closestPointOnRay);

      if (distanceToRay < 1.35) {
        const kb = lookDir.clone().normalize();
        kb.y = 0.25;
        if ((b as any).takeDamage) {
          (b as any).takeDamage(2, kb);
        }
        shakeIntensity = shake;
        return;
      }
    }
  }
}

function spawnProjectile(type: BlockType, speed: number, gravity: number, isLeftHand: boolean = false) {
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);

  const startPos = camera.position.clone().add(lookDir.clone().multiplyScalar(0.45));
  const rightDir = new THREE.Vector3(0, 1, 0).cross(lookDir).normalize();
  const offsetAmount = isLeftHand ? -0.22 : 0.22;
  startPos.addScaledVector(rightDir, offsetAmount);
  
  let geo: THREE.BufferGeometry;
  let mat: THREE.Material;

  if (type === BlockType.GUN || type === BlockType.AK47 || type === BlockType.SNIPER) {
    const isSniper = type === BlockType.SNIPER;
    geo = new THREE.BoxGeometry(isSniper ? 0.015 : 0.03, isSniper ? 0.015 : 0.03, isSniper ? 0.45 : 0.16);
    mat = new THREE.MeshBasicMaterial({ color: isSniper ? 0xef4444 : 0xfef08a }); // red sniper tracer
  } 
  else if (type === BlockType.RPG) {
    geo = new THREE.CylinderGeometry(0.05, 0.05, 0.28, 5);
    geo.rotateX(Math.PI / 2);
    mat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  }
  else if (type === BlockType.STICKY_BOMB) {
    geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    mat = new THREE.MeshLambertMaterial({ color: 0xa855f7 });
  }
  else if (type === BlockType.GRENADE) {
    geo = new THREE.BoxGeometry(0.06, 0.08, 0.06);
    mat = new THREE.MeshLambertMaterial({ color: 0x166534 });
  }
  else if (type === BlockType.ATOM_BOMB) {
    geo = new THREE.BoxGeometry(0.12, 0.16, 0.12);
    mat = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  }
  else if (type === BlockType.HYDROGEN_BOMB) {
    geo = new THREE.BoxGeometry(0.12, 0.2, 0.12);
    mat = new THREE.MeshLambertMaterial({ color: 0x06b6d4 });
  }
  else if (type === BlockType.TIME_BOMB) {
    geo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    mat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  }
  else if (type === BlockType.MASTER_WEAPON) {
    geo = new THREE.BoxGeometry(0.04, 0.04, 0.24);
    mat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
  }
  else { // Bow Arrows
    geo = new THREE.BoxGeometry(0.02, 0.02, 0.36);
    const col = (type === BlockType.FIRE_ARROW) ? 0xf97316 : 0xd1d5db;
    mat = new THREE.MeshLambertMaterial({ color: col });
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(startPos);
  mesh.lookAt(startPos.clone().add(lookDir));
  scene.add(mesh);

  projectiles.push({
    mesh,
    type,
    velocity: lookDir.clone().multiplyScalar(speed),
    gravity,
    life: (type === BlockType.SNIPER) ? 6.0 : 3.2
  });
}

function fireWeapon(activeBlock: BlockType, isLeftHand: boolean = false) {
  if (weaponCooldown > 0) return;

  if (isLeftHand) {
    player.triggerFpLeftSwing();
  } else {
    player.triggerWeaponAttack();
  }

  if (activeBlock === BlockType.SWORD) {
    weaponCooldown = 0.22;
    audio.playSwordSwooshSound();
    meleeHitCheck(4.8, 8, 0.05, false);
  } 
  else if (activeBlock === BlockType.GDHA) {
    weaponCooldown = 0.65;
    audio.playMaceSwooshSound();
    meleeHitCheck(3.8, 16, 0.18, true);
  }
  else if (activeBlock === BlockType.GUN) {
    weaponCooldown = 0.32;
    audio.playPistolFireSound();
    shakeIntensity = 0.08;
    spawnProjectile(BlockType.GUN, 42, 0, isLeftHand);
  }
  else if (activeBlock === BlockType.AK47) {
    weaponCooldown = 0.09;
    audio.playAKFireSound();
    shakeIntensity = 0.05 + Math.random() * 0.03;
    spawnProjectile(BlockType.AK47, 48, 0, isLeftHand);
  }
  else if (activeBlock === BlockType.SNIPER) {
    weaponCooldown = 0.15; // Rapid continuous 50-Caliber Sniper Firing!
    audio.playAKFireSound();
    shakeIntensity = 0.15;
    spawnProjectile(BlockType.SNIPER, 600, 0, isLeftHand); // 600 m/s tracer beam (3.6km range!)

    const P = camera.position.clone();
    const D = new THREE.Vector3();
    camera.getWorldDirection(D);

    let hitCount = 0;

    // 1. Hit check all Zombies up to 2,000 meters
    for (const z of zombies) {
      if (z.isDead) continue;
      const zPos = z.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const vecToZ = zPos.sub(P);
      const distAlongRay = vecToZ.dot(D);

      if (distAlongRay > 0.5 && distAlongRay <= 2000.0) {
        const perpDist = vecToZ.clone().sub(D.clone().multiplyScalar(distAlongRay)).length();
        if (perpDist <= 2.2) { // Direct crosshair hit!
          const kb = D.clone().multiplyScalar(2.5);
          z.takeDamage(75, kb); // 75 HP damage per shot!
          spawnBreakParticles(z.position.x, z.position.y + 1, z.position.z, BlockType.RED_FLOWER);
          hitCount++;
        }
      }
    }

    // 2. Hit check Gangster Mobs up to 2,000 meters
    if (kingshipManager && kingshipManager.activeGangsterMobs) {
      for (const g of kingshipManager.activeGangsterMobs) {
        if (g.isDead) continue;
        const gPos = g.position.clone().add(new THREE.Vector3(0, 0.9, 0));
        const vecToG = gPos.sub(P);
        const distAlongRay = vecToG.dot(D);

        if (distAlongRay > 0.5 && distAlongRay <= 2000.0) {
          const perpDist = vecToG.clone().sub(D.clone().multiplyScalar(distAlongRay)).length();
          if (perpDist <= 2.2) {
            const kb = D.clone().multiplyScalar(2.5);
            g.takeDamage(75, kb); // 75 HP damage per shot!
            audio.playHurtSound();
            spawnBreakParticles(g.position.x, g.position.y + 0.8, g.position.z, BlockType.RED_FLOWER);
            hitCount++;
          }
        }
      }
    }

    // 3. Hit check Flying Villains up to 2,000 meters
    for (const fv of flyingVillains) {
      if (fv.isDead) continue;
      const fvPos = fv.position.clone();
      const vecToFv = fvPos.sub(P);
      const distAlongRay = vecToFv.dot(D);

      if (distAlongRay > 0.5 && distAlongRay <= 2000.0) {
        const perpDist = vecToFv.clone().sub(D.clone().multiplyScalar(distAlongRay)).length();
        if (perpDist <= 2.5) {
          fv.takeDamage(75);
          spawnBreakParticles(fv.position.x, fv.position.y + 1, fv.position.z, BlockType.RED_FLOWER);
          hitCount++;
        }
      }
    }

    if (hitCount > 0) {
      loginUI.showToast(`🎯 SNIPER HIT: 75 HP (Hit ${hitCount} target(s))!`, "success", 1200);
    }
  }
  else if (activeBlock === BlockType.MASTER_WEAPON) {
    weaponCooldown = 0.18;
    audio.playLaserSound();
    shakeIntensity = 0.06;
    spawnProjectile(BlockType.MASTER_WEAPON, 60, 0, isLeftHand);
  }
  else if (activeBlock === BlockType.LASER_RIFLE) {
    weaponCooldown = 0.12;
    audio.playLaserSound();
    shakeIntensity = 0.08;
    spawnProjectile(BlockType.LASER_RIFLE, 85, 0, isLeftHand);
  }
  else if (activeBlock === BlockType.FLAMETHROWER) {
    weaponCooldown = 0.06;
    audio.playMaceSwooshSound();
    shakeIntensity = 0.04;
    spawnProjectile(BlockType.FLAMETHROWER, 28, 1.5, isLeftHand);
  }
  else if (activeBlock === BlockType.PLASMA_MORTAR) {
    weaponCooldown = 0.85;
    audio.playRPGFireSound();
    shakeIntensity = 0.28;
    spawnProjectile(BlockType.PLASMA_MORTAR, 22, 4.0, isLeftHand);
  }
  else if (activeBlock === BlockType.PORTAL_GUN) {
    weaponCooldown = 0.8;
    audio.playQuestSuccessSound();
    const lookDir = new THREE.Vector3();
    camera.getWorldDirection(lookDir);
    player.position.addScaledVector(lookDir, 22.0);
    player.position.y += 1.0;
    player.velocity.set(0, 0, 0);
    loginUI.showToast("🌀 PORTAL QUANTUM TELEPORT!", "success", 2000);
  }
  else if (activeBlock === BlockType.ARROW || activeBlock === BlockType.FIRE_ARROW) {
    weaponCooldown = 0.58;
    audio.playBowShootSound();
    shakeIntensity = 0.04;
    spawnProjectile(activeBlock, 25, 7.5, isLeftHand);
  }
  else if (activeBlock === BlockType.RPG) {
    weaponCooldown = 0.95;
    audio.playRPGFireSound();
    shakeIntensity = 0.24;
    spawnProjectile(BlockType.RPG, 16, 0, isLeftHand);
  }
  else if (activeBlock === BlockType.TORCH) {
    weaponCooldown = 0.3;
    audio.playSwordSwooshSound();
    meleeHitCheck(3.2, 3, 0.02, false);
  }
  else if (activeBlock === BlockType.STICKY_BOMB) {
    weaponCooldown = 0.5;
    audio.playSwordSwooshSound();
    spawnProjectile(BlockType.STICKY_BOMB, 15, 8.0, isLeftHand);
  }
  else if (activeBlock === BlockType.GRENADE) {
    weaponCooldown = 0.5;
    audio.playSwordSwooshSound();
    spawnProjectile(BlockType.GRENADE, 14, 9.0, isLeftHand);
  }
  else if (activeBlock === BlockType.ATOM_BOMB) {
    weaponCooldown = 1.2;
    audio.playRPGFireSound();
    spawnProjectile(BlockType.ATOM_BOMB, 10, 9.0, isLeftHand);
  }
  else if (activeBlock === BlockType.HYDROGEN_BOMB) {
    weaponCooldown = 1.5;
    audio.playRPGFireSound();
    spawnProjectile(BlockType.HYDROGEN_BOMB, 8, 9.0, isLeftHand);
  }
  else if (activeBlock === BlockType.TIME_BOMB) {
    weaponCooldown = 0.8;
    audio.playSwordSwooshSound();
    spawnProjectile(BlockType.TIME_BOMB, 12, 9.0, isLeftHand);
  }
  else if (activeBlock === BlockType.AXE) {
    weaponCooldown = 0.18; // fast swing
    audio.playSwordSwooshSound();
    meleeHitCheck(3.5, 7, 0.06, false);
    // AXE also breaks the targeted block faster (double speed)
    const lookDir2 = new THREE.Vector3();
    camera.getWorldDirection(lookDir2);
    const axeRay = world.raycast(camera.position, lookDir2, 5.0);
    if (axeRay && axeRay.hit) {
      const prevBT = world.getBlock(axeRay.point.x, axeRay.point.y, axeRay.point.z);
      if (prevBT !== BlockType.AIR) {
        world.setBlock(axeRay.point.x, axeRay.point.y, axeRay.point.z, BlockType.AIR);
        spawnBreakParticles(axeRay.point.x, axeRay.point.y, axeRay.point.z, prevBT);
        audio.playBreakSound();
        shakeIntensity = 0.12;
        ui.addItemToHotbar(prevBT, 1);
        if (prevBT === BlockType.DIAMOND) {
          incrementDiamondQuest();
          ui.updateCurrency(50, 3);
        } else {
          ui.updateCurrency(2, 0);
        }
      }
    }
  }
  else if (activeBlock === BlockType.SLEDGEHAMMER) {
    weaponCooldown = 0.45;
    audio.playMaceSwooshSound();
    meleeHitCheck(4.5, 25, 0.15, true);

    const lookDir2 = new THREE.Vector3();
    camera.getWorldDirection(lookDir2);
    const ray = world.raycast(camera.position, lookDir2, 5.0);
    if (ray && ray.hit) {
      const prevBT = world.getBlock(ray.point.x, ray.point.y, ray.point.z);
      if (prevBT !== BlockType.AIR) {
        world.setBlock(ray.point.x, ray.point.y, ray.point.z, BlockType.AIR);
        spawnBreakParticles(ray.point.x, ray.point.y, ray.point.z, prevBT);
        audio.playBreakSound();
        shakeIntensity = 0.22;
        ui.addItemToHotbar(prevBT, 1);
        if (prevBT === BlockType.DIAMOND) incrementDiamondQuest();
      }
    }
  }
}

function triggerExplosionOfType(type: BlockType, pos: THREE.Vector3) {
  let radius = 2.5;
  let maxDmg = 20;
  let color1: BlockType = BlockType.BRICK;
  let color2: BlockType = BlockType.SAND;
  let shakeVal = 0.24;
  let isMega = false;

  if (type === BlockType.STICKY_BOMB) {
    radius = 3.0;
    color1 = BlockType.CANDLE; // Purple-ish
    color2 = BlockType.BRICK;
    audio.playExplosionSound();
  }
  else if (type === BlockType.GRENADE) {
    radius = 3.0;
    color1 = BlockType.LEAVES; // Green
    color2 = BlockType.STONE;
    audio.playExplosionSound();
  }
  else if (type === BlockType.TIME_BOMB) {
    radius = 4.0;
    maxDmg = 35;
    color1 = BlockType.DIRT;
    color2 = BlockType.BRICK;
    audio.playExplosionSound();
  }
  else if (type === BlockType.ATOM_BOMB) {
    radius = 6.0;
    maxDmg = 70;
    color1 = BlockType.COAL; // Black
    color2 = BlockType.DIRT; // Yellow-ish
    shakeVal = 0.55;
    isMega = true;
    audio.playExplosionSound();
  }
  else if (type === BlockType.HYDROGEN_BOMB) {
    radius = 9.0;
    maxDmg = 120;
    color1 = BlockType.DIAMOND; // Cyan
    color2 = BlockType.GLASS; // White
    shakeVal = 0.85;
    isMega = true;
    audio.playExplosionSound();
  }
  else if (type === BlockType.MASTER_WEAPON) {
    radius = 1.8;
    maxDmg = 18;
    color1 = BlockType.DIAMOND;
    color2 = BlockType.GLASS;
    shakeVal = 0.12;
    audio.playExplosionSound();
  }
  else if (type === BlockType.RPG) {
    radius = 6.5;
    maxDmg = 1000;
    color1 = BlockType.COAL;
    color2 = BlockType.BRICK;
    shakeVal = 0.55;
    isMega = true;
    audio.playExplosionSound();
  }
  else {
    // Default fallback
    audio.playExplosionSound();
  }

  shakeIntensity = shakeVal;

  // Visual blast particles
  const particleCount = isMega ? 60 : 20;
  for (let i = 0; i < particleCount; i++) {
    const pType = Math.random() > 0.5 ? color1 : color2;
    spawnBreakParticles(
      pos.x + (Math.random() - 0.5) * (radius * 0.6),
      pos.y + (Math.random() - 0.5) * (radius * 0.6),
      pos.z + (Math.random() - 0.5) * (radius * 0.6),
      pType
    );
  }

  // Splash damage to Zombies
  for (const z of zombies) {
    if (z.isDead) continue;
    const dist = z.position.distanceTo(pos);
    if (dist < radius) {
      let dmg = Math.floor((1 - dist / radius) * maxDmg);
      const isEasy = (z as any).tier !== 'master' && (z as any).tier !== 'maha' && (z as any).tier !== 'raja' && (z as any).tier !== 'sainik';
      if (isEasy && (type === BlockType.RPG || type === BlockType.ATOM_BOMB || type === BlockType.HYDROGEN_BOMB)) {
        dmg = 20; // One-shot easy zombies!
      }
      if (dmg > 0) {
        const kb = new THREE.Vector3().subVectors(z.position, pos).normalize();
        kb.y = 0.38;
        kb.multiplyScalar(dmg * 0.16);
        z.takeDamage(dmg, kb);
      }
    }
  }

  // Splash damage to Player
  const pDist = player.position.distanceTo(pos);
  if (pDist < radius) {
    const dmg = Math.floor((1 - pDist / radius) * (maxDmg * 0.6));
    if (dmg > 0) {
      player.takeDamage(dmg);
      audio.playHurtSound();
    }
  }

  // Voxel Block Destruction in radius
  const destroyRadius = Math.ceil(radius * 0.5);
  const px = Math.floor(pos.x);
  const py = Math.floor(pos.y);
  const pz = Math.floor(pos.z);

  for (let dx = -destroyRadius; dx <= destroyRadius; dx++) {
    for (let dy = -destroyRadius; dy <= destroyRadius; dy++) {
      for (let dz = -destroyRadius; dz <= destroyRadius; dz++) {
        if (dx*dx + dy*dy + dz*dz <= destroyRadius*destroyRadius) {
          const bx = px + dx;
          const by = py + dy;
          const bz = pz + dz;

          // Don't break bedrock
          if (by > 0) {
            const block = world.getBlock(bx, by, bz);
            if (block !== BlockType.AIR && block !== BlockType.WATER) {
              world.setBlock(bx, by, bz, BlockType.AIR);
              if (Math.random() > 0.6) {
                spawnBreakParticles(bx, by, bz, block);
              }
            }
          }
        }
      }
    }
  }
}

// Detonate a bomb with a custom explosion radius, damage, and camera shake
function triggerExplosionOfRadius(pos: THREE.Vector3, radius: number) {
  const maxDmg = radius * 8; // Damage scales with radius
  const color1 = BlockType.DIRT;
  const color2 = BlockType.BRICK;
  const shakeVal = Math.min(0.9, radius * 0.05);

  audio.playExplosionSound();
  shakeIntensity = shakeVal;

  // Visual blast particles
  const particleCount = Math.floor(radius * 5);
  for (let i = 0; i < particleCount; i++) {
    const pType = Math.random() > 0.5 ? color1 : color2;
    spawnBreakParticles(
      pos.x + (Math.random() - 0.5) * (radius * 0.6),
      pos.y + (Math.random() - 0.5) * (radius * 0.6),
      pos.z + (Math.random() - 0.5) * (radius * 0.6),
      pType
    );
  }

  // Splash damage to Zombies
  for (const z of zombies) {
    if (z.isDead) continue;
    const dist = z.position.distanceTo(pos);
    if (dist < radius) {
      const dmg = Math.floor((1 - dist / radius) * maxDmg);
      if (dmg > 0) {
        const kb = new THREE.Vector3().subVectors(z.position, pos).normalize();
        kb.y = 0.38;
        kb.multiplyScalar(dmg * 0.16);
        z.takeDamage(dmg, kb);
      }
    }
  }

  // Splash damage to Spiders & flying villains
  for (const fv of flyingVillains) {
    if (fv.isDead) continue;
    const dist = fv.position.distanceTo(pos);
    if (dist < radius) {
      const dmg = Math.floor((1 - dist / radius) * maxDmg);
      if (dmg > 0) {
        fv.takeDamage(dmg);
      }
    }
  }

  // Splash damage to Player
  const pDist = player.position.distanceTo(pos);
  if (pDist < radius) {
    const dmg = Math.floor((1 - pDist / radius) * (maxDmg * 0.6));
    if (dmg > 0) {
      player.takeDamage(dmg);
      audio.playHurtSound();
    }
  }

  // Voxel Block Destruction in radius
  const destroyRadius = Math.ceil(radius * 0.5);
  const px = Math.floor(pos.x);
  const py = Math.floor(pos.y);
  const pz = Math.floor(pos.z);

  for (let dx = -destroyRadius; dx <= destroyRadius; dx++) {
    for (let dy = -destroyRadius; dy <= destroyRadius; dy++) {
      for (let dz = -destroyRadius; dz <= destroyRadius; dz++) {
        if (dx*dx + dy*dy + dz*dz <= destroyRadius*destroyRadius) {
          const bx = px + dx;
          const by = py + dy;
          const bz = pz + dz;

          // Don't break bedrock
          if (by > 0) {
            const block = world.getBlock(bx, by, bz);
            if (block !== BlockType.AIR && block !== BlockType.WATER) {
              world.setBlock(bx, by, bz, BlockType.AIR);
              if (Math.random() > 0.6) {
                spawnBreakParticles(bx, by, bz, block);
              }
            }
          }
        }
      }
    }
  }
}

// 7. Mouse/Touch Clicking: Mine / Build / Fight
function triggerGameAction(button: number): void {
  if (!player.isLocked || player.isDead) return;

  const leftBlock = player.leftHandBlock;
  const activeBlock = ui.getActiveBlock();

  // Top level handheld checks
  if (button === 2) {
    if (activeBlock === BlockType.MOBILE_PHONE) {
      audio.playClickSound();
      const phone = document.getElementById('mobile-phone-overlay')!;
      const isActive = phone.classList.toggle('active');
      if (isActive) {
        ui.setLockStatus(false, true);
        if (document.pointerLockElement === document.body) {
          document.exitPointerLock();
        }
      } else {
        const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        if (!isTouch) {
          document.body.requestPointerLock();
        }
      }
      return;
    }

    if (activeBlock === BlockType.DETONATOR) {
      if (activeRemoteBombs.length === 0) {
        loginUI.showToast("❌ No active remote bombs placed!", "error", 2000);
        return;
      }

      loginUI.showToast("💥 Detonating active remote bombs!", "success", 2000);
      for (const bomb of activeRemoteBombs) {
        const currentB = world.getBlock(bomb.x, bomb.y, bomb.z);
        if (currentB === BlockType.TIME_BOMB) {
          world.setBlock(bomb.x, bomb.y, bomb.z, BlockType.AIR);
          if (mpManager) {
            mpManager.sendBlockChange(bomb.x, bomb.y, bomb.z, BlockType.AIR);
          }
          triggerExplosionOfRadius(new THREE.Vector3(bomb.x + 0.5, bomb.y + 0.5, bomb.z + 0.5), bomb.range);
        }
      }
      activeRemoteBombs = [];
      return;
    }
  }

  // If right-clicked and left hand holds a weapon, fire the left hand weapon!
  if (button === 2 && leftBlock !== BlockType.AIR && isWeapon(leftBlock)) {
    fireWeapon(leftBlock, true);
    return;
  }

  if (button === 0) {
    // Trigger right FP hand swing on any left click
    player.triggerFpRightSwing();
  }
  if (button === 2) {
    // Trigger left FP hand swing on right click (place)
    player.triggerFpLeftSwing();
  }

  if (isWeapon(activeBlock)) {
    if (button === 0) {
      fireWeapon(activeBlock, false);
      return; // Block default mining triggers for weapons
    }
    // Right-click placing for Torch and Time Bomb is allowed, so bypass return!
    if (activeBlock !== BlockType.TORCH && activeBlock !== BlockType.TIME_BOMB) {
      return;
    }
  }

  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);

  if (button === 0) {
    // Left Click Combat: Generous and accurate look-ray hit validation
    for (const z of zombies) {
      if (z.isDead) continue;

      // Hitting the zombie chest (feet + 0.9) is extremely robust
      const zCenter = z.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const toZombie = new THREE.Vector3().subVectors(zCenter, camera.position);
      const projection = toZombie.dot(lookDir);

      // Increase reach to 5.5 blocks and make ray intersection width wider (1.25 blocks)
      if (projection > 0 && projection < 5.5) {
        const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
        const distanceToRay = zCenter.distanceTo(closestPointOnRay);

        if (distanceToRay < 1.25) {
          // WE HIT THE ZOMBIE! Apply damage & knockback
          const kb = lookDir.clone();
          kb.y = 0.25; // pop upward
          
          z.takeDamage(5, kb);
          player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 8.0);
          spawnBreakParticles(z.position.x, z.position.y + 0.8, z.position.z, BlockType.DIRT);
          shakeIntensity = 0.08;
          return; // Hit confirmed, don't mine block
        }
      }
    }

    // Left Click Combat: check Flying Villains as well!
    for (const fv of flyingVillains) {
      if (fv.isDead) continue;
      const toFV = new THREE.Vector3().subVectors(fv.position, camera.position);
      const projection = toFV.dot(lookDir);

      if (projection > 0 && projection < 6.0) {
        const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
        const distanceToRay = fv.position.distanceTo(closestPointOnRay);

        if (distanceToRay < 1.5) {
          fv.takeDamage(5);
          spawnBreakParticles(fv.position.x, fv.position.y, fv.position.z, BlockType.GLASS);
          shakeIntensity = 0.08;
          return; // Hit confirmed, don't mine block
        }
      }
    }
    for (const v of villagers) {
      if (v.isDead) continue;
      const vCenter = v.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const toV = new THREE.Vector3().subVectors(vCenter, camera.position);
      const projection = toV.dot(lookDir);

      if (projection > 0 && projection < 5.5) {
        const closestPointOnRay = camera.position.clone().addScaledVector(lookDir, projection);
        const distanceToRay = vCenter.distanceTo(closestPointOnRay);

        if (distanceToRay < 1.25) {
          const kb = lookDir.clone();
          kb.y = 0.25;
          
          v.takeDamage(2, kb);
          shakeIntensity = 0.08;
          return; // Hit confirmed, don't mine block
        }
      }
    }
  }

  // Voxel Block interactions
  const rayResult = world.raycast(camera.position, lookDir, 6.0);

  if (rayResult && rayResult.hit) {
    const hx = rayResult.point.x;
    const hy = rayResult.point.y;
    const hz = rayResult.point.z;

    if (button === 0) {
      // Break block
      const prevBlockType = world.getBlock(hx, hy, hz);
      if (prevBlockType !== BlockType.AIR) {
        world.setBlock(hx, hy, hz, BlockType.AIR);
        spawnBreakParticles(hx, hy, hz, prevBlockType);
        audio.playBreakSound();
        shakeIntensity = 0.16;
        ui.addItemToHotbar(prevBlockType, 1);
        if (currentGameState === GameModeState.STORY_8_18 && storyManager) {
          storyManager.onItemPickup(prevBlockType);
        }

        if (prevBlockType === BlockType.DIAMOND) {
          incrementDiamondQuest();
          ui.updateCurrency(50, 3); // Reward +50 Coins and +3 Diamonds for mining Diamond Ore!
          loginUI.showToast("💎 Mined Diamond Ore! (+50 🪙, +3 💎)", "success", 1800);
        } else if (prevBlockType === BlockType.COAL || prevBlockType === BlockType.IRON) {
          ui.updateCurrency(15, 0); // Reward +15 Coins for mining ores
        } else {
          ui.updateCurrency(2, 0); // Reward +2 Coins for mining any block
        }

        if (prevBlockType === BlockType.ELEVATOR_PULLEY) {
          const idx = activeElevators.findIndex(e => e.pulleyPos.x === hx && e.pulleyPos.y === hy && e.pulleyPos.z === hz);
          if (idx !== -1) {
            activeElevators[idx].dispose();
            activeElevators.splice(idx, 1);
          }
        }

        if (prevBlockType === BlockType.NAME_PLATE) {
          const idx = activeNameplates.findIndex(n => n.data.x === hx && n.data.y === hy && n.data.z === hz);
          if (idx !== -1) {
            activeNameplates[idx].dispose();
            activeNameplates.splice(idx, 1);
          }
        }
      }
    } else if (button === 2) {
      const clickedBlock = world.getBlock(hx, hy, hz);
      if (clickedBlock === BlockType.ELEVATOR_PULLEY) {
        const elevator = activeElevators.find(e => e.pulleyPos.x === hx && e.pulleyPos.y === hy && e.pulleyPos.z === hz);
        if (elevator) {
          elevator.toggleDirection();
          return;
        }
      }

      const activeBlockType = ui.getActiveBlock();
      if (activeBlockType === BlockType.AIR || (activeBlockType as number) === 0) {
        return;
      }
      
      // Laptop OS Overlay Interaction
      if (activeBlockType === BlockType.LAPTOP) {
        const laptopOverlay = document.getElementById('laptop-modal-overlay');
        if (laptopOverlay) {
          laptopOverlay.classList.remove('hidden');
          ui.setLockStatus(false, true);
          if (document.pointerLockElement === document.body) {
            document.exitPointerLock();
          }
          // Refresh coin displays across all laptop apps
          const laptopCoinElements = document.querySelectorAll('#stock-user-coins, #re-user-coins, #crypto-user-coins, #sam-user-coins, #customs-user-coins, #boss-user-coins, #casino-user-coins, #companion-user-coins, #perk-user-coins');
          laptopCoinElements.forEach(el => { el.textContent = ui.coins.toString(); });
          audio.playClickSound();
          loginUI.showToast("💻 Booting VoxelBook Pro Laptop (Windows 11)...", "info", 2000);
        }
        return;
      }

      // 1. Eating food items
      if (activeBlockType === BlockType.APPLE || activeBlockType === BlockType.WHEAT || activeBlockType === BlockType.RICE || activeBlockType === BlockType.MANGO || activeBlockType === BlockType.MEAT) {
        if (player.hunger >= player.maxHunger && activeBlockType !== BlockType.MEAT) {
          let emoji = "🍎";
          if (activeBlockType === BlockType.WHEAT) emoji = "🌾";
          else if (activeBlockType === BlockType.RICE) emoji = "🍚";
          else if (activeBlockType === BlockType.MANGO) emoji = "🥭";
          loginUI.showToast(`${emoji} Hunger is already full!`, "info", 1500);
          return;
        }

        let restore = 6;
        let energyRestore = 0;
        let foodName = "Apple";
        let emoji = "🍎";
        if (activeBlockType === BlockType.WHEAT) { restore = 3; foodName = "Wheat"; emoji = "🌾"; }
        else if (activeBlockType === BlockType.RICE) { restore = 4; foodName = "Rice"; emoji = "🍚"; }
        else if (activeBlockType === BlockType.MANGO) { restore = 7; foodName = "Mango"; emoji = "🥭"; }
        else if (activeBlockType === BlockType.MEAT) { restore = 50; energyRestore = 50; foodName = "Raw Meat"; emoji = "🥩"; }

        player.hunger = Math.min(player.maxHunger, player.hunger + restore);
        if (energyRestore > 0) {
          player.entertainment = Math.min(player.maxEntertainment, player.entertainment + energyRestore);
        }
        audio.playClickSound();
        audio.playPlaceSound();
        
        loginUI.showToast(`${emoji} Yum! Delicious ${foodName} restored hunger!`, "success", 1500);
        
        // Spawn eating particles (crumbs!)
        for (let i = 0; i < 12; i++) {
          const rx = player.position.x + (Math.random() - 0.5) * 0.4;
          const ry = player.position.y + 1.4 + (Math.random() - 0.5) * 0.4;
          const rz2 = player.position.z + (Math.random() - 0.5) * 0.4;
          spawnBreakParticles(rx, ry, rz2, activeBlockType);
        }
        return;
      }

      // 2. Watering can action
      if (activeBlockType === BlockType.WATERING_CAN) {
        let targetX = hx;
        let targetY = hy;
        let targetZ = hz;
        let key = `${targetX},${targetY},${targetZ}`;
        
        if (!farmingManager.crops.has(key)) {
          targetY = hy + 1;
          key = `${targetX},${targetY},${targetZ}`;
        }

        if (farmingManager.crops.has(key)) {
          const success = farmingManager.waterCrop(targetX, targetY, targetZ);
          if (success) {
            loginUI.showToast("💧 Crop watered! Growth speed doubled!", "success", 1500);
          }
        } else {
          audio.playPlaceSound();
          const particleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
          const material = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
          for (let i = 0; i < 10; i++) {
            const mesh = new THREE.Mesh(particleGeo, material);
            mesh.position.set(hx + 0.5 + (Math.random() - 0.5) * 0.6, hy + 1.1 + Math.random() * 0.2, hz + 0.5 + (Math.random() - 0.5) * 0.6);
            scene.add(mesh);
            setTimeout(() => {
              scene.remove(mesh);
              particleGeo.dispose();
              material.dispose();
            }, 500);
          }
        }
        return;
      }

      const nx = rayResult.normal.x;
      const ny = rayResult.normal.y;
      const nz = rayResult.normal.z;

      const px = hx + nx;
      const py = hy + ny;
      const pz = hz + nz;

      // 3. Planting seeds
      if (activeBlockType === BlockType.APPLE_SEED || activeBlockType === BlockType.WHEAT_SEED || activeBlockType === BlockType.RICE_SEED || activeBlockType === BlockType.MANGO_SEED) {
        const success = farmingManager.plantSeed(px, py, pz, activeBlockType);
        if (success) {
          let seedName = "Apple Seed";
          let emoji = "🌱";
          if (activeBlockType === BlockType.WHEAT_SEED) seedName = "Wheat Seed";
          else if (activeBlockType === BlockType.RICE_SEED) seedName = "Rice Seed";
          else if (activeBlockType === BlockType.MANGO_SEED) seedName = "Mango Seed";
          loginUI.showToast(`${emoji} Planted ${seedName}!`, "success", 1500);
        } else {
          loginUI.showToast("❌ Can only plant seeds on Dirt or Grass blocks!", "error", 2000);
        }
        return;
      }

      // 4. Pet Spawn Eggs
      if (activeBlockType >= BlockType.SPAWN_DOG && activeBlockType <= BlockType.SPAWN_RAT) {
        let petType: any = 'dog';
        let petEmoji = '🐶';
        if (activeBlockType === BlockType.SPAWN_CAT) { petType = 'cat'; petEmoji = '🐱'; }
        else if (activeBlockType === BlockType.SPAWN_HORSE) { petType = 'horse'; petEmoji = '🐴'; }
        else if (activeBlockType === BlockType.SPAWN_UNICORN) { petType = 'unicorn'; petEmoji = '🦄'; }
        else if (activeBlockType === BlockType.SPAWN_BUFFALO) { petType = 'buffalo'; petEmoji = '🐃'; }
        else if (activeBlockType === BlockType.SPAWN_DONKEY) { petType = 'donkey'; petEmoji = '🫏'; }
        else if (activeBlockType === BlockType.SPAWN_RAT) { petType = 'rat'; petEmoji = '🐭'; }

        const pet = new Pet(petType, px, pz, true);
        pet.mesh.position.y = py;
        pet.position.y = py;
        scene.add(pet.mesh);
        pets.push(pet);

        audio.playClickSound();
        loginUI.showToast(`${petEmoji} Spawned a friendly tamed ${petType}!`, "success", 2000);

        const particleGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
        const material = new THREE.MeshBasicMaterial({ color: 0xcccccc });
        for (let i = 0; i < 15; i++) {
          const mesh = new THREE.Mesh(particleGeo, material);
          mesh.position.set(px + 0.5 + (Math.random() - 0.5) * 0.4, py + 0.4 + Math.random() * 0.4, pz + 0.5 + (Math.random() - 0.5) * 0.4);
          scene.add(mesh);
          setTimeout(() => {
            scene.remove(mesh);
            particleGeo.dispose();
            material.dispose();
          }, 600);
        }
        return;
      }

      // Player AABB Bounding Box collision check
      const playerMinX = player.position.x - 0.3;
      const playerMaxX = player.position.x + 0.3;
      const playerMinY = player.position.y;
      const playerMaxY = player.position.y + 1.8;
      const playerMinZ = player.position.z - 0.3;
      const playerMaxZ = player.position.z + 0.3;

      const blockMinX = px;
      const blockMaxX = px + 1;
      const blockMinY = py;
      const blockMaxY = py + 1;
      const blockMinZ = pz;
      const blockMaxZ = pz + 1;

      const intersectsPlayer = (
        playerMinX < blockMaxX && playerMaxX > blockMinX &&
        playerMinY < blockMaxY && playerMaxY > blockMinY &&
        playerMinZ < blockMaxZ && playerMaxZ > blockMinZ
      );

      // Use the activeBlockType variable declared at the beginning of the block

      if (!intersectsPlayer || activeBlockType === BlockType.WATER || activeBlockType === BlockType.CANDLE || activeBlockType === BlockType.TORCH || activeBlockType === BlockType.TIME_BOMB) {
        if (activeBlockType === BlockType.TIME_BOMB) {
          world.setBlock(px, py, pz, BlockType.TIME_BOMB);
          audio.playPlaceSound();
          ui.consumeItemFromActiveSlot();
          pendingBombPos = { x: px, y: py, z: pz };
          const modal = document.getElementById('bomb-range-modal')!;
          modal.classList.remove('hidden');
          ui.setLockStatus(false, true);
          if (document.pointerLockElement === document.body) {
            document.exitPointerLock();
          }
          return;
        }

        world.setBlock(px, py, pz, activeBlockType);
        if (currentGameState === GameModeState.STORY_8_18 && storyManager) {
          storyManager.onBlockPlaced(activeBlockType);
        }
        player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 5.0);
        audio.playPlaceSound();
        ui.consumeItemFromActiveSlot();

        if (activeBlockType === BlockType.ELEVATOR_PULLEY) {
          const pulleyPos = new THREE.Vector3(px, py, pz);
          const elevator = new ElevatorPulley(scene, pulleyPos, world);
          activeElevators.push(elevator);
        }

        if (activeBlockType === BlockType.NAME_PLATE) {
          const playerYaw = camera.rotation.y;
          const angle = playerYaw + Math.PI;
          const npDesign = ui.currentNameplateDesign;
          const npData: NameplateData = {
            x: px,
            y: py,
            z: pz,
            text: npDesign.text,
            shape: npDesign.shape,
            width: npDesign.width,
            height: npDesign.height,
            thickness: npDesign.thickness,
            angle,
            textColor: npDesign.textColor,
            bgColor: npDesign.bgColor
          };
          const np = new NamePlate(scene, npData);
          activeNameplates.push(np);
        }

        let vehicleType: 'bulldozer' | 'sports_car' | 'helicopter' | 'tank' | 'boat' | 'airplane' | 'submarine' | null = null;
        if (activeBlockType === BlockType.SPAWN_BULLDOZER) vehicleType = 'bulldozer';
        if (activeBlockType === BlockType.SPAWN_SPORTS_CAR) vehicleType = 'sports_car';
        if (activeBlockType === BlockType.SPAWN_HELICOPTER) vehicleType = 'helicopter';
        if (activeBlockType === BlockType.SPAWN_TANK) vehicleType = 'tank';
        if (activeBlockType === BlockType.SPAWN_BOAT) vehicleType = 'boat';
        if (activeBlockType === BlockType.SPAWN_AIRPLANE) vehicleType = 'airplane';
        if (activeBlockType === BlockType.SPAWN_SUBMARINE) vehicleType = 'submarine';

        if (vehicleType) {
          const vehiclePos = new THREE.Vector3(px, py + 0.15, pz);
          const vehicle = new ConstructionVehicle(scene, vehiclePos, vehicleType);
          activeConstructionVehicles.push(vehicle);
          
          // Clear spawn block automatically so it doesn't obstruct vehicle physics
          setTimeout(() => {
            world.setBlock(px, py, pz, BlockType.AIR);
          }, 40);
        }

        if (activeBlockType === BlockType.SPAWN_SPACEX_ROCKET) {
          spaceRocket.position.set(px, py + 1.0, pz);
          spaceRocket.mesh.position.copy(spaceRocket.position);
          spaceRocket.launchPadMesh.position.copy(spaceRocket.position);
          spaceRocket.stageState = 'IDLE';
          (window as any).loginUI?.showToast("🚀 SpaceX Saturn V Rocket Spawned!", "success", 2500);
          setTimeout(() => { world.setBlock(px, py, pz, BlockType.AIR); }, 40);
        }

        if (activeBlockType === BlockType.SPAWN_ALIEN_UFO) {
          audio.playUfoBeamSound();
          const ufoGroup = new THREE.Group();
          const discMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
          const domeMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8 });
          const beamMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35, side: THREE.DoubleSide });

          const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 1.0, 16), discMat);
          ufoGroup.add(disc);

          const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
          dome.position.y = 0.5;
          ufoGroup.add(dome);

          const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 20, 16, 1, true), beamMat);
          beam.position.y = -10;
          beam.rotation.x = Math.PI;
          ufoGroup.add(beam);

          ufoGroup.position.set(px, py + 12.0, pz);
          scene.add(ufoGroup);
          (window as any).loginUI?.showToast("🛸 Flying Saucer Alien UFO Spawned!", "success", 2500);
          setTimeout(() => { world.setBlock(px, py, pz, BlockType.AIR); }, 40);
        }

        // Spawn a beautiful 3D blocky splash particle effect for water placement!
        if (activeBlockType === BlockType.WATER) {
          for (let i = 0; i < 15; i++) {
            const rx = px + 0.5 + (Math.random() - 0.5) * 0.4;
            const ry = py + 0.5 + (Math.random() - 0.5) * 0.4;
            const rz2 = pz + 0.5 + (Math.random() - 0.5) * 0.4;
            spawnBreakParticles(rx, ry, rz2, BlockType.WATER);
          }
        }
      }
    }
  }
}

window.addEventListener('mousedown', (e) => {
  if (e.button === 0) isMouseDown = true;
  if (e.button === 2) {
    const activeBlockType = ui.getActiveBlock();
    if (activeBlockType === BlockType.SNIPER || activeBlockType === BlockType.RPG || activeBlockType === BlockType.LASER_RIFLE) {
      isZoomed = true;
      camera.fov = (activeBlockType === BlockType.SNIPER) ? 15 : 22;
      camera.updateProjectionMatrix();
      const scopeElem = document.getElementById('sniper-scope');
      if (scopeElem) scopeElem.style.display = 'flex';
      return; // Do not trigger default placement
    }
  }
  triggerGameAction(e.button);
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) isMouseDown = false;
  if (e.button === 2 && isZoomed) {
    isZoomed = false;
    camera.fov = 75;
    camera.updateProjectionMatrix();
    const scopeElem = document.getElementById('sniper-scope');
    if (scopeElem) scopeElem.style.display = 'none';
  }
});

window.addEventListener('contextmenu', e => e.preventDefault());

// 8. Settings, Options, and Respawn buttons binding
ui.onPlay(() => {
  if (player.isDead) return;
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (!isTouch) {
    document.body.requestPointerLock();
  }
});

ui.onSettingsChange(() => {
  player.gravity = ui.settings.gravity;
  
  if (player.flyMode !== ui.settings.flyMode) {
    player.flyMode = ui.settings.flyMode;
  }

  updateFogDistance();

  const forceRebuild = (window as any)._forceWorldRebuild === true;
  if (forceRebuild || world.seed !== ui.settings.seed) {
    (window as any)._forceWorldRebuild = false;
    scene.remove(player.mesh);
    zombies.forEach(z => scene.remove(z.mesh));
    villagers.forEach(v => scene.remove(v.mesh));

    world.dispose();
    world = new World(scene, ui.settings.seed);
    if (mpManager) {
      world.onBlockChanged = handleBlockChange;
      mpManager.setWorld(world);
    }
    if (farmingManager) {
      farmingManager.setWorld(world);
    }
    if (aquaticManager) {
      aquaticManager.clearAll();
    }
    aquaticManager = new AquaticManager(scene, world);
    
    (player as any).world = world;
    scene.add(player.mesh);
    
    // Recreate zombies
    zombies.length = 0;
    for (let i = 0; i < 5; i++) {
      const z = new Zombie();
      scene.add(z.mesh);
      zombies.push(z);
    }

    // Recreate villagers (200)
    villagers.length = 0;
    for (let i = 0; i < 200; i++) {
      const v = new Villager();
      scene.add(v.mesh);
      villagers.push(v);
    }

    // Clean up and recreate pets
    pets.forEach(p => scene.remove(p.mesh));
    pets.length = 0;
    petTypes.forEach((type) => {
      const p = new Pet(type, 0, 0, false);
      scene.add(p.mesh);
      pets.push(p);
    });

    // Synchronously generate initial spawn area chunks
    world.generateSpawnChunks();
    player.spawnAtSurface(0, 0);

    loginUI.showToast("🌍 World successfully regenerated with new seed!", "success", 2500);

    // Position pets back in village zone after chunk reload
    pets.forEach((p) => {
      const rx = Math.floor(118 + Math.random() * 64);
      const rz2 = Math.floor(118 + Math.random() * 64);
      const ry = findSurfaceY(rx, rz2, 37);
      p.position.set(rx, ry, rz2);
      p.mesh.position.copy(p.position);
      p.velocity.set(0, 0, 0);
    });
    
    // Zombies back in zombie zone
    zombies.forEach((z) => {
      const tier = (z as any).tier;
      if (tier === 'maha' || tier === 'raja') return;
      const rx = Math.floor(-98 + Math.random() * 85);
      const rz2 = Math.floor(12 + Math.random() * 85);
      const ry = findSurfaceY(rx, rz2, 37);
      z.position.set(rx, ry, rz2);
      z.mesh.position.copy(z.position);
      (z as any).velocity?.set(0, 0, 0);
    });

    // Villagers back in village zone
    villagers.forEach((v) => {
      const rx = Math.floor(122 + Math.random() * 56);
      const rz2 = Math.floor(122 + Math.random() * 56);
      const ry = findSurfaceY(rx, rz2, 37);
      v.position.set(rx, ry, rz2);
      v.mesh.position.copy(v.position);
      (v as any).velocity?.set(0, 0, 0);
    });
  }
});

let _cachedPhoneOverlay: HTMLElement | null = null;
let _cachedYtScreen: HTMLElement | null = null;
let _cachedYtPlayer: HTMLElement | null = null;
let _cachedSniperScope: HTMLElement | null = null;

// Bind Respawn Button Click
const deathOverlay = document.getElementById('death-overlay')!;
const respawnBtn = document.getElementById('respawn-btn')!;
respawnBtn.addEventListener('click', () => {
  audio.playClickSound();

  // Reset player variables
  player.health = player.maxHealth;
  player.hunger = player.maxHunger;
  player.isDead = false;
  
  // Hide death screen
  deathOverlay.classList.add('hidden');

  // Respawn entities - zombies back to zombie zone
  player.spawnAtSurface(0, 0);
  zombies.forEach((z) => {
    const tier = (z as any).tier;
    if (tier === 'maha' || tier === 'raja') return; // Bosses stay where they are
    const rx = Math.floor(-98 + Math.random() * 85);
    const rz2 = Math.floor(12 + Math.random() * 85);
    const ry = findSurfaceY(rx, rz2, 37);
    z.position.set(rx, ry, rz2);
    z.mesh.position.copy(z.position);
    (z as any).velocity?.set(0, 0, 0);
    (z as any).questWasDead = false;
    if (typeof (z as any).isDead !== 'undefined') (z as any).isDead = false;
    if ((z as any).mesh) (z as any).mesh.visible = true;
  });

  // Villagers back to village zone
  villagers.forEach((v) => {
    const rx = Math.floor(122 + Math.random() * 56);
    const rz2 = Math.floor(122 + Math.random() * 56);
    const ry = findSurfaceY(rx, rz2, 37);
    v.position.set(rx, ry, rz2);
    v.mesh.position.copy(v.position);
    (v as any).velocity?.set(0, 0, 0);
    v.isDead = false;
    v.health = v.maxHealth;
  });

  // Pets back to village zone
  pets.forEach((p) => {
    const rx = Math.floor(118 + Math.random() * 64);
    const rz2 = Math.floor(118 + Math.random() * 64);
    const ry = findSurfaceY(rx, rz2, 37);
    p.position.set(rx, ry, rz2);
    p.mesh.position.copy(p.position);
    p.mesh.visible = true;
    p.velocity.set(0, 0, 0);
    p.targetZombie = null;
    p.mode = 'FOLLOW';
    p.isTamed = false;
  });

  // Reset Quest Progress
  questExploreCompleted = false;
  questZombiesCount = 0;
  questZombiesCompleted = false;
  questDiamondsCount = 0;
  questDiamondsCompleted = false;
  questAllCompleted = false;
  ui.updateQuestExplore(55, false);
  ui.updateQuestZombies(0, false);
  ui.updateQuestDiamonds(0, false);
  const victoryBanner = document.getElementById('quest-victory');
  if (victoryBanner) victoryBanner.classList.add('hidden');

  // Request pointer lock to resume
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (!isTouch) {
    document.body.requestPointerLock();
  }
});

// Confirm Bomb Range Button Listener
document.getElementById('confirm-bomb-range-btn')!.addEventListener('click', () => {
  audio.playClickSound();
  const slider = document.getElementById('bomb-range-slider') as HTMLInputElement;
  const range = parseInt(slider.value);
  
  if (pendingBombPos) {
    activeRemoteBombs.push({
      x: pendingBombPos.x,
      y: pendingBombPos.y,
      z: pendingBombPos.z,
      range
    });
    pendingBombPos = null;
    loginUI.showToast(`💣 Bomb set with radius of ${range} blocks!`, "success", 2000);
  }

  document.getElementById('bomb-range-modal')!.classList.add('hidden');
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (!isTouch) {
    document.body.requestPointerLock();
  }
});

// Mobile Phone App Call Hospital/Police Listeners
document.getElementById('phone-call-hospital')!.addEventListener('click', () => {
  audio.playClickSound();
  loginUI.showToast("📞 Ringing Hospital (108)...", "info", 1800);
  
  setTimeout(() => {
    // Spawn Doctor Villager
    const doc = new Villager();
    doc.position.copy(player.position).add(new THREE.Vector3((Math.random() - 0.5) * 6, 0.5, (Math.random() - 0.5) * 6));
    doc.mesh.position.copy(doc.position);
    doc.mesh.name = "doctor";
    
    // Change robe to white doctor coat
    doc.mesh.traverse(child => {
      if (child instanceof THREE.Mesh) {
        if (child.material && (child.material as any).color) {
          if ((child.material as any).color.getHex() === 0x78350f) {
            child.material = new THREE.MeshLambertMaterial({ color: 0xffffff });
          }
        }
      }
    });
    
    scene.add(doc.mesh);
    villagers.push(doc);
    loginUI.showToast("🚑 Ambulance dispatched! Doctor has arrived!", "success", 2500);
    
    // Slide phone back down
    document.getElementById('mobile-phone-overlay')!.classList.remove('active');
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (!isTouch) {
      document.body.requestPointerLock();
    }
  }, 2000);
});

document.getElementById('phone-call-police')!.addEventListener('click', () => {
  audio.playClickSound();
  loginUI.showToast("🚓 SWAT Dispatch: Police Van heading your way (100)!", "success", 2500);
  
  // Spawn police van 35 blocks away at a random angle
  const angle = Math.random() * Math.PI * 2;
  const spawnDistance = 35.0;
  const spawnX = Math.round(player.position.x + Math.cos(angle) * spawnDistance);
  const spawnZ = Math.round(player.position.z + Math.sin(angle) * spawnDistance);
  
  // Find ground Y
  let spawnY = 63;
  while (spawnY > 1 && !world.isSolid(spawnX, spawnY, spawnZ)) {
    spawnY--;
  }
  
  const startPos = new THREE.Vector3(spawnX, spawnY + 1.0, spawnZ);
  const van = new PoliceVan(scene, startPos, activeRockets);
  activePoliceVans.push(van);

  // Slide phone back down
  document.getElementById('mobile-phone-overlay')!.classList.remove('active');
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (!isTouch) {
    document.body.requestPointerLock();
  }
});

// --- Mobile Phone App Handlers & Multi-Screen Navigation ---

// --- Camera & Photo Gallery App State ---
let isCameraAppOpen = false;
let selfieRenderer: THREE.WebGLRenderer | null = null;
let selfieCamera: THREE.PerspectiveCamera | null = null;
let savedPhotoDataUrl: string | null = null;
let phoneCameraMode: 'front' | 'back' = 'front';

// Drone App State
let isDroneAppOpen = false;
let droneRenderer: THREE.WebGLRenderer | null = null;
let droneCamera: THREE.PerspectiveCamera | null = null;
let droneMesh: THREE.Group | null = null;
let dronePosition = new THREE.Vector3();
let droneYaw = 0;
let dronePitch = -0.3;
let dronePropellerRotation = 0;

// Helper to close phone overlay and regain pointer lock
function closePhoneOverlay() {
  const phone = document.getElementById('mobile-phone-overlay')!;
  phone.classList.remove('active');
  phone.classList.remove('landscape');
  isCameraAppOpen = false;
  isDroneAppOpen = false;
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (!isTouch) {
    document.body.requestPointerLock();
  }
}

// Phone Home Button Listener: navigates back to Home screen or slides phone down
document.getElementById('phone-home-btn')!.addEventListener('click', () => {
  audio.playClickSound();
  const homeScreen = document.getElementById('phone-home-screen')!;
  const vehiclesScreen = document.getElementById('phone-vehicles-screen')!;
  const messagesScreen = document.getElementById('phone-messages-screen')!;
  const youtubeScreen = document.getElementById('phone-youtube-screen')!;
  const cameraScreen = document.getElementById('phone-camera-screen')!;
  const galleryScreen = document.getElementById('phone-gallery-screen')!;
    const skinScreen = document.getElementById('phone-skin-screen')!;
    const musicScreen = document.getElementById('phone-music-screen')!;

    const droneScreen = document.getElementById('phone-drone-screen')!;

    const iframe = document.getElementById('yt-iframe') as HTMLIFrameElement;
    if (iframe) iframe.src = "";

    const musicIframe = document.getElementById('music-iframe') as HTMLIFrameElement;
    if (musicIframe) musicIframe.src = "";

    const vinyl = document.getElementById('music-vinyl');
    if (vinyl) vinyl.style.animationPlayState = 'paused';

    const visualizerBars = document.querySelectorAll('#music-visualizer .music-bar');
    visualizerBars.forEach(bar => {
      (bar as HTMLElement).style.animationPlayState = 'paused';
    });

    isCameraAppOpen = false;
    isDroneAppOpen = false;

    if (homeScreen.style.display === 'none') {
      // Go back to home screen
      homeScreen.style.display = 'flex';
      vehiclesScreen.style.display = 'none';
      messagesScreen.style.display = 'none';
      youtubeScreen.style.display = 'none';
      cameraScreen.style.display = 'none';
      galleryScreen.style.display = 'none';
      skinScreen.style.display = 'none';
      musicScreen.style.display = 'none';
      droneScreen.style.display = 'none';

      // Restore portrait view layout
      document.getElementById('mobile-phone-overlay')!.classList.remove('landscape');

    // Reset YouTube view
    document.getElementById('yt-list-view')!.style.display = 'flex';
    document.getElementById('yt-player-view')!.style.display = 'none';
    document.getElementById('yt-back-btn')!.style.display = 'none';
    document.getElementById('yt-search-container')!.style.display = 'flex';
  } else {
    // Close phone
    document.getElementById('mobile-phone-overlay')!.classList.remove('landscape');
    closePhoneOverlay();
  }
});

// App Click: Vehicles
document.getElementById('phone-app-vehicles')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-vehicles-screen')!.style.display = 'flex';
});

// App Click: YouTube
document.getElementById('phone-app-youtube')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-youtube-screen')!.style.display = 'flex';
});

// Initialize Selfie Camera & Renderer when Camera App opens
function initSelfieCamera() {
  const canvas = document.getElementById('phone-camera-canvas') as HTMLCanvasElement;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = rect.width || 180;
  const height = rect.height || 220;

  canvas.width = width;
  canvas.height = height;

  if (!selfieCamera) {
    selfieCamera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
  }

  if (!selfieRenderer) {
    selfieRenderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      preserveDrawingBuffer: true
    });
  }
  selfieRenderer.setSize(width, height);
}

// App Click: Camera
document.getElementById('phone-app-camera')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-camera-screen')!.style.display = 'flex';

  isCameraAppOpen = true;

  setTimeout(() => {
    initSelfieCamera();
  }, 50);
});

// Camera: Shutter Click (Take Photo)
document.getElementById('phone-camera-shutter')!.addEventListener('click', () => {
  if (!isCameraAppOpen || !selfieRenderer) return;

  audio.playClickSound();
  
  const flash = document.getElementById('phone-camera-flash')!;
  flash.style.display = 'block';
  setTimeout(() => {
    flash.style.display = 'none';
  }, 100);

  const canvas = document.getElementById('phone-camera-canvas') as HTMLCanvasElement;
  if (canvas) {
    savedPhotoDataUrl = canvas.toDataURL('image/png');
    
    const thumb = document.getElementById('phone-camera-gallery-thumb')!;
    thumb.style.backgroundImage = `url(${savedPhotoDataUrl})`;
    thumb.innerHTML = ""; // clear emoji

    loginUI.showToast("📸 Photo saved to gallery!", "success", 2000);
  }
});

// Camera: Open Gallery Thumbnail Click
document.getElementById('phone-camera-gallery-thumb')!.addEventListener('click', () => {
  audio.playClickSound();
  isCameraAppOpen = false;

  document.getElementById('phone-camera-screen')!.style.display = 'none';
  document.getElementById('phone-gallery-screen')!.style.display = 'flex';

  const galleryImg = document.getElementById('phone-gallery-img') as HTMLImageElement;
  const galleryEmpty = document.getElementById('phone-gallery-empty')!;

  if (savedPhotoDataUrl) {
    galleryImg.src = savedPhotoDataUrl;
    galleryImg.style.display = 'block';
    galleryEmpty.style.display = 'none';
  } else {
    galleryImg.style.display = 'none';
    galleryEmpty.style.display = 'block';
  }
});

// Gallery: Back to Camera
document.getElementById('gallery-back-btn')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-gallery-screen')!.style.display = 'none';
  document.getElementById('phone-camera-screen')!.style.display = 'flex';

  isCameraAppOpen = true;
});

// Camera: Rotate View (Toggle Front / Rear Camera)
document.getElementById('phone-camera-rotate')!.addEventListener('click', () => {
  audio.playClickSound();
  phoneCameraMode = (phoneCameraMode === 'front') ? 'back' : 'front';
  loginUI.showToast(`🔄 Switched to ${phoneCameraMode === 'front' ? 'Front (Selfie)' : 'Rear'} Camera`, "success", 1500);
});

// Initialize Drone Camera & Renderer
function initDroneCamera() {
  const canvas = document.getElementById('phone-drone-canvas') as HTMLCanvasElement;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = rect.width || 180;
  const height = rect.height || 180;

  canvas.width = width;
  canvas.height = height;

  if (!droneCamera) {
    droneCamera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
  }

  if (!droneRenderer) {
    droneRenderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: false,
      preserveDrawingBuffer: false
    });
    droneRenderer.setSize(width, height);
  }
}

// Function to build/spawn drone visual mesh in the main scene
function spawnDroneInScene() {
  if (droneMesh) {
    scene.remove(droneMesh);
  }

  droneMesh = new THREE.Group();
  
  // Materials
  const blackMat = new THREE.MeshLambertMaterial({ color: 0x18181b }); // Matte black carbon fiber
  const roseMat = new THREE.MeshLambertMaterial({ color: 0xfb7185 });  // Cyber pink trim
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.8, roughness: 0.2 }); // Chrome landing gear
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });   // Cyan glowing camera lens

  // 1. Sleek aerodynamic center fuselage pod
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.6), blackMat);
  fuselage.position.y = 0.1;
  droneMesh.add(fuselage);

  // Fuselage top accent shield
  const topShield = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.45), roseMat);
  topShield.position.set(0, 0.21, 0.02);
  droneMesh.add(topShield);

  // 2. High-detail diagonal arm beams (cylindrical brackets)
  const armLength = 0.55;
  const armAngles = [Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4];
  
  armAngles.forEach((angle) => {
    // Structural bar
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, armLength), blackMat);
    bar.rotation.x = Math.PI / 2;
    bar.rotation.z = angle;
    
    // Position offset from center
    const bx = Math.sin(angle) * (armLength / 2);
    const bz = Math.cos(angle) * (armLength / 2);
    bar.position.set(bx, 0.1, bz);
    
    droneMesh!.add(bar);

    // Motor mounts at arm tips
    const tx = Math.sin(angle) * armLength;
    const tz = Math.cos(angle) * armLength;
    
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12), silverMat);
    motor.position.set(tx, 0.12, tz);
    droneMesh!.add(motor);

    // Tiny glowing LED navigators on arm tips
    const isFront = tz < 0;
    const ledColor = isFront ? 0xef4444 : 0x22c55e; // red on front, green on back
    const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), ledMat);
    led.position.set(tx, 0.05, tz);
    droneMesh!.add(led);
  });

  // 3. Lightweight landing gear/skids
  const skidL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.7), blackMat);
  skidL.position.set(-0.25, -0.15, 0);
  droneMesh.add(skidL);

  const skidR = skidL.clone();
  skidR.position.x = 0.25;
  droneMesh.add(skidR);

  // Metal strut supports linking skids to body
  const strutF_L = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26), silverMat);
  strutF_L.position.set(-0.2, -0.05, 0.2);
  strutF_L.rotation.z = -Math.PI / 12;
  droneMesh.add(strutF_L);

  const strutF_R = strutF_L.clone();
  strutF_R.position.x = 0.2;
  strutF_R.rotation.z = Math.PI / 12;
  droneMesh.add(strutF_R);

  const strutB_L = strutF_L.clone();
  strutB_L.position.z = -0.2;
  droneMesh.add(strutB_L);

  const strutB_R = strutF_R.clone();
  strutB_R.position.z = -0.2;
  droneMesh.add(strutB_R);

  // 4. Inbuilt Camera Gimbal on front nose
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), silverMat);
  gimbal.position.set(0, 0.02, -0.32);
  droneMesh.add(gimbal);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06), glassMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0.02, -0.40);
  droneMesh.add(lens);

  // 5. Two-blade aerodynamic props at each corner
  const propGeo = new THREE.BoxGeometry(0.36, 0.01, 0.03);
  const propMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });

  const offset = 0.55;
  const positions = [
    [offset * Math.sin(Math.PI/4), 0.19, offset * Math.cos(Math.PI/4)],
    [offset * Math.sin(-Math.PI/4), 0.19, offset * Math.cos(-Math.PI/4)],
    [offset * Math.sin(3*Math.PI/4), 0.19, offset * Math.cos(3*Math.PI/4)],
    [offset * Math.sin(-3*Math.PI/4), 0.19, offset * Math.cos(-3*Math.PI/4)]
  ];

  positions.forEach((pos, idx) => {
    const p = new THREE.Mesh(propGeo, propMat);
    p.position.set(pos[0], pos[1], pos[2]);
    p.name = "propeller_" + idx;
    droneMesh!.add(p);
  });

  // Start position: in front of player
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();

  dronePosition.copy(player.position).add(dir.multiplyScalar(3)).add(new THREE.Vector3(0, 2, 0));
  droneYaw = player.camera.rotation.y;
  dronePitch = -0.25;

  droneMesh.position.copy(dronePosition);
  scene.add(droneMesh);

  loginUI.showToast("🚁 Drone deployed in world!", "success", 1500);
}

// App Click: Drone
document.getElementById('phone-app-drone')!.addEventListener('click', () => {
  audio.playClickSound();
  
  // Convert mobile view to centered landscape layout
  document.getElementById('mobile-phone-overlay')!.classList.add('landscape');
  
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-drone-screen')!.style.display = 'flex';

  isDroneAppOpen = true;

  setTimeout(() => {
    initDroneCamera();
    if (!droneMesh) {
      spawnDroneInScene();
    }
  }, 50);
});

// Spawn/Despawn Drone Toggle Button Click
document.getElementById('drone-toggle-spawn')!.addEventListener('click', () => {
  audio.playClickSound();
  const btn = document.getElementById('drone-toggle-spawn')!;
  if (droneMesh) {
    scene.remove(droneMesh);
    droneMesh = null;
    btn.innerText = "SPAWN DRONE";
    loginUI.showToast("🛑 Drone recalled to pocket!", "info", 1500);
  } else {
    spawnDroneInScene();
    btn.innerText = "RECALL DRONE";
  }
});

// Drone Manual HUD buttons
document.getElementById('drone-btn-up')!.addEventListener('click', () => {
  if (droneMesh) {
    audio.playClickSound();
    dronePosition.y += 1.0;
  }
});
document.getElementById('drone-btn-down')!.addEventListener('click', () => {
  if (droneMesh) {
    audio.playClickSound();
    dronePosition.y = Math.max(1.0, dronePosition.y - 1.0);
  }
});

// Drone Weapons Payload Actions
document.getElementById('drone-shoot-ak47')!.addEventListener('click', () => {
  if (!droneMesh) {
    loginUI.showToast("⚠️ Deploy a drone first!", "info", 1500);
    return;
  }

  // Play AK fire sound
  audio.playAKFireSound();

  // Find a target zombie in front of the drone
  let targetZombie: any = null;
  let minDistance = 25.0; // max range

  zombies.forEach(z => {
    if (z.isDead) return;
    const dist = z.position.distanceTo(dronePosition);
    if (dist < minDistance) {
      targetZombie = z;
      minDistance = dist;
    }
  });

  // Calculate firing vectors (either towards zombie or straight ahead)
  const forwardX = -Math.sin(droneYaw);
  const forwardZ = -Math.cos(droneYaw);
  const startMuzzle = dronePosition.clone().add(new THREE.Vector3(0, -0.1, -0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), droneYaw));
  
  let targetPoint = dronePosition.clone().add(new THREE.Vector3(forwardX * 20.0, -2.0, forwardZ * 20.0));
  
  if (targetZombie) {
    targetPoint.copy(targetZombie.position).add(new THREE.Vector3(0, 0.8, 0));
    
    // Apply damage and knockback to zombie
    const dir = new THREE.Vector3().subVectors(targetZombie.position, dronePosition).normalize();
    dir.y = 0.15;
    targetZombie.takeDamage(15, dir.multiplyScalar(1.2)); // 15 damage per shot
    loginUI.showToast("💥 Hit Target Zombie!", "success", 1000);
  } else {
    loginUI.showToast("🔫 Fired shots into the air!", "info", 1000);
  }

  // Draw tracer line mesh
  const linePoints = [startMuzzle, targetPoint];
  const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95 }); // yellow tracer
  const line = new THREE.Line(lineGeo, lineMat);
  scene.add(line);

  // Fade out tracer line
  const startT = performance.now();
  const fadeInterval = setInterval(() => {
    const elapsed = (performance.now() - startT) / 100.0;
    if (elapsed >= 1.0) {
      scene.remove(line);
      lineGeo.dispose();
      lineMat.dispose();
      clearInterval(fadeInterval);
    } else {
      lineMat.opacity = 0.95 * (1.0 - elapsed);
    }
  }, 16);
});

// KeyF Tactical LED Flashlight Toggle
window.addEventListener('keydown', (e) => {
  if ((e.code === 'KeyF' || e.key === 'f' || e.key === 'F') && !e.repeat) {
    (window as any).flashlightActive = !(window as any).flashlightActive;
    audio.playClickSound();
    (window as any).loginUI?.showToast(
      (window as any).flashlightActive ? "🔦 TACTICAL FLASHLIGHT ON" : "🔦 FLASHLIGHT OFF",
      "info",
      2000
    );
  }
});

document.getElementById('drone-drop-bomb')!.addEventListener('click', () => {
  if (!droneMesh) {
    loginUI.showToast("⚠️ Deploy a drone first!", "info", 1500);
    return;
  }

  audio.playClickSound();

  // Find ground directly below the drone
  const bx = Math.round(dronePosition.x);
  const bz = Math.round(dronePosition.z);
  let by = Math.floor(dronePosition.y - 1.0);
  while (by > 1 && !world.isSolid(bx, by, bz)) {
    by--;
  }

  // Place a Time Bomb on the ground
  const targetY = by + 1;
  world.setBlock(bx, targetY, bz, BlockType.TIME_BOMB);
  
  // Register the bomb in the active remote/timed bombs list with a default range of 5 blocks
  activeRemoteBombs.push({
    x: bx,
    y: targetY,
    z: bz,
    range: 5
  });

  if (mpManager) {
    mpManager.sendBlockChange(bx, targetY, bz, BlockType.TIME_BOMB);
  }

  loginUI.showToast("💣 Time Bomb dropped & armed! Use Detonator to blast!", "success", 2000);
});

document.getElementById('drone-self-destruct')!.addEventListener('click', () => {
  if (!droneMesh) {
    loginUI.showToast("⚠️ Deploy a drone first!", "info", 1500);
    return;
  }

  // Self destruct payload explosion
  const blastPos = dronePosition.clone();
  triggerExplosionOfRadius(blastPos, 100.0); // Extreme 100-block blast radius!

  // Remove drone
  scene.remove(droneMesh);
  droneMesh = null;

  const btn = document.getElementById('drone-toggle-spawn')!;
  btn.innerText = "SPAWN DRONE";

  loginUI.showToast("☣️ DRONE SELF DESTRUCTED!", "error", 2000);
});

// App Click: VoxelSkin (Customization)
document.getElementById('phone-app-skin')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-skin-screen')!.style.display = 'flex';

  // Populate UI inputs with current player customization state
  (document.getElementById('skin-name-input') as HTMLInputElement).value = player.customization.name;
  (document.getElementById('skin-gender-select') as HTMLSelectElement).value = player.customization.gender;
  (document.getElementById('skin-tone-select') as HTMLSelectElement).value = '0x' + player.customization.skinColor.toString(16).toLowerCase();
  (document.getElementById('skin-mouth-select') as HTMLSelectElement).value = player.customization.mouthType;
  (document.getElementById('skin-eye-select') as HTMLSelectElement).value = '0x' + player.customization.eyeColor.toString(16).toLowerCase();
  (document.getElementById('skin-hair-select') as HTMLSelectElement).value = '0x' + player.customization.hairColor.toString(16).toLowerCase();
  (document.getElementById('skin-shirt-select') as HTMLSelectElement).value = '0x' + player.customization.shirtColor.toString(16).toLowerCase();
  (document.getElementById('skin-pants-select') as HTMLSelectElement).value = '0x' + player.customization.pantsColor.toString(16).toLowerCase();
  (document.getElementById('skin-shoes-select') as HTMLSelectElement).value = '0x' + (player.customization.shoesColor || 0x1e293b).toString(16).toLowerCase();
  (document.getElementById('skin-glasses-select') as HTMLSelectElement).value = player.customization.glassesType || 'none';
  (document.getElementById('skin-back-select') as HTMLSelectElement).value = player.customization.backAccessory || 'none';
  (document.getElementById('skin-beard-select') as HTMLSelectElement).value = player.customization.beardType || 'none';
  (document.getElementById('skin-aura-select') as HTMLSelectElement).value = player.customization.auraType || 'none';
  
  const hatToggle = document.getElementById('skin-hat-toggle') as HTMLSelectElement;
  hatToggle.value = player.customization.hasCap ? 'yes' : 'no';
  
  const optionsContainer = document.getElementById('skin-hat-options-container')!;
  if (player.customization.hasCap) {
    optionsContainer.style.display = 'flex';
  } else {
    optionsContainer.style.display = 'none';
  }

  (document.getElementById('skin-hat-type') as HTMLSelectElement).value = player.customization.capType;
  (document.getElementById('skin-hat-color') as HTMLSelectElement).value = '0x' + player.customization.capColor.toString(16).toLowerCase();
});

// Wear Hat Toggle Listener
document.getElementById('skin-hat-toggle')!.addEventListener('change', (e) => {
  const select = e.target as HTMLSelectElement;
  const container = document.getElementById('skin-hat-options-container')!;
  if (select.value === 'yes') {
    container.style.display = 'flex';
  } else {
    container.style.display = 'none';
  }
});

// Preset Buttons Handler
document.querySelectorAll('.skin-preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const preset = btn.getAttribute('data-preset');
    audio.playClickSound();

    if (preset === 'steve') {
      (document.getElementById('skin-name-input') as HTMLInputElement).value = "Steve";
      (document.getElementById('skin-gender-select') as HTMLSelectElement).value = "male";
      (document.getElementById('skin-tone-select') as HTMLSelectElement).value = "0xffdbac";
      (document.getElementById('skin-shirt-select') as HTMLSelectElement).value = "0x008080";
      (document.getElementById('skin-pants-select') as HTMLSelectElement).value = "0x3333cc";
      (document.getElementById('skin-shoes-select') as HTMLSelectElement).value = "0x1e293b";
      (document.getElementById('skin-glasses-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-back-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-beard-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-aura-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-hat-toggle') as HTMLSelectElement).value = "no";
      (document.getElementById('skin-hat-options-container') as HTMLElement).style.display = 'none';
    } else if (preset === 'ninja') {
      (document.getElementById('skin-name-input') as HTMLInputElement).value = "Shadow Ninja";
      (document.getElementById('skin-gender-select') as HTMLSelectElement).value = "male";
      (document.getElementById('skin-tone-select') as HTMLSelectElement).value = "0x8d5524";
      (document.getElementById('skin-shirt-select') as HTMLSelectElement).value = "0x111827";
      (document.getElementById('skin-pants-select') as HTMLSelectElement).value = "0x1f2937";
      (document.getElementById('skin-shoes-select') as HTMLSelectElement).value = "0x1e293b";
      (document.getElementById('skin-glasses-select') as HTMLSelectElement).value = "cyber";
      (document.getElementById('skin-back-select') as HTMLSelectElement).value = "cape";
      (document.getElementById('skin-beard-select') as HTMLSelectElement).value = "mustache";
      (document.getElementById('skin-aura-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-hat-toggle') as HTMLSelectElement).value = "no";
      (document.getElementById('skin-hat-options-container') as HTMLElement).style.display = 'none';
    } else if (preset === 'king') {
      (document.getElementById('skin-name-input') as HTMLInputElement).value = "King Godfather";
      (document.getElementById('skin-gender-select') as HTMLSelectElement).value = "male";
      (document.getElementById('skin-tone-select') as HTMLSelectElement).value = "0xffdbac";
      (document.getElementById('skin-shirt-select') as HTMLSelectElement).value = "0xef4444";
      (document.getElementById('skin-pants-select') as HTMLSelectElement).value = "0xd1d5db";
      (document.getElementById('skin-shoes-select') as HTMLSelectElement).value = "0xeab308";
      (document.getElementById('skin-glasses-select') as HTMLSelectElement).value = "sunglasses";
      (document.getElementById('skin-back-select') as HTMLSelectElement).value = "cape";
      (document.getElementById('skin-beard-select') as HTMLSelectElement).value = "full";
      (document.getElementById('skin-aura-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-hat-toggle') as HTMLSelectElement).value = "yes";
      (document.getElementById('skin-hat-options-container') as HTMLElement).style.display = 'flex';
      (document.getElementById('skin-hat-type') as HTMLSelectElement).value = "crown";
      (document.getElementById('skin-hat-color') as HTMLSelectElement).value = "0xeab308";
    } else if (preset === 'hero') {
      (document.getElementById('skin-name-input') as HTMLInputElement).value = "Captain Voxel";
      (document.getElementById('skin-gender-select') as HTMLSelectElement).value = "male";
      (document.getElementById('skin-tone-select') as HTMLSelectElement).value = "0xf1c27d";
      (document.getElementById('skin-shirt-select') as HTMLSelectElement).value = "0x3b82f6";
      (document.getElementById('skin-pants-select') as HTMLSelectElement).value = "0xef4444";
      (document.getElementById('skin-shoes-select') as HTMLSelectElement).value = "0xef4444";
      (document.getElementById('skin-glasses-select') as HTMLSelectElement).value = "goggles";
      (document.getElementById('skin-back-select') as HTMLSelectElement).value = "jetpack";
      (document.getElementById('skin-beard-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-aura-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-hat-toggle') as HTMLSelectElement).value = "no";
      (document.getElementById('skin-hat-options-container') as HTMLElement).style.display = 'none';
    } else if (preset === 'alien') {
      (document.getElementById('skin-name-input') as HTMLInputElement).value = "Zorblax Alien";
      (document.getElementById('skin-gender-select') as HTMLSelectElement).value = "male";
      (document.getElementById('skin-tone-select') as HTMLSelectElement).value = "0x22c55e";
      (document.getElementById('skin-eye-select') as HTMLSelectElement).value = "0x15803d";
      (document.getElementById('skin-shirt-select') as HTMLSelectElement).value = "0x10b981";
      (document.getElementById('skin-pants-select') as HTMLSelectElement).value = "0x065f46";
      (document.getElementById('skin-shoes-select') as HTMLSelectElement).value = "0x06b6d4";
      (document.getElementById('skin-glasses-select') as HTMLSelectElement).value = "cyber";
      (document.getElementById('skin-back-select') as HTMLSelectElement).value = "wings";
      (document.getElementById('skin-beard-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-aura-select') as HTMLSelectElement).value = "none";
      (document.getElementById('skin-hat-toggle') as HTMLSelectElement).value = "no";
      (document.getElementById('skin-hat-options-container') as HTMLElement).style.display = 'none';
    }

    loginUI.showToast(`✨ Loaded ${btn.textContent?.trim()} Outfit! Click Apply to Save.`, "info", 1800);
  });
});

// Apply Styling Click
document.getElementById('skin-apply-btn')!.addEventListener('click', () => {
  audio.playClickSound();

  const nameVal = (document.getElementById('skin-name-input') as HTMLInputElement).value.trim();
  player.customization.name = nameVal || "Player";
  player.customization.gender = (document.getElementById('skin-gender-select') as HTMLSelectElement).value as 'male' | 'female';
  player.customization.skinColor = Number((document.getElementById('skin-tone-select') as HTMLSelectElement).value);
  player.customization.mouthType = (document.getElementById('skin-mouth-select') as HTMLSelectElement).value as 'happy' | 'sad' | 'neutral';
  player.customization.eyeColor = Number((document.getElementById('skin-eye-select') as HTMLSelectElement).value);
  player.customization.hairColor = Number((document.getElementById('skin-hair-select') as HTMLSelectElement).value);
  player.customization.shirtColor = Number((document.getElementById('skin-shirt-select') as HTMLSelectElement).value);
  player.customization.pantsColor = Number((document.getElementById('skin-pants-select') as HTMLSelectElement).value);
  player.customization.shoesColor = Number((document.getElementById('skin-shoes-select') as HTMLSelectElement).value);
  player.customization.glassesType = (document.getElementById('skin-glasses-select') as HTMLSelectElement).value as any;
  player.customization.backAccessory = (document.getElementById('skin-back-select') as HTMLSelectElement).value as any;
  player.customization.beardType = (document.getElementById('skin-beard-select') as HTMLSelectElement).value as any;
  player.customization.auraType = (document.getElementById('skin-aura-select') as HTMLSelectElement).value as any;

  const hatToggle = (document.getElementById('skin-hat-toggle') as HTMLSelectElement).value;
  player.customization.hasCap = (hatToggle === 'yes');
  player.customization.capType = (document.getElementById('skin-hat-type') as HTMLSelectElement).value as 'baseball' | 'fedora' | 'crown' | 'wizard';
  player.customization.capColor = Number((document.getElementById('skin-hat-color') as HTMLSelectElement).value);

  // Trigger avatar mesh update instantly
  player.updateCustomization();

  loginUI.showToast("✨ Character styling updated instantly!", "success", 2000);

  // Save the custom skin configuration
  triggerSave();
});

// ── VOXELTOK SOCIAL MEDIA REELS & FEED SYSTEM ──
interface VoxelTokPost {
  id: string;
  author: string;
  avatar: string;
  badge: string;
  badgeColor: string;
  caption: string;
  imageHtml?: string;
  likes: number;
  isLiked?: boolean;
  comments: string[];
}

const voxelTokFeed: VoxelTokPost[] = [
  {
    id: 'post_1',
    author: 'King Godfather',
    avatar: '👑',
    badge: 'Turf Ruler',
    badgeColor: '#facc15',
    caption: 'Just collected 🪙 500 turf taxes from the Mafia Citadel! Who challenges my throne? 💰 #VoxelKing #TurfWar #Rich',
    imageHtml: `<div style="height: 100px; background: linear-gradient(135deg, #1e1b4b, #312e81); border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #facc15; font-weight: bold; border: 1px solid rgba(250,204,21,0.3);"><div style="font-size: 30px;">👑💰</div><div style="font-size: 10px; margin-top: 4px;">MAFIA TURF CITADEL</div><div style="font-size: 8px; color: #4ade80;">+500 Coins / 5s Passive Tax</div></div>`,
    likes: 142,
    comments: ['Long live the King!', 'Attacking your turf next 💣']
  },
  {
    id: 'post_2',
    author: 'Shadow Ninja',
    avatar: '🥷',
    badge: 'Boss Slayer',
    badgeColor: '#a855f7',
    caption: 'Defeated the Ender Dragon in solo mode with Excalibur Flame Sword 🔥🐉 #EnderDragon #NinjaMaster #VoxelCraft',
    imageHtml: `<div style="height: 100px; background: linear-gradient(135deg, #581c87, #3b0764); border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #e879f9; font-weight: bold; border: 1px solid rgba(232,121,249,0.3);"><div style="font-size: 30px;">🐉🗡️</div><div style="font-size: 10px; margin-top: 4px;">ENDER DRAGON SLAIN</div><div style="font-size: 8px; color: #facc15;">+5,000 Coins Reward</div></div>`,
    likes: 289,
    comments: ['Insane fight 🔥', 'What sword is that?!']
  },
  {
    id: 'post_3',
    author: 'Captain Voxel',
    avatar: '🚀',
    badge: 'Space Explorer',
    badgeColor: '#3b82f6',
    caption: 'Spawning the SpaceX Saturn V rocket to explore space biomes! 🌕🚀 #SpaceX #RocketLaunch #VoxelSpace',
    imageHtml: `<div style="height: 100px; background: linear-gradient(135deg, #0f172a, #1e293b); border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #60a5fa; font-weight: bold; border: 1px solid rgba(96,165,250,0.3);"><div style="font-size: 30px;">🚀✨</div><div style="font-size: 10px; margin-top: 4px;">SPACEX SATURN V</div><div style="font-size: 8px; color: #94a3b8;">Destination: Moon Base</div></div>`,
    likes: 195,
    comments: ['Take me with you! 🛸', 'To the moon! 🚀']
  }
];

let attachedPostPhotoUrl = "";

function renderVoxelTokFeed() {
  const container = document.getElementById('voxeltok-feed-container');
  if (!container) return;

  container.innerHTML = "";

  voxelTokFeed.forEach(post => {
    const card = document.createElement('div');
    card.style.cssText = "background: rgba(30, 41, 59, 0.7); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 8px; display: flex; flex-direction: column; gap: 6px;";

    card.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <div style="width: 26px; height: 26px; border-radius: 50%; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 14px;">${post.avatar}</div>
          <div>
            <div style="font-size: 10px; font-weight: bold; color: #f8fafc; display: flex; align-items: center; gap: 4px;">
              <span>${post.author}</span>
              <span style="font-size: 7px; background: ${post.badgeColor}; color: #000; font-weight: 800; padding: 1px 4px; border-radius: 4px;">${post.badge}</span>
            </div>
            <div style="font-size: 7px; color: #64748b;">Just now • Public</div>
          </div>
        </div>
      </div>

      <div style="font-size: 9.5px; color: #e2e8f0; line-height: 1.35;">${post.caption}</div>

      ${post.imageHtml ? post.imageHtml : ''}

      <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.08); border-bottom: 1px solid rgba(255,255,255,0.08); padding: 4px 2px;">
        <button class="voxeltok-like-btn" data-id="${post.id}" style="background: none; border: none; color: ${post.isLiked ? '#ec4899' : '#94a3b8'}; font-size: 9px; font-weight: bold; cursor: pointer; display: flex; align-items: center; gap: 4px;">
          <span>${post.isLiked ? '❤️' : '🤍'}</span>
          <span class="voxeltok-like-count">${post.likes}</span> Likes
        </button>

        <button class="voxeltok-tip-btn" data-id="${post.id}" style="background: rgba(234, 179, 8, 0.15); border: 1px solid rgba(234, 179, 8, 0.4); color: #facc15; padding: 2px 6px; border-radius: 4px; font-size: 8px; font-weight: bold; cursor: pointer; display: flex; align-items: center; gap: 3px;">
          <span>🪙</span> Tip 50 Coins
        </button>
      </div>

      <!-- Comments List -->
      <div style="display: flex; flex-direction: column; gap: 3px; background: rgba(0,0,0,0.2); padding: 4px; border-radius: 4px;">
        <div style="font-size: 7.5px; font-weight: bold; color: #94a3b8;">Comments (${post.comments.length})</div>
        ${post.comments.map(c => `<div style="font-size: 8px; color: #cbd5e1;">💬 ${c}</div>`).join('')}
        <div style="display: flex; gap: 3px; margin-top: 2px;">
          <input class="voxeltok-comment-input" data-id="${post.id}" type="text" placeholder="Add comment..." style="flex: 1; background: rgba(255,255,255,0.08); border: none; border-radius: 3px; color: #fff; padding: 2px 4px; font-size: 8px; outline: none;" />
          <button class="voxeltok-comment-send" data-id="${post.id}" style="background: #a855f7; border: none; color: #fff; padding: 2px 6px; border-radius: 3px; font-size: 8px; cursor: pointer; font-weight: bold;">Send</button>
        </div>
      </div>
    `;

    container.appendChild(card);
  });

  // Attach Like Event Listeners
  container.querySelectorAll('.voxeltok-like-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-id');
      const post = voxelTokFeed.find(p => p.id === postId);
      if (!post) return;

      audio.playClickSound();
      post.isLiked = !post.isLiked;
      post.likes += post.isLiked ? 1 : -1;
      
      // If user liked their own post or post author is player, reward creator!
      if (post.isLiked && post.author === player.customization.name) {
        ui.updateCurrency(25, 0);
        loginUI.showToast("❤️ Your VoxelTok post went viral! Earned +25 Coins!", "success", 1500);
      }

      renderVoxelTokFeed();
    });
  });

  // Attach Tip Event Listeners
  container.querySelectorAll('.voxeltok-tip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-id');
      const post = voxelTokFeed.find(p => p.id === postId);
      if (!post) return;

      audio.playClickSound();
      if (ui.coins < 50) {
        loginUI.showToast("❌ Insufficient coins to tip!", "error", 1500);
        return;
      }
      ui.updateCurrency(-50, 0);
      loginUI.showToast(`🪙 Tipped 50 Coins to ${post.author}!`, "success", 2000);
    });
  });

  // Attach Comment Event Listeners
  container.querySelectorAll('.voxeltok-comment-send').forEach(btn => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-id');
      const post = voxelTokFeed.find(p => p.id === postId);
      if (!post) return;

      const card = btn.closest('div')?.parentElement;
      const input = card?.querySelector('.voxeltok-comment-input') as HTMLInputElement;
      if (input && input.value.trim()) {
        audio.playClickSound();
        post.comments.push(`${player.customization.name}: ${input.value.trim()}`);
        input.value = '';
        renderVoxelTokFeed();
      }
    });
  });
}

// App Click: VoxelTok
document.getElementById('phone-app-voxeltok')?.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-voxeltok-screen')!.style.display = 'flex';
  renderVoxelTokFeed();
});

// Toggle Composer
document.getElementById('voxeltok-create-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  const composer = document.getElementById('voxeltok-composer-box');
  if (composer) {
    composer.style.display = composer.style.display === 'none' ? 'flex' : 'none';
  }
});

document.getElementById('voxeltok-close-composer')?.addEventListener('click', () => {
  audio.playClickSound();
  const composer = document.getElementById('voxeltok-composer-box');
  if (composer) composer.style.display = 'none';
});

// Attach Photo Button
document.getElementById('voxeltok-attach-photo-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  if (savedPhotoDataUrl) {
    attachedPostPhotoUrl = savedPhotoDataUrl;
    const status = document.getElementById('voxeltok-photo-status');
    if (status) status.style.display = 'block';
    loginUI.showToast("📷 Attached latest camera photo to post!", "success", 1500);
  } else {
    loginUI.showToast("📸 No photo taken yet! Open Camera app to capture a selfie first.", "info", 2000);
  }
});

// Publish Post Submit Button
document.getElementById('voxeltok-publish-submit-btn')?.addEventListener('click', () => {
  const captionInput = document.getElementById('voxeltok-caption-input') as HTMLInputElement;
  const captionText = captionInput ? captionInput.value.trim() : "";

  if (!captionText && !attachedPostPhotoUrl) {
    loginUI.showToast("⚠️ Enter a caption or attach a photo to post!", "error", 1800);
    return;
  }

  audio.playQuestSuccessSound();

  let imgHtml = "";
  if (attachedPostPhotoUrl) {
    imgHtml = `<div style="height: 120px; border-radius: 6px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15); background: #000; display: flex; align-items: center; justify-content: center;"><img src="${attachedPostPhotoUrl}" style="max-width: 100%; max-height: 100%; object-fit: contain;" /></div>`;
  }

  const newPost: VoxelTokPost = {
    id: 'post_' + Date.now(),
    author: player.customization.name || 'Player',
    avatar: '🧑‍💻',
    badge: 'Creator',
    badgeColor: '#22c55e',
    caption: captionText || 'Check out my VoxelCraft gameplay! 🎮🔥 #VoxelCraft',
    imageHtml: imgHtml,
    likes: 1,
    isLiked: true,
    comments: []
  };

  voxelTokFeed.unshift(newPost);

  // Reward coins for creating a viral post
  ui.updateCurrency(100, 1);

  if (captionInput) captionInput.value = '';
  attachedPostPhotoUrl = "";
  const photoStatus = document.getElementById('voxeltok-photo-status');
  if (photoStatus) photoStatus.style.display = 'none';

  const composer = document.getElementById('voxeltok-composer-box');
  if (composer) composer.style.display = 'none';

  renderVoxelTokFeed();

  loginUI.showToast("🚀 Published VoxelTok Reel! Earned +100 Coins & 1 Diamond!", "success", 2500);
});

// App Click: VoxelMusic (Play Playlist)
document.getElementById('phone-app-music')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-music-screen')!.style.display = 'flex';

  const musicIframe = document.getElementById('music-iframe') as HTMLIFrameElement;
  if (musicIframe) {
    // Embed the requested playlist link with autoplay and clean UI parameters
    musicIframe.src = "https://www.youtube.com/embed/ru_5PA8cwkE?list=RDru_5PA8cwkE&autoplay=1&enablejsapi=1";
  }

  // Spin the vinyl disc
  const vinyl = document.getElementById('music-vinyl');
  if (vinyl) {
    vinyl.style.animationPlayState = 'running';
  }

  // Start visualizer animation bounces
  const visualizerBars = document.querySelectorAll('#music-visualizer .music-bar');
  visualizerBars.forEach(bar => {
    (bar as HTMLElement).style.animationPlayState = 'running';
  });

  loginUI.showToast("🎵 Playing playlist mix!", "success", 1500);
});

// YouTube: Back Button
document.getElementById('yt-back-btn')!.addEventListener('click', () => {
  audio.playClickSound();
  const iframe = document.getElementById('yt-iframe') as HTMLIFrameElement;
  if (iframe) iframe.src = "";
  
  document.getElementById('yt-list-view')!.style.display = 'flex';
  document.getElementById('yt-player-view')!.style.display = 'none';
  document.getElementById('yt-back-btn')!.style.display = 'none';
  document.getElementById('yt-search-container')!.style.display = 'flex';
});

// YouTube: Card Click Functionality
document.querySelectorAll('.yt-video-card').forEach(card => {
  card.addEventListener('click', () => {
    const videoId = card.getAttribute('data-video-id');
    if (videoId) {
      playYoutubeVideoInsidePhone(videoId);
    }
  });
});

// YouTube: Search ID Play
document.getElementById('yt-search-play')!.addEventListener('click', () => {
  const input = document.getElementById('yt-search-input') as HTMLInputElement;
  if (input && input.value.trim()) {
    let val = input.value.trim();
    const ytUrlMatch = val.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
    const videoId = ytUrlMatch ? ytUrlMatch[1] : val;
    
    playYoutubeVideoInsidePhone(videoId);
    input.value = '';
  }
});

// Helper: Load and play video in iframe
function playYoutubeVideoInsidePhone(videoId: string) {
  audio.playClickSound();
  const iframe = document.getElementById('yt-iframe') as HTMLIFrameElement;
  if (iframe) {
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
  }
  
  document.getElementById('yt-list-view')!.style.display = 'none';
  document.getElementById('yt-search-container')!.style.display = 'none';
  document.getElementById('yt-player-view')!.style.display = 'flex';
  document.getElementById('yt-back-btn')!.style.display = 'block';
}

// App Click: Messages
document.getElementById('phone-app-messages')!.addEventListener('click', () => {
  audio.playClickSound();
  document.getElementById('phone-home-screen')!.style.display = 'none';
  document.getElementById('phone-messages-screen')!.style.display = 'flex';

  // Check connection status
  const chatInactive = document.getElementById('phone-chat-inactive')!;
  const chatActive = document.getElementById('phone-chat-active')!;
  if (mpManager && (mpManager as any).isConnected) {
    chatInactive.style.display = 'none';
    chatActive.style.display = 'flex';
  } else {
    chatInactive.style.display = 'flex';
    chatActive.style.display = 'none';
  }
});

// Helper: Spawns any vehicle type in front of the player
function spawnVehicleFromPhone(type: 'bulldozer' | 'sports_car' | 'helicopter' | 'tank' | 'boat' | 'airplane' | 'submarine') {
  audio.playClickSound();
  loginUI.showToast(`🚜 Requesting ${type.replace('_', ' ').toUpperCase()}...`, "success", 2000);

  // Position it 6 blocks in front of the player
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  lookDir.y = 0;
  lookDir.normalize();

  const spawnX = Math.round(player.position.x + lookDir.x * 6.0);
  const spawnZ = Math.round(player.position.z + lookDir.z * 6.0);

  let spawnY = 63;
  const isSub = type === 'submarine';
  if (isSub) {
    const blockAtTarget = world.getBlock(spawnX, 14, spawnZ);
    if (blockAtTarget === BlockType.WATER || spawnY <= 15) {
      spawnY = 14;
    } else {
      while (spawnY > 1 && !world.isSolid(spawnX, spawnY, spawnZ)) {
        spawnY--;
      }
    }
  } else {
    while (spawnY > 1 && !world.isSolid(spawnX, spawnY, spawnZ)) {
      spawnY--;
    }
  }

  const startPos = new THREE.Vector3(spawnX, spawnY + 1.0, spawnZ);
  const vehicle = new ConstructionVehicle(scene, startPos, type);
  activeConstructionVehicles.push(vehicle);

  // Slide phone back down and regain game focus
  closePhoneOverlay();
}

// Vehicle Spawn Button Listeners
document.getElementById('p-spawn-bulldozer')!.addEventListener('click', () => spawnVehicleFromPhone('bulldozer'));
document.getElementById('p-spawn-sports-car')!.addEventListener('click', () => spawnVehicleFromPhone('sports_car'));
document.getElementById('p-spawn-helicopter')!.addEventListener('click', () => spawnVehicleFromPhone('helicopter'));
document.getElementById('p-spawn-tank')!.addEventListener('click', () => spawnVehicleFromPhone('tank'));
document.getElementById('p-spawn-boat')!.addEventListener('click', () => spawnVehicleFromPhone('boat'));
document.getElementById('p-spawn-airplane')!.addEventListener('click', () => spawnVehicleFromPhone('airplane'));
document.getElementById('p-spawn-submarine')!.addEventListener('click', () => spawnVehicleFromPhone('submarine'));
document.getElementById('p-spawn-rocket')?.addEventListener('click', () => {
  audio.playClickSound();
  (window as any).loginUI?.showToast("🚀 Spawning SpaceX Saturn V Space Rocket...", "success", 2000);

  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  lookDir.y = 0;
  lookDir.normalize();

  const spawnX = Math.round(player.position.x + lookDir.x * 7.0);
  const spawnZ = Math.round(player.position.z + lookDir.z * 7.0);

  let spawnY = 63;
  while (spawnY > 1 && !world.isSolid(spawnX, spawnY, spawnZ)) {
    spawnY--;
  }

  spaceRocket.position.set(spawnX, spawnY + 1.0, spawnZ);
  spaceRocket.mesh.position.copy(spaceRocket.position);
  spaceRocket.launchPadMesh.position.copy(spaceRocket.position);
  spaceRocket.stageState = 'IDLE';

  closePhoneOverlay();
});

// Spawn Alien Flying Saucer UFO Listener
document.getElementById('p-spawn-ufo')?.addEventListener('click', () => {
  audio.playUfoBeamSound();
  (window as any).loginUI?.showToast("🛸 Spawning Flying Saucer Alien UFO in Sky...", "success", 2500);

  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  lookDir.y = 0;
  lookDir.normalize();

  const spawnX = player.position.x + lookDir.x * 12.0;
  const spawnZ = player.position.z + lookDir.z * 12.0;
  const spawnY = player.position.y + 14.0;

  const ufoGroup = new THREE.Group();
  const discMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
  const domeMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35, side: THREE.DoubleSide });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 1.0, 16), discMat);
  ufoGroup.add(disc);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = 0.5;
  ufoGroup.add(dome);

  const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 20, 16, 1, true), beamMat);
  beam.position.y = -10;
  beam.rotation.x = Math.PI;
  ufoGroup.add(beam);

  ufoGroup.position.set(spawnX, spawnY, spawnZ);
  scene.add(ufoGroup);

  closePhoneOverlay();
});

// Equip Alien Plasma Raygun Listener
document.getElementById('p-give-plasma-gun')?.addEventListener('click', () => {
  audio.playLaserSound();
  ui.addItemToHotbar(BlockType.MASTER_WEAPON, 99);
  (window as any).loginUI?.showToast("⚡ EQUIPPED ALIEN PLASMA RAYGUN! Click to Fire Neon Lasers!", "success", 3000);
  closePhoneOverlay();
});

// --- Multiplayer Chat Functionality ---

// Handle sending messages
document.getElementById('phone-chat-send')!.addEventListener('click', () => {
  const input = document.getElementById('phone-chat-input') as HTMLInputElement;
  if (!input || !input.value.trim()) return;

  const text = input.value.trim();
  const myName = currentUser?.displayName || 'Guest';

  // Send via MQTT manager
  if (mpManager) {
    (mpManager as any).sendChatMessage(myName, text);
  }

  // Append locally to history
  appendChatMessageToHistory(myName, text, true);
  input.value = '';
  audio.playClickSound();
});

// Press Enter to send message
document.getElementById('phone-chat-input')!.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('phone-chat-send')!.click();
  }
});

// Appends message block to chat history container
function appendChatMessageToHistory(sender: string, text: string, isSelf: boolean) {
  const history = document.getElementById('phone-chat-history')!;
  if (!history) return;
  const msgDiv = document.createElement('div');
  msgDiv.style.padding = '4px 6px';
  msgDiv.style.borderRadius = '4px';
  msgDiv.style.margin = '2px 0';
  msgDiv.style.wordBreak = 'break-word';

  if (isSelf) {
    msgDiv.style.background = 'rgba(168,85,247,0.15)';
    msgDiv.style.alignSelf = 'flex-end';
    msgDiv.innerHTML = `<span style="color:#d8b4fe; font-weight:bold;">You:</span> ${text}`;
  } else {
    msgDiv.style.background = 'rgba(255,255,255,0.06)';
    msgDiv.style.alignSelf = 'flex-start';
    msgDiv.innerHTML = `<span style="color:#c084fc; font-weight:bold;">${sender}:</span> ${text}`;
  }

  history.appendChild(msgDiv);
  history.scrollTop = history.scrollHeight; // Scroll to bottom
}

// Listen to incoming multiplayer messages
window.addEventListener('mp-chat-message', (e: any) => {
  const { sender, text } = e.detail;
  appendChatMessageToHistory(sender, text, false);
  // Show a notification toast so the player sees they got a message even if phone is down!
  if (!document.getElementById('mobile-phone-overlay')!.classList.contains('active')) {
    loginUI.showToast(`💬 ${sender}: ${text}`, "info", 3000);
  }
});

// Watch pointer lock states
document.addEventListener('pointerlockchange', () => {
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (isTouch) return;
  const isLocked = document.pointerLockElement !== null;
  ui.setLockStatus(isLocked, player.isDead);
  player.isLocked = isLocked;
});

// Listen for Taming ("T"), Follow toggle ("R"), and Summon hotkeys ("1-7")
window.addEventListener('keydown', (e) => {
  // Drone Weapons Keybindings (when Drone Cam App is active)
  if (isDroneAppOpen && droneMesh) {
    if (e.code === 'KeyO') {
      e.preventDefault();
      document.getElementById('drone-shoot-ak47')!.click();
      return;
    }
    if (e.code === 'KeyP') {
      e.preventDefault();
      document.getElementById('drone-drop-bomb')!.click();
      return;
    }
    if (e.code === 'KeyY') {
      e.preventDefault();
      document.getElementById('drone-self-destruct')!.click();
      return;
    }
  }

  // Alt + 1-4 for instant teleportation (Spawn, Village, City, Zombie Zone)
  if (e.altKey) {
    if (e.code === 'Digit1') {
      const sy = findSurfaceY(0, 0, 42);
      player.teleport(0, sy + 2, 0);
      player.flyMode = false;
      audio.playClickSound();
      showTpBanner("🏡 SPAWN / HOME");
      return;
    }
    if (e.code === 'Digit2') {
      const sy = findSurfaceY(150, 150, 37);
      player.teleport(150, sy + 2, 150);
      player.flyMode = false;
      audio.playClickSound();
      showTpBanner("🌾 INDIAN VILLAGE");
      return;
    }
    if (e.code === 'Digit3') {
      const sy = findSurfaceY(-150, -150, 37);
      player.teleport(-150, sy + 2, -150);
      player.flyMode = false;
      audio.playClickSound();
      showTpBanner("🏢 MODERN CITY");
      return;
    }
    if (e.code === 'Digit4') {
      const sy = findSurfaceY(-55, 55, 37);
      player.teleport(-55, sy + 2, 55);
      player.flyMode = false;
      audio.playClickSound();
      showTpBanner("🧟 ZOMBIE ZONE");
      return;
    }
  }

  // Healing Power (H key, 5s cooldown)
  if (e.code === 'KeyH' && !player.isDead) {
    const now = performance.now();
    if (now - lastHealTime < 5000) {
      const waitSec = Math.ceil((5000 - (now - lastHealTime)) / 1000);
      showTpBanner(`⏳ HEAL COOLDOWN: ${waitSec}s`);
      return;
    }
    if (player.health >= player.maxHealth) {
      showTpBanner("💚 HEALTH ALREADY FULL!");
      return;
    }
    lastHealTime = now;
    player.health = Math.min(player.maxHealth, player.health + 5);
    audio.playQuestSuccessSound();
    
    // Spawn green particles aura
    for (let i = 0; i < 15; i++) {
      spawnBreakParticles(
        player.position.x + (Math.random() - 0.5) * 1.5,
        player.position.y + 0.8 + (Math.random() - 0.5) * 1.0,
        player.position.z + (Math.random() - 0.5) * 1.5,
        BlockType.GRASS // green particles!
      );
    }
    showTpBanner(`💚 HEALED +5 HP! (${player.health}/${player.maxHealth})`);
    return;
  }

  if (!player.isLocked || player.isDead) return;

  // 1. Tame nearest wild animal by pressing "T"
  if (e.code === 'KeyT') {
    let closestPet: Pet | null = null;
    let minD = 3.0; // Max taming distance: 3 blocks
    pets.forEach(p => {
      if (!p.isTamed) {
        const d = player.position.distanceTo(p.position);
        if (d < minD) {
          minD = d;
          closestPet = p;
        }
      }
    });

    if (closestPet) {
      const p = closestPet as Pet;
      p.isTamed = true;
      audio.playQuestSuccessSound(); // Joyful level up chime!
      
      // Visual heart particles effect
      for (let i = 0; i < 12; i++) {
        spawnBreakParticles(p.position.x, p.position.y + 0.6, p.position.z, BlockType.CANDLE);
      }

      // Display alert banner
      let banner = document.getElementById('pet-mode-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'pet-mode-banner';
        document.body.appendChild(banner);
      }
      banner.className = 'follow';
      banner.textContent = `TAMED: ${p.type.toUpperCase()}!`;
      banner.style.opacity = '1';
      setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2000);
    }
  }

  // 1b. Friendship and Training System by pressing "F" near Villagers
  if (e.code === 'KeyF') {
    if (player.isDriving) {
      player.isDriving = false;
      if (player.activeVehicle) {
        // Place player slightly to the left of the vehicle
        const exitOffset = new THREE.Vector3(-1.8, 0.5, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.activeVehicle.angle);
        player.position.copy(player.activeVehicle.position).add(exitOffset);
        const vName = player.activeVehicle.type.replace('_', ' ');
        loginUI.showToast(`🚪 Exited ${vName.toUpperCase()}`, "info", 1200);
      }
      player.activeVehicle = null;
      audio.playClickSound();
      return;
    }

    // Try to enter a nearby vehicle first!
    let closestV: ConstructionVehicle | null = null;
    let closestVDist = 4.0;
    activeConstructionVehicles.forEach(v => {
      const dist = player.position.distanceTo(v.position);
      if (dist < closestVDist) {
        closestVDist = dist;
        closestV = v;
      }
    });

    if (closestV) {
      player.isDriving = true;
      player.activeVehicle = closestV;
      audio.playCountdownBeep(true); // Ignition sound!
      
      const vType = (closestV as any).type;
      let toastMsg = "";
      if (vType === 'bulldozer') {
        toastMsg = "🚜 Driving Bulldozer! W/S to move, A/D to steer. Run into blocks to demolish them!";
      } else if (vType === 'sports_car') {
        toastMsg = "🚗 Driving Sports Car! W/S to move, A/D to steer. Sleek and super fast!";
      } else if (vType === 'helicopter') {
        toastMsg = "🚁 Piloting Helicopter! W/S to move, A/D to steer, Space to climb, Shift to descend!";
      } else if (vType === 'tank') {
        toastMsg = "🪖 Driving Heavy Tank! W/S to move, A/D to steer, Space to fire cannon blast!";
      } else if (vType === 'boat') {
        toastMsg = "🚢 Sailing Boat! W/S to move, A/D to steer. Floats on water, drags on land!";
      } else if (vType === 'airplane') {
        toastMsg = "✈️ Flying Airplane! W/S to accelerate. Gain speed (>10) then hold Space to take off!";
      } else if (vType === 'submarine') {
        toastMsg = "🤿 Piloting Submarine! W/S to move, A/D to steer, Space to float up, Shift to dive deep!";
      }
      
      loginUI.showToast(toastMsg, "success", 4000);
      return;
    }

    // 1b. Friendship and Training System near Villagers
    let closestVillager: Villager | null = null;
    let minD = 3.5; // Max interaction distance: 3.5 blocks
    for (const v of villagers) {
      if (!v.isDead) {
        const d = player.position.distanceTo(v.position);
        if (d < minD) {
          minD = d;
          closestVillager = v;
        }
      }
    }

    if (closestVillager) {
      const v = closestVillager;
      const now = performance.now() / 1000;
      
      // Cooldown check: 1.2s to prevent spamming
      if (now - v.lastInteractTime >= 1.2) {
        v.lastInteractTime = now;

        if (!v.isBefriended) {
          // Increase relationship
          v.relationship += 10;
          if (v.relationship > 100) v.relationship = 100;

          audio.playClickSound();

          // Spawn heart particles (candle particles look like yellow/green hearts/sparks)
          for (let i = 0; i < 6; i++) {
            spawnBreakParticles(v.position.x, v.position.y + 1.2, v.position.z, BlockType.CANDLE);
          }

          let banner = document.getElementById('pet-mode-banner');
          if (!banner) {
            banner = document.createElement('div');
            banner.id = 'pet-mode-banner';
            document.body.appendChild(banner);
          }
          
          if (v.relationship >= 50) {
            v.isBefriended = true;
            audio.playQuestSuccessSound();
            banner.className = 'follow';
            banner.textContent = `🤝 BEFRIENDED VILLAGER! (Rel: ${v.relationship}/100)`;
            
            // Visual burst
            for (let i = 0; i < 15; i++) {
              spawnBreakParticles(v.position.x, v.position.y + 1.5, v.position.z, BlockType.GLASS);
            }
          } else {
            banner.className = 'follow';
            banner.textContent = `💬 FRIENDSHIP +10 (Current: ${v.relationship}/100)`;
          }

          banner.style.opacity = '1';
          setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2000);
        } else {
          // Training NPC (up to Level 5)
          if (v.trainLevel < 5) {
            v.trainLevel++;
            // Stats multiplier
            v.maxHealth = Math.floor(50 * (1 + 0.35 * (v.trainLevel - 1)));
            v.health = v.maxHealth; // fully heal
            v.attackDamage = Math.floor(10 * (1 + 0.4 * (v.trainLevel - 1)));

            audio.playQuestSuccessSound();

            // Spawn upgrade starburst particles
            for (let i = 0; i < 20; i++) {
              spawnBreakParticles(v.position.x, v.position.y + 1.5, v.position.z, BlockType.DIAMOND);
            }

            let banner = document.getElementById('pet-mode-banner');
            if (!banner) {
              banner = document.createElement('div');
              banner.id = 'pet-mode-banner';
              document.body.appendChild(banner);
            }
            banner.className = 'follow';
            banner.textContent = `⚔️ NPC TRAINED TO Lvl ${v.trainLevel}! (HP: ${v.maxHealth}, DMG: ${v.attackDamage})`;
            banner.style.opacity = '1';
            setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2500);
          } else {
            let banner = document.getElementById('pet-mode-banner');
            if (!banner) {
              banner = document.createElement('div');
              banner.id = 'pet-mode-banner';
              document.body.appendChild(banner);
            }
            banner.className = 'stay';
            banner.textContent = `⭐ NPC IS ALREADY AT MAX LEVEL (Lvl 5)!`;
            banner.style.opacity = '1';
            setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2000);
          }
        }
      }
    }
  }

  // 2. Toggle pets stay/follow mode by pressing "R"
  if (e.code === 'KeyR') {
    let newMode: string = 'FOLLOW';
    let anyTamed = false;
    pets.forEach(p => {
      if (p.isTamed) {
        newMode = p.toggleMode();
        anyTamed = true;
      }
    });

    if (!anyTamed) return;

    audio.playClickSound();

    let banner = document.getElementById('pet-mode-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'pet-mode-banner';
      document.body.appendChild(banner);
    }
    banner.className = newMode === 'FOLLOW' ? 'follow' : 'stay';
    banner.textContent = `PETS: ${newMode} MODE`;
    banner.style.opacity = '1';
    setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2000);
  }

  // 3. Summon tamed pets via Shift + 1-7
  const digitKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'];
  const petOrder: PetType[] = ['cat', 'dog', 'rat', 'unicorn', 'horse', 'donkey', 'buffalo'];
  
  const keyIdx = digitKeys.indexOf(e.code);
  if (keyIdx !== -1 && e.shiftKey) {
    const targetType = petOrder[keyIdx];
    const targetPet = pets.find(p => p.type === targetType);
    if (targetPet && targetPet.isTamed) {
      // Teleport pet near player position
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        0,
        (Math.random() - 0.5) * 2
      );
      const spawnPos = player.position.clone().add(offset);
      
      // Snap to ground Y
      let sy = Math.floor(spawnPos.y + 2);
      if (sy > 63) sy = 63;
      while (sy > 0 && !world.isSolid(spawnPos.x, sy, spawnPos.z)) {
        sy--;
      }
      targetPet.position.set(spawnPos.x, sy + 1.1, spawnPos.z);
      targetPet.mesh.position.copy(targetPet.position);
      targetPet.velocity.set(0, 0, 0);
      targetPet.targetZombie = null;

      // Play teleport effect
      audio.playPlaceSound();
      for (let i = 0; i < 6; i++) {
        spawnBreakParticles(targetPet.position.x, targetPet.position.y + 0.3, targetPet.position.z, BlockType.GLASS);
      }
    }
  }

  // 4. Blood Moon Toggle (Alt + B)
  if (e.altKey && (e.code === 'KeyB' || e.key === 'b' || e.key === 'B')) {
    e.preventDefault();
    toggleBloodMoon();
  }

  // 5. Pet Evolution (Alt + V) & Skill (Alt + X)
  if (e.altKey && (e.code === 'KeyV' || e.key === 'v' || e.key === 'V')) {
    e.preventDefault();
    evolveNearestPet();
  }
  if (e.altKey && (e.code === 'KeyX' || e.key === 'x' || e.key === 'X')) {
    e.preventDefault();
    triggerPetSkill();
  }

  // 6. 1-Click Blueprint Architect (Alt + N or KeyJ)
  if ((e.altKey && (e.code === 'KeyN' || e.key === 'n' || e.key === 'N')) || (e.code === 'KeyJ' && !e.repeat)) {
    e.preventDefault();
    openBlueprintArchitect();
  }

  // 7. Boss Dungeon Citadel Portal (Alt + P or KeyK)
  if ((e.altKey && (e.code === 'KeyP' || e.key === 'p' || e.key === 'P')) || (e.code === 'KeyK' && !e.repeat)) {
    e.preventDefault();
    enterBossDungeon();
  }
});

// 🩸 BLOOD MOON NIGHT SYSTEM
let isBloodMoonActive = false;

function toggleBloodMoon() {
  isBloodMoonActive = !isBloodMoonActive;
  (window as any).isBloodMoonActive = isBloodMoonActive;
  audio.playClickSound();

  if (isBloodMoonActive) {
    audio.playBreakSound();
    loginUI.showToast("🩸 BLOOD MOON HAS RISEN! HORDE INVASION STARTED (2x Loot & Mutated Mobs)! 🩸", "error", 5000);
    (window as any).isNight = true;
    scene.fog = new THREE.FogExp2(0x660000, 0.025);
  } else {
    loginUI.showToast("🌅 BLOOD MOON HAS SUBSIDED! Sky restored to normal.", "info", 3000);
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.008);
  }
}

// 🐾 PET EVOLUTION & SKILLS
function evolveNearestPet() {
  const tamedPet = pets.find(p => p.isTamed && p.position.distanceTo(player.position) < 15);
  if (!tamedPet) {
    loginUI.showToast("❌ No tamed pet nearby! Tame a wild animal first.", "error", 2000);
    return;
  }

  if (ui.coins < 250) {
    loginUI.showToast("❌ Insufficient coins! Pet Evolution costs 🪙 250 Coins.", "error", 2000);
    return;
  }

  ui.updateCurrency(-250, 0);
  const success = tamedPet.evolve();
  if (success) {
    loginUI.showToast(`✨ EVOLVED ${tamedPet.type.toUpperCase()} TO LEVEL ${tamedPet.level}! Stats & Size Upgraded!`, "success", 3000);
  } else {
    loginUI.showToast(`⭐ Pet is already at Max Level (Lvl 3 Mythic)!`, "info", 2000);
  }
}

function triggerPetSkill() {
  const tamedPet = pets.find(p => p.isTamed && p.position.distanceTo(player.position) < 15);
  if (!tamedPet) {
    loginUI.showToast("❌ No tamed pet nearby to activate skill!", "error", 2000);
    return;
  }

  const msg = tamedPet.activateSpecialSkill(player.position, zombies);
  loginUI.showToast(msg, "success", 3000);
}

// 🏗️ 1-CLICK BLUEPRINT ARCHITECT SCHEMATICS BUILDER
function openBlueprintArchitect() {
  audio.playClickSound();
  const modal = document.getElementById('blueprint-modal-overlay');
  if (modal) {
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
  }
}

function closeBlueprintArchitect() {
  audio.playClickSound();
  const modal = document.getElementById('blueprint-modal-overlay');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  }
}

document.getElementById('blueprint-close-btn')?.addEventListener('click', closeBlueprintArchitect);

document.querySelectorAll('.blueprint-build-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.getAttribute('data-type') as 'watchtower' | 'villa' | 'bunker';
    closeBlueprintArchitect();
    buildSchematic(type);
  });
});

function buildSchematic(type: 'watchtower' | 'villa' | 'bunker') {
  audio.playQuestSuccessSound();
  const yaw = player.camera.rotation.y;
  const originX = Math.floor(player.position.x + Math.sin(yaw) * 4);
  const originZ = Math.floor(player.position.z + Math.cos(yaw) * 4);
  const originY = Math.floor(player.position.y);

  if (type === 'watchtower') {
    for (let y = 0; y < 6; y++) {
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          const isEdge = Math.abs(x) === 2 || Math.abs(z) === 2;
          if (y === 0 || y === 3 || y === 5) {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.STONE);
          } else if (isEdge && !(x === 0 && z === -2 && y < 2)) {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.STONE);
          } else {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.AIR);
          }
        }
      }
    }
    world.setBlock(originX - 2, originY + 6, originZ - 2, BlockType.TORCH);
    world.setBlock(originX + 2, originY + 6, originZ - 2, BlockType.TORCH);
    world.setBlock(originX - 2, originY + 6, originZ + 2, BlockType.TORCH);
    world.setBlock(originX + 2, originY + 6, originZ + 2, BlockType.TORCH);
    loginUI.showToast("🏰 1-CLICK BLUEPRINT: Built 5-Story Stone Watchtower!", "success", 3000);
  } else if (type === 'villa') {
    for (let y = 0; y < 4; y++) {
      for (let x = -3; x <= 3; x++) {
        for (let z = -3; z <= 3; z++) {
          const isEdge = Math.abs(x) === 3 || Math.abs(z) === 3;
          if (y === 0) {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.WOOD);
          } else if (y === 3) {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.GLASS);
          } else if (isEdge) {
            if (y === 1 && (x === 0 || z === 0)) {
              world.setBlock(originX + x, originY + y, originZ + z, BlockType.GLASS);
            } else {
              world.setBlock(originX + x, originY + y, originZ + z, BlockType.BRICK);
            }
          } else {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.AIR);
          }
        }
      }
    }
    loginUI.showToast("🏡 1-CLICK BLUEPRINT: Built Modern Glass Villa!", "success", 3000);
  } else if (type === 'bunker') {
    for (let y = 0; y < 4; y++) {
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          const isEdge = Math.abs(x) === 2 || Math.abs(z) === 2;
          if (y === 0 || y === 3) {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.STONE);
          } else if (isEdge && !(x === 0 && z === -2)) {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.STONE);
          } else {
            world.setBlock(originX + x, originY + y, originZ + z, BlockType.AIR);
          }
        }
      }
    }
    world.setBlock(originX, originY + 1, originZ, BlockType.DETONATOR);
    loginUI.showToast("🛡️ 1-CLICK BLUEPRINT: Built SAM Missile Bunker!", "success", 3000);
  }

  (window as any)._forceWorldRebuild = true;
}

// 🏰 BOSS DUNGEON REALM & PORTAL BUILDER
function enterBossDungeon() {
  audio.playQuestSuccessSound();
  loginUI.showToast("🌀 TELEPORTING TO MAGMA OVERSEER BOSS DUNGEON CITADEL!", "info", 4000);

  const dungeonX = 250;
  const dungeonY = 45;
  const dungeonZ = 250;

  for (let y = 0; y < 10; y++) {
    for (let x = -10; x <= 10; x++) {
      for (let z = -10; z <= 10; z++) {
        const isEdge = Math.abs(x) === 10 || Math.abs(z) === 10;
        if (y === 0) {
          world.setBlock(dungeonX + x, dungeonY + y, dungeonZ + z, BlockType.STONE);
        } else if (y === 9 || isEdge) {
          world.setBlock(dungeonX + x, dungeonY + y, dungeonZ + z, BlockType.STONE);
        } else {
          world.setBlock(dungeonX + x, dungeonY + y, dungeonZ + z, BlockType.AIR);
        }
      }
    }
  }

  player.position.set(dungeonX, dungeonY + 1.5, dungeonZ - 6);
  player.mesh.position.copy(player.position);

  const bossGroup = new THREE.Group();
  const bossMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.2, metalness: 0.8 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.0, 1.8), bossMat);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), bossMat);
  head.position.y = 2.8;
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.2), eyeMat);
  eyeL.position.set(-0.4, 3.0, -0.75);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.2), eyeMat);
  eyeR.position.set(0.4, 3.0, -0.75);

  bossGroup.add(body, head, eyeL, eyeR);
  bossGroup.position.set(dungeonX, dungeonY + 2.0, dungeonZ + 4);
  scene.add(bossGroup);

  (window as any)._forceWorldRebuild = true;
  loginUI.showToast("🔥 MAGMA OVERSEER TITAN BOSS HAS AWAKENED (500 HP)! Win to get Mythic Laser Scythe!", "error", 5000);
}

// Smartphone App Click Listeners
document.getElementById('phone-app-blueprint')?.addEventListener('click', () => {
  audio.playClickSound();
  openBlueprintArchitect();
});

document.getElementById('phone-app-dungeon')?.addEventListener('click', () => {
  audio.playClickSound();
  enterBossDungeon();
});

document.getElementById('phone-app-bloodmoon')?.addEventListener('click', () => {
  audio.playClickSound();
  toggleBloodMoon();
});

document.getElementById('phone-app-rope')?.addEventListener('click', () => {
  audio.playClickSound();
  triggerRopeGrapple();
});

document.getElementById('phone-app-supply')?.addEventListener('click', () => {
  audio.playClickSound();
  spawnMilitarySupplyDrop();
});

(window as any).toggleBloodMoon = toggleBloodMoon;
(window as any).evolveNearestPet = evolveNearestPet;
(window as any).triggerPetSkill = triggerPetSkill;
(window as any).openBlueprintArchitect = openBlueprintArchitect;
(window as any).enterBossDungeon = enterBossDungeon;

// 🕸️ SUPERHERO ROPE HERO GRAPPLE ENGINE
export function triggerRopeGrapple() {
  if (!player || player.isDead) return;

  const raycaster = new THREE.Raycaster();
  const cameraDir = new THREE.Vector3();
  camera.getWorldDirection(cameraDir);
  raycaster.set(camera.position, cameraDir);
  raycaster.far = 70;

  const hits = raycaster.intersectObjects(scene.children, true);
  if (hits.length > 0) {
    const hit = hits[0];
    const targetPoint = hit.point;

    const ropeGeo = new THREE.BufferGeometry().setFromPoints([
      player.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
      targetPoint
    ]);
    const ropeMat = new THREE.LineBasicMaterial({ color: 0x22c55e, linewidth: 3 });
    const ropeLine = new THREE.Line(ropeGeo, ropeMat);
    scene.add(ropeLine);

    const pullDir = targetPoint.clone().sub(player.position).normalize();
    const distance = player.position.distanceTo(targetPoint);
    const pullSpeed = Math.min(35.0, Math.max(15.0, distance * 1.2));
    player.velocity.copy(pullDir.multiplyScalar(pullSpeed));
    player.velocity.y += 4.0;

    audio.playSwordSwooshSound();
    loginUI.showToast("🕸️ ROPE HERO GRAPPLE SWING!", "success", 1800);

    setTimeout(() => { scene.remove(ropeLine); }, 300);
  } else {
    loginUI.showToast("🕸️ No building or wall in range (max 70m)!", "info", 1500);
  }
}
(window as any).triggerRopeGrapple = triggerRopeGrapple;

// 🪂 MILITARY SUPPLY AIR DROP ENGINE
export interface SupplyCrateObj {
  mesh: THREE.Group;
  parachuteMesh: THREE.Mesh;
  position: THREE.Vector3;
  isLanded: boolean;
}

export const activeSupplyCrates: SupplyCrateObj[] = [];

export function spawnMilitarySupplyDrop() {
  const angle = Math.random() * Math.PI * 2;
  const dist = 30 + Math.random() * 35;
  const spawnX = Math.floor(player.position.x + Math.cos(angle) * dist);
  const spawnZ = Math.floor(player.position.z + Math.sin(angle) * dist);
  const spawnY = 90;

  const crateGroup = new THREE.Group();
  
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.8 });
  const crateMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), crateMat);
  crateGroup.add(crateMesh);

  const chuteMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
  const chuteMesh = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.5, 8, 1, true), chuteMat);
  chuteMesh.position.set(0, 3.2, 0);
  crateGroup.add(chuteMesh);

  const flareLight = new THREE.PointLight(0xef4444, 3, 15);
  flareLight.position.set(0, 0.8, 0);
  crateGroup.add(flareLight);

  crateGroup.position.set(spawnX, spawnY, spawnZ);
  scene.add(crateGroup);

  activeSupplyCrates.push({
    mesh: crateGroup,
    parachuteMesh: chuteMesh,
    position: crateGroup.position,
    isLanded: false
  });

  audio.playQuestSuccessSound();
  loginUI.showToast(`🪂 MILITARY SUPPLY DROP INCOMING at (${spawnX}, ${spawnZ})!`, "success", 4000);
}
(window as any).spawnMilitarySupplyDrop = spawnMilitarySupplyDrop;

function updateSupplyCrates(dt: number) {
  for (let i = activeSupplyCrates.length - 1; i >= 0; i--) {
    const crate = activeSupplyCrates[i];
    if (!crate.isLanded) {
      crate.position.y -= 7.0 * dt;
      const groundY = Math.floor(crate.position.y);
      if (world.isSolid(Math.floor(crate.position.x), groundY, Math.floor(crate.position.z)) || crate.position.y <= 15) {
        crate.isLanded = true;
        crate.mesh.remove(crate.parachuteMesh);
        loginUI.showToast("📦 Supply Crate landed! Walk over it to loot!", "info", 3000);
      }
    } else {
      if (player.position.distanceTo(crate.position) < 2.8) {
        ui.updateCurrency(500, 10);
        audio.playClickSound();
        audio.playQuestSuccessSound();
        loginUI.showToast("🎁 LOOTED SUPPLY CRATE: +500 Coins, +10 Diamonds & Heavy Ammo!", "success", 4500);

        scene.remove(crate.mesh);
        activeSupplyCrates.splice(i, 1);
      }
    }
  }
}

// --- Weather System ---
export const WeatherState = {
  CLEAR: 0,
  RAIN: 1,
  SNOW: 2
} as const;
export type WeatherState = typeof WeatherState[keyof typeof WeatherState];

let currentWeather: WeatherState = WeatherState.CLEAR;
let weatherParticles: THREE.Points;
let weatherGeometry: THREE.BufferGeometry;
const WEATHER_PARTICLE_COUNT = 3000;
let weatherCycleTimer = 0;

function initWeatherSystem() {
  weatherGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
  
  for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 80;
    positions[i * 3 + 1] = Math.random() * 40;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
  }
  
  weatherGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  
  const mat = new THREE.PointsMaterial({
    size: 0.16,
    color: 0xffffff,
    transparent: true,
    opacity: 0.8,
    depthWrite: false
  });
  
  weatherParticles = new THREE.Points(weatherGeometry, mat);
  scene.add(weatherParticles);
}

function updateWeatherSystem(dt: number) {
  if (!weatherParticles) return;

  // Weather Cycle transition every 90 seconds
  weatherCycleTimer += dt;
  if (weatherCycleTimer >= 90.0) {
    weatherCycleTimer = 0;
    const roll = Math.random();
    let nextWeather: WeatherState = WeatherState.CLEAR;
    if (roll < 0.60) {
      nextWeather = WeatherState.CLEAR;
    } else if (roll < 0.82) {
      nextWeather = WeatherState.RAIN;
    } else {
      nextWeather = WeatherState.SNOW;
    }

    if (nextWeather !== currentWeather) {
      currentWeather = nextWeather;
      let bannerText = "";
      if (currentWeather === WeatherState.CLEAR) {
        bannerText = "☀️ WEATHER: The skies are clearing up! ☀️";
      } else if (currentWeather === WeatherState.RAIN) {
        bannerText = "🌧️ WEATHER: Storm alert! Rainy season has begun! 🌧️";
      } else {
        bannerText = "❄️ WEATHER: Winter warning! Snowfall has started! ❄️";
      }

      // Display alert banner
      let banner = document.getElementById('pet-mode-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'pet-mode-banner';
        document.body.appendChild(banner);
      }
      banner.className = 'stay';
      banner.textContent = bannerText;
      banner.style.opacity = '1';
      setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 3000);
    }
  }

  const positions = weatherGeometry.attributes.position.array as Float32Array;
  const mat = weatherParticles.material as THREE.PointsMaterial;

  // Determine current player biome and Y level
  let inDesert = false;
  let inTundra = false;
  if (world.isChunkLoaded(player.position.x, player.position.z) && (world as any).noise) {
    const biome = getBiome(player.position.x, player.position.z, (world as any).noise);
    inDesert = (biome === BiomeType.DESERT);
    inTundra = (biome === BiomeType.TUNDRA);
  }

  const isHighCold = player.position.y > 42 || inTundra;

  // Hide weather particles if clear weather or player is in desert
  if (currentWeather === WeatherState.CLEAR || inDesert) {
    weatherParticles.visible = false;
    return;
  }

  weatherParticles.visible = true;
  const isSnowMode = currentWeather === WeatherState.SNOW || (currentWeather === WeatherState.RAIN && isHighCold);

  if (isSnowMode) {
    mat.color.setHex(0xffffff);
    mat.size = 0.22;
    mat.opacity = 0.85;
  } else {
    mat.color.setHex(0x93c5fd); // light blue
    mat.size = 0.14;
    mat.opacity = 0.65;
  }

  const py = player.position.y;
  const px = player.position.x;
  const pz = player.position.z;
  const time = performance.now() * 0.001;

  for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
    let wx = positions[i * 3] + weatherParticles.position.x;
    let wy = positions[i * 3 + 1] + weatherParticles.position.y;
    let wz = positions[i * 3 + 2] + weatherParticles.position.z;

    if (isSnowMode) {
      wy -= 3.5 * dt; // slow drift
      wx += Math.sin(time + i) * 0.6 * dt; // sway
    } else {
      wy -= 18.0 * dt; // fast rain
    }

    // Wrap particles around player
    if (wy < py - 10) {
      wy = py + 30 + Math.random() * 5;
      wx = px + (Math.random() - 0.5) * 80;
      wz = pz + (Math.random() - 0.5) * 80;
    }
    if (Math.abs(wx - px) > 40) {
      wx = px + (Math.random() - 0.5) * 80;
    }
    if (Math.abs(wz - pz) > 40) {
      wz = pz + (Math.random() - 0.5) * 80;
    }

    positions[i * 3] = wx - weatherParticles.position.x;
    positions[i * 3 + 1] = wy - weatherParticles.position.y;
    positions[i * 3 + 2] = wz - weatherParticles.position.z;
  }

  weatherParticles.position.set(px, 0, pz);
  weatherGeometry.attributes.position.needsUpdate = true;

  // --- Dynamic Snow Accumulation in Snow Mode ---
  if (isSnowMode && Math.random() < 0.15) {
    const rx = Math.floor(px + (Math.random() - 0.5) * 24);
    const rz = Math.floor(pz + (Math.random() - 0.5) * 24);
    if (world.isChunkLoaded(rx, rz)) {
      let ry = 63;
      while (ry > 0 && !world.isSolid(rx, ry, rz)) {
        ry--;
      }
      if (ry > 0) {
        const topBlock = world.getBlock(rx, ry, rz);
        const canAccumulate = topBlock === BlockType.GRASS || 
                             topBlock === BlockType.DIRT || 
                             topBlock === BlockType.STONE || 
                             topBlock === BlockType.LEAVES || 
                             topBlock === BlockType.SNOWY_GRASS;
        if (canAccumulate) {
          world.setBlock(rx, ry + 1, rz, BlockType.SNOW);
        }
      }
    }
  }
}

// 9. 24-Minute Day-Night Cycle System (8 Min Morning, 8 Min Evening, 8 Min Night)
const clock = new THREE.Clock();
const CYCLE_DURATION_SECONDS = 1440.0; // 24 minutes total
let lastDayNightPhase: 'morning' | 'evening' | 'night' | null = null;

function handleDayNightCycle(dt: number) {
  if (solarWorld && solarWorld.activePlanetDimension) {
    scene.fog = null;
    return;
  }
  if (solarWorld && solarWorld.isInSolarWorld) {
    scene.background = new THREE.Color(0x000000); // PURE PITCH BLACK IN SPACE!
    scene.fog = null;
    return;
  }

  // Advance time: 1 full 2*PI circle = 24 minutes (1440 seconds)
  timeOfDay += dt * ((Math.PI * 2) / CYCLE_DURATION_SECONDS);
  if (timeOfDay >= Math.PI * 2) timeOfDay -= Math.PI * 2;

  skyGroup.rotation.z = timeOfDay;

  // Normalized progress from 0.0 to 1.0
  const progress = timeOfDay / (Math.PI * 2);

  const targetSkyColor = new THREE.Color();
  const targetLightColor = new THREE.Color();
  let lightIntensity = 0.85;
  let ambientIntensity = 0.48;

  // Phase 1: Morning (0.0 <= progress < 0.33333 -> 0 to 8 Minutes)
  if (progress < 1 / 3) {
    (window as any).isNight = false;

    if (lastDayNightPhase !== 'morning') {
      lastDayNightPhase = 'morning';
      loginUI.showToast("🌅 MORNING HAS ARRIVED! (8 Minutes Duration) - Bright Sunlit Sky", "info", 4000);
    }

    const morningColor = new THREE.Color(0x7ec0ee); // Bright sky blue
    const sunsetColor = new THREE.Color(0xd97706);  // Warm sunset orange

    if (progress > 0.28) {
      const lerpF = (progress - 0.28) / (1 / 3 - 0.28);
      targetSkyColor.lerpColors(morningColor, sunsetColor, lerpF);
    } else {
      targetSkyColor.copy(morningColor);
    }

    targetLightColor.setHex(0xfff9e6); // Bright golden daylight
    lightIntensity = 0.92;
    ambientIntensity = 0.55;
    starMat.opacity = 0;
  }
  // Phase 2: Evening / Sunset (0.33333 <= progress < 0.66667 -> 8 to 16 Minutes)
  else if (progress < 2 / 3) {
    (window as any).isNight = false;

    if (lastDayNightPhase !== 'evening') {
      lastDayNightPhase = 'evening';
      loginUI.showToast("🌇 EVENING HAS ARRIVED! (8 Minutes Duration) - Golden Sunset & Twilight Glow", "info", 4000);
    }

    const eveningStart = new THREE.Color(0xd97706); // Golden sunset
    const eveningEnd = new THREE.Color(0x3b0764);   // Deep twilight purple
    const phaseP = (progress - 1 / 3) / (1 / 3);

    targetSkyColor.lerpColors(eveningStart, eveningEnd, phaseP);
    targetLightColor.setHex(0xea580c); // Sunset orange light

    lightIntensity = THREE.MathUtils.lerp(0.70, 0.40, phaseP);
    ambientIntensity = THREE.MathUtils.lerp(0.45, 0.28, phaseP);
    starMat.opacity = phaseP * 0.5; // Stars begin fading in during evening
  }
  // Phase 3: Nighttime (0.66667 <= progress < 1.0 -> 16 to 24 Minutes)
  else {
    (window as any).isNight = true;

    if (lastDayNightPhase !== 'night') {
      lastDayNightPhase = 'night';
      loginUI.showToast("🌙 NIGHT HAS ARRIVED! (8 Minutes Duration) - Starlight Midnight Sky & Moon", "info", 4000);
    }

    const nightColor = new THREE.Color(0x000000);   // Pure Pitch Black Sky
    const morningColor = new THREE.Color(0x7ec0ee); // Morning sky
    const phaseP = (progress - 2 / 3) / (1 / 3);

    if (phaseP > 0.85) {
      const lerpF = (phaseP - 0.85) / 0.15;
      targetSkyColor.lerpColors(nightColor, morningColor, lerpF);
    } else {
      targetSkyColor.copy(nightColor);
    }

    targetLightColor.setHex(0x1e293b); // Cool deep moonlight
    lightIntensity = 0.06;
    ambientIntensity = 0.08;
    starMat.opacity = Math.min(1.0, (1 - phaseP) * 1.5 + 0.5); // Brilliant twinkling stars at night
  }

  // Weather lighting & color adjustments
  let weatherMultiplier = 1.0;
  if (currentWeather === WeatherState.RAIN) {
    weatherMultiplier = 0.52;
    const stormSkyColor = new THREE.Color(0x374151); // gloomy grey
    targetSkyColor.lerp(stormSkyColor, 0.65);
  } else if (currentWeather === WeatherState.SNOW) {
    weatherMultiplier = 0.72;
    const snowSkyColor = new THREE.Color(0xe2e8f0); // snowy white-grey
    targetSkyColor.lerp(snowSkyColor, 0.55);
  }

  scene.background = targetSkyColor;
  if (scene.fog && scene.fog instanceof THREE.Fog) {
    scene.fog.color = targetSkyColor;
  }

  sunLight.color = targetLightColor;
  sunLight.intensity = lightIntensity * weatherMultiplier;
  ambientLight.intensity = ambientIntensity * weatherMultiplier;

  const sunAngleOffset = timeOfDay;
  sunLight.position.set(
    Math.cos(sunAngleOffset) * 100,
    Math.sin(sunAngleOffset) * 100,
    30
  );
}

function updateProjectiles(dt: number) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    proj.life -= dt;

    if (proj.life <= 0) {
      scene.remove(proj.mesh);
      proj.mesh.geometry.dispose();
      (proj.mesh.material as THREE.Material).dispose();
      projectiles.splice(i, 1);
      continue;
    }

    // Move projectile
    proj.mesh.position.addScaledVector(proj.velocity, dt);

    // Apply gravity to arrow projectiles
    if (proj.gravity > 0) {
      proj.velocity.y -= proj.gravity * dt;
      // Orient projectile along its velocity trajectory
      proj.mesh.lookAt(proj.mesh.position.clone().add(proj.velocity));
    }

    const currentPos = proj.mesh.position;

    // 1. Collision check with solid blocks
    const bx = Math.floor(currentPos.x);
    const by = Math.floor(currentPos.y);
    const bz = Math.floor(currentPos.z);
    
    if (by > 0 && world.isSolid(bx, by, bz)) {
      if (proj.type === BlockType.RPG || proj.type === BlockType.STICKY_BOMB || proj.type === BlockType.GRENADE || proj.type === BlockType.ATOM_BOMB || proj.type === BlockType.HYDROGEN_BOMB || proj.type === BlockType.TIME_BOMB || proj.type === BlockType.MASTER_WEAPON) {
        triggerExplosionOfType(proj.type, currentPos);
      } else {
        audio.playBreakSound();
      }

      scene.remove(proj.mesh);
      proj.mesh.geometry.dispose();
      (proj.mesh.material as THREE.Material).dispose();
      projectiles.splice(i, 1);
      continue;
    }

    // 2. Collision check with Zombies
    let hitZombie = false;
    for (const z of zombies) {
      if (z.isDead) continue;

      const zCenter = z.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const dist = currentPos.distanceTo(zCenter);

      if (dist < 1.15) {
        hitZombie = true;

        const kb = proj.velocity.clone().normalize();
        kb.y = 0.25;

        // Apply weapon specific projectile damage
        if (proj.type === BlockType.GUN) {
          z.takeDamage(6, kb);
        } else if (proj.type === BlockType.SNIPER) {
          z.takeDamage(75, kb); // 75 HP massive sniper damage
        } else if (proj.type === BlockType.AK47) {
          z.takeDamage(5, kb);
        } else if (proj.type === BlockType.ARROW) {
          z.takeDamage(8, kb);
        } else if (proj.type === BlockType.FIRE_ARROW) {
          z.takeDamage(8, kb);
          z.fireTimer = 5.0; // Ignite for 5 seconds
        } else if (proj.type === BlockType.RPG || proj.type === BlockType.STICKY_BOMB || proj.type === BlockType.GRENADE || proj.type === BlockType.ATOM_BOMB || proj.type === BlockType.HYDROGEN_BOMB || proj.type === BlockType.TIME_BOMB || proj.type === BlockType.MASTER_WEAPON) {
          if (proj.type === BlockType.RPG) {
            z.takeDamage(1000, kb);
          }
          triggerExplosionOfType(proj.type, currentPos);
        }

        break;
      }
    }

    // 2b. Collision check with Flying Villains
    if (!hitZombie) {
      for (const fv of flyingVillains) {
        if (fv.isDead) continue;
        const dist = currentPos.distanceTo(fv.position);
        if (dist < 1.25) {
          hitZombie = true;
          const fvDmg = (proj.type === BlockType.HYDROGEN_BOMB) ? 120 : ((proj.type === BlockType.ATOM_BOMB) ? 70 : ((proj.type === BlockType.RPG) ? 1000 : ((proj.type === BlockType.SNIPER) ? 75 : ((proj.type === BlockType.ARROW) ? 10 : 6))));
          fv.takeDamage(fvDmg);
          if (proj.type === BlockType.RPG || proj.type === BlockType.STICKY_BOMB || proj.type === BlockType.GRENADE || proj.type === BlockType.ATOM_BOMB || proj.type === BlockType.HYDROGEN_BOMB || proj.type === BlockType.TIME_BOMB || proj.type === BlockType.MASTER_WEAPON) {
            triggerExplosionOfType(proj.type, currentPos);
          }
          break;
        }
      }
    }

    // 2c. Collision check with Villagers & Police Officers
    if (!hitZombie) {
      for (const v of villagers) {
        if (v.isDead) continue;

        const vCenter = v.position.clone().add(new THREE.Vector3(0, 0.9, 0));
        const dist = currentPos.distanceTo(vCenter);

        if (dist < 1.15) {
          hitZombie = true;
          const kb = proj.velocity.clone().normalize();
          kb.y = 0.25;

          const projDmg = (proj.type === BlockType.SNIPER) ? 75 : ((proj.type === BlockType.RPG) ? 1000 : ((proj.type === BlockType.GUN) ? 12 : ((proj.type === BlockType.AK47) ? 15 : 10)));
          v.takeDamage(projDmg, kb);

          if (proj.type === BlockType.RPG || proj.type === BlockType.STICKY_BOMB || proj.type === BlockType.GRENADE || proj.type === BlockType.ATOM_BOMB || proj.type === BlockType.HYDROGEN_BOMB || proj.type === BlockType.TIME_BOMB || proj.type === BlockType.MASTER_WEAPON) {
            triggerExplosionOfType(proj.type, currentPos);
          }
          break;
        }
      }
    }

    // 2d. Collision check with Active Gangster Mobs
    if (!hitZombie && kingshipManager && kingshipManager.activeGangsterMobs) {
      for (const g of kingshipManager.activeGangsterMobs) {
        if (g.isDead) continue;
        const gCenter = g.position.clone().add(new THREE.Vector3(0, 0.9, 0));
        const dist = currentPos.distanceTo(gCenter);

        if (dist < 1.35) {
          hitZombie = true;
          const kb = proj.velocity.clone().normalize();
          kb.y = 0.25;

          const projDmg = (proj.type === BlockType.SNIPER) ? 75 : ((proj.type === BlockType.RPG) ? 1000 : ((proj.type === BlockType.GUN) ? 18 : ((proj.type === BlockType.AK47) ? 22 : 15)));
          g.takeDamage(projDmg, kb);
          audio.playHurtSound();
          spawnBreakParticles(g.position.x, g.position.y + 0.8, g.position.z, BlockType.RED_FLOWER);

          if (proj.type === BlockType.RPG || proj.type === BlockType.STICKY_BOMB || proj.type === BlockType.GRENADE || proj.type === BlockType.ATOM_BOMB || proj.type === BlockType.HYDROGEN_BOMB || proj.type === BlockType.TIME_BOMB || proj.type === BlockType.MASTER_WEAPON) {
            triggerExplosionOfType(proj.type, currentPos);
          }
          break;
        }
      }
    }

    if (hitZombie) {
      scene.remove(proj.mesh);
      proj.mesh.geometry.dispose();
      (proj.mesh.material as THREE.Material).dispose();
      projectiles.splice(i, 1);
    }
  }

  // Update enemy projectiles (bat fire-breath & Raja RPG fireballs)
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = enemyProjectiles[i];
    ep.update(dt, player, () => {
      audio.playHurtSound();
    });

    if (ep.isDead) {
      scene.remove(ep.mesh);
      ep.mesh.geometry.dispose();
      (ep.mesh.material as THREE.Material).dispose();
      enemyProjectiles.splice(i, 1);
    }
  }
}

// 10. Main Animation Frame Loop
let isAnimating = false;
let hungerDamageTimer = 0;
function updateBloodPools(dt: number) {
  for (let i = bloodPools.length - 1; i >= 0; i--) {
    const bp = bloodPools[i];
    bp.timer += dt;
    if (bp.timer > 30) { // Despawn after 30 seconds
      scene.remove(bp.mesh);
      bloodPools.splice(i, 1);
      continue;
    }
    
    // Check if player runs over the blood
    if (!player.isDead) {
      const dist = bp.position.distanceTo(player.position);
      if (dist < 2.0 && !bp.harvested) {
        bp.harvested = true;
        audio.playClickSound();
        
        if (typeof (ui as any).addBlockToInventory === 'function') {
          (ui as any).addBlockToInventory(89, 1); // 89 is BlockType.MEAT
        }
        if (typeof loginUI !== 'undefined') {
          loginUI.showToast("🥩 Harvested Raw Meat! (Eat it from hotbar)", "success", 2000);
        }
        
        // Remove pool after harvested
        scene.remove(bp.mesh);
        bloodPools.splice(i, 1);
      }
    }
  }
}

function animate() {
  isAnimating = true;
  requestAnimationFrame(animate);

  if (currentGameState === GameModeState.MENU || currentGameState === GameModeState.STORY_AGE_SELECT) {
    renderer.render(scene, camera);
    return; // Pause game updates but keep rendering Three.js scene
  }

  const dt = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  if (currentGameState === GameModeState.STORY_8_18 && storyManager && storyManager.isCutsceneActive) {
    storyManager.updateCutscene(dt);
    renderer.render(scene, camera);
    return;
  }

  updateWeatherSystem(dt);
  updateBloodPools(dt);
  if (mpManager) {
    mpManager.update(dt);
  }
  if (farmingManager) {
    farmingManager.update(dt);
  }
  if (aquaticManager) {
    aquaticManager.update(dt, player);
  }
  if (kingshipManager) {
    kingshipManager.update(dt);
  }
  updateSupplyCrates(dt);
  updateFighterJet(dt);


  // Monitor Player Death State and display Death Screen overlay
  if (player.isDead) {
    if (deathOverlay.classList.contains('hidden')) {
      deathOverlay.classList.remove('hidden');
      ui.setLockStatus(false, true); // Hide other overlays
    }
  } else {
    // Hunger system decay & damage loop
    const velocity = player.velocity;
    const isMoving = Math.abs(velocity.x) > 0.05 || Math.abs(velocity.z) > 0.05;
    const decayRate = isMoving ? 0.035 : 0.015;
    player.hunger = Math.max(0, player.hunger - decayRate * dt);

    // Entertainment system: decay slowly, and increase if watching YouTube
    if (!_cachedPhoneOverlay) _cachedPhoneOverlay = document.getElementById('mobile-phone-overlay');
    if (!_cachedYtScreen) _cachedYtScreen = document.getElementById('phone-youtube-screen');
    if (!_cachedYtPlayer) _cachedYtPlayer = document.getElementById('yt-player-view');
    if (!_cachedSniperScope) _cachedSniperScope = document.getElementById('sniper-scope');
    
    // Check if YouTube is open and a video is playing
    const isWatchingYT = _cachedPhoneOverlay?.classList.contains('active') && 
                          _cachedYtScreen?.style.display === 'flex' && 
                          _cachedYtPlayer?.style.display === 'flex';
                          
    if (isWatchingYT) {
      player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 10.0 * dt);
    } else {
      player.entertainment = Math.max(0, player.entertainment - 0.2 * dt);
    }

    // Zoom / Scope Slot Switch Check
    const activeBType = ui.getActiveBlock();
    if (isZoomed && activeBType !== BlockType.SNIPER && activeBType !== BlockType.RPG && activeBType !== BlockType.LASER_RIFLE) {
      isZoomed = false;
      camera.fov = 75;
      camera.updateProjectionMatrix();
      if (_cachedSniperScope) _cachedSniperScope.style.display = 'none';
    }

    // Hospital safe zone healing
    const hpx = player.position.x;
    const hpy = player.position.y;
    const hpz = player.position.z;
    if (hpx >= -66 && hpx <= -54 && hpz >= -36 && hpz <= -24 && hpy >= 16 && hpy <= 80) {
      if (Math.random() < 0.02) { // ~once per 2 seconds
        player.health = Math.min(player.maxHealth, player.health + 1);
        spawnBreakParticles(hpx, hpy + 0.5, hpz, BlockType.LEAVES); // green healing sparkles
        loginUI.showToast("🏥 Hospital Healing Safe Zone...", "info", 800);
      }
    }

    if (player.hunger <= 0) {
      hungerDamageTimer += dt;
      if (hungerDamageTimer >= 4.0) {
        hungerDamageTimer = 0;
        player.health = Math.max(0, player.health - 1);
        audio.playHurtSound();
        const flash = document.getElementById('damage-flash');
        if (flash) {
          flash.style.opacity = '0.35';
          setTimeout(() => { flash.style.opacity = '0'; }, 200);
        }
      }
    } else {
      hungerDamageTimer = 0;
    }

    // Decrement weapon cooldowns
    if (weaponCooldown > 0) {
      weaponCooldown -= dt;
    }

    // Handle continuous automatic fire when holding mouse down
    if (isMouseDown && !player.isDead && player.isLocked) {
      const activeBlock = ui.getActiveBlock();
      if (
        activeBlock === BlockType.AK47 ||
        activeBlock === BlockType.SNIPER ||
        activeBlock === BlockType.GUN ||
        activeBlock === BlockType.LASER_RIFLE ||
        activeBlock === BlockType.FLAMETHROWER ||
        activeBlock === BlockType.PLASMA_MORTAR ||
        activeBlock === BlockType.MASTER_WEAPON
      ) {
        fireWeapon(activeBlock);
      }
    }

    // Handle Day/Night sky transitions (skip if battle arena is active — arena manages sky)
    if (!battleArenaInstance || !battleArenaInstance.isActive()) {
      handleDayNightCycle(dt);
    }

    // Update battle arena win/lose detection
    if (battleArenaInstance && battleArenaInstance.isFighting()) {
      battleArenaInstance.update();
    }

    // Night Zombie Spawns near player (Minecraft-style: anywhere in the world when it is night)
    const isNight = !!(window as any).isNight;
    
    if (isNight && !player.isDead) {
      (window as any).nightSpawnTimer = ((window as any).nightSpawnTimer || 0) + dt;
      if ((window as any).nightSpawnTimer >= 8.0) { // Spawns every 8 seconds for a real challenge!
        (window as any).nightSpawnTimer = 0;
        const aliveZombiesCount = zombies.filter(z => !z.isDead).length;
        if (aliveZombiesCount < 24) {
          // Spawn group of 1 to 3 zombies
          const groupSize = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < groupSize; i++) {
            let newZ;
            const roll = Math.random();
            if (roll < 0.45) {
              newZ = new Zombie();
            } else if (roll < 0.60) {
              newZ = new MasterZombie();
            } else if (roll < 0.85) {
              newZ = new SmallSpider();
            } else {
              newZ = new BigSpider();
            }
            
            const angle = Math.random() * Math.PI * 2;
            const dist = 24 + Math.random() * 20; // Minecraft spawn range (24 to 44 blocks)
            let sx = Math.floor(player.position.x + Math.cos(angle) * dist);
            let sz = Math.floor(player.position.z + Math.sin(angle) * dist);
            
            if (world.isChunkLoaded(sx, sz)) {
              let sy = 63;
              while (sy > 0 && !world.isSolid(sx, sy, sz)) {
                sy--;
              }
              // Only spawn on solid blocks and not in deep water
              if (sy > 0 && world.getBlock(sx, sy, sz) !== BlockType.WATER) {
                newZ.position.set(sx, sy + 1.1, sz);
                newZ.mesh.position.copy(newZ.position);
                scene.add(newZ.mesh);
                zombies.push(newZ);
              }
            }
          }

          // Display Minecraft night alert
          let banner = document.getElementById('pet-mode-banner');
          if (!banner) {
            banner = document.createElement('div');
            banner.id = 'pet-mode-banner';
            document.body.appendChild(banner);
          }
          banner.className = 'stay';
          banner.textContent = `🚨 NIGHT ATTACK: Monsters awake! 🚨`;
          banner.style.opacity = '1';
          setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2200);
        }
      }
    }

    // Dynamic Animal Spawning (Sheep, Pigs, Cows, Chickens on grass blocks)
    (window as any).animalSpawnTimer = ((window as any).animalSpawnTimer || 0) + dt;
    if ((window as any).animalSpawnTimer >= 12.0) {
      (window as any).animalSpawnTimer = 0;
      const activeAnimals = ambientBuffaloes.length;
      if (activeAnimals < 16) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 22 + Math.random() * 24;
        let sx = Math.floor(player.position.x + Math.cos(angle) * dist);
        let sz = Math.floor(player.position.z + Math.sin(angle) * dist);
        
        if (world.isChunkLoaded(sx, sz)) {
          let sy = 63;
          while (sy > 0 && !world.isSolid(sx, sy, sz)) {
            sy--;
          }
          // Only spawn on grass blocks (Minecraft passive mob spawning)
          if (sy > 0 && world.getBlock(sx, sy, sz) === BlockType.GRASS) {
            const groupSize = 1 + Math.floor(Math.random() * 3);
            const animalType = Math.floor(Math.random() * 10); // 0=COW, 1=SHEEP, 2=PIG, 3=CHICKEN, 4=LION, 5=BEAR, 6=DEER, 7=WOLF, 8=HORSE, 9=EAGLE
            for (let j = 0; j < groupSize; j++) {
              const ox = sx + Math.floor((Math.random() - 0.5) * 4);
              const oz = sz + Math.floor((Math.random() - 0.5) * 4);
              let oy = 63;
              while (oy > 0 && !world.isSolid(ox, oy, oz)) { oy--; }
              if (oy > 0 && world.getBlock(ox, oy, oz) === BlockType.GRASS) {
                const animal = new AmbientBuffalo(ox, oy + 1.0, oz, animalType);
                scene.add(animal.mesh);
                ambientBuffaloes.push(animal);
              }
            }
          }
        }
      }
    }

    // Wandering Trader Rare Spawning
    (window as any).wanderingTraderTimer = ((window as any).wanderingTraderTimer || 0) + dt;
    if ((window as any).wanderingTraderTimer >= 30.0) {
      (window as any).wanderingTraderTimer = 0;
      const activeVillagers = villagers.length;
      if (activeVillagers < 8 && Math.random() < 0.25) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 24 + Math.random() * 16;
        let sx = Math.floor(player.position.x + Math.cos(angle) * dist);
        let sz = Math.floor(player.position.z + Math.sin(angle) * dist);
        if (world.isChunkLoaded(sx, sz)) {
          let sy = 63;
          while (sy > 0 && !world.isSolid(sx, sy, sz)) { sy--; }
          if (sy > 0 && world.getBlock(sx, sy, sz) !== BlockType.WATER) {
            const v = new Villager();
            v.respawn(new THREE.Vector3(sx, sy + 1, sz), world);
            // Dress Wandering Trader in Blue robe (replace brown 0x78350f robe)
            v.mesh.children.forEach((child: any) => {
              if (child.material && child.geometry && child.geometry.type === 'BoxGeometry') {
                if (child.material.color && child.material.color.getHex() === 0x78350f) {
                  child.material = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 }); // blue!
                }
              }
            });
            v.mesh.name = "wandering-trader";
            scene.add(v.mesh);
            villagers.push(v);
          }
        }
      }
    }

    // Update active police vans
    for (let i = activePoliceVans.length - 1; i >= 0; i--) {
      const van = activePoliceVans[i];
      van.update(dt, world, player.position, scene, villagers);
      if (van.isDisposed) {
        activePoliceVans.splice(i, 1);
      }
    }

    // Update active RPG rockets
    for (let i = activeRockets.length - 1; i >= 0; i--) {
      const rocket = activeRockets[i];
      rocket.update(dt, world, zombies);
      if (rocket.isDead) {
        activeRockets.splice(i, 1);
      }
    }
    // Update elevators
    for (let i = activeElevators.length - 1; i >= 0; i--) {
      const elevator = activeElevators[i];
      elevator.update(dt, player);
    }

    // Update construction vehicles
    for (let i = activeConstructionVehicles.length - 1; i >= 0; i--) {
      const vehicle = activeConstructionVehicles[i];
      vehicle.update(dt, player.keys, world, player, zombies);
      if (vehicle.isDead) {
        activeConstructionVehicles.splice(i, 1);
      }
    }
    // Update Player physics & avatar
    player.update(dt, ui.getActiveBlock(), ui.getLeftHandBlock());

    // Update Explore Quest (Distance to Village center: 55, Y, 0)
    if (!player.isDead && !questExploreCompleted) {
      const distToVillage = player.position.distanceTo(new THREE.Vector3(55, player.position.y, 0));
      if (distToVillage < 15.0) {
        questExploreCompleted = true;
        ui.updateQuestExplore(0, true);
        checkQuestCompletion();
      } else {
        ui.updateQuestExplore(distToVillage, false);
      }
    }
    
    // Update Handheld Torch Point Light
    if (!player.isDead && player.isLocked && ui.getActiveBlock() === BlockType.TORCH) {
      playerTorchLight.intensity = 2.4; // bright orange glow
      playerTorchLight.position.copy(camera.position);
    } else {
      playerTorchLight.intensity = 0;
    }

    // Update Tactical LED Flashlight Spotlight
    if (!player.isDead && (window as any).flashlightActive) {
      playerFlashlight.intensity = 4.8;
      playerFlashlight.position.copy(camera.position);
      const lookDir = new THREE.Vector3();
      camera.getWorldDirection(lookDir);
      playerFlashlight.target.position.copy(camera.position).addScaledVector(lookDir, 25.0);
    } else {
      playerFlashlight.intensity = 0;
    }
    
    // Update Zombies AI and physics
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      if (!world.isChunkLoaded(z.position.x, z.position.z)) continue; // Skip update if chunk is not loaded

      // Minecraft-style despawn: if zombie is too far (> 75 blocks), and not a boss/minion, despawn!
      const distToPlayer = z.position.distanceTo(player.position);
      const tier = (z as any).tier;
      const isBossOrMinion = tier === 'maha' || tier === 'raja' || tier === 'sainik';
      if (distToPlayer > 75 && !isBossOrMinion && isNight) {
        scene.remove(z.mesh);
        zombies.splice(i, 1);
        continue;
      }

      if (z.isDead) {
        // Spawn blood pool ONCE when zombie dies
        if (!(z as any).bloodSpawned) {
          (z as any).bloodSpawned = true;
          spawnBloodPool(z.position);
        }


        // Quest Kill Check & Enemy Coin Reward
        if (!(z as any).questWasDead) {
          (z as any).questWasDead = true;
          player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 20.0);
          incrementZombieQuest();
          if (currentGameState === GameModeState.STORY_8_18 && storyManager) {
            storyManager.onZombieKill();
          }
          ui.updateCurrency(50, 0); // Reward +50 Coins for killing enemy

          if ((z as any).tier === 'master') {
            masterZombiesKilledCount++;
            ui.updateCurrency(100, 1); // Bonus +100 Coins & 1 Diamond for Master Boss Enemy
          }
        }

        // Do NOT respawn Bosses or Minions!
        if (tier === 'maha' || tier === 'raja' || tier === 'sainik') {
          continue;
        }

        (z as any).respawnTimer = ((z as any).respawnTimer || 0) + dt;
        if ((z as any).respawnTimer >= 8.0) {
          const offsetAngle = Math.random() * Math.PI * 2;
          const spawnPos = player.position.clone().add(new THREE.Vector3(
            Math.cos(offsetAngle) * (20 + Math.random() * 10),
            0,
            Math.sin(offsetAngle) * (20 + Math.random() * 10)
          ));
          z.respawn(spawnPos, world);
          (z as any).questWasDead = false; // Reset for new zombie!
          (z as any).meatHarvested = false; // Reset meat status
          (z as any).respawnTimer = 0;
        }
      } else {
        z.update(dt, player.position, world, villagers, (_damage, knockback) => {
          // Callback: Player hit by Zombie
          player.takeDamage(4); // Reduce health
          player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 6.0);
          audio.playHurtSound();

          // Trigger fullscreen red damage flash in UI
          const flash = document.getElementById('damage-flash');
          if (flash) {
            flash.classList.add('flash');
            setTimeout(() => flash.classList.remove('flash'), 120);
          }

          // Apply knockback to player velocity
          const playerVel = (player as any).velocity;
          playerVel.addScaledVector(knockback, 9.5);
          playerVel.y = 4.5;

          // Camera shake
          shakeIntensity = 0.32;
        });
      }
    }

    // Update Villagers wandering physics and cleanup far ones
    for (let i = villagers.length - 1; i >= 0; i--) {
      const v = villagers[i];
      const dist = v.position.distanceTo(player.position);
      const isWanderingTrader = v.mesh.name === "wandering-trader";
      const isDoctor = v.mesh.name === "doctor";
      
      if (isDoctor) {
        const dir = new THREE.Vector3().subVectors(player.position, v.position);
        const distToP = dir.length();
        dir.normalize();
        
        // Move towards player
        v.position.addScaledVector(dir, 3.2 * dt);
        v.mesh.position.copy(v.position);
        v.mesh.lookAt(player.position.x, v.position.y, player.position.z);

        if (distToP < 1.8) {
          // Heal the player!
          player.health = player.maxHealth;
          audio.playClickSound();
          
          // Green sparks
          for (let k = 0; k < 15; k++) {
            spawnBreakParticles(player.position.x, player.position.y + 0.6, player.position.z, BlockType.LEAVES);
          }
          
          loginUI.showToast("❤️ You have been fully healed by the Doctor!", "success", 2000);
          
          scene.remove(v.mesh);
          villagers.splice(i, 1);
        }
      } else if (dist > 75 && isWanderingTrader && !v.isBefriended) {
        scene.remove(v.mesh);
        villagers.splice(i, 1);
      } else {
        if (world.isChunkLoaded(v.position.x, v.position.z)) {
          v.update(dt, world, player.position, zombies);
          v.updateHealthBar(camera);
        }
      }
    }

    // Update Indian Village NPCs (farmers, children)
    farmers.forEach(f => {
      if (world.isChunkLoaded(f.position.x, f.position.z)) {
        f.update(dt);
        if ((f as any).updateHealthBar) (f as any).updateHealthBar(camera);
      }
    });
    children.forEach(c => {
      if (world.isChunkLoaded(c.position.x, c.position.z)) {
        c.update(dt, world);
        if ((c as any).updateHealthBar) (c as any).updateHealthBar(camera);
      }
    });
    
    // Update animals & despawn far ones
    for (let i = ambientBuffaloes.length - 1; i >= 0; i--) {
      const b = ambientBuffaloes[i];
      const dist = b.position.distanceTo(player.position);
      
      // Despawn far away animals to refresh spawning pools
      // Don't despawn animals in the village center (X: 100-200, Z: 100-200) to keep village animals alive
      const inVillageCenter = b.position.x >= 96 && b.position.x <= 208 && b.position.z >= 96 && b.position.z <= 208;
      if (dist > 75 && !inVillageCenter) {
        scene.remove(b.mesh);
        ambientBuffaloes.splice(i, 1);
      } else {
        if (world.isChunkLoaded(b.position.x, b.position.z)) b.update(dt, world, player.position);
      }
    }

    // Update Pets physics, follow modes, and zombie combat
    pets.forEach(p => {
      if (world.isChunkLoaded(p.position.x, p.position.z)) {
        p.update(dt, player.position, zombies, world);
      }
    });

    // Update Flying Villains AI, bobbing, dive states, and fire-breath
    flyingVillains.forEach(fv => {
      if (fv.isDead) {
        (fv as any).respawnTimer = ((fv as any).respawnTimer || 0) + dt;
        if ((fv as any).respawnTimer >= 12.0) {
          (fv as any).respawnTimer = 0;
          fv.isDead = false;
          fv.health = fv.maxHealth;
          fv.mesh.visible = true;
          fv.mesh.rotation.set(0, 0, 0);
          
          const angle = Math.random() * Math.PI * 2;
          const dist = 16 + Math.random() * 8;
          const rx = player.position.x + Math.cos(angle) * dist;
          const rz = player.position.z + Math.sin(angle) * dist;
          fv.position.set(rx, 76.0, rz);
          fv.mesh.position.copy(fv.position);
        }
      } else {
        fv.update(dt, player.position, (dmg) => {
          player.takeDamage(dmg);
          audio.playHurtSound();
        });
      }
    });

    // Update Space Rocket Vehicle & Solar System World
    spaceRocket.update(dt, scene, camera, player, solarWorld, world);
    solarWorld.update(dt, player, scene, camera);

    const distToRocket = player.position.distanceTo(spaceRocket.position);
    if (distToRocket < 4.5 && !spaceRocket.isBoarded && spaceRocket.stageState === 'IDLE') {
      spaceRocket.board();
    }

    // Trigger Raja Boss spawn if conditions met
    if (!rajaSpawned && (masterZombiesKilledCount >= 3 || player.position.length() >= 100)) {
      rajaSpawned = true;
      const raja = new RajaBoss(scene, zombies);
      raja.respawn(new THREE.Vector3(-55, 40, 55), world);
      scene.add(raja.mesh);
      zombies.push(raja);

      audio.playQuestSuccessSound();

      let banner = document.getElementById('pet-mode-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'pet-mode-banner';
        document.body.appendChild(banner);
      }
      banner.className = 'stay';
      banner.textContent = `⚠️ RAJA BOSS HAS AWAKENED! ⚠️`;
      banner.style.opacity = '1';
      setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 4000);
    }

    // Update Fire Dragon flight angles and fire breaths
    dragon.update(dt);

    // Update Birds flight flapping & glide cycles
    birdManager.update(dt);

    // Find closest active Zombie to point the compass radar marker to
    let closestZombie: Zombie | null = null;
    let minDist = Infinity;
    for (const z of zombies) {
      if (!z.isDead) {
        const d = player.position.distanceTo(z.position);
        if (d < minDist) {
          minDist = d;
          closestZombie = z;
        }
      }
    }

    const compTargetPos = closestZombie ? closestZombie.position : new THREE.Vector3();
    const hasCompTarget = closestZombie !== null;
    ui.updateCompass(camera.rotation.y, player.position, compTargetPos, hasCompTarget);

    // Sync fly mode checkbox state
    ui.syncPlayerState(player.flyMode);

    // Update isNearNPC flag for Fly Mode override
    let nearNPC = false;
    for (const v of villagers) {
      if (!v.isDead && player.position.distanceTo(v.position) < 3.5) {
        nearNPC = true;
        break;
      }
    }
    (window as any).isNearNPC = nearNPC;

    // Update ambient airplanes
    airplanes.forEach(a => a.update(dt));

    // Changing Room Mall Cabin check
    const px = player.position.x;
    const py = player.position.y;
    const pz = player.position.z;
    // Changing cabin area trigger: X: -162 to -158, Z: -162 to -158, Y: 35 to 38
    const inChangingRoom = (px >= -162 && px <= -158 && pz >= -162 && pz <= -158 && py >= 34.5 && py <= 38.5);

    let skinMenu = document.getElementById('skin-change-menu');
    if (inChangingRoom) {
      if (!skinMenu) {
        skinMenu = document.createElement('div');
        skinMenu.id = 'skin-change-menu';
        skinMenu.innerHTML = `
          <div class="skin-menu-content">
            <h2>👕 MALL CHANGING CABIN 👕</h2>
            <p>Select your premium custom outfit:</p>
            <div class="skin-options">
              <button class="skin-btn" data-skin="default">🟢 Default Steve</button>
              <button class="skin-btn" data-skin="warrior">🔴 Crimson Warrior</button>
              <button class="skin-btn" data-skin="royal">🟡 Royal Monarch</button>
              <button class="skin-btn" data-skin="stealth">⚫ Stealth Assassin</button>
              <button class="skin-btn" data-skin="molten">🔥 Molten Titan</button>
            </div>
            <p style="font-size: 11px; margin-top: 15px; opacity: 0.8;">Exit the cabin to close this menu</p>
          </div>
        `;
        document.body.appendChild(skinMenu);

        const buttons = skinMenu.querySelectorAll('.skin-btn');
        buttons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const skin = (e.target as HTMLElement).getAttribute('data-skin') || 'default';
            player.setSkin(skin);
            audio.playQuestSuccessSound();
            
            let banner = document.getElementById('pet-mode-banner');
            if (banner) {
              banner.className = 'stay';
              banner.textContent = `👕 OUTFIT CHANGED TO ${skin.toUpperCase()}!`;
              banner.style.opacity = '1';
              setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 3000);
            }
            // Auto-exit: teleport player outside the changing room cabin
            player.teleport(-160, 36.1, -165);
            // Re-lock pointer to resume gameplay immediately
            const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
            if (!isTouch) {
              document.body.requestPointerLock();
            }
          });
        });
      }
      skinMenu.style.display = 'flex';
      const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      if (!isTouch && document.pointerLockElement === document.body) {
        document.exitPointerLock();
      }
    } else {
      if (skinMenu) {
        skinMenu.style.display = 'none';
      }
    }

    // Dynamically load chunks around the player
    world.update(player.position, ui.settings.renderDistance);

    // Animate pixelated water waves inside texture atlas canvas
    world.animateWater(elapsed);

    // Update water flow fluid physics simulation
    world.tickWater(dt);

    // Scroll cloud layer
    cloudTexture.offset.x += dt * 0.0028;
    cloudTexture.offset.y += dt * 0.001;

    // Raycast selection outline mapping
    const lookDir = new THREE.Vector3();
    camera.getWorldDirection(lookDir);
    const rayResult = world.raycast(camera.position, lookDir, 6.0);

    if (rayResult && rayResult.hit && player.cameraMode === 0) {
      blockOutline.position.set(
        rayResult.point.x + 0.5,
        rayResult.point.y + 0.5,
        rayResult.point.z + 0.5
      );
      blockOutline.visible = true;
    } else {
      blockOutline.visible = false;
    }

    // Update particle physics
    updateParticles(dt);

    // Update active weapon projectiles
    updateProjectiles(dt);

    // Update screen shake decay and apply to camera matrix
    if (shakeIntensity > 0.002) {
      const rx = (Math.random() - 0.5) * shakeIntensity;
      const ry = (Math.random() - 0.5) * shakeIntensity;
      const rz = (Math.random() - 0.5) * shakeIntensity;
      camera.position.add(new THREE.Vector3(rx, ry, rz));
      
      shakeIntensity *= 0.88;
    }
  }

  // Sync health bar GUI gauge
  const healthFill = document.getElementById('health-fill');
  if (healthFill) {
    const healthPercent = (player.health / player.maxHealth) * 100;
    healthFill.style.width = `${healthPercent}%`;
  }

  // Sync hunger bar GUI gauge
  const hungerFill = document.getElementById('hunger-fill');
  if (hungerFill) {
    const hungerPercent = (player.hunger / player.maxHunger) * 100;
    hungerFill.style.width = `${hungerPercent}%`;
  }

  // Sync entertainment bar GUI gauge
  const entertainmentFill = document.getElementById('entertainment-fill');
  if (entertainmentFill) {
    const entPercent = (player.entertainment / player.maxEntertainment) * 100;
    entertainmentFill.style.width = `${entPercent}%`;
  }

  // Sync oxygen bar GUI gauge
  const oxygenFill = document.getElementById('oxygen-fill');
  const oxygenContainer = document.getElementById('oxygen-bar-container');
  if (oxygenFill && oxygenContainer) {
    const oxygenPercent = (player.oxygen / player.maxOxygen) * 100;
    oxygenFill.style.width = `${oxygenPercent}%`;
    if (player.isUnderwater || player.oxygen < player.maxOxygen) {
      oxygenContainer.style.display = 'block';
    } else {
      oxygenContainer.style.display = 'none';
    }
  }

  // Update Debug HUD coordinates panel
  const chunkX = Math.floor(player.position.x / 16);
  const chunkZ = Math.floor(player.position.z / 16);
  const vel = (player as any).velocity;
  ui.updateDebug(
    player.position.x, player.position.y, player.position.z,
    vel.x, vel.y, vel.z,
    chunkX, chunkZ
  );

  // Handle underwater visuals: Bluish light blue overlay & Fog
  const waterOverlay = document.getElementById('water-overlay');
  if (player.isUnderwater) {
    if (waterOverlay) {
      waterOverlay.style.display = 'block';
    }
    
    const underwaterColor = new THREE.Color(0x0284c7);
    scene.background = underwaterColor;
    if (scene.fog && scene.fog instanceof THREE.Fog) {
      scene.fog.color = underwaterColor;
      scene.fog.near = 5;
      scene.fog.far = 25;
    }
  } else {
    if (waterOverlay) {
      waterOverlay.style.display = 'none';
    }
    // Restore default fog values
    updateFogDistance();
  }

  // Draw WebGL scene
  renderer.render(scene, camera);

  // Selfie camera rendering for Camera App
  if (isCameraAppOpen && selfieRenderer && selfieCamera) {
    const wasVisible = player.mesh.visible;

    if (phoneCameraMode === 'front') {
      player.mesh.visible = true; // force player mesh visible for selfie

      const yaw = player.camera.rotation.y;
      const distance = 2.2;
      selfieCamera.position.set(
        player.position.x - Math.sin(yaw) * distance,
        player.position.y + 1.45,
        player.position.z - Math.cos(yaw) * distance
      );
      selfieCamera.lookAt(player.position.x, player.position.y + 1.25, player.position.z);
    } else {
      player.mesh.visible = false; // Hide player mesh for rear camera view

      const yaw = player.camera.rotation.y;
      const pitch = player.camera.rotation.x;

      // Position the camera at the player's head/eyes
      selfieCamera.position.set(
        player.position.x,
        player.position.y + 1.50,
        player.position.z
      );

      // Look in the direction the player is looking
      const lookTarget = new THREE.Vector3(
        player.position.x - Math.sin(yaw) * Math.cos(pitch) * 10,
        player.position.y + 1.50 + Math.sin(pitch) * 10,
        player.position.z - Math.cos(yaw) * Math.cos(pitch) * 10
      );
      selfieCamera.lookAt(lookTarget);
    }

    selfieRenderer.render(scene, selfieCamera);

    player.mesh.visible = wasVisible; // restore original visibility state
  }

  // Drone App updating and rendering
  if (isDroneAppOpen && droneMesh) {
    // 1. Move drone based on manual keys: U/J (up/down), I/K (forward/backward), H/L (yaw rotation or left/right movement)
    const moveSpeed = 10.0;
    const rotateSpeed = 2.0;

    // Up / Down
    if (player.keys['KeyU']) {
      dronePosition.y += moveSpeed * dt;
    }
    if (player.keys['KeyJ']) {
      dronePosition.y = Math.max(1.0, dronePosition.y - moveSpeed * dt);
    }

    // Yaw rotation with H / L
    if (player.keys['KeyH']) {
      droneYaw += rotateSpeed * dt;
    }
    if (player.keys['KeyL']) {
      droneYaw -= rotateSpeed * dt;
    }

    // Forward / Backward with I / K
    const forwardX = -Math.sin(droneYaw);
    const forwardZ = -Math.cos(droneYaw);

    if (player.keys['KeyI']) {
      dronePosition.x += forwardX * moveSpeed * dt;
      dronePosition.z += forwardZ * moveSpeed * dt;
    }
    if (player.keys['KeyK']) {
      dronePosition.x -= forwardX * moveSpeed * dt;
      dronePosition.z -= forwardZ * moveSpeed * dt;
    }

    // Snapping logic or boundary collision
    const rx = Math.round(dronePosition.x);
    const rz = Math.round(dronePosition.z);
    let sy = 63;
    while (sy > 1 && !world.isSolid(rx, sy, rz)) {
      sy--;
    }
    const groundY = sy + 0.5;
    if (dronePosition.y < groundY) {
      dronePosition.y = groundY;
    }

    // Realistic flight tilting animations based on inputs
    let targetPitch = 0.0;
    let targetRoll = 0.0;

    if (player.keys['KeyI']) targetPitch = -0.15; // tilt forward when moving forward
    if (player.keys['KeyK']) targetPitch = 0.15;  // tilt backward when moving backward
    if (player.keys['KeyH']) targetRoll = -0.1;   // tilt left on yaw turns
    if (player.keys['KeyL']) targetRoll = 0.1;    // tilt right on yaw turns

    // Apply smooth interpolation (lerp) to rotations
    droneMesh.rotation.x += (targetPitch - droneMesh.rotation.x) * 0.1;
    droneMesh.rotation.z += (targetRoll - droneMesh.rotation.z) * 0.1;
    droneMesh.rotation.y = droneYaw;

    // Smooth physics-like hover bobbing animation (sinusoidal float simulation)
    const floatOffset = Math.sin(performance.now() * 0.005) * 0.08;
    const finalDronePos = dronePosition.clone();
    finalDronePos.y += floatOffset;

    // Update 3D mesh position
    droneMesh.position.copy(finalDronePos);

    // Spin propellers
    dronePropellerRotation += 40 * dt;
    for (let i = 0; i < 4; i++) {
      const prop = droneMesh.getObjectByName("propeller_" + i);
      if (prop) {
        prop.rotation.y = dronePropellerRotation;
      }
    }

    // Update HUD display altitude
    const hudAlt = document.getElementById('drone-hud-alt');
    if (hudAlt) {
      hudAlt.innerText = `ALT: ${dronePosition.y.toFixed(1)}m`;
    }

    // 2. Render Drone's built-in camera view
    if (droneRenderer && droneCamera) {
      // Position drone camera in a 3rd person follow offset behind the drone body
      const cameraOffsetDistance = 3.5;
      const backX = Math.sin(droneYaw) * Math.cos(dronePitch) * cameraOffsetDistance;
      const backY = -Math.sin(dronePitch) * cameraOffsetDistance;
      const backZ = Math.cos(droneYaw) * Math.cos(dronePitch) * cameraOffsetDistance;

      droneCamera.position.copy(dronePosition).add(new THREE.Vector3(backX, backY + 1.0, backZ));
      
      const targetX = dronePosition.x - Math.sin(droneYaw) * Math.cos(dronePitch) * 2;
      const targetY = dronePosition.y + Math.sin(dronePitch) * 2;
      const targetZ = dronePosition.z - Math.cos(droneYaw) * Math.cos(dronePitch) * 2;
      
      droneCamera.lookAt(targetX, targetY, targetZ);
      
      // Hide player.mesh temporarily if drone is looking towards player for cinematic view,
      // but let's keep the player model visible so you can see yourself from the sky!
      const originalPlayerVisibility = player.mesh.visible;
      player.mesh.visible = true; // force player visible from sky!
      
      droneRenderer.render(scene, droneCamera);
      
      player.mesh.visible = originalPlayerVisibility;
    }
  }
}

// 11. Handle Resizes
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Initialize Quest HUD status at startup
ui.updateQuestExplore(55, false);
ui.updateQuestZombies(0, false);
ui.updateQuestDiamonds(0, false);

// ============================================================
// 12. Auth + Save / Load System
// ============================================================

// Track current signed-in user
let currentUser: User | null = null;
let currentRecoveryKey = '';

// Local-storage keys (used when signed in as guest or as backup)
const LS_KEY = 'voxelcraft_local_save';

// Create login UI overlay
const loginUI = new LoginUI();
(window as any).loginUI = loginUI;

// Helper: apply loaded save data to the live game
function applyLoadedSave(data: any): void {
  // Restore player position & health
  if (data.player) {
    player.teleport(data.player.x, data.player.y, data.player.z);
    player.health = Math.min(player.maxHealth, Math.max(1, data.player.health ?? player.maxHealth));
    player.hunger = Math.min(player.maxHunger, Math.max(0, data.player.hunger ?? player.maxHunger));
    player.entertainment = Math.min(player.maxEntertainment, Math.max(0, data.player.entertainment ?? 0));
    if (data.player.customization) {
      Object.assign(player.customization, data.player.customization);
      player.updateCustomization();
    }
    if (data.player.flyMode !== undefined) player.flyMode = data.player.flyMode;
  }

  // Restore hotbar
  if (Array.isArray(data.hotbarSlots)) {
    data.hotbarSlots.forEach((slot: number, idx: number) => {
      if (idx < ui.hotbarSlots.length) {
        ui.setSlot(idx, slot as BlockType);
      }
    });
  }

  // Restore time of day
  if (typeof data.timeOfDay === 'number') timeOfDay = data.timeOfDay;

  // Restore modified blocks (world edits)
  if (data.modifiedBlocks && typeof data.modifiedBlocks === 'object') {
    restoreModifiedBlocks(data.modifiedBlocks, world.modifiedBlocks);
    // Request a full remesh of loaded chunks
    world.generateSpawnChunks();
  }

  // Restore nameplates
  activeNameplates.forEach(n => n.dispose());
  activeNameplates.length = 0;
  if (Array.isArray(data.nameplates)) {
    data.nameplates.forEach((npData: NameplateData) => {
      const np = new NamePlate(scene, npData);
      activeNameplates.push(np);
    });
  }

  // Restore recoveryKey
  if (data.recoveryKey) {
    currentRecoveryKey = data.recoveryKey;
    loginUI.showUserChip(currentUser, currentRecoveryKey);
  }

  // Restore quest stats
  if (typeof data.zombiesKilled === 'number') questZombiesCount = Math.min(5, data.zombiesKilled);
  if (typeof data.diamondsCollected === 'number') questDiamondsCount = Math.min(3, data.diamondsCollected);

  loginUI.showToast('✅ Game loaded successfully!', 'success');
  ui.updateQuestZombies(questZombiesCount, questZombiesCount >= 5);
  ui.updateQuestDiamonds(questDiamondsCount, questDiamondsCount >= 3);
}

// Helper: collect and trigger a save
async function triggerSave(): Promise<void> {
  loginUI.setSaveStatus(true);

  const nameplatesData = activeNameplates.map(np => np.data);
  const data = collectSaveData(
    player.position,
    player.health,
    player.hunger,
    player.flyMode,
    ui.hotbarSlots,
    ui.getActiveSlotIndex(),
    timeOfDay,
    world.modifiedBlocks,
    world.seed,
    questZombiesCount,
    questDiamondsCount,
    currentRecoveryKey,
    nameplatesData,
    player.entertainment,
    player.customization
  );

  if (currentUser && IS_CONFIGURED) {
    // Cloud save
    const result = await saveGame(currentUser, data);
    if (result.success) {
      loginUI.showToast('☁️ Progress saved to cloud!', 'success');
      // Sync to Google Sheets Web App
      syncToGoogleSheets(currentUser.email || '', currentUser.displayName || '', currentRecoveryKey, data);
    } else {
      loginUI.showToast(`❌ Cloud save failed: ${result.error}`, 'error');
    }
  } else {
    // Local save (localStorage)
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(data));
      loginUI.showToast('💾 Progress saved locally!', 'success');
      // Sync to Google Sheets Web App for guest if Sync URL is set
      syncToGoogleSheets('guest@voxelcraft.local', 'Guest Player', currentRecoveryKey, data);
    } catch {
      loginUI.showToast('❌ Local save failed (storage full?)', 'error');
    }
  }

  loginUI.setSaveStatus(false);
}

// Helper: trigger a load
async function triggerLoad(): Promise<void> {
  loginUI.showToast('⏳ Loading save...', 'info', 1500);

  if (currentUser && IS_CONFIGURED) {
    // Cloud load
    const result = await loadGame(currentUser);
    if (result.data) {
      applyLoadedSave(result.data);
    } else if (result.error) {
      loginUI.showToast(`❌ Load failed: ${result.error}`, 'error');
    } else {
      loginUI.showToast('ℹ️ No cloud save found.', 'info');
    }
  } else {
    // Local load
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        applyLoadedSave(data);
      } catch {
        loginUI.showToast('❌ Save file corrupted.', 'error');
      }
    } else {
      loginUI.showToast('ℹ️ No local save found.', 'info');
    }
  }
}

// Wire save/load to UI
loginUI.onSave(() => triggerSave());
loginUI.onLoad(() => triggerLoad());

loginUI.onReset(async () => {
  loginUI.showToast('🗑️ Erasing progress...', 'info', 1500);
  
  // Clear local storage save
  localStorage.removeItem(LS_KEY);

  // Clear cloud save and sign out if logged in
  if (currentUser && IS_CONFIGURED) {
    const result = await deleteGame(currentUser);
    if (result.success) {
      loginUI.showToast('🗑️ Cloud progress erased! Signing out...', 'success', 2000);
    } else {
      loginUI.showToast(`❌ Cloud reset failed: ${result.error}`, 'error', 3000);
    }
    
    // Sign out to force a clean login screen / guest state on reload
    if (auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error('Error signing out on reset:', err);
      }
    }
  } else {
    loginUI.showToast('🗑️ Local progress erased! Restarting game...', 'success', 2000);
  }

  // Restart game by reloading the window
  setTimeout(() => {
    window.location.reload();
  }, 1500);
});

loginUI.onRestoreRequest(async (key) => {
  loginUI.showToast('🔑 Querying spreadsheet for key...', 'info', 3000);
  const result = await restoreFromGoogleSheets(key);
  if (result.success && result.data) {
    loginUI.showToast('🔑 Recovery data retrieved! Applying...', 'success', 2500);
    
    // Set the recovery key
    currentRecoveryKey = key;
    
    // Apply save data
    applyLoadedSave(result.data);

    // Save to Firestore / local storage to persist the rollback
    if (currentUser && IS_CONFIGURED) {
      await saveGame(currentUser, result.data);
    } else {
      localStorage.setItem(LS_KEY, JSON.stringify(result.data));
    }
    
    // Hide overlay so they can play!
    loginUI.hideOverlay();
    ui.setLockStatus(true);
    
    loginUI.showToast('🎉 Progress successfully restored!', 'success', 3000);
  } else {
    loginUI.showToast(`❌ Restore failed: ${result.error}`, 'error', 4000);
  }
});

// Auto-save every 3 minutes
setInterval(() => {
  if (!player.isDead) {
    triggerSave().then(() => {
      console.log('[VoxelCraft] Auto-save complete.');
    });
  }
}, 3 * 60 * 1000);

// Logout handler
loginUI.onLogout(async () => {
  if (IS_CONFIGURED && auth) {
    await signOut(auth);
    currentUser = null;
    loginUI.hideUserChip();
    loginUI.showOverlay(IS_CONFIGURED);
    // Pause pointer lock
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (!isTouch && document.pointerLockElement === document.body) document.exitPointerLock();
  }
});

// Shared block change handler (handles multiplayer block sync and farming harvests)
function handleBlockChange(x: number, y: number, z: number, type: BlockType) {
  if (mpManager) {
    mpManager.sendBlockChange(x, y, z, type);
  }

  if (type === BlockType.AIR) {
    const key = `${x},${y},${z}`;
    if (farmingManager && farmingManager.crops.has(key)) {
      const crop = farmingManager.crops.get(key)!;
      if (crop.stage === 3) {
        let foodName = "Apple";
        let emoji = "🍎";
        if (crop.seedType === BlockType.WHEAT_SEED) { foodName = "Wheat"; emoji = "🌾"; }
        else if (crop.seedType === BlockType.RICE_SEED) { foodName = "Rice"; emoji = "🍚"; }
        else if (crop.seedType === BlockType.MANGO_SEED) { foodName = "Mango"; emoji = "🥭"; }
        
        loginUI.showToast(`${emoji} Harvested ${foodName}! Added to inventory!`, "success", 2000);
      } else {
        loginUI.showToast("🌱 Destroyed immature crop.", "info", 1500);
      }
      farmingManager.crops.delete(key);
    }
  }
}

// Start game after login / guest selection
function startGame(user: User | null): void {
  currentUser = user;
  loginUI.hideOverlay();
  loginUI.showUserChip(user);
  
  // Instantly hide pause menu overlay and show game HUD
  ui.setLockStatus(true);

  initWeatherSystem();
  farmingManager = new FarmingManager(world, scene);
  aquaticManager = new AquaticManager(scene, world);
  kingshipManager = new KingshipManager(scene, world, player);

  mpManager = new MultiplayerManager(
    scene,
    world,
    player,
    zombies,
    villagers,
    loginUI,
    ui,
    (seed, blocks) => {
      ui.settings.seed = seed;
      const seedInput = document.getElementById('world-seed') as HTMLInputElement;
      if (seedInput) seedInput.value = seed.toString();

      scene.remove(player.mesh);
      zombies.forEach(z => scene.remove(z.mesh));
      villagers.forEach(v => scene.remove(v.mesh));

      world.dispose();
      world = new World(scene, seed);
      if (aquaticManager) {
        aquaticManager.clearAll();
      }
      aquaticManager = new AquaticManager(scene, world);
      (player as any).world = world;
      scene.add(player.mesh);
      
      // Wire up block change listener for new world
      world.onBlockChanged = handleBlockChange;
      mpManager.setWorld(world);
      if (farmingManager) {
        farmingManager.setWorld(world);
      }

      // Restore modified blocks
      for (const [key, val] of Object.entries(blocks)) {
        world.modifiedBlocks.set(key, val as BlockType);
      }

      world.generateSpawnChunks();
      player.spawnAtSurface(0, 0);

      // Re-apply to chunk buffers
      for (const [key, val] of Object.entries(blocks)) {
        const [xStr, yStr, zStr] = key.split(',');
        const bx = parseInt(xStr);
        const by = parseInt(yStr);
        const bz = parseInt(zStr);
        world.setBlock(bx, by, bz, val as BlockType, false, true);
      }
    }
  );

  // Wire up block change listener for initial world
  world.onBlockChanged = handleBlockChange;

  if (user) {
    // Try to auto-load cloud save on login
    loadGame(user).then(result => {
      if (result.data) {
        currentRecoveryKey = result.data.recoveryKey || 'VC-' + Math.random().toString(36).substr(2, 9).toUpperCase();
        loginUI.showToast('☁️ Cloud save found! Loading...', 'info', 2500);
        setTimeout(() => applyLoadedSave(result.data!), 1000);
      } else {
        currentRecoveryKey = 'VC-' + Math.random().toString(36).substr(2, 9).toUpperCase();
        loginUI.showUserChip(user, currentRecoveryKey);
      }
    });
  } else {
    // Try to load local save for guest
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      loginUI.showToast('💾 Local save found! Loading...', 'info', 2500);
      try {
        const parsed = JSON.parse(raw);
        currentRecoveryKey = parsed.recoveryKey || 'VC-' + Math.random().toString(36).substr(2, 9).toUpperCase();
        setTimeout(() => applyLoadedSave(parsed), 1000);
      } catch {
        currentRecoveryKey = 'VC-' + Math.random().toString(36).substr(2, 9).toUpperCase();
        loginUI.showUserChip(null, currentRecoveryKey);
      }
    } else {
      currentRecoveryKey = 'VC-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      loginUI.showUserChip(null, currentRecoveryKey);
    }
  }

  // Start the game loop
  if (!isAnimating) {
    animate();
  }

  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (isTouch) {
    player.isLocked = true;
    setupMobileUI();
  } else {
    document.body.requestPointerLock();
  }
}

// Listen for Google login requests
document.getElementById('google-login-btn')?.addEventListener('click', async () => {
  if (!IS_CONFIGURED || !auth || !provider) {
    loginUI.showToast('⚠️ Firebase not configured. Playing as guest.', 'info');
    startGame(null);
    return;
  }
  try {
    const result = await signInWithPopup(auth, provider);
    startGame(result.user);
  } catch (err: any) {
    loginUI.showToast(`❌ Login failed: ${err.message || 'Unknown error'}`, 'error');
  }
});

// Listen for guest button
document.getElementById('skip-login-btn')?.addEventListener('click', () => {
  startGame(null);
});

function startFreshNewGame(): void {
  // 1. Clear local save
  localStorage.removeItem('voxelcraft_local_save');

  // 2. Remove all entities from scene
  scene.remove(player.mesh);
  zombies.forEach(z => scene.remove(z.mesh));
  flyingVillains.forEach(fv => scene.remove(fv.mesh));
  villagers.forEach(v => scene.remove(v.mesh));
  farmers.forEach(f => scene.remove(f.mesh));
  children.forEach(c => scene.remove(c.mesh));
  ambientBuffaloes.forEach(b => scene.remove(b.mesh));
  pets.forEach(p => scene.remove(p.mesh));
  if (dragon) scene.remove(dragon.mesh);
  if (birdManager) scene.remove(birdManager.mesh);
  airplanes.forEach(a => scene.remove(a.mesh));
  projectiles.forEach(p => scene.remove(p.mesh));
  enemyProjectiles.forEach(ep => scene.remove(ep.mesh));
  activeParticles.forEach(p => scene.remove(p.mesh));
  activeConstructionVehicles.forEach(v => scene.remove(v.mesh));

  // 3. Clear arrays
  zombies.length = 0;
  mahaVillains.length = 0;
  flyingVillains.length = 0;
  villagers.length = 0;
  farmers.length = 0;
  children.length = 0;
  ambientBuffaloes.length = 0;
  pets.length = 0;
  airplanes.length = 0;
  projectiles.length = 0;
  enemyProjectiles.length = 0;
  activeParticles.length = 0;
  activeConstructionVehicles.length = 0;

  // 4. Dispose and rebuild World with new random seed
  world.dispose();
  ui.settings.seed = Math.floor(Math.random() * 99999);
  const seedInput = document.getElementById('world-seed') as HTMLInputElement;
  if (seedInput) seedInput.value = ui.settings.seed.toString();
  
  world = new World(scene, ui.settings.seed);
  if (aquaticManager) {
    aquaticManager.clearAll();
  }
  aquaticManager = new AquaticManager(scene, world);
  (player as any).world = world;
  scene.add(player.mesh);

  // 5. Recreate entities
  // Standard zombies
  for (let i = 0; i < 100; i++) {
    const z = new Zombie();
    scene.add(z.mesh);
    zombies.push(z);
  }

  // Maha Villains
  for (let i = 0; i < 50; i++) {
    const boss = new MahaVillain();
    const rx = Math.floor(-90 + Math.random() * 70);
    const rz = Math.floor(20 + Math.random() * 70);
    boss.position.set(rx, 40, rz);
    boss.mesh.position.copy(boss.position);
    scene.add(boss.mesh);
    zombies.push(boss);
    mahaVillains.push(boss);
  }

  // Raja Bosses
  for (let i = 0; i < 10; i++) {
    const rj = new RajaBoss(scene, zombies);
    const rx = Math.floor(-90 + Math.random() * 70);
    const rz = Math.floor(20 + Math.random() * 70);
    rj.position.set(rx, 40, rz);
    rj.mesh.position.copy(rj.position);
    scene.add(rj.mesh);
    zombies.push(rj);
  }

  // Flying Villains
  const fv1 = new FlyingVillain('fire-bat', -70, 45, scene);
  const fv2 = new FlyingVillain('phantom', -40, 75, scene);
  scene.add(fv1.mesh);
  scene.add(fv2.mesh);
  flyingVillains.push(fv1, fv2);

  // Villagers
  for (let i = 0; i < 200; i++) {
    const v = new Villager();
    scene.add(v.mesh);
    villagers.push(v);
  }

  // Farmer NPCs
  farmers.push(new FarmerNPC(143, 35, 123));
  farmers.push(new FarmerNPC(143, 35, 171));
  farmers.forEach(f => scene.add(f.mesh));

  // Child NPCs
  children.push(new ChildNPC(148, 35, 142));
  children.push(new ChildNPC(152, 35, 158));
  children.forEach(c => scene.add(c.mesh));

  // Ambient Buffaloes
  ambientBuffaloes.push(new AmbientBuffalo(160, 35, 160));
  ambientBuffaloes.push(new AmbientBuffalo(130, 35, 140));
  ambientBuffaloes.push(new AmbientBuffalo(155, 35, 135));
  ambientBuffaloes.forEach(b => scene.add(b.mesh));

  // Pets
  petTypes.forEach((type) => {
    for (let i = 0; i < 5; i++) {
      const p = new Pet(type, 0, 0, false);
      scene.add(p.mesh);
      pets.push(p);
    }
  });

  // Dragon & Birds
  dragon.mesh.position.set(0, 45, 0); // Reset dragon
  scene.add(dragon.mesh);
  scene.add(birdManager.mesh);

  // Airplanes
  airplanes.push(new Airplane(-300, 300, 68, -130, 20.0));
  airplanes.push(new Airplane(-200, 400, 72, -170, 16.0));
  airplanes.forEach(a => scene.add(a.mesh));

  // 6. Generate chunks synchronously
  world.generateSpawnChunks();
  player.spawnAtSurface(0, 0);
  player.health = player.maxHealth;
  player.isDead = false;

  // 7. Place entities correctly on surface Y
  // Villagers
  villagers.forEach(v => {
    const rx = Math.floor(122 + Math.random() * 56);
    const rz = Math.floor(122 + Math.random() * 56);
    const ry = findSurfaceY(rx, rz, 37);
    v.position.set(rx, ry, rz);
    v.mesh.position.copy(v.position);
    v['chooseNewWanderDirection']?.();
  });

  // Pets
  pets.forEach(p => {
    const rx = Math.floor(118 + Math.random() * 64);
    const rz = Math.floor(118 + Math.random() * 64);
    const ry = findSurfaceY(rx, rz, 37);
    p.position.set(rx, ry, rz);
    p.mesh.position.copy(p.position);
    p.velocity.set(0, 0, 0);
  });

  // Easy Zombies
  zombies.forEach(z => {
    const tier = (z as any).tier;
    if (tier === 'maha' || tier === 'raja') return;
    const rx = Math.floor(-98 + Math.random() * 85);
    const rz = Math.floor(12 + Math.random() * 85);
    const ry = findSurfaceY(rx, rz, 37);
    z.position.set(rx, ry, rz);
    z.mesh.position.copy(z.position);
    (z as any).velocity?.set(0, 0, 0);
  });

  // Bosses & Minions
  farmers.forEach(f => {
    let sy = 63;
    while (sy > 0 && !world.isSolid(f.position.x, sy, f.position.z)) sy--;
    f.position.y = sy + 1.1;
    f.mesh.position.copy(f.position);
  });
  children.forEach(c => {
    let sy = 63;
    while (sy > 0 && !world.isSolid(c.position.x, sy, c.position.z)) sy--;
    c.position.y = sy + 1.1;
    c.mesh.position.copy(c.position);
  });
  ambientBuffaloes.forEach(b => {
    let sy = 63;
    while (sy > 0 && !world.isSolid(b.position.x, sy, b.position.z)) sy--;
    b.position.y = sy + 1.1;
    b.mesh.position.copy(b.position);
  });

  // Reset Quests
  questExploreCompleted = false;
  questZombiesCount = 0;
  questZombiesCompleted = false;
  questDiamondsCount = 0;
  questDiamondsCompleted = false;
  questAllCompleted = false;
  ui.updateQuestExplore(55, false);
  ui.updateQuestZombies(0, false);
  ui.updateQuestDiamonds(0, false);
  
  const victoryBanner = document.getElementById('quest-victory');
  if (victoryBanner) victoryBanner.classList.add('hidden');
  
  const deathOverlay = document.getElementById('death-overlay');
  if (deathOverlay) deathOverlay.classList.add('hidden');
}

// Listen for New Game button — clear saves and start fresh
document.getElementById('new-game-btn')?.addEventListener('click', () => {
  loginUI.showToast('🆕 Starting fresh game...', 'info', 1000);
  startFreshNewGame();
  startGame(null);
});

document.getElementById('pause-new-game-btn')?.addEventListener('click', () => {
  if (confirm("Are you sure you want to start a new game? This will clear all progress!")) {
    startFreshNewGame();
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (!isTouch) {
      document.body.requestPointerLock();
    }
  }
});

// Restore session if user was already signed in (page refresh)
if (IS_CONFIGURED && auth) {
  onAuthStateChanged(auth, (user) => {
    // If there's already an active session when the page loads, skip the overlay
    if (user && loginUI.isOverlayVisible()) {
      startGame(user);
    }
  });
}

// Show login overlay at startup
loginUI.showOverlay(IS_CONFIGURED);

function setupMobileUI(): void {
  // Prevent duplicate setups
  if (document.getElementById('mobile-joystick-container')) return;

  // Add styles for mobile touch controls
  const style = document.createElement('style');
  style.textContent = `
    .mobile-btn {
      width: 60px;
      height: 60px;
      background: rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(10px);
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      color: #fff;
      font-size: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: auto;
      user-select: none;
      touch-action: none;
      box-shadow: 0 4px 15px rgba(0,0,0,0.35);
    }
    .mobile-btn:active {
      background: rgba(255, 255, 255, 0.35);
      transform: scale(0.92);
    }
    #mobile-joystick-container {
      position: fixed;
      bottom: 40px;
      left: 40px;
      width: 120px;
      height: 120px;
      background: rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(8px);
      border: 2px solid rgba(255, 255, 255, 0.2);
      border-radius: 50%;
      z-index: 9000;
      pointer-events: auto;
      touch-action: none;
      user-select: none;
    }
    #mobile-joystick-knob {
      position: absolute;
      top: 38px;
      left: 38px;
      width: 44px;
      height: 44px;
      background: rgba(255, 255, 255, 0.65);
      border-radius: 50%;
      box-shadow: 0 4px 10px rgba(0,0,0,0.3);
    }
    #mobile-actions-container {
      position: fixed;
      bottom: 40px;
      right: 40px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      align-items: flex-end;
      z-index: 9000;
    }
    #mobile-look-area {
      position: fixed;
      inset: 0;
      z-index: 90;
      pointer-events: auto;
      touch-action: none;
    }
  `;
  document.head.appendChild(style);

  // 1. Fullscreen Touch Look Overlay (excluding left/right HUD controls areas)
  const lookArea = document.createElement('div');
  lookArea.id = 'mobile-look-area';
  document.body.appendChild(lookArea);

  // 2. Action buttons (includes Camera cycle, Jump, Place, and Mine)
  const actions = document.createElement('div');
  actions.id = 'mobile-actions-container';
  actions.innerHTML = `
    <div style="display: flex; gap: 14px; align-items: center;">
      <button class="mobile-btn" id="mbtn-camera" style="background: rgba(6, 182, 212, 0.25); border-color: rgba(6, 182, 212, 0.5);">🎥</button>
      <button class="mobile-btn" id="mbtn-jump">🚀</button>
    </div>
    <div style="display: flex; gap: 14px;">
      <button class="mobile-btn" id="mbtn-place" style="background: rgba(16, 185, 129, 0.25); border-color: rgba(16, 185, 129, 0.5);">🧱</button>
      <button class="mobile-btn" id="mbtn-mine" style="background: rgba(239, 68, 68, 0.25); border-color: rgba(239, 68, 68, 0.5);">⚒️</button>
    </div>
  `;
  document.body.appendChild(actions);

  // 3. Movement Joystick
  const joystick = document.createElement('div');
  joystick.id = 'mobile-joystick-container';
  joystick.innerHTML = `<div id="mobile-joystick-knob"></div>`;
  document.body.appendChild(joystick);

  // ── Implement Joystick Touch Dragging ────────────────────────
  const knob = document.getElementById('mobile-joystick-knob')!;
  let joystickActive = false;
  let startX = 0, startY = 0;

  joystick.addEventListener('touchstart', () => {
    joystickActive = true;
    const rect = joystick.getBoundingClientRect();
    startX = rect.left + rect.width / 2;
    startY = rect.top + rect.height / 2;
  });

  document.addEventListener('touchmove', (e) => {
    if (!joystickActive) return;
    const touch = Array.from(e.touches).find(t => t.clientX < window.innerWidth / 2);
    if (!touch) return;

    let dx = touch.clientX - startX;
    let dy = touch.clientY - startY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxRadius = 40;

    if (distance > maxRadius) {
      dx = (dx / distance) * maxRadius;
      dy = (dy / distance) * maxRadius;
    }

    knob.style.transform = `translate(${dx}px, ${dy}px)`;

    // Map vector to W, S, A, D keys
    const pKeys = (player as any).keys;
    pKeys['KeyW'] = dy < -12;
    pKeys['KeyS'] = dy > 12;
    pKeys['KeyD'] = dx > 12;
    pKeys['KeyA'] = dx < -12;
  });

  const resetJoystick = () => {
    joystickActive = false;
    knob.style.transform = 'translate(0px, 0px)';
    const pKeys = (player as any).keys;
    pKeys['KeyW'] = false;
    pKeys['KeyS'] = false;
    pKeys['KeyD'] = false;
    pKeys['KeyA'] = false;
  };
  joystick.addEventListener('touchend', resetJoystick);
  joystick.addEventListener('touchcancel', resetJoystick);

  // ── Implement Drag-to-Look (Right Side of Screen) ────────────
  let lastTouchX = 0, lastTouchY = 0;
  let lookActive = false;

  lookArea.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    if (touch.clientX > window.innerWidth / 2) {
      lookActive = true;
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;
    }
  });

  lookArea.addEventListener('touchmove', (e) => {
    if (!lookActive) return;
    const touch = Array.from(e.touches).find(t => t.clientX > window.innerWidth / 2);
    if (!touch) return;

    const dx = touch.clientX - lastTouchX;
    const dy = touch.clientY - lastTouchY;

    // Apply look rotation values
    camera.rotation.y -= dx * 0.006;
    camera.rotation.x -= dy * 0.006;
    camera.rotation.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, camera.rotation.x));
    
    player.mesh.rotation.y = camera.rotation.y;
    if ((player as any).head) {
      (player as any).head.rotation.x = camera.rotation.x;
    }

    lastTouchX = touch.clientX;
    lastTouchY = touch.clientY;
  });

  lookArea.addEventListener('touchend', () => { lookActive = false; });

  // ── Wire Buttons (Mine, Place, Jump) ────────────────────────
  const mineBtn = document.getElementById('mbtn-mine')!;
  mineBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    isMouseDown = true;
    triggerGameAction(0); // primary
  });
  mineBtn.addEventListener('touchend', () => { isMouseDown = false; });

  document.getElementById('mbtn-place')?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    triggerGameAction(2); // secondary
  });

  const jumpBtn = document.getElementById('mbtn-jump')!;
  jumpBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    (player as any).keys['Space'] = true;
  });
  jumpBtn.addEventListener('touchend', () => {
    (player as any).keys['Space'] = false;
  });

  document.getElementById('mbtn-camera')?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    player.cameraMode = (player.cameraMode + 1) % 4;
    audio.playClickSound();
  });
}

// ── LAPTOP LINUX OPERATING SYSTEM LOGIC (UBUNTU 24.04 LTS) ──
const laptopPowerBtn = document.getElementById('laptop-power-close-btn');
const laptopOverlay = document.getElementById('laptop-modal-overlay');

if (laptopPowerBtn && laptopOverlay) {
  laptopPowerBtn.addEventListener('click', () => {
    laptopOverlay.classList.add('hidden');
    audio.playClickSound();
    loginUI.showToast("🐧 Linux Laptop shut down.", "info", 1500);
  });
}

// Live Linux GNOME Top Bar Clock
setInterval(() => {
  const clock = document.getElementById('linux-topbar-clock');
  if (clock) {
    const now = new Date();
    clock.innerText = now.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}, 1000);

// Open App windows via Desktop & Dock Icons
const bindWinApp = (iconId: string, appId: string) => {
  const icon = document.getElementById(iconId);
  const app = document.getElementById(appId);
  if (icon && app) {
    icon.addEventListener('click', () => {
      app.classList.remove('hidden');
      audio.playClickSound();
    });
  }
};

bindWinApp('icon-terminal', 'win-app-terminal');
bindWinApp('icon-dock-terminal', 'win-app-terminal');
bindWinApp('icon-files', 'win-app-files');
bindWinApp('icon-dock-files', 'win-app-files');
bindWinApp('icon-notepad', 'win-app-notepad');
bindWinApp('icon-dock-notepad', 'win-app-notepad');
bindWinApp('icon-browser', 'win-app-browser');
bindWinApp('icon-dock-browser', 'win-app-browser');
bindWinApp('icon-calc', 'win-app-calc');
bindWinApp('icon-sysinfo', 'win-app-sysinfo');
bindWinApp('icon-solitaire', 'win-app-solitaire');
bindWinApp('icon-uno', 'win-app-uno');
bindWinApp('icon-stock', 'win-app-stock');
bindWinApp('icon-dock-stock', 'win-app-stock');
bindWinApp('icon-realestate', 'win-app-realestate');
bindWinApp('icon-crypto', 'win-app-crypto');
bindWinApp('icon-spaceport', 'win-app-spaceport');
bindWinApp('icon-samturret', 'win-app-samturret');
document.getElementById('icon-samturret')?.addEventListener('click', () => {
  renderSamTurretsUI();
});
bindWinApp('icon-voxelcustoms', 'win-app-voxelcustoms');
bindWinApp('icon-bankheist', 'win-app-bankheist');
bindWinApp('icon-submarine', 'win-app-submarine');
bindWinApp('icon-bossraids', 'win-app-bossraids');
bindWinApp('icon-apache', 'win-app-apache');
bindWinApp('icon-casino', 'win-app-casino');
bindWinApp('icon-companion', 'win-app-companion');
bindWinApp('icon-ufo', 'win-app-ufo');
bindWinApp('icon-perks', 'win-app-perks');
bindWinApp('icon-weather', 'win-app-weather');
bindWinApp('icon-jobs', 'win-app-jobs');
bindWinApp('icon-dock-jobs', 'win-app-jobs');
bindWinApp('icon-jet', 'win-app-fighterjet');
bindWinApp('icon-dock-jet', 'win-app-fighterjet');

// Close window buttons
document.querySelectorAll('.win-close-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const targetId = (e.currentTarget as HTMLElement).getAttribute('data-target');
    if (targetId) {
      const win = document.getElementById(targetId);
      if (win) win.classList.add('hidden');
      audio.playClickSound();
    }
  });
});

// ── INTERACTIVE LINUX BASH TERMINAL EMULATOR ─────────────────
const termInput = document.getElementById('terminal-input') as HTMLInputElement;
const termOutput = document.getElementById('terminal-output');
const termSendBtn = document.getElementById('terminal-send-btn');

function runLinuxCommand() {
  if (!termInput || !termOutput) return;
  const rawCmd = termInput.value.trim();
  if (!rawCmd) return;

  const cmd = rawCmd.toLowerCase();
  termInput.value = '';

  // Append user command line
  let responseText = '';

  if (cmd === 'clear') {
    termOutput.innerHTML = '';
    return;
  } else if (cmd === 'neofetch' || cmd === 'fastfetch') {
    responseText = `
         .-.        
        (.. |       <b style="color:#4ade80;">voxel@voxel-linux</b>
        (   )       -----------------
      _.'  \`._      <b style="color:#38bdf8;">OS:</b> VoxelOS 24.04.1 LTS x86_64 (Linux)
     (  /  \\  )     <b style="color:#38bdf8;">Kernel:</b> 6.8.0-42-generic
     |  |  |  |     <b style="color:#38bdf8;">Uptime:</b> 1 hour, 42 mins
     |  |  |  |     <b style="color:#38bdf8;">Shell:</b> bash 5.2.21
     \`--'  \`--'     <b style="color:#38bdf8;">DE:</b> GNOME 46.0 (Wayland)
                    <b style="color:#38bdf8;">CPU:</b> Intel Core i9-14900K (24) @ 5.80GHz
                    <b style="color:#38bdf8;">GPU:</b> NVIDIA GeForce RTX 4090 Mobile (24GB)
                    <b style="color:#38bdf8;">Memory:</b> 9192MiB / 65536MiB (14%)`;
  } else if (cmd === 'uname' || cmd === 'uname -a') {
    responseText = `Linux voxel-laptop 6.8.0-42-generic #42-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 GNU/Linux`;
  } else if (cmd === 'whoami') {
    responseText = `voxel`;
  } else if (cmd === 'pwd') {
    responseText = `/home/voxel`;
  } else if (cmd.startsWith('ls')) {
    responseText = `<b style="color:#38bdf8;">Desktop/  Documents/  Downloads/  Music/  Pictures/  Videos/</b>  <span style="color:#f8fafc;">secret_passwords.txt  mine_plan.sh</span>`;
  } else if (cmd.startsWith('cat secret')) {
    responseText = `<span style="color:#facc15;">Vault Key: VOXEL-DIAMOND-999\nWiFi Pass: VoxelCraft2026!\nMining Target: Diamond Ore at X: 150, Y: 12, Z: 180</span>`;
  } else if (cmd.startsWith('cat mine')) {
    responseText = `<span style="color:#4ade80;">#!/bin/bash\necho "Mining Diamond Ore at depth Y=12..."\n/usr/bin/voxel-mine --target=diamond --depth=12</span>`;
  } else if (cmd.startsWith('cat')) {
    responseText = `cat: file not found. Try 'cat secret_passwords.txt' or 'cat mine_plan.sh'.`;
  } else if (cmd.startsWith('sudo apt update') || cmd === 'apt update') {
    responseText = `Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease
Hit:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease
Hit:3 http://archive.ubuntu.com/ubuntu noble-backports InRelease
Reading package lists... Done
<span style="color:#4ade80;">All 1842 system packages are up to date!</span>`;
  } else if (cmd.startsWith('sudo apt install') || cmd.startsWith('apt install')) {
    const pkg = rawCmd.split(' ')[3] || 'package';
    responseText = `Reading package lists... Done
Building dependency tree... Done
<span style="color:#4ade80;">Successfully installed ${pkg} (v24.04-latest)!</span>`;
  } else if (cmd === 'top' || cmd === 'htop') {
    responseText = `top - 14:35:10 up  1:42,  1 user,  load average: 0.08, 0.12, 0.15
Tasks: 242 total,   1 running, 241 sleeping,   0 stopped,   0 zombie
%Cpu(s):  2.4 us,  1.1 sy,  0.0 ni, 96.5 id,  0.0 wa,  0.0 hi,  0.0 si
MiB Mem :  65536.0 total,  56344.0 free,   9192.0 used,   3240.0 buff/cache

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
   1420 voxel     20   0 4821092 512400 128900 S   4.2   0.8   2:14.20 gnome-shell
   2150 voxel     20   0 1984210 240100  98200 S   2.1   0.4   1:05.12 firefox
    910 root      20   0  512400  42100  18200 S   0.8   0.1   0:18.40 Xorg`;
  } else if (cmd === 'free' || cmd === 'free -m' || cmd === 'free -h') {
    responseText = `               total        used        free      shared  buff/cache   available
Mem:           65536        9192       53104        1024        3240       55320
Swap:           4096           0        4096`;
  } else if (cmd === 'df' || cmd === 'df -h') {
    responseText = `Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1       2.0T  140G  1.8T   8% /
tmpfs            32G  1.2M   32G   1% /run
/dev/nvme0n1p1  512M  6.4M  506M   2% /boot/efi`;
  } else if (cmd === 'date') {
    responseText = new Date().toString();
  } else if (cmd === 'help') {
    responseText = `Available VoxelOS Bash Commands:
 • <b style="color:#4ade80;">start-miner / miner</b> - Launch Cuda GPU VoxelCoin crypto miner
 • <b style="color:#4ade80;">stop-miner</b>          - Pause GPU crypto miner
 • <b style="color:#4ade80;">miner-status</b>        - Check live GPU hash rate & VTC balance
 • <b style="color:#4ade80;">sell-vtc</b>            - Convert mined VTC crypto into Cash Coins
 • <b style="color:#4ade80;">darkweb / tor</b>       - Open TOR Anonymous Prototype Black Market
 • <b style="color:#4ade80;">neofetch</b>           - Display Linux system banner & specs
 • <b style="color:#4ade80;">uname -a</b>           - Print Linux kernel details
 • <b style="color:#4ade80;">ls</b>                 - List directory files
 • <b style="color:#4ade80;">pwd</b>                - Print working directory
 • <b style="color:#4ade80;">whoami</b>             - Print current logged in user
 • <b style="color:#4ade80;">cat <file></b>         - Read file (e.g. cat secret_passwords.txt)
 • <b style="color:#4ade80;">sudo apt update</b>     - Update system package repository
 • <b style="color:#4ade80;">top / htop</b>         - View live process tasks & CPU/RAM
 • <b style="color:#4ade80;">free -m</b>            - View RAM memory statistics
 • <b style="color:#4ade80;">df -h</b>              - View disk drive space
 • <b style="color:#4ade80;">date</b>               - View current date & time
 • <b style="color:#4ade80;">clear</b>              - Clear terminal screen
 • <b style="color:#4ade80;">matrix</b>             - Secret digital matrix code effect`;
  } else if (cmd === 'start-miner' || cmd === 'miner') {
    startCryptoMinerEngine();
    responseText = `<span style="color:#a855f7; font-weight:bold;">⚡ GPU MINING ENGINE STARTED! Running Cuda hash rate at ${cryptoHashrateMHs.toFixed(1)} MH/s...</span>`;
  } else if (cmd === 'stop-miner') {
    stopCryptoMinerEngine();
    responseText = `<span style="color:#ef4444; font-weight:bold;">🔴 GPU MINING ENGINE STOPPED.</span>`;
  } else if (cmd === 'miner-status' || cmd === 'hashrate') {
    responseText = `<span style="color:#38bdf8;">GPU Rig: RTX 4090 | Hash Rate: ${cryptoHashrateMHs.toFixed(1)} MH/s | Mined VTC: ${userVTCBalance.toFixed(4)} VTC</span>`;
  } else if (cmd === 'sell-vtc') {
    if (userVTCBalance > 0.001) {
      const c = Math.floor(userVTCBalance * 25);
      userVTCBalance = 0;
      ui.updateCurrency(c, 0);
      responseText = `<span style="color:#22c55e; font-weight:bold;">💰 Sold VTC Crypto for 🪙 ${c} Cash Coins!</span>`;
    } else {
      responseText = `<span style="color:#ef4444;">No VTC to sell. Run 'start-miner' first!</span>`;
    }
  } else if (cmd === 'darkweb' || cmd === 'tor') {
    const cryptoWin = document.getElementById('win-app-crypto');
    if (cryptoWin) cryptoWin.classList.remove('hidden');
    responseText = `<span style="color:#a855f7; font-weight:bold;">🕵️ TOR ANONYMOUS BLACK MARKET OPENED!</span>`;
  } else if (cmd.startsWith('echo ')) {
    responseText = rawCmd.substring(5);
  } else if (cmd === 'matrix') {
    responseText = `<span style="color:#22c55e; font-weight:bold;">01010100 01101000 01100101 00100000 01001101 01100001 01110100 01110010 01101001 01111000\nWAKE UP VOXEL... 01000110 01010011 01001111 01000011 01001001 01000101 01010100 01011001</span>`;
  } else {
    responseText = `bash: command not found: ${rawCmd}. Type '<b style="color:#facc15;">help</b>' to list commands.`;
  }

  termOutput.innerHTML += `\n<div><span style="color:#4ade80;">voxel@voxel-linux:~$</span> ${rawCmd}</div><div>${responseText}</div>`;
  termOutput.scrollTop = termOutput.scrollHeight;
}

termSendBtn?.addEventListener('click', runLinuxCommand);
termInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    runLinuxCommand();
  }
});

// Solitaire Draw Card button
document.getElementById('solitaire-draw-btn')?.addEventListener('click', () => {
  const scoreElem = document.getElementById('solitaire-score');
  if (scoreElem) {
    const newScore = parseInt(scoreElem.innerText) + 15;
    scoreElem.innerText = newScore.toString();
    ui.updateCurrency(5, 0); // Reward +5 Coins for drawing winning card in Solitaire!
    loginUI.showToast("♠️ Played winning Solitaire card! (+5 🪙)", "success", 1500);
  }
});

// UNO Play Card button
document.getElementById('uno-play-btn')?.addEventListener('click', () => {
  ui.updateCurrency(10, 0); // Reward +10 Coins for UNO win!
  loginUI.showToast("🎴 UNO! Played Action Card! (+10 🪙)", "success", 1500);
});

// ── VOXEL CRAFT SHARE MARKET EXCHANGE SYSTEM ─────────────────────
interface RealStock {
  symbol: string;
  name: string;
  category: string;
  icon: string;
  price: number;       // Current price in Coins
  basePrice: number;   // Initial reference price
  changePct: number;   // Daily % change e.g. +3.4%
  history: number[];   // Price history array for tracing rise/fall trends
}

interface StockPortfolioItem {
  symbol: string;
  quantity: number;
  avgBuyPrice: number;
  totalInvested: number;
}

const realStocksList: RealStock[] = [
  { symbol: "AAPL", name: "Apple Inc.", category: "Tech & iPhone", icon: "🍎", price: 185, basePrice: 185, changePct: 2.4, history: [180, 182, 183, 185] },
  { symbol: "NVDA", name: "NVIDIA Corp.", category: "AI & GPU Chips", icon: "💚", price: 125, basePrice: 125, changePct: 5.8, history: [115, 118, 122, 125] },
  { symbol: "MSFT", name: "Microsoft Corp.", category: "Cloud & Windows", icon: "🪟", price: 420, basePrice: 420, changePct: 1.6, history: [410, 415, 418, 420] },
  { symbol: "GOOGL", name: "Alphabet / Google", category: "Search & Android", icon: "🔍", price: 175, basePrice: 175, changePct: 3.1, history: [170, 172, 174, 175] },
  { symbol: "AMZN", name: "Amazon.com", category: "E-Commerce & AWS", icon: "📦", price: 180, basePrice: 180, changePct: 2.9, history: [174, 176, 178, 180] },
  { symbol: "TSLA", name: "Tesla Inc.", category: "EV & Autonomous AI", icon: "⚡", price: 240, basePrice: 240, changePct: -1.2, history: [248, 245, 242, 240] },
  { symbol: "META", name: "Meta Platforms", category: "Social & Metaverse", icon: "♾️", price: 490, basePrice: 490, changePct: 4.2, history: [470, 478, 485, 490] },
  { symbol: "RELIANCE", name: "Reliance Industries", category: "Energy & Telecom", icon: "🏬", price: 95, basePrice: 95, changePct: 1.1, history: [92, 93, 94, 95] },
  { symbol: "TCS", name: "Tata Consultancy", category: "Global IT Services", icon: "💻", price: 110, basePrice: 110, changePct: 0.8, history: [108, 109, 109, 110] },
  { symbol: "JPM", name: "JPMorgan Chase", category: "Banking & Finance", icon: "🏦", price: 210, basePrice: 210, changePct: 1.5, history: [205, 207, 209, 210] },
  { symbol: "AMD", name: "Advanced Micro Devices", category: "Processors & AI", icon: "🔴", price: 155, basePrice: 155, changePct: 3.7, history: [148, 150, 153, 155] },
  { symbol: "NFLX", name: "Netflix Inc.", category: "Streaming Media", icon: "🎬", price: 640, basePrice: 640, changePct: 2.1, history: [625, 630, 635, 640] },
  { symbol: "IBIT", name: "BlackRock Bitcoin ETF", category: "Crypto Spot ETF", icon: "₿", price: 38, basePrice: 38, changePct: 6.4, history: [34, 35, 37, 38] },
  { symbol: "ISRO", name: "ISRO Aerospace Tech", category: "Space & Satellite", icon: "🚀", price: 130, basePrice: 130, changePct: 8.9, history: [118, 122, 126, 130] },
  { symbol: "VXCL", name: "VoxelCraft Studios", category: "Gaming & 3D Engine", icon: "🎮", price: 50, basePrice: 50, changePct: 12.5, history: [42, 45, 48, 50] }
];

const userStockPortfolio = new Map<string, StockPortfolioItem>();
let activeStockTab: 'buy' | 'analysis' = 'buy';

// Update Real-World Stock Price Fluctuations every 4 seconds
setInterval(() => {
  realStocksList.forEach(stock => {
    const delta = (Math.random() - 0.48) * 0.035; // realistic market price tick
    stock.price = Math.max(5, Math.round(stock.price * (1 + delta)));
    stock.changePct = parseFloat(((stock.price - stock.basePrice) / stock.basePrice * 100).toFixed(1));
    stock.history.push(stock.price);
    if (stock.history.length > 12) stock.history.shift(); // Keep last 12 ticks for trend tracing
  });

  renderStockMarketUI();
}, 4000);

// Tab Navigation Handlers
document.getElementById('stock-tab-buy')?.addEventListener('click', () => {
  activeStockTab = 'buy';
  audio.playClickSound();
  updateStockTabButtons();
  renderStockMarketUI();
});

document.getElementById('stock-tab-analysis')?.addEventListener('click', () => {
  activeStockTab = 'analysis';
  audio.playClickSound();
  updateStockTabButtons();
  renderStockMarketUI();
});

function updateStockTabButtons() {
  const buyBtn = document.getElementById('stock-tab-buy');
  const anaBtn = document.getElementById('stock-tab-analysis');
  const buyView = document.getElementById('stock-view-buy');
  const anaView = document.getElementById('stock-view-analysis');

  if (activeStockTab === 'buy') {
    if (buyBtn) { buyBtn.style.background = '#0284c7'; buyBtn.style.color = 'white'; }
    if (anaBtn) { anaBtn.style.background = '#334155'; anaBtn.style.color = '#94a3b8'; }
    if (buyView) buyView.style.display = 'flex';
    if (anaView) anaView.style.display = 'none';
  } else {
    if (buyBtn) { buyBtn.style.background = '#334155'; buyBtn.style.color = '#94a3b8'; }
    if (anaBtn) { anaBtn.style.background = '#0284c7'; anaBtn.style.color = 'white'; }
    if (buyView) buyView.style.display = 'none';
    if (anaView) anaView.style.display = 'flex';
  }
}

// Master Render Function
function renderStockMarketUI() {
  // Update header coins display
  const userCoinsElem = document.getElementById('stock-user-coins');
  if (userCoinsElem) userCoinsElem.innerText = ui.coins.toString();

  // Calculate overall portfolio metrics
  let totalInvested = 0;
  let currentVal = 0;
  userStockPortfolio.forEach((item, symbol) => {
    const liveStock = realStocksList.find(s => s.symbol === symbol);
    const livePrice = liveStock ? liveStock.price : item.avgBuyPrice;
    totalInvested += item.totalInvested;
    currentVal += item.quantity * livePrice;
  });

  const totalPnL = currentVal - totalInvested;
  const pnlPct = totalInvested > 0 ? ((totalPnL / totalInvested) * 100).toFixed(1) : '0.0';

  const portValElem = document.getElementById('stock-portfolio-val');
  const totalPnlElem = document.getElementById('stock-total-pnl');
  if (portValElem) portValElem.innerText = currentVal.toString();
  if (totalPnlElem) {
    const isPos = totalPnL >= 0;
    totalPnlElem.innerText = `${isPos ? '+' : ''}$${totalPnL} (${isPos ? '+' : ''}${pnlPct}%)`;
    totalPnlElem.style.color = isPos ? '#4ade80' : '#ef4444';
  }

  if (activeStockTab === 'buy') {
    renderBuyMarketList();
  } else {
    renderAnalysisView(totalInvested, currentVal, totalPnL, pnlPct);
  }
}

// 1. Render BUY Shares View
function renderBuyMarketList() {
  const container = document.getElementById('stock-view-buy');
  if (!container) return;

  let html = '';
  realStocksList.forEach(stock => {
    const isPos = stock.changePct >= 0;
    const owned = userStockPortfolio.get(stock.symbol)?.quantity || 0;

    html += `
    <div style="background: #151c2c; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3);">
      <div style="display: flex; align-items: center; gap: 12px;">
        <div style="font-size: 28px; width: 40px; height: 40px; background: #0f172a; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 1px solid #334155;">
          ${stock.icon}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h4 style="margin: 0; font-size: 14px; color: #f8fafc; font-weight: 800;">${stock.name}</h4>
            <span style="font-size: 11px; background: #0284c7; color: white; padding: 1px 6px; border-radius: 4px; font-weight: 700;">$${stock.symbol}</span>
            ${owned > 0 ? `<span style="font-size: 10px; background: #22c55e; color: black; padding: 1px 6px; border-radius: 4px; font-weight: 900;">Owned: ${owned}</span>` : ''}
          </div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">
            Sector: ${stock.category} • Base Price: 🪙 ${stock.basePrice}
          </div>
        </div>
      </div>
      
      <div style="display: flex; align-items: center; gap: 16px;">
        <div style="text-align: right;">
          <div style="font-size: 15px; font-weight: 900; color: #facc15;">🪙 ${stock.price} Coins</div>
          <div style="font-size: 11px; font-weight: 800; color: ${isPos ? '#4ade80' : '#ef4444'};">
            ${isPos ? '▲ +' : '▼ '}${stock.changePct}%
          </div>
        </div>
        <button class="buy-stock-action-btn" data-symbol="${stock.symbol}" style="background: linear-gradient(90deg, #16a34a, #15803d); border: none; color: white; padding: 8px 16px; border-radius: 6px; font-weight: 800; font-size: 12px; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
          🛒 BUY SHARE
        </button>
      </div>
    </div>`;
  });

  container.innerHTML = html;

  // Bind Buy Buttons
  container.querySelectorAll('.buy-stock-action-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const symbol = (e.currentTarget as HTMLElement).getAttribute('data-symbol');
      if (!symbol) return;
      buyShareStock(symbol);
    });
  });
}

// Buy Stock Logic
function buyShareStock(symbol: string) {
  const stock = realStocksList.find(s => s.symbol === symbol);
  if (!stock) return;

  if (ui.coins < stock.price) {
    loginUI.showToast(`❌ Insufficient coins! ${stock.name} costs 🪙 ${stock.price} Coins.`, "error", 2000);
    return;
  }

  ui.updateCurrency(-stock.price, 0);
  audio.playClickSound();

  const existing = userStockPortfolio.get(symbol);
  if (existing) {
    existing.quantity += 1;
    existing.totalInvested += stock.price;
    existing.avgBuyPrice = Math.round(existing.totalInvested / existing.quantity);
  } else {
    userStockPortfolio.set(symbol, {
      symbol: symbol,
      quantity: 1,
      avgBuyPrice: stock.price,
      totalInvested: stock.price
    });
  }

  loginUI.showToast(`📈 Successfully Bought 1 Share of ${stock.name} ($${stock.symbol}) for 🪙 ${stock.price} Coins!`, "success", 2500);
  renderStockMarketUI();
}

// 2. Render SEE ANALYSIS View
function renderAnalysisView(totalInvested: number, currentVal: number, totalPnL: number, pnlPct: string) {
  const investedElem = document.getElementById('ana-invested-val');
  const currentElem = document.getElementById('ana-current-val');
  const pnlElem = document.getElementById('ana-pnl-val');
  const portfolioContainer = document.getElementById('stock-portfolio-list');

  if (investedElem) investedElem.innerText = totalInvested.toString();
  if (currentElem) currentElem.innerText = currentVal.toString();
  if (pnlElem) {
    const isPos = totalPnL >= 0;
    pnlElem.innerText = `${isPos ? '+' : ''}$${totalPnL} (${isPos ? '+' : ''}${pnlPct}%)`;
    pnlElem.style.color = isPos ? '#4ade80' : '#ef4444';
  }

  if (!portfolioContainer) return;

  if (userStockPortfolio.size === 0) {
    portfolioContainer.innerHTML = `
    <div style="text-align: center; padding: 40px 20px; color: #94a3b8; background: #151c2c; border-radius: 8px; border: 1px dashed #334155;">
      <div style="font-size: 36px; margin-bottom: 8px;">📊</div>
      <h3 style="margin: 0; color: #f8fafc; font-size: 15px;">No Shares in Portfolio Yet</h3>
      <p style="margin: 4px 0 0 0; font-size: 12px;">Switch to the <b>BUY Shares</b> tab to start building your real-world stock portfolio!</p>
    </div>`;
    return;
  }

  let html = '';
  userStockPortfolio.forEach((item, symbol) => {
    const stock = realStocksList.find(s => s.symbol === symbol);
    if (!stock) return;

    const curMarketWorth = item.quantity * stock.price;
    const stockPnL = curMarketWorth - item.totalInvested;
    const stockPnLPct = ((stockPnL / item.totalInvested) * 100).toFixed(1);
    const isPos = stockPnL >= 0;

    // Generate real price trend tracing visual bar
    const minP = Math.min(...stock.history);
    const maxP = Math.max(...stock.history);
    const trendBars = stock.history.map(p => {
      const h = maxP === minP ? 50 : Math.round(((p - minP) / (maxP - minP)) * 80 + 20);
      return `<div style="flex:1; height:${h}%; background:${p >= stock.basePrice ? '#4ade80' : '#ef4444'}; border-radius:2px;"></div>`;
    }).join('');

    html += `
    <div style="background: #151c2c; padding: 12px 14px; border-radius: 8px; border: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3);">
      <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
        <div style="font-size: 28px; width: 44px; height: 44px; background: #0f172a; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 1px solid #334155;">
          ${stock.icon}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h4 style="margin: 0; font-size: 14px; color: #f8fafc; font-weight: 800;">${stock.name}</h4>
            <span style="font-size: 10px; background: #0284c7; color: white; padding: 1px 6px; border-radius: 4px; font-weight: 700;">$${stock.symbol}</span>
            <span style="font-size: 11px; background: #334155; color: #f8fafc; padding: 1px 8px; border-radius: 10px; font-weight: 800;">Quantity: ${item.quantity} Shares</span>
          </div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 3px;">
            Avg Buy: 🪙 ${item.avgBuyPrice} • Current Live: 🪙 ${stock.price} • Invested: 🪙 ${item.totalInvested}
          </div>
        </div>
      </div>

      <!-- Real Price Rise / Drop Tracing Chart -->
      <div style="width: 100px; height: 28px; display: flex; align-items: flex-end; gap: 2px; background: #0f172a; padding: 4px; border-radius: 4px; border: 1px solid #1e293b; margin: 0 16px;">
        ${trendBars}
      </div>

      <!-- Live PnL & Sell Action Button -->
      <div style="display: flex; align-items: center; gap: 16px;">
        <div style="text-align: right;">
          <div style="font-size: 14px; font-weight: 900; color: #38bdf8;">Worth: 🪙 ${curMarketWorth}</div>
          <div style="font-size: 11px; font-weight: 800; color: ${isPos ? '#4ade80' : '#ef4444'};">
            ${isPos ? '▲ Profit: +' : '▼ Loss: '}$${stockPnL} (${isPos ? '+' : ''}${stockPnLPct}%)
          </div>
        </div>

        <button class="sell-stock-action-btn" data-symbol="${stock.symbol}" style="background: linear-gradient(90deg, #ea580c, #c2410c); border: none; color: white; padding: 8px 16px; border-radius: 6px; font-weight: 800; font-size: 12px; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
          💵 SELL SHARE
        </button>
      </div>
    </div>`;
  });

  portfolioContainer.innerHTML = html;

  // Bind Sell Buttons
  portfolioContainer.querySelectorAll('.sell-stock-action-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const symbol = (e.currentTarget as HTMLElement).getAttribute('data-symbol');
      if (!symbol) return;
      sellShareStock(symbol);
    });
  });
}

// Sell Stock Logic
function sellShareStock(symbol: string) {
  const item = userStockPortfolio.get(symbol);
  const stock = realStocksList.find(s => s.symbol === symbol);
  if (!item || !stock) return;

  const sellPrice = stock.price;
  const pnlPerShare = sellPrice - item.avgBuyPrice;

  // Credit coins to player
  ui.updateCurrency(sellPrice, 0);
  audio.playClickSound();

  if (item.quantity > 1) {
    item.quantity -= 1;
    item.totalInvested -= item.avgBuyPrice;
  } else {
    userStockPortfolio.delete(symbol);
  }

  const pnlText = pnlPerShare >= 0 ? `+${pnlPerShare}` : `${pnlPerShare}`;
  loginUI.showToast(`💵 Sold 1 Share of ${stock.name} for 🪙 ${sellPrice} Coins! (P&L: ${pnlText} Coins)`, "success", 2500);

  renderStockMarketUI();
}

// Initial render call for stock market
renderStockMarketUI();

// ── VOXEL REAL ESTATE & BUSINESS EMPIRE SYSTEM ─────────────────────
interface RealEstateProperty {
  id: string;
  name: string;
  category: string;
  icon: string;
  price: number;        // Purchase price in Coins
  hourlyIncome: number; // Income generated per hour in Coins
  description: string;
}

interface OwnedProperty {
  id: string;
  count: number;
  totalInvested: number;
}

const realEstateCatalog: RealEstateProperty[] = [
  { id: "cyber_cafe", name: "Downtown Cyber Cafe", category: "Retail & Gaming", icon: "☕", price: 150, hourlyIncome: 15, description: "Popular local gaming cafe producing steady daily coffee & gaming income." },
  { id: "gas_station", name: "City Shell Gas Station", category: "Energy & Auto", icon: "⛽", price: 350, hourlyIncome: 40, description: "Busy city petrol pump generating high volume fuel and snack revenue." },
  { id: "fitness_gym", name: "Gold's Fitness Gym", category: "Health & Sports", icon: "🏋️", price: 600, hourlyIncome: 75, description: "Premium membership gym featuring state-of-the-art voxel workout gear." },
  { id: "vip_nightclub", name: "Neon VIP Nightclub", category: "Entertainment", icon: "🍸", price: 1200, hourlyIncome: 160, description: "Exclusive high-end nightclub with VIP lounges and DJ performances." },
  { id: "shopping_mall", name: "Voxel Shopping Mall", category: "Commercial Real Estate", icon: "🏬", price: 2500, hourlyIncome: 350, description: "Multi-story retail center housing fashion boutiques and food courts." },
  { id: "city_bank", name: "City Commercial Bank", category: "Banking & Finance", icon: "🏦", price: 5000, hourlyIncome: 750, description: "Major financial hub collecting loan interest and transaction fees." },
  { id: "aero_factory", name: "Aero Defense Factory", category: "Military Industry", icon: "🚀", price: 10000, hourlyIncome: 1600, description: "High-tech defense plant manufacturing tactical jet components & drones." },
  { id: "diamond_tower", name: "Diamond Tower Skyscraper", category: "Luxury High-Rise", icon: "🏢", price: 25000, hourlyIncome: 4500, description: "Iconic 80-story luxury corporate headquarters dominating the skyline." },
  { id: "luxury_resort", name: "Grand Resort & Casino", category: "Hospitality & Gaming", icon: "🏨", price: 50000, hourlyIncome: 9500, description: "5-star beachfront resort, high-stakes casino tables, and luxury suites." },
  { id: "nuclear_plant", name: "Nuclear Power Station", category: "Clean Energy Grid", icon: "🏭", price: 100000, hourlyIncome: 22000, description: "Massive atomic energy grid supplying power to the entire Voxel city!" }
];

const userRealEstatePortfolio = new Map<string, OwnedProperty>();
let uncollectedRentAccumulated = 0;
let activeRETab: 'buy' | 'portfolio' = 'buy';

// Passive Income Timer: Accumulate rent every 10 seconds (pro-rated per minute/hour)
setInterval(() => {
  let totalHourlyRate = 0;
  userRealEstatePortfolio.forEach((owned, propId) => {
    const prop = realEstateCatalog.find(p => p.id === propId);
    if (prop) {
      totalHourlyRate += prop.hourlyIncome * owned.count;
    }
  });

  if (totalHourlyRate > 0) {
    const tickIncome = Math.max(1, Math.round(totalHourlyRate / 360));
    uncollectedRentAccumulated += tickIncome;
    renderRealEstateUI();
  }
}, 10000);

// Tab Buttons Handlers
document.getElementById('re-tab-buy')?.addEventListener('click', () => {
  activeRETab = 'buy';
  audio.playClickSound();
  updateRETabButtons();
  renderRealEstateUI();
});

document.getElementById('re-tab-portfolio')?.addEventListener('click', () => {
  activeRETab = 'portfolio';
  audio.playClickSound();
  updateRETabButtons();
  renderRealEstateUI();
});

document.getElementById('re-collect-all-btn')?.addEventListener('click', () => {
  if (uncollectedRentAccumulated <= 0) {
    loginUI.showToast("ℹ️ No uncollected rent right now! Rent accumulates every 10 seconds.", "info", 2000);
    return;
  }
  const collected = uncollectedRentAccumulated;
  uncollectedRentAccumulated = 0;
  ui.updateCurrency(collected, 0);
  audio.playClickSound();
  loginUI.showToast(`💰 COLLECTED 🪙 ${collected} Coins in Passive Business Profits!`, "success", 3000);
  renderRealEstateUI();
});

function updateRETabButtons() {
  const buyBtn = document.getElementById('re-tab-buy');
  const portBtn = document.getElementById('re-tab-portfolio');
  const buyView = document.getElementById('re-view-buy');
  const portView = document.getElementById('re-view-portfolio');

  if (activeRETab === 'buy') {
    if (buyBtn) { buyBtn.style.background = '#eab308'; buyBtn.style.color = 'black'; }
    if (portBtn) { portBtn.style.background = '#334155'; portBtn.style.color = '#94a3b8'; }
    if (buyView) buyView.style.display = 'flex';
    if (portView) portView.style.display = 'none';
  } else {
    if (buyBtn) { buyBtn.style.background = '#334155'; buyBtn.style.color = '#94a3b8'; }
    if (portBtn) { portBtn.style.background = '#eab308'; portBtn.style.color = 'black'; }
    if (buyView) buyView.style.display = 'none';
    if (portView) portView.style.display = 'flex';
  }
}

function renderRealEstateUI() {
  const userCoinsElem = document.getElementById('re-user-coins');
  const hourlyElem = document.getElementById('re-hourly-income');
  const uncollectedElem = document.getElementById('re-uncollected');

  if (userCoinsElem) userCoinsElem.innerText = ui.coins.toString();

  let totalHourlyRate = 0;
  userRealEstatePortfolio.forEach((owned, propId) => {
    const prop = realEstateCatalog.find(p => p.id === propId);
    if (prop) {
      totalHourlyRate += prop.hourlyIncome * owned.count;
    }
  });

  if (hourlyElem) hourlyElem.innerText = totalHourlyRate.toString();
  if (uncollectedElem) uncollectedElem.innerText = uncollectedRentAccumulated.toString();

  if (activeRETab === 'buy') {
    renderRealEstateBuyList();
  } else {
    renderRealEstatePortfolioList();
  }
}

function renderRealEstateBuyList() {
  const container = document.getElementById('re-view-buy');
  if (!container) return;

  let html = '';
  realEstateCatalog.forEach(prop => {
    const owned = userRealEstatePortfolio.get(prop.id)?.count || 0;

    html += `
    <div style="background: #151c2c; padding: 12px 14px; border-radius: 8px; border: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3);">
      <div style="display: flex; align-items: center; gap: 14px; flex: 1;">
        <div style="font-size: 32px; width: 48px; height: 48px; background: #0f172a; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 1px solid #334155;">
          ${prop.icon}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h4 style="margin: 0; font-size: 15px; color: #f8fafc; font-weight: 800;">${prop.name}</h4>
            <span style="font-size: 10px; background: #854d0e; color: #facc15; padding: 1px 6px; border-radius: 4px; font-weight: 800;">${prop.category}</span>
            ${owned > 0 ? `<span style="font-size: 10px; background: #22c55e; color: black; padding: 1px 6px; border-radius: 4px; font-weight: 900;">Owned: ${owned}</span>` : ''}
          </div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 3px;">
            ${prop.description}
          </div>
        </div>
      </div>

      <div style="display: flex; align-items: center; gap: 16px;">
        <div style="text-align: right;">
          <div style="font-size: 15px; font-weight: 900; color: #facc15;">🪙 ${prop.price} Coins</div>
          <div style="font-size: 11px; font-weight: 800; color: #4ade80;">
            Income: +🪙 ${prop.hourlyIncome} / hr
          </div>
        </div>
        <button class="buy-prop-btn" data-id="${prop.id}" style="background: linear-gradient(90deg, #eab308, #ca8a04); border: none; color: black; padding: 8px 16px; border-radius: 6px; font-weight: 800; font-size: 12px; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
          🏬 BUY PROPERTY
        </button>
      </div>
    </div>`;
  });

  container.innerHTML = html;

  container.querySelectorAll('.buy-prop-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const propId = (e.currentTarget as HTMLElement).getAttribute('data-id');
      if (propId) buyRealEstateProperty(propId);
    });
  });
}

function buyRealEstateProperty(propId: string) {
  const prop = realEstateCatalog.find(p => p.id === propId);
  if (!prop) return;

  if (ui.coins < prop.price) {
    loginUI.showToast(`❌ Insufficient coins! ${prop.name} costs 🪙 ${prop.price} Coins.`, "error", 2000);
    return;
  }

  ui.updateCurrency(-prop.price, 0);
  audio.playClickSound();

  const existing = userRealEstatePortfolio.get(propId);
  if (existing) {
    existing.count += 1;
    existing.totalInvested += prop.price;
  } else {
    userRealEstatePortfolio.set(propId, {
      id: propId,
      count: 1,
      totalInvested: prop.price
    });
  }

  loginUI.showToast(`🏢 Successfully Purchased ${prop.name}! Generating +🪙 ${prop.hourlyIncome} / hr Passive Income!`, "success", 3000);
  renderRealEstateUI();
}

function renderRealEstatePortfolioList() {
  const container = document.getElementById('re-owned-list');
  if (!container) return;

  if (userRealEstatePortfolio.size === 0) {
    container.innerHTML = `
    <div style="text-align: center; padding: 40px 20px; color: #94a3b8; background: #151c2c; border-radius: 8px; border: 1px dashed #334155;">
      <div style="font-size: 36px; margin-bottom: 8px;">🏢</div>
      <h3 style="margin: 0; color: #f8fafc; font-size: 15px;">No Properties Owned Yet</h3>
      <p style="margin: 4px 0 0 0; font-size: 12px;">Switch to the <b>BUY Commercial Properties</b> tab to start earning passive hourly rent!</p>
    </div>`;
    return;
  }

  let html = '';
  userRealEstatePortfolio.forEach((owned, propId) => {
    const prop = realEstateCatalog.find(p => p.id === propId);
    if (!prop) return;

    const totalPropHourly = prop.hourlyIncome * owned.count;

    html += `
    <div style="background: #151c2c; padding: 12px 14px; border-radius: 8px; border: 1px solid #334155; display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; align-items: center; gap: 14px;">
        <div style="font-size: 32px; width: 48px; height: 48px; background: #0f172a; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 1px solid #334155;">
          ${prop.icon}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h4 style="margin: 0; font-size: 15px; color: #f8fafc; font-weight: 800;">${prop.name}</h4>
            <span style="font-size: 11px; background: #334155; color: #facc15; padding: 1px 8px; border-radius: 10px; font-weight: 800;">Owned: ${owned.count} Units</span>
          </div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 3px;">
            Total Capital Invested: 🪙 ${owned.totalInvested} Coins
          </div>
        </div>
      </div>

      <div style="text-align: right;">
        <div style="font-size: 15px; font-weight: 900; color: #4ade80;">+🪙 ${totalPropHourly} / hr</div>
        <div style="font-size: 11px; color: #38bdf8; font-weight: bold;">Passive Payout Active</div>
      </div>
    </div>`;
  });

  container.innerHTML = html;
}

// Initial render call for real estate
renderRealEstateUI();

// ── CRYPTO MINING RIG & TOR DARK WEB SYSTEM ─────────────────────
let isCryptoMiningActive = false;
let cryptoHashrateMHs = 45.0; // Initial RTX 4090 hash rate
let userVTCBalance = 0.0000;
let miningIntervalId: any = null;
let activeCryptoTab: 'miner' | 'darkweb' = 'miner';

// Mining engine loop: hashes blocks every 2 seconds when active
function startCryptoMinerEngine() {
  if (isCryptoMiningActive) return;
  isCryptoMiningActive = true;
  
  const statusText = document.getElementById('crypto-miner-status-text');
  const toggleBtn = document.getElementById('crypto-toggle-miner-btn');
  if (statusText) { statusText.innerText = "🟢 ACTIVE (MINING)"; statusText.style.color = "#22c55e"; }
  if (toggleBtn) { toggleBtn.innerText = "⏸ STOP GPU MINER"; toggleBtn.style.background = "#ef4444"; toggleBtn.style.color = "white"; }

  const logBox = document.getElementById('crypto-miner-log');
  if (logBox) {
    logBox.innerHTML += `<div>[MINER] Starting Cuda GPU Miner with ${cryptoHashrateMHs.toFixed(1)} MH/s hash rate...</div>`;
    logBox.scrollTop = logBox.scrollHeight;
  }

  miningIntervalId = setInterval(() => {
    // Reward pro-rated based on MH/s
    const reward = (cryptoHashrateMHs / 1000) * 0.05 + (Math.random() * 0.0005);
    userVTCBalance += reward;
    
    renderCryptoUI();

    const blockNum = Math.floor(840000 + Math.random() * 50000);
    const logBox = document.getElementById('crypto-miner-log');
    if (logBox && Math.random() < 0.7) {
      logBox.innerHTML += `<div>[MINED] Block #${blockNum} solved! Reward: +${reward.toFixed(4)} VTC | Bal: ${userVTCBalance.toFixed(4)} VTC</div>`;
      logBox.scrollTop = logBox.scrollHeight;
    }
  }, 2000);
}

function stopCryptoMinerEngine() {
  isCryptoMiningActive = false;
  if (miningIntervalId) clearInterval(miningIntervalId);

  const statusText = document.getElementById('crypto-miner-status-text');
  const toggleBtn = document.getElementById('crypto-toggle-miner-btn');
  if (statusText) { statusText.innerText = "🔴 STOPPED"; statusText.style.color = "#ef4444"; }
  if (toggleBtn) { toggleBtn.innerText = "▶ START GPU MINER"; toggleBtn.style.background = "#22c55e"; toggleBtn.style.color = "black"; }

  const logBox = document.getElementById('crypto-miner-log');
  if (logBox) {
    logBox.innerHTML += `<div>[MINER] GPU Miner paused by user.</div>`;
    logBox.scrollTop = logBox.scrollHeight;
  }
}

// Convert VTC to Coins (1 VTC = 25 Coins)
function sellVTCForCoins() {
  if (userVTCBalance <= 0.001) {
    loginUI.showToast("❌ Insufficient VTC balance to convert!", "error", 2000);
    return;
  }
  const coinsEarned = Math.floor(userVTCBalance * 25);
  userVTCBalance = 0.0000;
  ui.updateCurrency(coinsEarned, 0);
  audio.playClickSound();
  loginUI.showToast(`💰 Sold VTC Crypto for 🪙 ${coinsEarned} Cash Coins!`, "success", 3000);
  renderCryptoUI();
}

// Tab Handlers
document.getElementById('crypto-tab-miner')?.addEventListener('click', () => {
  activeCryptoTab = 'miner';
  audio.playClickSound();
  updateCryptoTabButtons();
});

document.getElementById('crypto-tab-darkweb')?.addEventListener('click', () => {
  activeCryptoTab = 'darkweb';
  audio.playClickSound();
  updateCryptoTabButtons();
});

document.getElementById('crypto-toggle-miner-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  if (isCryptoMiningActive) stopCryptoMinerEngine();
  else startCryptoMinerEngine();
});

document.getElementById('crypto-convert-btn')?.addEventListener('click', sellVTCForCoins);

function updateCryptoTabButtons() {
  const minerBtn = document.getElementById('crypto-tab-miner');
  const darkBtn = document.getElementById('crypto-tab-darkweb');
  const minerView = document.getElementById('crypto-view-miner');
  const darkView = document.getElementById('crypto-view-darkweb');

  if (activeCryptoTab === 'miner') {
    if (minerBtn) { minerBtn.style.background = '#9333ea'; minerBtn.style.color = 'white'; }
    if (darkBtn) { darkBtn.style.background = '#334155'; darkBtn.style.color = '#94a3b8'; }
    if (minerView) minerView.style.display = 'flex';
    if (darkView) darkView.style.display = 'none';
  } else {
    if (minerBtn) { minerBtn.style.background = '#334155'; minerBtn.style.color = '#94a3b8'; }
    if (darkBtn) { darkBtn.style.background = '#9333ea'; darkBtn.style.color = 'white'; }
    if (minerView) minerView.style.display = 'none';
    if (darkView) darkView.style.display = 'flex';
  }
}

function renderCryptoUI() {
  const hashElem = document.getElementById('crypto-hashrate');
  const vtcElem = document.getElementById('crypto-vtc-bal');
  const userCoinsElem = document.getElementById('crypto-user-coins');

  if (hashElem) hashElem.innerText = cryptoHashrateMHs.toFixed(1);
  if (vtcElem) vtcElem.innerText = userVTCBalance.toFixed(4);
  if (userCoinsElem) userCoinsElem.innerText = ui.coins.toString();
}

// Upgrade Rig Buttons
document.querySelectorAll('.upgrade-rig-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const cost = parseInt((e.currentTarget as HTMLElement).getAttribute('data-cost') || '500');
    const hashBoost = parseFloat((e.currentTarget as HTMLElement).getAttribute('data-hash') || '50');

    if (ui.coins < cost) {
      loginUI.showToast(`❌ Insufficient Coins! Rig upgrade costs 🪙 ${cost} Coins.`, "error", 2000);
      return;
    }

    ui.updateCurrency(-cost, 0);
    cryptoHashrateMHs += hashBoost;
    audio.playClickSound();
    loginUI.showToast(`⚡ RIG UPGRADED! Hash rate boosted by +${hashBoost} MH/s! (Total: ${cryptoHashrateMHs} MH/s)`, "success", 3000);
    renderCryptoUI();
  });
});

// Dark Web Buy Buttons
document.querySelectorAll('.darkweb-buy-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const item = (e.currentTarget as HTMLElement).getAttribute('data-item') || 'railgun';
    const cost = parseInt((e.currentTarget as HTMLElement).getAttribute('data-cost') || '400');

    if (ui.coins < cost) {
      loginUI.showToast(`❌ Insufficient Coins! Black Market item costs 🪙 ${cost} Coins.`, "error", 2000);
      return;
    }

    ui.updateCurrency(-cost, 0);
    audio.playClickSound();

    if (item === 'railgun') {
      loginUI.showToast("⚡ UNLOCKED: Electromagnetic Railgun Prototype! (150 Piercing Damage)", "success", 3500);
    } else if (item === 'shield') {
      loginUI.showToast("🛡️ ACTIVATED: 30-Second Forcefield Barrier! Invincibility Active.", "success", 3500);
    } else if (item === 'orbital') {
      triggerExplosionOfRadius(player.position, 50);
      loginUI.showToast("🚀 TACTICAL ORBITAL LASER STRIKE EXECUTED! (50-Block Destruction)", "error", 4000);
    } else if (item === 'cloak') {
      loginUI.showToast("👻 ACTIVATED: Optical Cloaking Suit! Invisibility engaged.", "success", 3500);
    }

    renderCryptoUI();
  });
});

renderCryptoUI();

// ── 🚨 5-STAR GTA-STYLE WANTED LEVEL SYSTEM ─────────────────────
let currentWantedStars = 0;
let wantedCooldownTimer = 0;

function setWantedLevel(stars: number) {
  currentWantedStars = Math.max(0, Math.min(5, stars));
  wantedCooldownTimer = 15; // 15 seconds of peace needed to decay 1 star

  // Update HUD Stars UI
  for (let i = 1; i <= 5; i++) {
    const starElem = document.getElementById(`star-${i}`);
    if (starElem) {
      if (i <= currentWantedStars) {
        starElem.style.color = '#facc15';
        starElem.style.textShadow = '0 0 10px #facc15';
      } else {
        starElem.style.color = '#475569';
        starElem.style.textShadow = 'none';
      }
    }
  }

  if (currentWantedStars > 0) {
    audio.playCountdownBeep(true);
    const starDesc = [
      "",
      "⭐ 1-STAR WANTED: Disturbance! Beat Cops searching for suspect.",
      "⭐⭐ 2-STARS WANTED: Armed Felony! Police Officers opening fire.",
      "⭐⭐⭐ 3-STARS WANTED: Severe Felony! SWAT Teams deploying cruisers.",
      "⭐⭐⭐⭐ 4-STARS WANTED: State Emergency! Tactical SWAT & Attack Helicopters dispatched!",
      "⭐⭐⭐⭐⭐ 5-STARS WANTED: MILITARY SIEGE! Military Tanks & Interceptor Jets scrambled!"
    ];
    loginUI.showToast(starDesc[currentWantedStars], "error", 3500);
  }
}

function triggerWantedIncrease(starsToAdd: number = 1) {
  setWantedLevel(currentWantedStars + starsToAdd);
}

// Cooldown / Decay Loop in main game loop
setInterval(() => {
  if (currentWantedStars > 0) {
    wantedCooldownTimer -= 1;
    if (wantedCooldownTimer <= 0) {
      setWantedLevel(currentWantedStars - 1);
      if (currentWantedStars === 0) {
        loginUI.showToast("🟢 WANTED LEVEL CLEARED! Police lost sight of suspect.", "success", 3000);
      }
    }
  }
}, 1000);

// Export to window for global access
(window as any).triggerWantedIncrease = triggerWantedIncrease;

// ── 🚀 SPACEX / ISRO SPACEPORT & EXTRATERRESTRIAL EXPLORATION SYSTEM ──
let selectedSpaceDestination: 'moon' | 'mars' = 'moon';
let activeWorldBiome: 'earth' | 'moon' | 'mars' = 'earth';
(window as any).activeWorldBiome = activeWorldBiome;

// Selector Handlers
document.querySelectorAll('.select-destination-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const target = (e.currentTarget as HTMLElement).getAttribute('data-target') as 'moon' | 'mars';
    selectedSpaceDestination = target;
    audio.playClickSound();

    const targetText = document.getElementById('space-target-text');
    const moonCard = document.getElementById('space-card-moon');
    const marsCard = document.getElementById('space-card-mars');

    if (target === 'moon') {
      if (targetText) targetText.innerText = "🌙 Earth Moon Surface";
      if (moonCard) moonCard.style.border = "2px solid #0284c7";
      if (marsCard) marsCard.style.border = "1px solid #334155";
    } else {
      if (targetText) targetText.innerText = "🔴 Mars Red Planet";
      if (moonCard) moonCard.style.border = "1px solid #334155";
      if (marsCard) marsCard.style.border = "2px solid #ef4444";
    }

    loginUI.showToast(`🌌 Space Target Set to ${target === 'moon' ? 'Earth Moon Surface 🌙' : 'Mars Red Planet 🔴'}!`, "info", 2000);
  });
});

// Launch Rocket Sequence
document.getElementById('space-launch-btn')?.addEventListener('click', () => {
  audio.playCountdownBeep(true);
  
  // Close Spaceport App Window & Laptop Overlay
  const spaceWin = document.getElementById('win-app-spaceport');
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  if (spaceWin) spaceWin.classList.add('hidden');
  if (laptopOverlay) laptopOverlay.classList.add('hidden');

  ui.setLockStatus(false, false);
  loginUI.showToast("🚀 ROCKET ENGINE IGNITED! T-MINUS 3... 2... 1... LIFT OFF!", "error", 3000);

  // Animate rocket launch sequence into stratosphere
  setTimeout(() => {
    activeWorldBiome = selectedSpaceDestination;
    
    // Teleport player high into space sky and apply Low Gravity Physics!
    player.position.set(0, 150, 0);
    const gravText = document.getElementById('space-gravity-text');

    if (selectedSpaceDestination === 'moon') {
      player.jumpForce = 22.0; // High astronaut jump on Moon!
      scene.background = new THREE.Color(0x020617); // Deep black space sky
      scene.fog = new THREE.FogExp2(0x020617, 0.002);
      if (gravText) gravText.innerText = "🌙 Moon Low Gravity (1.6 m/s²)";
      loginUI.showToast("🌙 TOUCHDOWN ON EARTH MOON SURFACE! Astronaut Low-Gravity Jump Active!", "success", 4000);
    } else {
      player.jumpForce = 16.0; // Mars Low Gravity jump!
      scene.background = new THREE.Color(0x7f1d1d); // Red Martian sky
      scene.fog = new THREE.FogExp2(0x7f1d1d, 0.003);
      if (gravText) gravText.innerText = "🔴 Mars Low Gravity (3.7 m/s²)";
      loginUI.showToast("🔴 TOUCHDOWN ON MARS RED PLANET! Martian Volcanic Environment Active!", "success", 4000);
    }
  }, 2500);
});

// Return to Earth City Ground
document.getElementById('space-return-earth-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  activeWorldBiome = 'earth';
  player.jumpForce = 9.0; // Earth normal gravity jump
  player.position.set(0, 20, 0);

  scene.background = new THREE.Color(0x60a5fa); // Earth blue sky
  scene.fog = new THREE.FogExp2(0x60a5fa, 0.001);

  const gravText = document.getElementById('space-gravity-text');
  if (gravText) gravText.innerText = "🌍 Earth Normal (9.8 m/s²)";

  loginUI.showToast("🌍 LANDED BACK ON EARTH CITY GROUND! Standard Gravity Restored.", "success", 3000);
});

// ── 🛡️ AUTOMATED SAM AIR DEFENSE MISSILE TURRET SYSTEM ──────────
interface DeployedSamTurret {
  id: string;
  mesh: THREE.Group;
  headMesh: THREE.Mesh;
  pos: THREE.Vector3;
  reloadTimer: number;
  targetsDestroyed: number;
}

const activeSamTurrets: DeployedSamTurret[] = [];

// Deploy SAM Turret Handler
document.getElementById('sam-deploy-btn')?.addEventListener('click', () => {
  const cost = 500;
  if (ui.coins < cost) {
    loginUI.showToast(`❌ Insufficient Coins! SAM Turret costs 🪙 ${cost} Coins.`, "error", 2000);
    return;
  }

  ui.updateCurrency(-cost, 0);
  audio.playClickSound();

  // Create 3D PATRIOT SAM Turret Mesh
  const turretGroup = new THREE.Group();

  // 1. Base Stand
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 });
  const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 0.8, 8), baseMat);
  baseMesh.position.y = 0.4;
  turretGroup.add(baseMesh);

  // 2. Swivel Head & Dual Missile Tubes
  const headMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.7, roughness: 0.3 });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.8), headMat);
  headMesh.position.y = 1.3;

  // Radar Lens
  const radarLens = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  radarLens.rotation.x = Math.PI / 2;
  radarLens.position.set(0, 0.3, -0.9);
  headMesh.add(radarLens);

  // Dual Missile Launch Tubes
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 });
  const leftTube = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 12), tubeMat);
  leftTube.rotation.x = Math.PI / 2;
  leftTube.position.set(-0.6, 0, 0.2);

  const rightTube = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 12), tubeMat);
  rightTube.rotation.x = Math.PI / 2;
  rightTube.position.set(0.6, 0, 0.2);
  headMesh.add(leftTube, rightTube);

  turretGroup.add(headMesh);

  // Position turret in front of player facing player direction
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();

  const pos = player.position.clone().add(dir.multiplyScalar(6.0));
  const groundY = findSurfaceY(pos.x, pos.z, 50);
  pos.y = groundY;

  turretGroup.position.copy(pos);
  scene.add(turretGroup);

  const turretId = `sam_${Date.now()}`;
  activeSamTurrets.push({
    id: turretId,
    mesh: turretGroup,
    headMesh: headMesh,
    pos: pos.clone(),
    reloadTimer: 0,
    targetsDestroyed: 0
  });

  loginUI.showToast("🛡️ AUTOMATED SAM TURRET DEPLOYED! Airspace radar auto-lock active.", "success", 3000);
  renderSamTurretsUI();
});

function renderSamTurretsUI() {
  const countElem = document.getElementById('sam-active-count');
  const userCoinsElem = document.getElementById('sam-user-coins');
  const listContainer = document.getElementById('sam-turrets-list');

  if (countElem) countElem.innerText = `${activeSamTurrets.length} Deployed`;
  if (userCoinsElem) userCoinsElem.innerText = ui.coins.toString();

  if (!listContainer) return;

  if (activeSamTurrets.length === 0) {
    listContainer.innerHTML = `
    <div style="text-align: center; padding: 30px 20px; color: #94a3b8; background: #0f172a; border-radius: 8px; border: 1px dashed #334155;">
      <div style="font-size: 32px; margin-bottom: 6px;">📡</div>
      <h4 style="margin: 0; color: #f8fafc; font-size: 14px;">No SAM Turrets Deployed</h4>
      <p style="margin: 4px 0 0 0; font-size: 11px;">Click DEPLOY SAM TURRET to protect your airspace from raiders & police choppers!</p>
    </div>`;
    return;
  }

  let html = '';
  activeSamTurrets.forEach((turret, idx) => {
    html += `
    <div style="background: #0f172a; padding: 12px 14px; border-radius: 8px; border: 1px solid #1e293b; display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; align-items: center; gap: 12px;">
        <div style="font-size: 24px;">🛡️</div>
        <div>
          <h4 style="margin: 0; color: #f8fafc; font-size: 14px; font-weight: 800;">MIM-104 PATRIOT Unit #${idx + 1}</h4>
          <span style="font-size: 11px; color: #94a3b8;">Location: X:${Math.round(turret.pos.x)}, Y:${Math.round(turret.pos.y)}, Z:${Math.round(turret.pos.z)}</span>
        </div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 12px; font-weight: 800; color: #4ade80;">🟢 RADAR LOCKING</div>
        <div style="font-size: 11px; color: #38bdf8;">Targets Intercepted: ${turret.targetsDestroyed}</div>
      </div>
    </div>`;
  });

  listContainer.innerHTML = html;
}

renderSamTurretsUI();

// Auto Radar Scan & SAM Homing Missile Loop in main update
setInterval(() => {
  activeSamTurrets.forEach(turret => {
    turret.reloadTimer += 1.0;

    // Scan for active Boss
    if (activeBossMesh && activeBossHP > 0) {
      const dist = turret.pos.distanceTo(activeBossMesh.position);
      if (dist < 90.0) {
        const dx = activeBossMesh.position.x - turret.pos.x;
        const dz = activeBossMesh.position.z - turret.pos.z;
        turret.headMesh.rotation.y = Math.atan2(dx, dz);

        if (turret.reloadTimer >= 2.5) {
          turret.reloadTimer = 0;
          turret.targetsDestroyed += 1;
          audio.playAKFireSound();
          damageActiveBoss(150);
          loginUI.showToast("🛡️ SAM DEFENSE TURRET FIRED HOMING MISSILE AT BOSS! (-150 Boss HP)", "success", 2000);
          return;
        }
      }
    }

    // Scan for airborne / hostile targets (Fighter Jet or elevated position)
    if (fighterJetMesh && isJetPilotMode) {
      const dist = turret.pos.distanceTo(fighterJetPosition);
      if (dist < 65.0) {
        // Swivel turret head toward target
        const dx = fighterJetPosition.x - turret.pos.x;
        const dz = fighterJetPosition.z - turret.pos.z;
        turret.headMesh.rotation.y = Math.atan2(dx, dz);

        // Auto Launch SAM Homing Missile every 3 seconds
        if (turret.reloadTimer >= 3.0) {
          turret.reloadTimer = 0;
          turret.targetsDestroyed += 1;
          audio.playAKFireSound();
          triggerExplosionOfRadius(fighterJetPosition.clone(), 15);
          loginUI.showToast("🛡️ SAM TURRET INTERCEPTED AIRBORNE TARGET! (15-Radius SAM Explosion)", "error", 2000);
          renderSamTurretsUI();
        }
      }
    }
  });
}, 1000);

// ── 🏎️ VOXEL CUSTOMS — TUNING & PAINT GARAGE SYSTEM ──────────────
let activeJetColorHex = 0x0f172a;
let activeNitroBoostLevel = 1.0;

function renderVoxelCustomsUI() {
  const coinsElem = document.getElementById('customs-user-coins');
  if (coinsElem) coinsElem.innerText = ui.coins.toString();
}

// Color Customizer Handlers
document.querySelectorAll('.customs-color-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const colorHexStr = (e.currentTarget as HTMLElement).getAttribute('data-color') || '0x0f172a';
    const colorName = (e.currentTarget as HTMLElement).getAttribute('data-name') || 'Cyber Black';
    
    activeJetColorHex = parseInt(colorHexStr, 16);
    audio.playClickSound();

    const nameElem = document.getElementById('customs-paint-name');
    if (nameElem) nameElem.innerText = colorName;

    // Apply color real-time to 3D Fighter Jet Nose Cone and Stabilizers if spawned
    if (fighterJetMesh) {
      fighterJetMesh.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => { if (m.color) m.color.setHex(activeJetColorHex); });
          } else if (child.material.color) {
            child.material.color.setHex(activeJetColorHex);
          }
        }
      });
    }

    loginUI.showToast(`🎨 PAINT SCHEME APPLIED: ${colorName}!`, "success", 2500);
  });
});

// Performance Nitro Upgrade Handlers
document.querySelectorAll('.customs-upgrade-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const cost = parseInt((e.currentTarget as HTMLElement).getAttribute('data-cost') || '400');
    const type = (e.currentTarget as HTMLElement).getAttribute('data-type') || 'turbo';

    if (ui.coins < cost) {
      loginUI.showToast(`❌ Insufficient Coins! Performance upgrade costs 🪙 ${cost} Coins.`, "error", 2000);
      return;
    }

    ui.updateCurrency(-cost, 0);
    audio.playClickSound();

    if (type === 'turbo') {
      activeNitroBoostLevel += 0.3;
      fighterJetMaxSpeed *= 1.3;
      loginUI.showToast("🚀 STAGE 1 TWIN TURBO INSTALLED! +30% Flight Top Speed Boost!", "success", 3000);
    } else if (type === 'nitro') {
      activeNitroBoostLevel += 0.6;
      fighterJetMaxSpeed *= 1.6;
      loginUI.showToast("⚡ STAGE 2 PLASMA NITRO INSTALLED! +60% Flight Top Speed Boost!", "success", 3000);
    }

    renderVoxelCustomsUI();
  });
});

document.getElementById('icon-voxelcustoms')?.addEventListener('click', renderVoxelCustomsUI);
renderVoxelCustomsUI();

// ── 🏦 HIGH-STAKES CITY BANK HEIST SYSTEM ──────────────────────
let activeHeistStage: 1 | 2 | 3 | 4 = 1;
let isHeistHackingActive = false;

// Stage 1: Terminal Hack
document.getElementById('heist-btn-stage1')?.addEventListener('click', () => {
  if (activeHeistStage !== 1 || isHeistHackingActive) return;
  isHeistHackingActive = true;
  audio.playClickSound();

  const btn1 = document.getElementById('heist-btn-stage1') as HTMLButtonElement;
  if (btn1) { btn1.innerText = "⏳ OVERRIDING FIREWALL (10s)..."; btn1.disabled = true; }

  loginUI.showToast("⚡ INITIATING CYBER FIREWALL HACK... Bypassing security grid!", "info", 3000);

  let p = 0;
  const interval = setInterval(() => {
    p += 10;
    updateHeistProgressUI(p / 4);

    if (p >= 100) {
      clearInterval(interval);
      isHeistHackingActive = false;
      activeHeistStage = 2;
      loginUI.showToast("🟢 STAGE 1 COMPLETE: Firewall Overridden! Vault Blast Armed.", "success", 3000);
      enableHeistStage2();
    }
  }, 1000);
});

function enableHeistStage2() {
  const card1 = document.getElementById('heist-card-stage1');
  const card2 = document.getElementById('heist-card-stage2');
  const btn2 = document.getElementById('heist-btn-stage2') as HTMLButtonElement;

  if (card1) { card1.style.border = "1px solid #334155"; card1.style.opacity = "0.6"; }
  if (card2) { card2.style.border = "2px solid #ef4444"; card2.style.opacity = "1.0"; }
  if (btn2) { btn2.disabled = false; btn2.style.background = "#dc2626"; btn2.style.color = "white"; btn2.style.cursor = "pointer"; }

  const stageText = document.getElementById('heist-stage-text');
  if (stageText) { stageText.innerText = "Stage 2: Vault Blast Armed"; stageText.style.color = "#ef4444"; }
}

// Stage 2: Vault Door Blast
document.getElementById('heist-btn-stage2')?.addEventListener('click', () => {
  if (activeHeistStage !== 2) return;
  activeHeistStage = 3;
  audio.playClickSound();

  // Trigger 20-block explosion at player position
  triggerExplosionOfRadius(player.position.clone(), 20);
  loginUI.showToast("💥 THERMAL CHARGES DETONATED! Vault Door Breached!", "error", 3500);

  updateHeistProgressUI(50);
  enableHeistStage3();
});

function enableHeistStage3() {
  const card2 = document.getElementById('heist-card-stage2');
  const card3 = document.getElementById('heist-card-stage3');
  const btn3 = document.getElementById('heist-btn-stage3') as HTMLButtonElement;

  if (card2) { card2.style.border = "1px solid #334155"; card2.style.opacity = "0.6"; }
  if (card3) { card3.style.border = "2px solid #22c55e"; card3.style.opacity = "1.0"; }
  if (btn3) { btn3.disabled = false; btn3.style.background = "#22c55e"; btn3.style.color = "black"; btn3.style.cursor = "pointer"; }

  const stageText = document.getElementById('heist-stage-text');
  if (stageText) { stageText.innerText = "Stage 3: Looting Gold Vault"; stageText.style.color = "#22c55e"; }
}

// Stage 3: Collect 25,000 Coins Loot
document.getElementById('heist-btn-stage3')?.addEventListener('click', () => {
  if (activeHeistStage !== 3) return;
  activeHeistStage = 4;
  audio.playClickSound();

  ui.updateCurrency(25000, 0);
  loginUI.showToast("💰 LOOTED 🪙 25,000 GOLD COINS FROM VAULT DEPOSIT BOXES!", "success", 4000);

  updateHeistProgressUI(75);
  enableHeistStage4();
});

function enableHeistStage4() {
  const card3 = document.getElementById('heist-card-stage3');
  const card4 = document.getElementById('heist-card-stage4');
  const btn4 = document.getElementById('heist-btn-stage4') as HTMLButtonElement;

  if (card3) { card3.style.border = "1px solid #334155"; card3.style.opacity = "0.6"; }
  if (card4) { card4.style.border = "2px solid #dc2626"; card4.style.opacity = "1.0"; }
  if (btn4) { btn4.disabled = false; btn4.style.background = "#dc2626"; btn4.style.color = "white"; btn4.style.cursor = "pointer"; }

  const stageText = document.getElementById('heist-stage-text');
  if (stageText) { stageText.innerText = "Stage 4: 5-Star Getaway Escape"; stageText.style.color = "#ef4444"; }
}

// Stage 4: 5-Star Getaway Escape
document.getElementById('heist-btn-stage4')?.addEventListener('click', () => {
  if (activeHeistStage !== 4) return;
  audio.playClickSound();

  setWantedLevel(5);
  updateHeistProgressUI(100);

  loginUI.showToast("🚨 HEIST COMPLETE! 5-STAR SWAT & MILITARY SIEGE DISPATCHED! ESCAPE NOW!", "error", 5000);

  // Close Bank Heist App & Laptop Window
  const bankWin = document.getElementById('win-app-bankheist');
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  if (bankWin) bankWin.classList.add('hidden');
  if (laptopOverlay) laptopOverlay.classList.add('hidden');
  ui.setLockStatus(false, false);
});

function updateHeistProgressUI(percent: number) {
  const pText = document.getElementById('heist-percent-text');
  const pBar = document.getElementById('heist-progress-bar');
  if (pText) pText.innerText = `${Math.round(percent)}%`;
  if (pBar) pBar.style.width = `${percent}%`;
}

// ── 🤿 DEEP-SEA ATTACK SUBMARINE & UNDERWATER WORLD FISHING SYSTEM ─────
let isSubmarineSubmerged = false;
(window as any).isSubmarineSubmerged = isSubmarineSubmerged;
let subTorpedoCount = 24;

interface CaughtFish {
  name: string;
  type: 'salmon' | 'clownfish' | 'lobster' | 'megalodon';
  healHP: number;
  coinValue: number;
  icon: string;
}

const caughtFishVault: CaughtFish[] = [];
let isFishingActive = false;
const activeFish3DMeshes: { group: THREE.Group; speed: number; rotOffset: number; basePos: THREE.Vector3; tailMesh: THREE.Mesh }[] = [];

// Helper to update all Fish Count UI elements
function updateFishVaultUI() {
  const subCount = document.getElementById('sub-fish-count');
  if (subCount) subCount.innerText = `🐟 ${caughtFishVault.length} Caught`;

  const hudCount = document.getElementById('hud-fish-count-text');
  if (hudCount) hudCount.innerText = `${caughtFishVault.length} FISH`;
}

// 3D Aquatic Fish Spawner (Spawns 16 swimming 3D fish in ocean trench)
function spawnUnderwaterFishWorld() {
  activeFish3DMeshes.forEach(f => scene.remove(f.group));
  activeFish3DMeshes.length = 0;

  const fishTypes = [
    { type: 'salmon', color: 0xf97316, scaleColor: 0x94a3b8, size: 1.2 },
    { type: 'clownfish', color: 0xea580c, scaleColor: 0xffffff, size: 0.9 },
    { type: 'lobster', color: 0xd97706, scaleColor: 0xeab308, size: 1.5 },
    { type: 'megalodon', color: 0x0284c7, scaleColor: 0x0f172a, size: 2.4 }
  ];

  for (let i = 0; i < 16; i++) {
    const spec = fishTypes[i % fishTypes.length];
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.3 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: spec.scaleColor, roughness: 0.2 });

    const bodyMesh = new THREE.Mesh(new THREE.ConeGeometry(0.5 * spec.size, 1.8 * spec.size, 8), bodyMat);
    bodyMesh.rotation.x = -Math.PI / 2;

    const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8 * spec.size, 0.6 * spec.size), stripeMat);
    tailMesh.position.set(0, 0, 1.0 * spec.size);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12 * spec.size, 6, 6), eyeMat);
    eyeL.position.set(-0.25 * spec.size, 0.1 * spec.size, -0.6 * spec.size);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.12 * spec.size, 6, 6), eyeMat);
    eyeR.position.set(0.25 * spec.size, 0.1 * spec.size, -0.6 * spec.size);

    group.add(bodyMesh, tailMesh, eyeL, eyeR);

    const basePos = new THREE.Vector3(
      (Math.random() - 0.5) * 80.0,
      -35.0 + (Math.random() - 0.5) * 20.0,
      (Math.random() - 0.5) * 80.0
    );
    group.position.copy(basePos);
    scene.add(group);

    activeFish3DMeshes.push({
      group,
      speed: 0.8 + Math.random() * 1.2,
      rotOffset: Math.random() * Math.PI * 2,
      basePos,
      tailMesh
    });
  }
}

// Fish Swimming Animation Loop
let fishAnimTime = 0;
setInterval(() => {
  if (activeFish3DMeshes.length === 0) return;
  fishAnimTime += 0.1;

  activeFish3DMeshes.forEach(f => {
    f.tailMesh.rotation.y = Math.sin(fishAnimTime * 8.0 + f.rotOffset) * 0.45;

    const dx = Math.cos(fishAnimTime * 0.8 + f.rotOffset) * f.speed * 0.4;
    const dz = Math.sin(fishAnimTime * 0.8 + f.rotOffset) * f.speed * 0.4;
    const dy = Math.sin(fishAnimTime * 1.2 + f.rotOffset) * 0.1;

    f.group.position.x = f.basePos.x + dx * 10.0;
    f.group.position.z = f.basePos.z + dz * 10.0;
    f.group.position.y = f.basePos.y + dy * 2.0;

    f.group.rotation.y = Math.atan2(dx, dz);
  });
}, 50);

// Robust Water Proximity Checker
function checkIsPlayerNearWater(): boolean {
  if (isSubmarineSubmerged) return true;

  const px = Math.floor(player.position.x);
  const py = Math.floor(player.position.y);
  const pz = Math.floor(player.position.z);

  // If player is at sea level or lower in world (y <= 22)
  if (py <= 22) return true;

  // Scan a 14-block radius around player for any WATER blocks
  for (let dx = -14; dx <= 14; dx += 3) {
    for (let dz = -14; dz <= 14; dz += 3) {
      for (let dy = -8; dy <= 6; dy += 1) {
        if (world.getBlock(px + dx, py + dy, pz + dz) === BlockType.WATER) {
          return true;
        }
      }
    }
  }

  return false;
}

// Dynamic HUD Visibility Loop: Only show Fishing Quick Action HUD when near water or submerged!
setInterval(() => {
  const hud = document.getElementById('fishing-quick-hud');
  if (!hud) return;

  const isNearWater = checkIsPlayerNearWater();
  if (isNearWater) {
    hud.style.display = 'flex';
  } else {
    hud.style.display = 'none';
  }
}, 250);

// Water Ripple Ring Helper for Realistic Fishing Animation
function spawnWaterRipples(pos: THREE.Vector3) {
  const ringGeo = new THREE.RingGeometry(0.2, 0.4, 16);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.copy(pos);
  scene.add(ringMesh);

  let scale = 1.0;
  let opacity = 0.9;
  const rippleAnim = setInterval(() => {
    scale += 0.15;
    opacity -= 0.05;
    ringMesh.scale.set(scale, scale, scale);
    ringMat.opacity = opacity;

    if (opacity <= 0) {
      clearInterval(rippleAnim);
      scene.remove(ringMesh);
      ringGeo.dispose();
      ringMat.dispose();
    }
  }, 40);
}

// Water & Sparkle Particle Helper Functions for Realistic Fishing
function spawnWaterSplashParticles(pos: THREE.Vector3) {
  const particleGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
  const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });

  for (let i = 0; i < 20; i++) {
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.3, (Math.random() - 0.5) * 0.6));
    scene.add(mesh);

    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 3.5,
      Math.random() * 4.5 + 2.5,
      (Math.random() - 0.5) * 3.5
    );
    activeParticles.push({ mesh, velocity, life: 0.6 });
  }
}

function spawnGoldenSparkleParticles(pos: THREE.Vector3) {
  const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  for (let i = 0; i < 28; i++) {
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8));
    scene.add(mesh);

    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 4.5,
      Math.random() * 4.0 + 2.0,
      (Math.random() - 0.5) * 4.5
    );
    activeParticles.push({ mesh, velocity, life: 0.7 });
  }
}

// Cast Fishing Rod Function with Hand-Synced 3D Rod, Pull-In Tension & Flipping Fish Animation
function castFishingRodLine() {
  const isNearWater = checkIsPlayerNearWater();
  if (!isNearWater) {
    loginUI.showToast("🌊 You must be near the ocean shore, in water, or submerged in a submarine to cast your fishing line!", "error", 3000);
    return;
  }

  if (isFishingActive) {
    loginUI.showToast("⏳ Line already cast! Waiting for fish to bite...", "info", 1500);
    return;
  }

  isFishingActive = true;
  audio.playClickSound();

  // 1. Calculate Camera & Right Hand Vectors for Perfect Alignment
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const right = new THREE.Vector3().crossVectors(camera.up, dir).normalize();
  const up = new THREE.Vector3().crossVectors(dir, right).normalize();

  // Position Fishing Rod synced to Player's Right Hand
  const handPos = player.position.clone()
    .add(dir.clone().multiplyScalar(0.7))
    .add(right.clone().multiplyScalar(0.55))
    .add(new THREE.Vector3(0, 0.4, 0));

  const rodGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.1 });

  const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 3.4, 12), poleMat);
  poleMesh.rotation.x = Math.PI / 4;
  poleMesh.position.set(0, 0.8, -1.0);

  const reelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 12), handleMat);
  reelMesh.rotation.z = Math.PI / 2;
  reelMesh.position.set(0.1, 0.3, -0.4);

  rodGroup.add(poleMesh, reelMesh);
  rodGroup.position.copy(handPos);
  rodGroup.quaternion.copy(camera.quaternion);
  scene.add(rodGroup);

  // 2. Spawn Floating Bobber in Water with Concentric Ripples
  const castPos = player.position.clone().add(dir.multiplyScalar(8.0));
  castPos.y = isSubmarineSubmerged ? player.position.y : Math.min(player.position.y, 2.0);

  const bobberGroup = new THREE.Group();
  const bobberTop = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const bobberBot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  bobberBot.position.y = -0.2;
  bobberGroup.add(bobberTop, bobberBot);
  bobberGroup.position.copy(castPos);
  scene.add(bobberGroup);

  spawnWaterSplashParticles(castPos);
  spawnWaterRipples(castPos);

  // 3. Create Dynamic Fishing Tension Line Synced to Hand Rod Tip
  const rodTipPos = handPos.clone().add(dir.clone().multiplyScalar(2.0)).add(up.clone().multiplyScalar(1.2));
  const lineGeo = new THREE.BufferGeometry().setFromPoints([rodTipPos, castPos]);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 });
  const lineMesh = new THREE.Line(lineGeo, lineMat);
  scene.add(lineMesh);

  loginUI.showToast("🎣 FISHING LINE CAST DEEP INTO WATER! Waiting for a bite...", "info", 2000);

  // 4. Bite & Reel-In Tension Stage (1.8 seconds)
  let tensionTicks = 0;
  const tensionInterval = setInterval(() => {
    tensionTicks++;
    if (bobberGroup && lineMesh) {
      const currentRodTip = player.position.clone()
        .add(dir.clone().multiplyScalar(0.7))
        .add(right.clone().multiplyScalar(0.55))
        .add(new THREE.Vector3(0, 0.4, 0))
        .add(dir.clone().multiplyScalar(2.0))
        .add(up.clone().multiplyScalar(1.2));

      lineGeo.setFromPoints([currentRodTip, bobberGroup.position]);
    }
  }, 40);

  setTimeout(() => {
    // Bobber dips underwater with splash and tension tugs
    bobberGroup.position.y -= 0.8;
    spawnWaterSplashParticles(bobberGroup.position);
    spawnWaterRipples(bobberGroup.position);
    audio.playAKFireSound();

    // Heavy tension bend effect
    rodGroup.rotation.x = 0.55;
    loginUI.showToast("🎣 BITE ON THE LINE! PULLING & REELING IN FAST!", "info", 1500);

    // 5. Reel-In Pulling & Flipping Fish Jump Stage (at 2.6 seconds)
    setTimeout(() => {
      clearInterval(tensionInterval);

      // Determine caught fish species
      const rand = Math.random();
      let caught: CaughtFish;
      let fishColor = 0xf97316;
      let fishScaleColor = 0x94a3b8;
      let fishSize = 1.2;

      if (rand < 0.50) {
        caught = { name: "Fresh Atlantic Salmon", type: "salmon", healHP: 35, coinValue: 150, icon: "🐟" };
        fishColor = 0xf97316; fishScaleColor = 0x94a3b8; fishSize = 1.2;
      } else if (rand < 0.80) {
        caught = { name: "Exotic Rainbow Clownfish", type: "clownfish", healHP: 55, coinValue: 350, icon: "🐠" };
        fishColor = 0xea580c; fishScaleColor = 0xffffff; fishSize = 1.0;
      } else if (rand < 0.95) {
        caught = { name: "Royal Golden Lobster", type: "lobster", healHP: 85, coinValue: 750, icon: "🦞" };
        fishColor = 0xd97706; fishScaleColor = 0xeab308; fishSize = 1.4;
      } else {
        caught = { name: "Legendary Megalodon Fin", type: "megalodon", healHP: 100, coinValue: 2000, icon: "🦈" };
        fishColor = 0x0284c7; fishScaleColor = 0x0f172a; fishSize = 2.2;
      }

      // Create 3D Flopping/Flipping Fish Mesh
      const jumpFish = new THREE.Group();
      const fishBody = new THREE.Mesh(new THREE.ConeGeometry(0.5 * fishSize, 1.8 * fishSize, 8), new THREE.MeshStandardMaterial({ color: fishColor, roughness: 0.3 }));
      fishBody.rotation.x = -Math.PI / 2;

      const fishTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8 * fishSize, 0.6 * fishSize), new THREE.MeshStandardMaterial({ color: fishScaleColor }));
      fishTail.position.set(0, 0, 1.0 * fishSize);

      jumpFish.add(fishBody, fishTail);
      jumpFish.position.copy(bobberGroup.position);
      scene.add(jumpFish);

      spawnWaterSplashParticles(jumpFish.position);
      spawnWaterRipples(jumpFish.position);
      audio.playQuestSuccessSound();

      // High Parabolic Arc Pulling & Flipping Animation (0.8 seconds)
      const startPos = jumpFish.position.clone();
      const endPos = player.position.clone().add(dir.clone().multiplyScalar(1.2)).add(new THREE.Vector3(0, 1.0, 0));
      let flyProgress = 0;

      const flyInterval = setInterval(() => {
        flyProgress += 0.06;
        if (flyProgress >= 1.0) {
          clearInterval(flyInterval);

          // Golden sparkle particle celebration when fish reaches player's hand!
          spawnGoldenSparkleParticles(endPos);

          jumpFish.position.copy(endPos);
          setTimeout(() => {
            scene.remove(jumpFish);
            scene.remove(bobberGroup);
            scene.remove(lineMesh);
            scene.remove(rodGroup);

            caughtFishVault.push(caught);
            updateFishVaultUI();
            isFishingActive = false;

            loginUI.showToast(`🎣 REELED IN! Caught ${caught.icon} ${caught.name}! (+${caught.healHP} HP when eaten, Worth 🪙 ${caught.coinValue} Coins)`, "success", 4500);
          }, 650);
        } else {
          // Parabolic Height Pulling Arc
          const currPos = startPos.clone().lerp(endPos, flyProgress);
          currPos.y += Math.sin(flyProgress * Math.PI) * 6.0;
          jumpFish.position.copy(currPos);

          // Realistic Fish Flopping & Flipping Motion
          jumpFish.rotation.x += 0.45;
          jumpFish.rotation.z += 0.35;
          jumpFish.rotation.y = Math.sin(flyProgress * 25.0) * 0.8;
          fishTail.rotation.y = Math.sin(flyProgress * 40.0) * 0.6; // Rapid tail wiggling!

          spawnWaterSplashParticles(currPos);
        }
      }, 45);
    }, 800);
  }, 1800);
}

// Eat Fished Fish Function
function eatFishedFish() {
  if (caughtFishVault.length === 0) {
    loginUI.showToast("❌ No caught fish in ocean vault! Press [Key K] or 🎣 Cast Line to catch fish first!", "error", 2500);
    return;
  }

  const fish = caughtFishVault.pop()!;
  audio.playQuestSuccessSound();

  player.health = Math.min(player.maxHealth, player.health + fish.healHP);
  ui.updateCurrency(fish.coinValue, 0);

  updateFishVaultUI();

  loginUI.showToast(`😋 ATE COOKED ${fish.icon} ${fish.name.toUpperCase()}! Restored +${fish.healHP} HP (${Math.round(player.health)}/${player.maxHealth} HP) & Claimed +🪙 ${fish.coinValue} Coin Bounty!`, "success", 4000);
}

// Submerge Handler
document.getElementById('sub-dive-btn')?.addEventListener('click', () => {
  audio.playClickSound();

  const subWin = document.getElementById('win-app-submarine');
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  if (subWin) subWin.classList.add('hidden');
  if (laptopOverlay) laptopOverlay.classList.add('hidden');
  ui.setLockStatus(false, false);

  isSubmarineSubmerged = true;
  player.position.set(0, -45, 0);

  scene.background = new THREE.Color(0x0284c7);
  scene.fog = new THREE.FogExp2(0x0284c7, 0.015);

  spawnUnderwaterFishWorld();

  const depthText = document.getElementById('sub-depth-text');
  if (depthText) depthText.innerText = "120m (Deep Sea Trench)";

  loginUI.showToast("🌊 SUBMARINE SUBMERGED! Deep Sea Trench, 3D Swimming Aquatic Life & Fishing Active!", "success", 4000);
});

// Fire Torpedo Handler
document.getElementById('sub-fire-torpedo-btn')?.addEventListener('click', () => {
  if (subTorpedoCount <= 0) {
    loginUI.showToast("❌ Torpedo ordnance empty!", "error", 2000);
    return;
  }

  subTorpedoCount -= 1;
  audio.playAKFireSound();

  const countText = document.getElementById('sub-torpedo-count');
  if (countText) countText.innerText = `🚀 ${subTorpedoCount} Ready`;

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const targetPos = player.position.clone().add(dir.multiplyScalar(20.0));

  triggerExplosionOfRadius(targetPos, 25);
  loginUI.showToast("🚀 SONAR TORPEDO LAUNCHED! 25-Block Underwater Seafloor Blast!", "error", 3000);
});

// Surface to Dock Handler
document.getElementById('sub-surface-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  isSubmarineSubmerged = false;

  player.position.set(0, 5, 0);
  scene.background = new THREE.Color(0x60a5fa);
  scene.fog = new THREE.FogExp2(0x60a5fa, 0.001);

  const depthText = document.getElementById('sub-depth-text');
  if (depthText) depthText.innerText = "0m (Surface Dock)";

  loginUI.showToast("⚓ SUBMARINE SURFACED TO DOCK! Atmosphere & Normal Sky Restored.", "success", 3000);
});

// Cast Fishing Line Event Listeners
document.getElementById('sub-cast-fish-btn')?.addEventListener('click', castFishingRodLine);
document.getElementById('hud-cast-fish-btn')?.addEventListener('click', castFishingRodLine);

// Eat Fish Event Listeners
document.getElementById('sub-eat-fish-btn')?.addEventListener('click', eatFishedFish);
document.getElementById('hud-eat-fish-btn')?.addEventListener('click', eatFishedFish);

(window as any).castFishingRodLine = castFishingRodLine;
(window as any).eatFishedFish = eatFishedFish;

// ── 🐉 DYNAMIC HIGH-GRAPHICS MYTHICAL BOSS RAIDS SYSTEM ──────────
let activeBossMesh: THREE.Group | null = null;
let activeBossHP = 0;
let activeBossMaxHP = 1000;
let activeBossName = "";
let activeBossType: 'dragon' | 'titan' | 'hydra' = 'dragon';
let bossAttackTimer = 0;

function updateBossHUD() {
  const container = document.getElementById('boss-hud-bar-container');
  const nameElem = document.getElementById('boss-hud-name');
  const hpText = document.getElementById('boss-hud-hp-text');
  const fill = document.getElementById('boss-hud-hp-fill');

  if (!container || !activeBossMesh || activeBossHP <= 0) {
    if (container) container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  if (nameElem) nameElem.innerText = activeBossName;
  if (hpText) hpText.innerText = `${Math.max(0, Math.round(activeBossHP))} / ${activeBossMaxHP} HP`;
  
  const pct = Math.max(0, Math.min(100, (activeBossHP / activeBossMaxHP) * 100));
  if (fill) fill.style.width = `${pct}%`;
}

function damageActiveBoss(damageAmount: number) {
  if (!activeBossMesh || activeBossHP <= 0) return;

  activeBossHP -= damageAmount;
  audio.playAKFireSound();
  updateBossHUD();

  if (activeBossHP <= 0) {
    activeBossHP = 0;
    scene.remove(activeBossMesh);
    activeBossMesh = null;
    updateBossHUD();

    if (activeBossType === 'dragon') {
      ui.updateCurrency(5000, 0);
      loginUI.showToast("🏆 ENDER DRAGON SLAIN! Unlocked Excalibur Flame Sword & +🪙 5,000 Coins!", "success", 5000);
    } else if (activeBossType === 'titan') {
      ui.updateCurrency(10000, 0);
      loginUI.showToast("🏆 CYBER TITAN DESTROYED! Unlocked Quantum Pulse Laser Rifle & +🪙 10,000 Coins!", "success", 5000);
    } else {
      ui.updateCurrency(25000, 0);
    }
  }
}

function renderBossRaidsUI() {
  const coinsElem = document.getElementById('boss-user-coins');
  if (coinsElem) coinsElem.innerText = ui.coins.toString();
}

document.querySelectorAll('.boss-summon-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const bossType = ((e.currentTarget as HTMLElement).getAttribute('data-boss') || 'dragon') as 'dragon' | 'titan' | 'hydra';
    activeBossType = bossType;
    audio.playCountdownBeep(true);

    // Close Boss App Window & Laptop Overlay
    const bossWin = document.getElementById('win-app-bossraids');
    const laptopOverlay = document.getElementById('laptop-modal-overlay');
    if (bossWin) bossWin.classList.add('hidden');
    if (laptopOverlay) laptopOverlay.classList.add('hidden');
    ui.setLockStatus(false, false);

    if (activeBossMesh) {
      scene.remove(activeBossMesh);
      activeBossMesh = null;
    }

    const bossGroup = new THREE.Group();

    if (bossType === 'dragon') {
      activeBossName = "🐉 Ender Voxel Dragon (BOSS)";
      activeBossHP = 1000;
      activeBossMaxHP = 1000;

      // High-Graphics Detailed Dragon Model
      const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.6 });
      const purpleGlowMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

      // Fuselage & Head
      const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.5, 9.0), obsidianMat);
      const headMesh = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.5, 8), obsidianMat);
      headMesh.rotation.x = -Math.PI / 2;
      headMesh.position.set(0, 0.8, -6.0);

      // Horns & Spikes
      const leftHorn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.5, 6), obsidianMat);
      leftHorn.position.set(-1.2, 2.4, -5.2);
      leftHorn.rotation.z = -0.3;
      const rightHorn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.5, 6), obsidianMat);
      rightHorn.position.set(1.2, 2.4, -5.2);
      rightHorn.rotation.z = 0.3;

      // Eyes
      const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), purpleGlowMat);
      leftEye.position.set(-1.0, 1.2, -6.8);
      const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), purpleGlowMat);
      rightEye.position.set(1.0, 1.2, -6.8);

      // Swept Dragon Wings
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.4, side: THREE.DoubleSide });
      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.3, 5.0), wingMat);
      leftWing.position.set(-7.5, 1.2, 0);
      leftWing.rotation.z = -0.15;
      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.3, 5.0), wingMat);
      rightWing.position.set(7.5, 1.2, 0);
      rightWing.rotation.z = 0.15;

      bossGroup.add(bodyMesh, headMesh, leftHorn, rightHorn, leftEye, rightEye, leftWing, rightWing);
      loginUI.showToast("🐉 ENDER VOXEL DRAGON SUMMONED! High-Graphics Dragon Airborne!", "error", 4000);
    } else if (bossType === 'titan') {
      activeBossName = "🤖 Cyber Mecha Titan (BOSS)";
      activeBossHP = 2500;
      activeBossMaxHP = 2500;

      // High-Graphics Cyber Mecha Titan Model
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.9, roughness: 0.1 });
      const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 });
      const laserCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      // Torso & Arc Reactor Chest
      const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(6.0, 9.0, 4.5), chromeMat);
      const arcReactor = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.6, 16), laserCyanMat);
      arcReactor.rotation.x = Math.PI / 2;
      arcReactor.position.set(0, 1.5, -2.4);

      // Mech Head
      const headMesh = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.8, 3.0), darkMetalMat);
      headMesh.position.set(0, 6.0, 0);

      // Visor Lens
      const visorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 0.4), laserCyanMat);
      visorMesh.position.set(0, 6.2, -1.6);

      // Shoulder Missile Pods
      const leftPod = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 3.5), darkMetalMat);
      leftPod.position.set(-4.5, 4.5, 0);
      const rightPod = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 3.5), darkMetalMat);
      rightPod.position.set(4.5, 4.5, 0);

      bossGroup.add(torsoMesh, arcReactor, headMesh, visorMesh, leftPod, rightPod);
      loginUI.showToast("🤖 CYBER MECHA TITAN SUMMONED! High-Graphics Armored Mech Active!", "error", 4000);
    } else {
      activeBossName = "🐍 Leviathan Hydra Serpent (BOSS)";
      activeBossHP = 5000;
      activeBossMaxHP = 5000;

      // High-Graphics Multi-Headed Serpent Model
      const scaleMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.3 });

      const mainBody = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.0, 14.0, 16), scaleMat);
      
      // 3 Dynamic Serpent Heads
      const head1 = new THREE.Mesh(new THREE.ConeGeometry(2.0, 4.0, 8), scaleMat);
      head1.position.set(0, 8.0, -2.5);
      head1.rotation.x = -Math.PI / 3;

      const head2 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.5, 8), scaleMat);
      head2.position.set(-3.2, 7.0, -1.5);
      head2.rotation.x = -Math.PI / 3;
      head2.rotation.z = -0.3;

      const head3 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.5, 8), scaleMat);
      head3.position.set(3.2, 7.0, -1.5);
      head3.rotation.x = -Math.PI / 3;
      head3.rotation.z = 0.3;

      bossGroup.add(mainBody, head1, head2, head3);
      loginUI.showToast("🐍 LEVIATHAN HYDRA SERPENT SUMMONED! 3-Headed Sea Monster Active!", "error", 4000);
    }

    // Add 100m Glowing Vertical Red Target Beacon for 100% Visibility
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.7 });
    const beaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 120.0, 16), beaconMat);
    beaconMesh.position.y = 60.0;
    bossGroup.add(beaconMesh);

    // Spawn Boss 50 blocks away in open area
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();

    const spawnPos = player.position.clone().add(dir.multiplyScalar(50.0));
    spawnPos.y = findSurfaceY(spawnPos.x, spawnPos.z, 50) + 8.0;
    bossGroup.position.copy(spawnPos);

    scene.add(bossGroup);
    activeBossMesh = bossGroup;
    bossWarmupCountdown = 5; // 5-second intro challenge warmup
    updateBossHUD();

    loginUI.showToast(`⚠️ WARNING: ${activeBossName} SPAWNED 50m AWAY! 5s WARM-UP BEFORE ENGAGEMENT!`, "error", 4000);
  });
});

let bossWarmupCountdown = 5;

// Dynamic AI Aggression & Boss Attack Loop
setInterval(() => {
  if (!activeBossMesh || activeBossHP <= 0) return;

  // 1. Warm-up countdown before attacking
  if (bossWarmupCountdown > 0) {
    bossWarmupCountdown -= 1;
    activeBossMesh.lookAt(player.position);
    loginUI.showToast(`🚨 ${activeBossName} ENGAGING IN T-MINUS ${bossWarmupCountdown}s! PREPARE DEFENSES!`, "info", 1000);
    return;
  }

  // 2. Boss moves & hovers toward player
  const dist = activeBossMesh.position.distanceTo(player.position);
  activeBossMesh.lookAt(player.position);

  if (dist > 14.0) {
    const moveDir = player.position.clone().sub(activeBossMesh.position).normalize();
    activeBossMesh.position.add(moveDir.multiplyScalar(1.2));
  }

  // 3. Boss Attacks Player every 3 seconds
  bossAttackTimer += 1.0;
  if (bossAttackTimer >= 3.0) {
    bossAttackTimer = 0;

    if (activeBossType === 'dragon') {
      triggerExplosionOfRadius(player.position.clone(), 12);
      loginUI.showToast("🔥 ENDER DRAGON FIRED MAGMA FIREBALL! (35 Damage)", "error", 2000);
    } else if (activeBossType === 'titan') {
      triggerExplosionOfRadius(player.position.clone(), 16);
      loginUI.showToast("⚡ CYBER TITAN FIRED PLASMA LASER STRIKE! (45 Damage)", "error", 2000);
    } else if (activeBossType === 'hydra') {
      triggerExplosionOfRadius(player.position.clone(), 20);
      loginUI.showToast("🐍 HYDRA SERPENT SPIT TOXIC ACID SPRAY! (50 Damage)", "error", 2000);
    }
  }
}, 1000);

// Export for weapon impacts
(window as any).damageActiveBoss = damageActiveBoss;

document.getElementById('icon-bossraids')?.addEventListener('click', renderBossRaidsUI);
renderBossRaidsUI();

// ── 🚁 AH-64 LONGBOW APACHE ATTACK HELICOPTER SYSTEM ───────────
let apacheMesh: THREE.Group | null = null;
let isApachePilotMode = false;
let apacheHellfireCount = 16;

// Spawn Apache Handler
document.getElementById('apache-spawn-btn')?.addEventListener('click', () => {
  audio.playClickSound();

  // Close Apache App Window & Laptop Overlay
  const apacheWin = document.getElementById('win-app-apache');
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  if (apacheWin) apacheWin.classList.add('hidden');
  if (laptopOverlay) laptopOverlay.classList.add('hidden');
  ui.setLockStatus(false, false);

  if (apacheMesh) {
    scene.remove(apacheMesh);
    apacheMesh = null;
  }

  // 3D AH-64 Apache Model (Fuselage, Dual Rotors, Hellfire Pods, Chain Cannon)
  const apacheGroup = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transmission: 0.8, opacity: 1.0, transparent: true });

  // Main Fuselage & Cockpit Canopy
  const fuselageMesh = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.0, 9.0), bodyMat);
  const cockpitMesh = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.5, 4), glassMat);
  cockpitMesh.rotation.x = -Math.PI / 2;
  cockpitMesh.position.set(0, 0.4, -5.2);

  // Tail Boom & Rotor
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 7.0), bodyMat);
  tailBoom.position.set(0, 0.8, 7.0);

  // Main Rotor Blades
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const mainRotor = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.2, 1.2), rotorMat);
  mainRotor.position.set(0, 2.2, 0);

  // Stub Wings & Hellfire Pods
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.4, 1.5), bodyMat);
  leftWing.position.set(-3.0, -0.2, 0);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.4, 1.5), bodyMat);
  rightWing.position.set(3.0, -0.2, 0);

  const leftPod = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  leftPod.rotation.x = Math.PI / 2;
  leftPod.position.set(-3.5, -0.6, 0);

  const rightPod = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  rightPod.rotation.x = Math.PI / 2;
  rightPod.position.set(3.5, -0.6, 0);

  // 30mm Chain Cannon Underbelly Turret
  const cannonMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9 }));
  cannonMesh.rotation.x = Math.PI / 2;
  cannonMesh.position.set(0, -1.8, -2.5);

  apacheGroup.add(fuselageMesh, cockpitMesh, tailBoom, mainRotor, leftWing, rightWing, leftPod, rightPod, cannonMesh);

  // Spawn in front of player
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();

  const spawnPos = player.position.clone().add(dir.multiplyScalar(8.0));
  spawnPos.y = findSurfaceY(spawnPos.x, spawnPos.z, 50) + 1.5;
  apacheGroup.position.copy(spawnPos);

  scene.add(apacheGroup);
  apacheMesh = apacheGroup;
  isApachePilotMode = true;

  player.position.copy(spawnPos);
  loginUI.showToast("🚁 AH-64 APACHE PILOT ENGAGED! Press [KeyM] for Hellfire Missile, [KeyF] for 30mm Cannon!", "success", 4000);
});

// Fire Hellfire Missile Handler
document.getElementById('apache-fire-missile-btn')?.addEventListener('click', () => {
  if (apacheHellfireCount <= 0) {
    loginUI.showToast("❌ Hellfire Missiles Empty!", "error", 2000);
    return;
  }

  apacheHellfireCount -= 1;
  audio.playAKFireSound();

  const countElem = document.getElementById('apache-hellfire-count');
  if (countElem) countElem.innerText = `🚀 ${apacheHellfireCount} Ready`;

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const targetPos = player.position.clone().add(dir.multiplyScalar(35.0));

  triggerExplosionOfRadius(targetPos, 30);

  // Damage active Boss if present
  if (activeBossMesh && activeBossHP > 0) {
    damageActiveBoss(250);
    loginUI.showToast("🚀 AGM-114 HELLFIRE HOMING MISSILE HIT BOSS! (-250 Boss HP)", "success", 2500);
  } else {
    loginUI.showToast("🚀 AGM-114 HELLFIRE MISSILE STRIKE! (30-Block Devastation Radius)", "error", 2500);
  }
});

// Fire 30mm Chain Cannon Handler
document.getElementById('apache-fire-cannon-btn')?.addEventListener('click', () => {
  audio.playAKFireSound();

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const targetPos = player.position.clone().add(dir.multiplyScalar(20.0));

  triggerExplosionOfRadius(targetPos, 12);

  if (activeBossMesh && activeBossHP > 0) {
    damageActiveBoss(80);
    loginUI.showToast("💥 30MM CHAIN CANNON BURST HIT BOSS! (-80 Boss HP)", "success", 1500);
  } else {
    loginUI.showToast("💥 30MM ROTARY CANNON BURST FIRED!", "info", 1500);
  }
});

// Export to window
(window as any).isApachePilotMode = isApachePilotMode;

// ── 🎰 BELLAGIO VOXEL LAS VEGAS CASINO SYSTEM ───────────────────
let currentCasinoBet = 50;
const slotSymbols = ['💎', '7️⃣', '🔔', '🍒', '🍋', '⭐'];

function renderCasinoUI() {
  const coinsElem = document.getElementById('casino-user-coins');
  if (coinsElem) coinsElem.innerText = ui.coins.toString();

  const betText = document.getElementById('casino-bet-text');
  if (betText) betText.innerText = currentCasinoBet.toString();
}

// Bet Selector Buttons
document.querySelectorAll('.casino-bet-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const betVal = parseInt((e.currentTarget as HTMLElement).getAttribute('data-bet') || '50');
    currentCasinoBet = betVal;
    audio.playClickSound();

    document.querySelectorAll('.casino-bet-btn').forEach(b => (b as HTMLElement).style.borderColor = '#334155');
    (e.currentTarget as HTMLElement).style.borderColor = '#facc15';

    renderCasinoUI();
  });
});

// Spin Reels Handler
document.getElementById('casino-spin-btn')?.addEventListener('click', () => {
  if (ui.coins < currentCasinoBet) {
    loginUI.showToast(`❌ Insufficient Coins! Spin bet requires 🪙 ${currentCasinoBet} Coins.`, "error", 2000);
    return;
  }

  ui.updateCurrency(-currentCasinoBet, 0);
  audio.playClickSound();

  const reel1 = document.getElementById('reel-1');
  const reel2 = document.getElementById('reel-2');
  const reel3 = document.getElementById('reel-3');

  // Reel Spin Animation
  let spins = 0;
  const spinInterval = setInterval(() => {
    spins += 1;
    const r1 = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
    const r2 = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];
    const r3 = slotSymbols[Math.floor(Math.random() * slotSymbols.length)];

    if (reel1) reel1.innerText = r1;
    if (reel2) reel2.innerText = r2;
    if (reel3) reel3.innerText = r3;

    if (spins >= 10) {
      clearInterval(spinInterval);

      // Evaluate Win Condition
      if (r1 === r2 && r2 === r3) {
        // Triple Match - 500% Jackpot Payout
        const payout = currentCasinoBet * 5;
        ui.updateCurrency(payout, 0);
        audio.playQuestSuccessSound();
        loginUI.showToast(`🎰 💎 TRIPLE JACKPOT! You won 🪙 ${payout} Gold Coins!`, "success", 4000);
      } else if (r1 === r2 || r2 === r3 || r1 === r3) {
        // Double Match - 150% Payout
        const payout = Math.round(currentCasinoBet * 1.5);
        ui.updateCurrency(payout, 0);
        loginUI.showToast(`🎰 DOUBLE MATCH! You won 🪙 ${payout} Coins!`, "info", 2500);
      } else {
        loginUI.showToast("🎰 No Match. Spin again for the Jackpot!", "error", 1500);
      }

      renderCasinoUI();
    }
  }, 100);
});

document.getElementById('icon-casino')?.addEventListener('click', renderCasinoUI);
renderCasinoUI();

// ── 🤖 AI CYBER COMPANION & MECH PET SYSTEM ─────────────────────
const activeCompanions: THREE.Group[] = [];

function renderCompanionUI() {
  const coinsElem = document.getElementById('companion-user-coins');
  if (coinsElem) coinsElem.innerText = ui.coins.toString();

  const countElem = document.getElementById('companion-active-count');
  if (countElem) countElem.innerText = `${activeCompanions.length} Deployed`;
}

// Deploy Battle Droid
document.getElementById('companion-deploy-droid')?.addEventListener('click', () => {
  if (ui.coins < 800) {
    loginUI.showToast("❌ Insufficient Coins! Cyber Battle Droid costs 🪙 800 Coins.", "error", 2000);
    return;
  }

  ui.updateCurrency(-800, 0);
  audio.playClickSound();

  const droidGroup = new THREE.Group();
  const droidMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.8 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 2.2, 12), droidMat);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), headMat);
  headMesh.position.y = 1.4;

  droidGroup.add(bodyMesh, headMesh);

  const spawnPos = player.position.clone().add(new THREE.Vector3(2.5, 0, 2.5));
  droidGroup.position.copy(spawnPos);

  scene.add(droidGroup);
  activeCompanions.push(droidGroup);

  loginUI.showToast("🤖 CYBER BATTLE DROID DEPLOYED! Auto-Guard Companion Active!", "success", 3000);
  renderCompanionUI();
});

// Deploy Cyber Dog
document.getElementById('companion-deploy-dog')?.addEventListener('click', () => {
  if (ui.coins < 500) {
    loginUI.showToast("❌ Insufficient Coins! Cyber Doberman costs 🪙 500 Coins.", "error", 2000);
    return;
  }

  ui.updateCurrency(-500, 0);
  audio.playClickSound();

  const dogGroup = new THREE.Group();
  const dogMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 1.8), dogMat);
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.8), dogMat);
  headMesh.position.set(0, 0.6, -0.9);

  const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), eyeMat);
  eyeMesh.position.set(0, 0.7, -1.3);

  dogGroup.add(bodyMesh, headMesh, eyeMesh);

  const spawnPos = player.position.clone().add(new THREE.Vector3(-2.5, 0, 2.5));
  dogGroup.position.copy(spawnPos);

  scene.add(dogGroup);
  activeCompanions.push(dogGroup);

  loginUI.showToast("🐕 CYBER DOBERMAN MECH DEPLOYED! Auto-Mining Companion Active!", "success", 3000);
  renderCompanionUI();
});

// Companion AI Loop (Follow player & attack bosses)
setInterval(() => {
  activeCompanions.forEach(companion => {
    const dist = companion.position.distanceTo(player.position);
    companion.lookAt(player.position);

    if (dist > 4.0) {
      const moveDir = player.position.clone().sub(companion.position).normalize();
      companion.position.add(moveDir.multiplyScalar(0.8));
    }

    // Auto-attack Boss if present
    if (activeBossMesh && activeBossHP > 0) {
      const bDist = companion.position.distanceTo(activeBossMesh.position);
      if (bDist < 30.0) {
        damageActiveBoss(40);
        loginUI.showToast("🤖 CYBER COMPANION ATTACKED BOSS! (-40 Boss HP)", "info", 1500);
      }
    }
  });
}, 1000);

document.getElementById('icon-companion')?.addEventListener('click', renderCompanionUI);
renderCompanionUI();

// ── 🛸 ALIEN FLYING SAUCER UFO & TRACTOR BEAM SYSTEM ────────────
let ufoMesh: THREE.Group | null = null;
let isUFOPilotMode = false;

// Spawn UFO Handler
document.getElementById('ufo-spawn-btn')?.addEventListener('click', () => {
  audio.playClickSound();

  // Close UFO App Window & Laptop Overlay
  const ufoWin = document.getElementById('win-app-ufo');
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  if (ufoWin) ufoWin.classList.add('hidden');
  if (laptopOverlay) laptopOverlay.classList.add('hidden');
  ui.setLockStatus(false, false);

  if (ufoMesh) {
    scene.remove(ufoMesh);
    ufoMesh = null;
  }

  // 3D Flying Saucer Model
  const ufoGroup = new THREE.Group();
  const discMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, metalness: 0.9, roughness: 0.1 });
  const domeMat = new THREE.MeshPhysicalMaterial({ color: 0xc084fc, transmission: 0.9, opacity: 1.0, transparent: true });

  const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 7.5, 1.2, 24), discMat);
  const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(3.0, 16, 16), domeMat);
  domeMesh.position.y = 1.0;

  // Bottom Anti-Gravity Tractor Ring
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.4, 12, 24), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = -0.8;

  ufoGroup.add(discMesh, domeMesh, ringMesh);

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();

  const spawnPos = player.position.clone().add(dir.multiplyScalar(10.0));
  spawnPos.y = findSurfaceY(spawnPos.x, spawnPos.z, 50) + 5.0;
  ufoGroup.position.copy(spawnPos);

  scene.add(ufoGroup);
  ufoMesh = ufoGroup;
  isUFOPilotMode = true;

  player.position.copy(spawnPos);
  loginUI.showToast("🛸 ALIEN FLYING SAUCER ENGAGED! High-Tech Antigravity Pilot Active!", "success", 4000);
});

// Activate Tractor Beam Handler
document.getElementById('ufo-fire-beam-btn')?.addEventListener('click', () => {
  audio.playAKFireSound();
  loginUI.showToast("🔮 PURPLE ANTI-GRAVITY TRACTOR BEAM ACTIVATED! Abducting Ground Targets!", "info", 3000);

  // Lift player position & ground entities
  player.position.y += 15.0;
});

// Fire Plasma Death Ray Handler
document.getElementById('ufo-fire-ray-btn')?.addEventListener('click', () => {
  audio.playAKFireSound();

  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const targetPos = player.position.clone().add(dir.multiplyScalar(40.0));

  triggerExplosionOfRadius(targetPos, 40);

  if (activeBossMesh && activeBossHP > 0) {
    damageActiveBoss(350);
    loginUI.showToast("⚡ PLASMA DEATH RAY HIT BOSS! (-350 Boss HP)", "success", 2500);
  } else {
    loginUI.showToast("⚡ ORBITAL PLASMA DEATH RAY FIRED! (40-Block Annihilation Radius)", "error", 2500);
  }
});

(window as any).isUFOPilotMode = isUFOPilotMode;

// ── 🗺️ HIGH-TECH GTA/CYBERPUNK MINI-MAP RADAR HUD SYSTEM ─────────────────────
// 🌟 GTA V / ROPE HERO VICE TOWN STYLE DYNAMIC ROTATING MINIMAP ENGINE
export interface GPSWaypoint {
  x: number;
  z: number;
  name: string;
  beaconMesh?: THREE.Group;
}

export let activeGPSWaypoint: GPSWaypoint | null = null;

export function setGPSWaypoint(x: number, z: number, name = "Custom Waypoint") {
  if (activeGPSWaypoint?.beaconMesh) {
    scene.remove(activeGPSWaypoint.beaconMesh);
  }

  // Create 3D Vertical Light Beam Beacon in world
  const beaconGroup = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 120, 16), beamMat);
  beamMesh.position.set(0, 60, 0);

  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.5, 2.5, 32), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.1;

  beaconGroup.add(beamMesh, ringMesh);
  beaconGroup.position.set(x, 40, z);
  scene.add(beaconGroup);

  activeGPSWaypoint = { x, z, name, beaconMesh: beaconGroup };
  audio.playQuestSuccessSound();
  loginUI.showToast(`📍 GPS WAYPOINT SET: (${Math.floor(x)}, ${Math.floor(z)}) - Follow Purple Beacon Beam!`, "success", 3000);
}

export function clearGPSWaypoint() {
  if (activeGPSWaypoint?.beaconMesh) {
    scene.remove(activeGPSWaypoint.beaconMesh);
  }
  activeGPSWaypoint = null;
  audio.playClickSound();
  loginUI.showToast("📍 GPS Waypoint cleared.", "info", 1800);
}

(window as any).setGPSWaypoint = setGPSWaypoint;
(window as any).clearGPSWaypoint = clearGPSWaypoint;

function getMapBlockColor(blockType: number): string {
  switch (blockType) {
    case BlockType.GRASS:
      return "#15803d"; // Dark green grass
    case BlockType.DIRT:
      return "#854d0e"; // Dirt brown
    case BlockType.STONE:
      return "#475569"; // Slate mountain stone
    case BlockType.SAND:
      return "#eab308"; // Beach sand yellow
    case BlockType.WOOD:
    case BlockType.LEAVES:
      return "#166534"; // Forest green
    case BlockType.GLASS:
      return "#38bdf8"; // Cyan glass window
    case BlockType.WATER:
      return "#0284c7"; // Ocean / river blue
    case BlockType.BRICK:
      return "#b91c1c"; // Brick red building
    case BlockType.LAPTOP:
    case BlockType.DETONATOR:
      return "#a855f7"; // Tech Purple
    default:
      return "#0f172a"; // Dark slate ground
  }
}

function renderMiniMapRadar() {
  const canvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const centerX = w / 2;
  const centerY = h / 2;
  const radarRadius = w / 2 - 4;

  // 1. Update Coordinates Box HUD
  const coordsElem = document.getElementById('minimap-pos-text');
  if (coordsElem && player) {
    const px = Math.floor(player.position.x);
    const py = Math.floor(player.position.y);
    const pz = Math.floor(player.position.z);
    
    if (activeGPSWaypoint) {
      const distToWp = Math.floor(Math.hypot(activeGPSWaypoint.x - player.position.x, activeGPSWaypoint.z - player.position.z));
      coordsElem.innerHTML = `<span style="color: #c084fc; font-weight: bold;">📍 GPS: ${distToWp}m</span> | <span style="color: #94a3b8;">X:${px} Z:${pz}</span>`;
      
      // Auto clear when within 5m
      if (distToWp < 5) {
        clearGPSWaypoint();
        loginUI.showToast("🎉 ARRIVED AT GPS WAYPOINT DESTINATION!", "success", 3000);
      }
    } else {
      coordsElem.innerText = `📍 X: ${px} | Y: ${py} | Z: ${pz}`;
    }
  }

  // Camera Yaw for GTA V Style Rotating Map
  let playerYaw = 0;
  if (camera) {
    const lookDir = new THREE.Vector3();
    camera.getWorldDirection(lookDir);
    playerYaw = Math.atan2(lookDir.x, lookDir.z);
  }

  // 2. Clear & Draw Dark Tactical Grid Background
  ctx.save();
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, w, h);

  // Rotating Map Matrix (Keeps player heading pointing UP like GTA V!)
  ctx.translate(centerX, centerY);
  ctx.rotate(playerYaw);
  ctx.translate(-centerX, -centerY);

  const scale = 0.45; // Radar distance zoom scale

  // 🗺️ Real-Time Voxel Terrain Satellite Map Graphics Renderer
  const mapTileSize = 5;
  const range = 20;
  const playerBx = Math.floor(player.position.x);
  const playerBz = Math.floor(player.position.z);

  for (let bx = -range; bx <= range; bx += 2) {
    for (let bz = -range; bz <= range; bz += 2) {
      const worldX = playerBx + bx;
      const worldZ = playerBz + bz;

      const blockType = world.getTopBlock(worldX, worldZ);
      ctx.fillStyle = getMapBlockColor(blockType);
      const drawX = centerX + bx * scale * 7.5;
      const drawY = centerY + bz * scale * 7.5;
      ctx.fillRect(drawX - mapTileSize / 2, drawY - mapTileSize / 2, mapTileSize, mapTileSize);
    }
  }

  // Tactical Grid Lines Overlay
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -w; x < w * 2; x += 20) {
    ctx.moveTo(x, -h); ctx.lineTo(x, h * 2);
  }
  for (let y = -h; y < h * 2; y += 20) {
    ctx.moveTo(-w, y); ctx.lineTo(w * 2, y);
  }
  ctx.stroke();

  // 3. Draw Police Pursuit Search Zone (Flashing Red/Blue Ring if Wanted Level > 0)
  if (currentWantedStars > 0) {
    const flashAlpha = 0.25 + Math.sin(performance.now() * 0.01) * 0.2;
    ctx.fillStyle = (Math.floor(performance.now() / 250) % 2 === 0) 
      ? `rgba(239, 68, 68, ${flashAlpha})` 
      : `rgba(59, 130, 246, ${flashAlpha})`;
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Draw Gangster Faction Kingdoms / Turf Territories
  if (kingshipManager && kingshipManager.kingdoms) {
    for (const k of kingshipManager.kingdoms) {
      const dx = (k.position.x - player.position.x) * scale;
      const dz = (k.position.z - player.position.z) * scale;
      const dist = Math.hypot(dx, dz);

      let kX = centerX + dx;
      let kY = centerY + dz;

      if (dist > radarRadius - 14) {
        const angle = Math.atan2(dz, dx);
        kX = centerX + Math.cos(angle) * (radarRadius - 14);
        kY = centerY + Math.sin(angle) * (radarRadius - 14);
      }

      ctx.fillStyle = k.hexColor;
      ctx.beginPath();
      ctx.arc(kX, kY, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = k.isOwner ? "#34d399" : "#ef4444";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(kX, kY, 9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(k.icon, kX, kY);
    }
  }

  // 5. Draw Active Rival Gangster Mobs & Boss Radar Blips (Red)
  if (kingshipManager && kingshipManager.activeGangsterMobs) {
    for (const mob of kingshipManager.activeGangsterMobs) {
      if (mob.isDead || mob.health <= 0) continue;
      const dx = (mob.position.x - player.position.x) * scale;
      const dz = (mob.position.z - player.position.z) * scale;
      const dist = Math.hypot(dx, dz);

      if (dist < radarRadius - 6) {
        const mX = centerX + dx;
        const mY = centerY + dz;

        const isBoss = (mob.type === 'boss');
        ctx.fillStyle = isBoss ? "#ef4444" : "#f87171";
        ctx.beginPath();
        ctx.arc(mX, mY, isBoss ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 6. Draw GPS Waypoint Pin (Purple/Gold 📍)
  if (activeGPSWaypoint) {
    const dx = (activeGPSWaypoint.x - player.position.x) * scale;
    const dz = (activeGPSWaypoint.z - player.position.z) * scale;
    const dist = Math.hypot(dx, dz);

    let wpX = centerX + dx;
    let wpY = centerY + dz;

    if (dist > radarRadius - 12) {
      const angle = Math.atan2(dz, dx);
      wpX = centerX + Math.cos(angle) * (radarRadius - 12);
      wpY = centerY + Math.sin(angle) * (radarRadius - 12);
    }

    ctx.strokeStyle = "rgba(192, 132, 252, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(wpX, wpY);
    ctx.stroke();

    ctx.fillStyle = "#a855f7";
    ctx.beginPath();
    ctx.arc(wpX, wpY, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("📍", wpX, wpY);
  }

  ctx.restore();

  // 7. Rotating Cardinal Directions (N, E, S, W) on Compass Ring Rim
  const cardinalRadius = radarRadius - 6;
  const directions = [
    { label: "N", angle: -playerYaw - Math.PI / 2, color: "#ef4444" },
    { label: "E", angle: -playerYaw, color: "#94a3b8" },
    { label: "S", angle: -playerYaw + Math.PI / 2, color: "#94a3b8" },
    { label: "W", angle: -playerYaw + Math.PI, color: "#94a3b8" }
  ];

  ctx.font = "bold 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  directions.forEach(dir => {
    const cX = centerX + Math.cos(dir.angle) * cardinalRadius;
    const cY = centerY + Math.sin(dir.angle) * cardinalRadius;
    ctx.fillStyle = dir.color;
    ctx.fillText(dir.label, cX, cY);
  });

  // 8. Player Facing Arrow (Fixed at Center, facing UP)
  ctx.fillStyle = "#22c55e";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY - 9);
  ctx.lineTo(centerX + 6, centerY + 6);
  ctx.lineTo(centerX, centerY + 3);
  ctx.lineTo(centerX - 6, centerY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// Attach minimap wrapper click event to open Turf Control Map (KeyM)
document.getElementById('minimap-wrapper')?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (kingshipManager) {
    kingshipManager.toggleTurfMapModal();
  }
});

setInterval(renderMiniMapRadar, 50);

// ── 🎒 RPG SKILL TREE & SUPERHERO PERKS SYSTEM ─────────────────
const unlockedPerks = new Set<string>();

function renderPerksUI() {
  const coinsElem = document.getElementById('perk-user-coins');
  if (coinsElem) coinsElem.innerText = ui.coins.toString();

  const jumpStatus = document.getElementById('perk-jump-status');
  if (jumpStatus) jumpStatus.innerText = unlockedPerks.has('jump') ? "🦘 Super Jump Active (+150%)" : "Normal";
}

document.querySelectorAll('.perk-unlock-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const perk = (e.currentTarget as HTMLElement).getAttribute('data-perk') || '';
    const cost = parseInt((e.currentTarget as HTMLElement).getAttribute('data-cost') || '300');

    if (unlockedPerks.has(perk)) {
      loginUI.showToast("✔️ Perk already unlocked and active!", "info", 1500);
      return;
    }

    if (ui.coins < cost) {
      loginUI.showToast(`❌ Insufficient Coins! Perk requires 🪙 ${cost} Coins.`, "error", 2000);
      return;
    }

    ui.updateCurrency(-cost, 0);
    unlockedPerks.add(perk);
    audio.playQuestSuccessSound();

    if (perk === 'jump') {
      player.jumpForce = 22.0; // High aerial leaps!
      loginUI.showToast("🦘 SUPER JUMP PERK UNLOCKED! High Skyscraper Leaps Active!", "success", 4000);
    } else if (perk === 'speed') {
      loginUI.showToast("⚡ FLASH SUPER-SPRINT UNLOCKED! +100% Sprint Speed Active!", "success", 4000);
    } else if (perk === 'vision') {
      scene.fog = new THREE.FogExp2(0x15803d, 0.005);
      loginUI.showToast("👁️ THERMAL NIGHT VISION UNLOCKED! Night Matrix Shader Active!", "success", 4000);
    } else if (perk === 'pound') {
      loginUI.showToast("💪 GROUND POUND SHOCKWAVE UNLOCKED! Landing triggers 15-block blast!", "success", 4000);
    }

    (e.currentTarget as HTMLElement).innerText = "✔️ UNLOCKED";
    (e.currentTarget as HTMLElement).style.background = "#22c55e";
    renderPerksUI();
  });
});

document.getElementById('icon-perks')?.addEventListener('click', renderPerksUI);
renderPerksUI();

// ── 🌪️ DYNAMIC WEATHER & NATURAL DISASTERS CONTROL SYSTEM ───────
let activeWeatherType: 'sunny' | 'tornado' | 'meteor' | 'acid' = 'sunny';
let tornadoMesh: THREE.Group | null = null;

// Trigger Tornado
document.getElementById('weather-tornado-btn')?.addEventListener('click', () => {
  audio.playAKFireSound();
  activeWeatherType = 'tornado';

  if (tornadoMesh) {
    scene.remove(tornadoMesh);
    tornadoMesh = null;
  }

  // 3D Swirling Tornado Mesh
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, transparent: true, opacity: 0.8 });

  for (let i = 0; i < 8; i++) {
    const r = 2.0 + i * 2.5;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.5, 4.0, 16), mat);
    ring.position.y = i * 4.0;
    group.add(ring);
  }

  const spawnPos = player.position.clone().add(new THREE.Vector3(20, 0, 20));
  group.position.copy(spawnPos);

  scene.add(group);
  tornadoMesh = group;

  scene.background = new THREE.Color(0x0f172a);
  scene.fog = new THREE.FogExp2(0x0f172a, 0.015);

  const txt = document.getElementById('weather-current-text');
  if (txt) txt.innerText = "🌪️ Tornado Vortex Active";

  loginUI.showToast("🌪️ TORNADO DISASTER TRIGGERED! Swirling Wind Vortex Active!", "error", 4000);
});

// Trigger Meteor Shower
document.getElementById('weather-meteor-btn')?.addEventListener('click', () => {
  audio.playAKFireSound();
  activeWeatherType = 'meteor';

  scene.background = new THREE.Color(0x450a0a);
  scene.fog = new THREE.FogExp2(0x450a0a, 0.01);

  // Meteor Impact
  const targetPos = player.position.clone().add(new THREE.Vector3(15, 0, 15));
  triggerExplosionOfRadius(targetPos, 25);

  const txt = document.getElementById('weather-current-text');
  if (txt) txt.innerText = "☄️ Meteor Shower Active";

  loginUI.showToast("☄️ METEOR SHOWER DISASTER TRIGGERED! Fiery Crater Explosions!", "error", 4000);
});

// Trigger Acid Rain
document.getElementById('weather-acid-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  activeWeatherType = 'acid';

  scene.background = new THREE.Color(0x052e16);
  scene.fog = new THREE.FogExp2(0x052e16, 0.02);

  const txt = document.getElementById('weather-current-text');
  if (txt) txt.innerText = "🌧️ Toxic Acid Rain Active";

  loginUI.showToast("🌧️ TOXIC ACID RAIN TRIGGERED! Green Atmospheric Storm Active!", "info", 4000);
});

// Clear Sunny Sky
document.getElementById('weather-clear-btn')?.addEventListener('click', () => {
  audio.playClickSound();
  activeWeatherType = 'sunny';

  if (tornadoMesh) {
    scene.remove(tornadoMesh);
    tornadoMesh = null;
  }

  scene.background = new THREE.Color(0x60a5fa);
  scene.fog = new THREE.FogExp2(0x60a5fa, 0.001);

  const txt = document.getElementById('weather-current-text');
  if (txt) txt.innerText = "☀️ Clear Sunny Day";

  loginUI.showToast("☀️ WEATHER CLEARED! Bright Sunny Day Restored.", "success", 3000);
});

(window as any).activeWeatherType = activeWeatherType;

// ── 262 JOBS SYSTEM (200 Creative, 50 Defensive, 12 Attacking) ──
interface VoxelJob {
  id: number;
  title: string;
  category: 'creative' | 'defensive' | 'attacking';
  pay: number;
  diamonds: number;
  duration: number; // seconds to complete task
  description: string;
}

const allVoxelJobs: VoxelJob[] = [];

// 1. Generate 200 Creative Jobs
const creativeTitles = [
  "City Architect", "Interior Designer", "Park Builder", "Sculptor", "Glass Artisan",
  "Fountain Engineer", "Landscape Painter", "Bridge Designer", "Tower Mason", "Muralist",
  "Flora Gardener", "Aquarium Builder", "Monument Craftsperson", "Skyline Planner", "Street Decorator"
];
for (let i = 1; i <= 200; i++) {
  const base = creativeTitles[(i - 1) % creativeTitles.length];
  allVoxelJobs.push({
    id: i,
    title: `${base} Level #${Math.ceil(i / 15)}`,
    category: 'creative',
    pay: 60 + i * 2,
    diamonds: i % 5 === 0 ? 1 : 0,
    duration: 3 + (i % 4),
    description: `Construct creative voxel architecture assignment #${i}. Takes ${3 + (i % 4)}s of focused work.`
  });
}

// 2. Generate 50 Defensive Jobs
const defensiveTitles = [
  "City Wall Guard", "Shield Specialist", "Turret Engineer", "Barricade Builder", "Outpost Watcher",
  "Bunker Architect", "Night Patrol Sentinel", "Police Armor Technician", "Gate Sentinel", "Perimeter Marshal"
];
for (let i = 1; i <= 50; i++) {
  const base = defensiveTitles[(i - 1) % defensiveTitles.length];
  allVoxelJobs.push({
    id: 200 + i,
    title: `${base} Tier #${Math.ceil(i / 5)}`,
    category: 'defensive',
    pay: 120 + i * 4,
    diamonds: i % 4 === 0 ? 2 : 0,
    duration: 4 + (i % 4),
    description: `Fortify city defenses and guard civilian outposts #${i}. Takes ${4 + (i % 4)}s of focused work.`
  });
}

// 3. Generate 12 Attacking Jobs
const attackingTitles = [
  "Special Ops Strike Captain", "Rogue Zombie Hunter", "Demolition Specialist", "Air Strike Navigator",
  "Sniper Recon Commander", "Heavy Rocket Launcher", "Siege Tank Commander", "Drone Bomb Squadron Lead",
  "Combat Helicopter Pilot", "Submarine Torpedo Tech", "Assault Squad Leader", "Voxel Vanguard Master"
];
for (let i = 1; i <= 12; i++) {
  allVoxelJobs.push({
    id: 250 + i,
    title: attackingTitles[i - 1],
    category: 'attacking',
    pay: 300 + i * 25,
    diamonds: i % 2 === 0 ? 4 : 2,
    duration: 5 + (i % 3),
    description: `Lead high-intensity combat operation #${i} against hostile targets. Takes ${5 + (i % 3)}s of work.`
  });
}

let activeJobCategory: 'creative' | 'defensive' | 'attacking' = 'creative';
let isWorkingOnJob = false;

function renderJobListings() {
  const container = document.getElementById('job-list-content');
  if (!container) return;
  container.innerHTML = '';

  const filteredJobs = allVoxelJobs.filter(j => j.category === activeJobCategory);

  filteredJobs.forEach(job => {
    const card = document.createElement('div');
    card.style.background = '#1e293b';
    card.style.padding = '10px 14px';
    card.style.borderRadius = '8px';
    card.style.display = 'flex';
    card.style.justifyContent = 'space-between';
    card.style.alignItems = 'center';
    card.style.gap = '12px';

    const left = document.createElement('div');
    left.innerHTML = `
      <h4 style="margin: 0; color: ${job.category === 'creative' ? '#38bdf8' : job.category === 'defensive' ? '#4ade80' : '#ef4444'}; font-size: 13px;">${job.title}</h4>
      <span style="font-size: 11px; color: #94a3b8;">${job.description}</span>
      <div style="font-size: 11px; color: #facc15; font-weight: bold; margin-top: 2px;">
        Reward: +${job.pay} 🪙 ${job.diamonds > 0 ? `+${job.diamonds} 💎` : ''} • Duration: ${job.duration}s
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'job-start-btn';
    btn.style.background = isWorkingOnJob ? '#475569' : '#0284c7';
    btn.style.border = 'none';
    btn.style.color = 'white';
    btn.style.padding = '6px 14px';
    btn.style.borderRadius = '6px';
    btn.style.fontWeight = 'bold';
    btn.style.cursor = isWorkingOnJob ? 'not-allowed' : 'pointer';
    btn.innerText = 'Start Work';
    btn.disabled = isWorkingOnJob;

    btn.addEventListener('click', () => {
      if (isWorkingOnJob) return;
      startJobTask(job);
    });

    card.appendChild(left);
    card.appendChild(btn);
    container.appendChild(card);
  });
}

let originalPlayerPositionBeforeJob: THREE.Vector3 | null = null;
let currentActiveJob: VoxelJob | null = null;

function startJobTask(job: VoxelJob) {
  isWorkingOnJob = true;
  currentActiveJob = job;
  renderJobListings();

  // Save current player position to return to after completing job
  originalPlayerPositionBeforeJob = player.position.clone();

  // Close Laptop Modal Overlay & return pointer lock to game
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  if (laptopOverlay) {
    laptopOverlay.classList.add('hidden');
  }

  // Teleport player to the dedicated Job Site Work World coordinates
  // (e.g. Work World Site at X: 500 + job.id * 10, Y: 35, Z: 500 + job.id * 10)
  const jobWorldX = 500 + (job.id % 20) * 15;
  const jobWorldZ = 500 + Math.floor(job.id / 20) * 15;
  player.position.set(jobWorldX, 36, jobWorldZ);
  (player as any).velocity.set(0, 0, 0);

  // Show active Job Banner on HUD with JOB DONE button
  const banner = document.getElementById('active-job-banner');
  const bannerTitle = document.getElementById('job-banner-title');
  const bannerReward = document.getElementById('job-banner-reward');

  if (banner) banner.style.display = 'flex';
  if (bannerTitle) bannerTitle.innerText = job.title;
  if (bannerReward) bannerReward.innerText = `Reward: +${job.pay} 🪙 ${job.diamonds > 0 ? `+${job.diamonds} 💎` : ''}`;

  audio.playClickSound();
  loginUI.showToast(`🚀 Teleported to Job Work Site! Perform your task and click 'JOB DONE' when finished.`, "success", 3000);
}

// Bind JOB DONE Button Listener
document.getElementById('job-done-btn')?.addEventListener('click', () => {
  if (!isWorkingOnJob || !currentActiveJob) return;

  const completedJob = currentActiveJob;

  // 1. Credit salary rewards to player account
  ui.updateCurrency(completedJob.pay, completedJob.diamonds);

  // 2. Return player back to their original position in main world
  if (originalPlayerPositionBeforeJob) {
    player.position.copy(originalPlayerPositionBeforeJob);
    (player as any).velocity.set(0, 0, 0);
  }

  // 3. Hide HUD Job Banner & reset job state
  const banner = document.getElementById('active-job-banner');
  if (banner) banner.style.display = 'none';

  isWorkingOnJob = false;
  currentActiveJob = null;
  renderJobListings();

  audio.playClickSound();
  loginUI.showToast(`🎉 JOB COMPLETED! Credited +${completedJob.pay} 🪙 ${completedJob.diamonds > 0 ? `+${completedJob.diamonds} 💎` : ''}! Teleported back to main world.`, "success", 3500);
});

// Job category tab click handlers
const setJobTab = (cat: 'creative' | 'defensive' | 'attacking') => {
  activeJobCategory = cat;
  const tabC = document.getElementById('job-tab-creative');
  const tabD = document.getElementById('job-tab-defensive');
  const tabA = document.getElementById('job-tab-attacking');

  [tabC, tabD, tabA].forEach(t => {
    if (t) {
      t.style.background = '#334155';
    }
  });

  if (cat === 'creative' && tabC) tabC.style.background = '#0284c7';
  if (cat === 'defensive' && tabD) tabD.style.background = '#0284c7';
  if (cat === 'attacking' && tabA) tabA.style.background = '#0284c7';

  renderJobListings();
};

document.getElementById('job-tab-creative')?.addEventListener('click', () => setJobTab('creative'));
document.getElementById('job-tab-defensive')?.addEventListener('click', () => setJobTab('defensive'));
document.getElementById('job-tab-attacking')?.addEventListener('click', () => setJobTab('attacking'));

// Initial render of Creative jobs tab
renderJobListings();

// Calculator app logic
const calcDisplay = document.getElementById('calc-display');
let calcExpr = '';

document.querySelectorAll('.calc-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const txt = (e.currentTarget as HTMLElement).innerText;
    if (!calcDisplay) return;

    if (txt === 'C') {
      calcExpr = '';
      calcDisplay.innerText = '0';
    } else if (txt === '=') {
      try {
        const res = new Function(`return ${calcExpr}`)();
        calcDisplay.innerText = String(res);
        calcExpr = String(res);
      } catch {
        calcDisplay.innerText = 'Error';
        calcExpr = '';
      }
    } else {
      calcExpr += txt;
      calcDisplay.innerText = calcExpr;
    }
  });
});

// ── FIGHTER JET REMOTE SYSTEM & FULLSCREEN PILOT MODE ────────────
let fighterJetMesh: THREE.Group | null = null;
let fighterJetCamera: THREE.PerspectiveCamera | null = null;
let fighterJetRenderer: THREE.WebGLRenderer | null = null;
let fighterJetPosition = new THREE.Vector3(0, 85, 0);
let fighterJetPitch = 0.0;
let fighterJetYaw = 0.0;
let fighterJetRoll = 0.0;
let fighterJetSpeed = 0.0; // throttle speed in knots / units per sec
let fighterJetMaxSpeed = 80.0;
let isJetPilotMode = false;
let isJetEngineStarted = false;
let isJetAirborne = false;

interface ActiveJetMissile {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  lifetime: number;
  speed: number;
}

interface ActiveJetBomb {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  lifetime: number;
}

const activeJetMissiles: ActiveJetMissile[] = [];
const activeJetBombs: ActiveJetBomb[] = [];

// Initialize Fighter Jet Nose Camera & Viewfinder Renderer
function initFighterJetCamera() {
  const canvas = document.getElementById('jet-view-canvas') as HTMLCanvasElement;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = rect.width || 440;
  const height = rect.height || 340;

  canvas.width = width;
  canvas.height = height;

  if (!fighterJetCamera) {
    fighterJetCamera = new THREE.PerspectiveCamera(75, width / height, 0.1, 400);
  }

  if (!fighterJetRenderer) {
    fighterJetRenderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: false,
      preserveDrawingBuffer: false
    });
    fighterJetRenderer.setSize(width, height);
  }
}

// Build ULTRA HIGH-GRAPHICS 3D Stealth F-22 Raptor Jet Model
function spawnFighterJetInScene() {
  if (fighterJetMesh) {
    scene.remove(fighterJetMesh);
  }

  fighterJetMesh = new THREE.Group();

  // Ultra Stealth Aircraft Materials
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.2 }); // Charcoal titanium alloy body
  const darkWingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 }); // Composite radar-absorbent wings
  const redDetailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Tactical missile rails
  const cyanGlassMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.8 }); // Cyan glowing cockpit glass
  const engineGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 }); // Plasma cyan afterburner engine ring

  // 1. Aerodynamic Chiseled Stealth Fuselage Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 9.2), titaniumMat);
  fighterJetMesh.add(body);

  // 2. Chiseled Stealth Nose Cone & Probe
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.5, 8), titaniumMat);
  noseCone.rotation.x = -Math.PI / 2;
  noseCone.position.set(0, -0.05, -6.2);
  fighterJetMesh.add(noseCone);

  // 3. Side Air Intakes (Left & Right)
  const leftIntake = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 2.8), titaniumMat);
  leftIntake.position.set(-1.4, -0.1, -1.5);
  const rightIntake = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 2.8), titaniumMat);
  rightIntake.position.set(1.4, -0.1, -1.5);
  fighterJetMesh.add(leftIntake, rightIntake);

  // 4. Cockpit Glass Canopy with Interior Pilot Seat
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 3.2), cyanGlassMat);
  cockpit.position.set(0, 0.65, -1.8);
  
  const pilotSeat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  pilotSeat.position.set(0, 0.45, -1.6);
  fighterJetMesh.add(cockpit, pilotSeat);

  // 5. Swept Double-Delta Main Wings (Left & Right)
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 4.8), darkWingMat);
  leftWing.position.set(-3.8, 0, 0.5);
  leftWing.rotation.y = -0.22;

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 4.8), darkWingMat);
  rightWing.position.set(3.8, 0, 0.5);
  rightWing.rotation.y = 0.22;
  fighterJetMesh.add(leftWing, rightWing);

  // 6. Twin Angled Vertical Stabilizers (Slanted V-Tail Fins)
  const leftTail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 2.4), titaniumMat);
  leftTail.position.set(-1.4, 1.4, 3.6);
  leftTail.rotation.z = -0.32;

  const rightTail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 2.4), titaniumMat);
  rightTail.position.set(1.4, 1.4, 3.6);
  rightTail.rotation.z = 0.32;
  fighterJetMesh.add(leftTail, rightTail);

  // 7. Twin Plasma Afterburner Thrusters
  const engine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.4, 16), engineGlowMat);
  engine1.rotation.x = Math.PI / 2;
  engine1.position.set(-0.8, 0, 4.6);

  const engine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.4, 16), engineGlowMat);
  engine2.rotation.x = Math.PI / 2;
  engine2.position.set(0.8, 0, 4.6);
  fighterJetMesh.add(engine1, engine2);

  // 8. Underwing Mounted Tactical Cruise Missiles
  const missile1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 8), redDetailMat);
  missile1.rotation.x = Math.PI / 2;
  missile1.position.set(-3.2, -0.45, 0.2);

  const missile2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 8), redDetailMat);
  missile2.rotation.x = Math.PI / 2;
  missile2.position.set(3.2, -0.45, 0.2);
  fighterJetMesh.add(missile1, missile2);

  // Position Jet on ground wheels directly in front of player (Landed state)
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();

  fighterJetPosition.copy(player.position).add(dir.clone().multiplyScalar(10.0));
  const groundY = findSurfaceY(fighterJetPosition.x, fighterJetPosition.z, 50);
  fighterJetPosition.y = groundY + 0.8; // Sitting on ground wheels!

  // Align jet orientation & reset to Landed Stationary state
  fighterJetYaw = Math.atan2(-dir.x, -dir.z);
  fighterJetPitch = 0.0;
  fighterJetRoll = 0.0;
  fighterJetSpeed = 0.0; // 0.0 Speed (Parked on Ground)
  isJetEngineStarted = false;
  isJetAirborne = false;

  fighterJetMesh.position.copy(fighterJetPosition);
  fighterJetMesh.rotation.set(0, fighterJetYaw, 0);
  scene.add(fighterJetMesh);

  initFighterJetCamera();

  const spawnBtn = document.getElementById('jet-toggle-spawn');
  if (spawnBtn) spawnBtn.innerText = "🚀 RE-SPAWN JET";
  const badge = document.getElementById('jet-status-badge');
  if (badge) {
    badge.innerText = "PARKED (PRESS SPACE TO START)";
    badge.style.background = "#facc15";
    badge.style.color = "#000";
  }

  loginUI.showToast("🛩️ Stealth Fighter Jet Landed on Ground! Press SPACEBAR to start engine & take off!", "info", 3500);
}

// Engine Start & Takeoff Function
function startJetEngine() {
  if (!fighterJetMesh) {
    spawnFighterJetInScene();
  }
  if (!isJetEngineStarted) {
    isJetEngineStarted = true;
    fighterJetSpeed = 20.0; // Start rolling down runway!
    audio.playCountdownBeep(true); // Ignition sound effect
    
    const badge = document.getElementById('jet-status-badge');
    if (badge) {
      badge.innerText = "ENGINE STARTED 🛫";
      badge.style.background = "#22c55e";
      badge.style.color = "#000";
    }

    loginUI.showToast("🔥 JET ENGINE IGNITED! Accelerating down runway... Pull up (W / Mouse Up) to take off!", "success", 3000);
  }
}

document.getElementById('jet-toggle-spawn')?.addEventListener('click', () => {
  audio.playClickSound();
  spawnFighterJetInScene();
});

document.getElementById('jet-btn-start-engine')?.addEventListener('click', startJetEngine);
document.getElementById('jet-fs-btn-start-engine')?.addEventListener('click', startJetEngine);

// Fullscreen Pilot View Mode Handlers
function enterJetPilotMode() {
  if (!fighterJetMesh) {
    spawnFighterJetInScene();
  }
  isJetPilotMode = true;
  (window as any).isJetPilotMode = true;

  // Hide Laptop Modal Overlay & App Window
  const laptopOverlay = document.getElementById('laptop-modal-overlay');
  const jetWin = document.getElementById('win-app-fighterjet');
  if (laptopOverlay) laptopOverlay.classList.add('hidden');
  if (jetWin) jetWin.classList.add('hidden');

  // Show Fullscreen Jet Pilot HUD Overlay
  const fsHud = document.getElementById('jet-fullscreen-hud');
  if (fsHud) fsHud.classList.remove('hidden');

  ui.setLockStatus(false, false);
  audio.playClickSound();
  loginUI.showToast("🛩️ ENTERED FULLSCREEN FIGHTER JET PILOT MODE! Press SPACE to start engine & take off!", "success", 3500);
}

function exitJetPilotMode() {
  isJetPilotMode = false;
  (window as any).isJetPilotMode = false;

  const fsHud = document.getElementById('jet-fullscreen-hud');
  if (fsHud) fsHud.classList.add('hidden');

  // Restore camera position to player character
  camera.position.copy(player.position).add(new THREE.Vector3(0, 1.6, 0));
  loginUI.showToast("🚶 Exited Jet Pilot Mode. Returned to Ground Character.", "info", 2000);
}

// Mouse movement flight control during Jet Pilot Mode
document.addEventListener('mousemove', (e) => {
  if (!isJetPilotMode) return;
  fighterJetYaw -= e.movementX * 0.003;
  fighterJetPitch -= e.movementY * 0.003;
  fighterJetPitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, fighterJetPitch));
});

document.getElementById('jet-enter-fullscreen')?.addEventListener('click', enterJetPilotMode);
document.getElementById('jet-fs-exit-btn')?.addEventListener('click', exitJetPilotMode);

// Update Fighter Jet Physics, Camera Stream, Exhaust Smoke, & Missiles
function updateFighterJet(dt: number) {
  if (!fighterJetMesh) return;

  const groundY = findSurfaceY(fighterJetPosition.x, fighterJetPosition.z, 50);

  if (!isJetEngineStarted) {
    // Engine OFF: Stationary on ground runway
    fighterJetSpeed = 0.0;
    fighterJetPitch = 0.0;
    fighterJetRoll = 0.0;
    fighterJetPosition.y = groundY + 0.8;
  } else {
    // Engine ON: Runway takeoff physics
    if (!isJetAirborne) {
      // Taxiing and accelerating down ground runway
      fighterJetSpeed = Math.min(55.0, fighterJetSpeed + 20.0 * dt);
      
      // Pulling up pitch or speed > 22 triggers airborne flight!
      if (fighterJetPitch > 0.04 || fighterJetSpeed > 22.0) {
        isJetAirborne = true;
        loginUI.showToast("🛫 AIRBORNE! Stealth Fighter Jet in Flight!", "success", 2000);
      } else {
        fighterJetPosition.y = groundY + 0.8;
      }
    } else {
      // Fully Airborne flight in sky
      fighterJetSpeed = Math.max(15.0, Math.min(85.0, fighterJetSpeed));
      fighterJetPosition.y = Math.max(groundY + 0.8, Math.min(320.0, fighterJetPosition.y));
    }

    // Spawn Cyan/Orange Plasma Engine Afterburner Particles behind jet during engine flight
    if (Math.random() < 0.6) {
      const forwardDir = new THREE.Vector3(
        -Math.sin(fighterJetYaw) * Math.cos(fighterJetPitch),
        Math.sin(fighterJetPitch),
        -Math.cos(fighterJetYaw) * Math.cos(fighterJetPitch)
      ).normalize();
      const rearPos = fighterJetPosition.clone().sub(forwardDir.clone().multiplyScalar(4.8));
      spawnBreakParticles(rearPos.x, rearPos.y, rearPos.z, Math.random() > 0.5 ? BlockType.DIAMOND : BlockType.CANDLE);
    }
  }

  // Calculate forward direction vector based on Pitch and Yaw
  const forwardDir = new THREE.Vector3(
    -Math.sin(fighterJetYaw) * Math.cos(fighterJetPitch),
    Math.sin(fighterJetPitch),
    -Math.cos(fighterJetYaw) * Math.cos(fighterJetPitch)
  ).normalize();

  // Advance jet position according to throttle speed
  if (isJetEngineStarted) {
    fighterJetPosition.addScaledVector(forwardDir, fighterJetSpeed * dt);
  }

  fighterJetMesh.position.copy(fighterJetPosition);
  fighterJetMesh.rotation.set(fighterJetPitch, fighterJetYaw, fighterJetRoll);

  // Smooth roll decay back to level flight
  fighterJetRoll *= 0.95;

  // ── FULLSCREEN PILOT VIEW MODE CAMERA TRACKING ──
  if (isJetPilotMode) {
    // Lock main game camera in 3rd-person chase mode behind the jet!
    const chaseOffset = forwardDir.clone().multiplyScalar(-16.0).add(new THREE.Vector3(0, 5.2, 0));
    camera.position.copy(fighterJetPosition).add(chaseOffset);
    camera.lookAt(fighterJetPosition.clone().add(forwardDir.clone().multiplyScalar(30.0)));

    // Update Fullscreen HUD telemetry elements
    const fsAlt = document.getElementById('jet-fs-alt');
    const fsSpd = document.getElementById('jet-fs-spd');
    const fsHdg = document.getElementById('jet-fs-hdg');
    const fsPos = document.getElementById('jet-fs-pos');

    if (fsAlt) fsAlt.innerText = `${fighterJetPosition.y.toFixed(1)}m`;
    if (fsSpd) fsSpd.innerText = `${(fighterJetSpeed * 12).toFixed(0)} kts`;
    if (fsHdg) {
      let deg = Math.round((fighterJetYaw * 180 / Math.PI) % 360);
      if (deg < 0) deg += 360;
      fsHdg.innerText = `${deg.toString().padStart(3, '0')}°`;
    }
    if (fsPos) fsPos.innerText = `X:${Math.round(fighterJetPosition.x)}, Y:${Math.round(fighterJetPosition.y)}, Z:${Math.round(fighterJetPosition.z)}`;
  }

  // Render Cockpit Nose Camera stream to laptop app canvas
  if (fighterJetCamera && fighterJetRenderer) {
    const camOffset = forwardDir.clone().multiplyScalar(1.5).add(new THREE.Vector3(0, 0.6, 0));
    fighterJetCamera.position.copy(fighterJetPosition).add(camOffset);
    fighterJetCamera.rotation.set(fighterJetPitch, fighterJetYaw, fighterJetRoll);

    const appWin = document.getElementById('win-app-fighterjet');
    if (appWin && !appWin.classList.contains('hidden')) {
      fighterJetRenderer.render(scene, fighterJetCamera);
    }
  }

  // Update Laptop UI Telemetry stats
  const altElem = document.getElementById('jet-hud-alt');
  const spdElem = document.getElementById('jet-hud-spd');
  const hdgElem = document.getElementById('jet-hud-hdg');
  const posElem = document.getElementById('jet-hud-pos');

  if (altElem) altElem.innerText = `${fighterJetPosition.y.toFixed(1)}m`;
  if (spdElem) spdElem.innerText = `${(fighterJetSpeed * 12).toFixed(0)} kts`;
  if (hdgElem) {
    let deg = Math.round((fighterJetYaw * 180 / Math.PI) % 360);
    if (deg < 0) deg += 360;
    hdgElem.innerText = `${deg.toString().padStart(3, '0')}°`;
  }
  if (posElem) posElem.innerText = `X: ${Math.round(fighterJetPosition.x)}, Y: ${Math.round(fighterJetPosition.y)}, Z: ${Math.round(fighterJetPosition.z)}`;

  // Update Active Cruise Missiles (80-Block Destruction Radius!)
  for (let i = activeJetMissiles.length - 1; i >= 0; i--) {
    const m = activeJetMissiles[i];
    m.lifetime += dt;
    m.pos.addScaledVector(m.dir, m.speed * dt);
    m.mesh.position.copy(m.pos);

    const bx = Math.round(m.pos.x);
    const by = Math.round(m.pos.y);
    const bz = Math.round(m.pos.z);

    if (m.lifetime > 6.0 || world.isSolid(bx, by, bz) || m.pos.y <= 2.0) {
      // MASSIVE 80-BLOCK RADIUS EXPLOSION!
      triggerExplosionOfRadius(m.pos, 80.0);
      loginUI.showToast("🚀 TACTICAL MISSILE IMPACT! (80 BLOCK RADIUS EXPLOSION)", "error", 2500);

      scene.remove(m.mesh);
      activeJetMissiles.splice(i, 1);
    }
  }

  // Update Active Aerial Bombs (15-Block Destruction Radius!)
  for (let i = activeJetBombs.length - 1; i >= 0; i--) {
    const b = activeJetBombs[i];
    b.lifetime += dt;
    b.vel.y -= 22.0 * dt; // gravity drop acceleration
    b.pos.addScaledVector(b.vel, dt);
    b.mesh.position.copy(b.pos);

    const bx = Math.round(b.pos.x);
    const by = Math.round(b.pos.y);
    const bz = Math.round(b.pos.z);

    if (b.lifetime > 8.0 || world.isSolid(bx, by, bz) || b.pos.y <= 2.0) {
      // 15-BLOCK RADIUS BOMB EXPLOSION!
      triggerExplosionOfRadius(b.pos, 15.0);
      loginUI.showToast("💣 15-BLOCK RADIUS BOMB DETONATED!", "error", 2000);

      scene.remove(b.mesh);
      activeJetBombs.splice(i, 1);
    }
  }
}

// ── WEAPON 1: 💣 DROP 15-RADIUS BOMB ─────────────────────────
const dropJetBomb = () => {
  if (!fighterJetMesh) {
    loginUI.showToast("⚠️ Spawn the Fighter Jet first!", "info", 1500);
    return;
  }
  audio.playClickSound();

  const bombGeo = new THREE.SphereGeometry(0.8, 12, 12);
  const bombMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.6, roughness: 0.3 });
  const bombMesh = new THREE.Mesh(bombGeo, bombMat);

  const startPos = fighterJetPosition.clone().add(new THREE.Vector3(0, -1.2, 0));
  bombMesh.position.copy(startPos);
  scene.add(bombMesh);

  const forwardDir = new THREE.Vector3(
    -Math.sin(fighterJetYaw) * Math.cos(fighterJetPitch),
    Math.sin(fighterJetPitch),
    -Math.cos(fighterJetYaw) * Math.cos(fighterJetPitch)
  ).normalize();

  activeJetBombs.push({
    mesh: bombMesh,
    pos: startPos,
    vel: forwardDir.multiplyScalar(fighterJetSpeed * 0.4).add(new THREE.Vector3(0, -2, 0)),
    lifetime: 0
  });

  loginUI.showToast("💣 15-Radius Bomb Dropped!", "info", 1500);
};

document.getElementById('jet-btn-bomb')?.addEventListener('click', dropJetBomb);
document.getElementById('jet-fs-btn-bomb')?.addEventListener('click', dropJetBomb);

// ── WEAPON 2: 🚀 LAUNCH 80-RADIUS CRUISE MISSILE ──────────────
const launchJetMissile = () => {
  if (!fighterJetMesh) {
    loginUI.showToast("⚠️ Spawn the Fighter Jet first!", "info", 1500);
    return;
  }
  audio.playClickSound();

  const missileGroup = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(0.25, 0.25, 3.2, 12);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.8, roughness: 0.2 });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.rotation.x = Math.PI / 2;

  const tipGeo = new THREE.ConeGeometry(0.26, 0.8, 12);
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const tipMesh = new THREE.Mesh(tipGeo, tipMat);
  tipMesh.rotation.x = -Math.PI / 2;
  tipMesh.position.set(0, 0, -2.0);

  const glowGeo = new THREE.SphereGeometry(0.4, 8, 8);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.position.set(0, 0, 1.6);

  missileGroup.add(bodyMesh, tipMesh, glowMesh);

  const forwardDir = new THREE.Vector3(
    -Math.sin(fighterJetYaw) * Math.cos(fighterJetPitch),
    Math.sin(fighterJetPitch),
    -Math.cos(fighterJetYaw) * Math.cos(fighterJetPitch)
  ).normalize();

  const startPos = fighterJetPosition.clone().add(forwardDir.clone().multiplyScalar(3.0));
  missileGroup.position.copy(startPos);
  missileGroup.rotation.set(fighterJetPitch, fighterJetYaw, fighterJetRoll);
  scene.add(missileGroup);

  activeJetMissiles.push({
    mesh: missileGroup,
    pos: startPos,
    dir: forwardDir,
    lifetime: 0,
    speed: 95.0
  });

  triggerWantedIncrease(1);
  loginUI.showToast("🚀 TACTICAL 80-RADIUS MISSILE LAUNCHED!", "error", 2000);
};

document.getElementById('jet-btn-missile')?.addEventListener('click', launchJetMissile);
document.getElementById('jet-fs-btn-missile')?.addEventListener('click', launchJetMissile);

// ── WEAPON 3: 🔫 MINI GATLING GUN (INFINITE BULLETS) ────────────
let jetMinigunInterval: any = null;
const fireJetMinigun = () => {
  if (!fighterJetMesh) {
    loginUI.showToast("⚠️ Spawn the Fighter Jet first!", "info", 1500);
    return;
  }
  audio.playAKFireSound();

  const forwardDir = new THREE.Vector3(
    -Math.sin(fighterJetYaw) * Math.cos(fighterJetPitch),
    Math.sin(fighterJetPitch),
    -Math.cos(fighterJetYaw) * Math.cos(fighterJetPitch)
  ).normalize();

  const nosePos = fighterJetPosition.clone().add(forwardDir.clone().multiplyScalar(4.0));
  const targetPos = nosePos.clone().add(forwardDir.clone().multiplyScalar(80.0));

  // Check hits against zombies & enemies
  for (const z of zombies) {
    if (z.isDead) continue;
    const dist = z.position.distanceTo(nosePos);
    if (dist < 100.0) {
      z.takeDamage(45, forwardDir.clone().multiplyScalar(2.0));
    }
  }

  // Draw tracer line
  const points = [nosePos, targetPos];
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
  const tracer = new THREE.Line(geo, mat);
  scene.add(tracer);

  setTimeout(() => {
    scene.remove(tracer);
    geo.dispose();
    mat.dispose();
  }, 80);
};

const jetMinigunBtn = document.getElementById('jet-btn-minigun');
const jetFsMinigunBtn = document.getElementById('jet-fs-btn-minigun');

const bindMinigunEvents = (btn: HTMLElement | null) => {
  btn?.addEventListener('mousedown', () => {
    fireJetMinigun();
    jetMinigunInterval = setInterval(fireJetMinigun, 100);
  });
  btn?.addEventListener('touchstart', (e) => {
    e.preventDefault();
    fireJetMinigun();
    jetMinigunInterval = setInterval(fireJetMinigun, 100);
  });
};

bindMinigunEvents(jetMinigunBtn);
bindMinigunEvents(jetFsMinigunBtn);

window.addEventListener('mouseup', () => {
  if (jetMinigunInterval) {
    clearInterval(jetMinigunInterval);
    jetMinigunInterval = null;
  }
});
window.addEventListener('touchend', () => {
  if (jetMinigunInterval) {
    clearInterval(jetMinigunInterval);
    jetMinigunInterval = null;
  }
});

// ── FLIGHT TOUCH & KEYBOARD CONTROLS ────────────────────────────
const pitchUp = () => { fighterJetPitch += 0.08; };
const pitchDn = () => { fighterJetPitch -= 0.08; };
const turnLeft = () => { fighterJetYaw += 0.12; fighterJetRoll = 0.3; };
const turnRight = () => { fighterJetYaw -= 0.12; fighterJetRoll = -0.3; };

document.getElementById('jet-btn-pitch-up')?.addEventListener('click', pitchUp);
document.getElementById('jet-btn-pitch-down')?.addEventListener('click', pitchDn);
document.getElementById('jet-btn-turn-left')?.addEventListener('click', turnLeft);
document.getElementById('jet-btn-turn-right')?.addEventListener('click', turnRight);

document.getElementById('jet-fs-pitch-up')?.addEventListener('click', pitchUp);
document.getElementById('jet-fs-pitch-dn')?.addEventListener('click', pitchDn);
document.getElementById('jet-fs-left')?.addEventListener('click', turnLeft);
document.getElementById('jet-fs-right')?.addEventListener('click', turnRight);

document.getElementById('jet-btn-spd-up')?.addEventListener('click', () => {
  fighterJetSpeed = Math.min(80, fighterJetSpeed + 5);
});
document.getElementById('jet-btn-spd-down')?.addEventListener('click', () => {
  fighterJetSpeed = Math.max(10, fighterJetSpeed - 5);
});

// Keyboard Flight Controls when Jet Terminal App or Fullscreen Pilot View is active
window.addEventListener('keydown', (e) => {
  const jetWin = document.getElementById('win-app-fighterjet');
  const isAppOpen = jetWin && !jetWin.classList.contains('hidden');
  
  if (isAppOpen || isJetPilotMode) {
    if (e.code === 'Space') {
      if (!isJetEngineStarted) {
        e.preventDefault();
        startJetEngine();
      }
    } else if (e.code === 'KeyW') {
      fighterJetPitch += 0.05;
    } else if (e.code === 'KeyS') {
      fighterJetPitch -= 0.05;
    } else if (e.code === 'KeyA') {
      fighterJetYaw += 0.08;
      fighterJetRoll = 0.35;
    } else if (e.code === 'KeyD') {
      fighterJetYaw -= 0.08;
      fighterJetRoll = -0.35;
    } else if (e.code === 'KeyQ') {
      fighterJetSpeed = Math.max(10, fighterJetSpeed - 5);
    } else if (e.code === 'KeyE') {
      fighterJetSpeed = Math.min(80, fighterJetSpeed + 5);
    } else if (e.code === 'KeyB') {
      dropJetBomb();
    } else if (e.code === 'KeyM') {
      launchJetMissile();
    } else if (e.code === 'KeyF') {
      fireJetMinigun();
    } else if (e.code === 'Escape' || e.code === 'KeyX') {
      if (isJetPilotMode) {
        exitJetPilotMode();
      }
    }
  }
});

// Global Keyboard Hotkeys for Game Actions (Fishing [Key K], Eating [Key H], Ground Pound [Key G])
window.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement?.tagName.toLowerCase();
  if (activeTag === 'input' || activeTag === 'textarea' || (document.activeElement as HTMLElement)?.isContentEditable) {
    return;
  }

  const code = e.code;
  const key = e.key.toLowerCase();

  // 'K' key -> Cast Fishing Rod Line
  if (code === 'KeyK' || key === 'k') {
    castFishingRodLine();
  }

  // 'H' key -> Eat Fished Fish
  if (code === 'KeyH' || key === 'h') {
    eatFishedFish();
  }

  // 'G' key -> Ground Pound Shockwave
  if (code === 'KeyG' || key === 'g') {
    if (typeof unlockedPerks !== 'undefined' && unlockedPerks.has('pound')) {
      audio.playAKFireSound();
      triggerExplosionOfRadius(player.position.clone(), 15);
      if (activeBossMesh && activeBossHP > 0) {
        damageActiveBoss(180);
        loginUI.showToast("💪 GROUND POUND SHOCKWAVE HIT BOSS! (-180 Boss HP)", "success", 2000);
      } else {
        loginUI.showToast("💪 GROUND POUND SHOCKWAVE TRIGGERED! (15-Block Kinetic Blast)", "error", 2000);
      }
    }
  }
});
