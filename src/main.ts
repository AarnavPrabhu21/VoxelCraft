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
const renderer = new THREE.WebGLRenderer({ antialias: false }); // Pixelated retro feel
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = false;

// ENHANCED GRAPHICS: Filmic color tone mapping for vibrant, high-end colors
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

document.body.appendChild(renderer.domElement);

// 2. Lighting Setup
const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.9);
sunLight.position.set(100, 120, 50);
scene.add(sunLight);

// Handheld Torch point light (bright warm glow around player when holding a Torch)
const playerTorchLight = new THREE.PointLight(0xffaa44, 0, 16);
scene.add(playerTorchLight);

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

// 4. Initialize Core Components
const ui = new UI();
let world = new World(scene, ui.settings.seed);
const player = new Player(camera, world);
let mpManager: MultiplayerManager;
let farmingManager: FarmingManager;
let aquaticManager: AquaticManager;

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

// Spawn Ambient Buffalo NPCs
ambientBuffaloes.push(new AmbientBuffalo(160, 35, 160));
ambientBuffaloes.push(new AmbientBuffalo(130, 35, 140));
ambientBuffaloes.push(new AmbientBuffalo(155, 35, 135));
ambientBuffaloes.forEach(b => scene.add(b.mesh));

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

// Place villagers inside the village (X: 120 to 180, Z: 120 to 180)
for (const v of villagers) {
  const rx = Math.floor(122 + Math.random() * 56);
  const rz = Math.floor(122 + Math.random() * 56);
  const ry = findSurfaceY(rx, rz, 37);
  v.position.set(rx, ry, rz);
  v.mesh.position.copy(v.position);
  v['chooseNewWanderDirection']?.();
}

// Place pets scattered around the village with small random spread
for (const p of pets) {
  const rx = Math.floor(118 + Math.random() * 64);
  const rz = Math.floor(118 + Math.random() * 64);
  const ry = findSurfaceY(rx, rz, 37);
  p.position.set(rx, ry, rz);
  p.mesh.position.copy(p.position);
  p.velocity.set(0, 0, 0);
}

// Place Indian Village NPCs on ground (since chunks are now generated)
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
        break; // Hit one target per swing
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
    life: 3.2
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
    weaponCooldown = 1.1;
    audio.playAKFireSound(); // Powerful gunshot
    shakeIntensity = 0.22;   // Significant recoil shake
    spawnProjectile(BlockType.SNIPER, 90, 0, isLeftHand); // Super fast, straight bullet trajectory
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
  else if (activeBlock === BlockType.MASTER_WEAPON) {
    weaponCooldown = 0.12;
    audio.playAKFireSound();
    shakeIntensity = 0.15;
    spawnProjectile(BlockType.MASTER_WEAPON, 35, 0, isLeftHand);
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
        if (prevBT === BlockType.DIAMOND) incrementDiamondQuest();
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
  else {
    // Default (RPG)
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

        if (prevBlockType === BlockType.DIAMOND) {
          incrementDiamondQuest();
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
      
      // 1. Eating food items
      if (activeBlockType === BlockType.APPLE || activeBlockType === BlockType.WHEAT || activeBlockType === BlockType.RICE || activeBlockType === BlockType.MANGO) {
        if (player.hunger >= player.maxHunger) {
          let emoji = "🍎";
          if (activeBlockType === BlockType.WHEAT) emoji = "🌾";
          else if (activeBlockType === BlockType.RICE) emoji = "🍚";
          else if (activeBlockType === BlockType.MANGO) emoji = "🥭";
          loginUI.showToast(`${emoji} Hunger is already full!`, "info", 1500);
          return;
        }

        let restore = 6;
        let foodName = "Apple";
        let emoji = "🍎";
        if (activeBlockType === BlockType.WHEAT) { restore = 3; foodName = "Wheat"; emoji = "🌾"; }
        else if (activeBlockType === BlockType.RICE) { restore = 4; foodName = "Rice"; emoji = "🍚"; }
        else if (activeBlockType === BlockType.MANGO) { restore = 7; foodName = "Mango"; emoji = "🥭"; }

        player.hunger = Math.min(player.maxHunger, player.hunger + restore);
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
    if (activeBlockType === BlockType.SNIPER) {
      isZoomed = true;
      camera.fov = 18;
      camera.updateProjectionMatrix();
      document.getElementById('sniper-scope')!.style.display = 'flex';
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
    document.getElementById('sniper-scope')!.style.display = 'none';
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

  if (world.seed !== ui.settings.seed) {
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

    world.generateSpawnChunks();
    player.spawnAtSurface(0, 0);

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

// Helper to close phone overlay and regain pointer lock
function closePhoneOverlay() {
  document.getElementById('mobile-phone-overlay')!.classList.remove('active');
  isCameraAppOpen = false;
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

    // Reset YouTube view
    document.getElementById('yt-list-view')!.style.display = 'flex';
    document.getElementById('yt-player-view')!.style.display = 'none';
    document.getElementById('yt-back-btn')!.style.display = 'none';
    document.getElementById('yt-search-container')!.style.display = 'flex';
  } else {
    // Close phone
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
});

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

// 9. Day-Night Cycle and Rendering loop variables
const clock = new THREE.Clock();

function handleDayNightCycle(dt: number) {
  // 1 real-life minute = 2 in-game minutes. A full day-night cycle takes exactly 12 hours of real-world play (720 minutes).
  timeOfDay += dt * (Math.PI * 2 / 43200);
  if (timeOfDay > Math.PI * 2) timeOfDay -= Math.PI * 2;

  (window as any).isNight = Math.sin(timeOfDay) < -0.6;

  skyGroup.rotation.z = timeOfDay;

  const sinT = Math.sin(timeOfDay);
  const targetSkyColor = new THREE.Color();
  const targetLightColor = new THREE.Color();
  let lightIntensity = 0.85;
  let ambientIntensity = 0.48;

  if (sinT > -0.4) {
    // DAY TIME (occupies ~70% of cycle)
    targetSkyColor.setHex(0x7ec0ee);
    targetLightColor.setHex(0xfff9e6);
    lightIntensity = 0.9;
    ambientIntensity = 0.52;
    starMat.opacity = 0;
  } else if (sinT < -0.6) {
    // NIGHT TIME (occupies ~30% of cycle)
    targetSkyColor.setHex(0x070714);
    targetLightColor.setHex(0x384a8c);
    lightIntensity = 0.15;
    ambientIntensity = 0.16;
    starMat.opacity = Math.min(1.0, Math.abs(sinT + 0.6) * 2.5); // star visibility fade
  } else {
    // SUNSET / SUNRISE TRANSITION (threshold boundaries)
    const sunsetColor = new THREE.Color(0xc0392b);
    const dayColor = new THREE.Color(0x7ec0ee);
    const nightColor = new THREE.Color(0x070714);

    if (sinT > -0.5) {
      const factor = (sinT - (-0.5)) / 0.1;
      targetSkyColor.lerpColors(sunsetColor, dayColor, factor);
      targetLightColor.lerpColors(new THREE.Color(0xd35400), new THREE.Color(0xfff9e6), factor);
      lightIntensity = THREE.MathUtils.lerp(0.45, 0.9, factor);
      ambientIntensity = THREE.MathUtils.lerp(0.32, 0.52, factor);
      starMat.opacity = 0;
    } else {
      const factor = (sinT - (-0.6)) / 0.1;
      targetSkyColor.lerpColors(nightColor, sunsetColor, factor);
      targetLightColor.lerpColors(new THREE.Color(0x384a8c), new THREE.Color(0xd35400), factor);
      lightIntensity = THREE.MathUtils.lerp(0.15, 0.45, factor);
      ambientIntensity = THREE.MathUtils.lerp(0.16, 0.32, factor);
      starMat.opacity = Math.min(1.0, (1 - factor) * 0.8);
    }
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
          z.takeDamage(50, kb); // massive damage
        } else if (proj.type === BlockType.AK47) {
          z.takeDamage(5, kb);
        } else if (proj.type === BlockType.ARROW) {
          z.takeDamage(8, kb);
        } else if (proj.type === BlockType.FIRE_ARROW) {
          z.takeDamage(8, kb);
          z.fireTimer = 5.0; // Ignite for 5 seconds
        } else if (proj.type === BlockType.RPG || proj.type === BlockType.STICKY_BOMB || proj.type === BlockType.GRENADE || proj.type === BlockType.ATOM_BOMB || proj.type === BlockType.HYDROGEN_BOMB || proj.type === BlockType.TIME_BOMB || proj.type === BlockType.MASTER_WEAPON) {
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
          const fvDmg = (proj.type === BlockType.HYDROGEN_BOMB) ? 120 : ((proj.type === BlockType.ATOM_BOMB) ? 70 : ((proj.type === BlockType.RPG) ? 25 : ((proj.type === BlockType.SNIPER) ? 50 : ((proj.type === BlockType.ARROW) ? 10 : 6))));
          fv.takeDamage(fvDmg);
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
function animate() {
  isAnimating = true;
  requestAnimationFrame(animate);

  const dt = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  updateWeatherSystem(dt);
  if (mpManager) {
    mpManager.update(dt);
  }
  if (farmingManager) {
    farmingManager.update(dt);
  }
  if (aquaticManager) {
    aquaticManager.update(dt, player);
  }


  // Monitor Player Death State and display Death Screen overlay
  if (player.isDead) {
    if (deathOverlay.classList.contains('hidden')) {
      deathOverlay.classList.remove('hidden');
      ui.setLockStatus(false, true); // Hide other overlays
    }
  } else {
    // Hunger system decay & damage loop
    const velocity = (player as any).velocity || new THREE.Vector3();
    const isMoving = Math.abs(velocity.x) > 0.05 || Math.abs(velocity.z) > 0.05;
    const decayRate = isMoving ? 0.035 : 0.015;
    player.hunger = Math.max(0, player.hunger - decayRate * dt);

    // Entertainment system: decay slowly, and increase if watching YouTube
    const ytScreen = document.getElementById('phone-youtube-screen');
    const ytPlayer = document.getElementById('yt-player-view');
    const phoneOverlay = document.getElementById('mobile-phone-overlay');
    
    // Check if YouTube is open and a video is playing
    const isWatchingYT = phoneOverlay?.classList.contains('active') && 
                          ytScreen?.style.display === 'flex' && 
                          ytPlayer?.style.display === 'flex';
                          
    if (isWatchingYT) {
      player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 10.0 * dt);
    } else {
      player.entertainment = Math.max(0, player.entertainment - 0.2 * dt);
    }

    // Zoom / Sniper Slot Switch Check
    if (isZoomed && ui.getActiveBlock() !== BlockType.SNIPER) {
      isZoomed = false;
      camera.fov = 75;
      camera.updateProjectionMatrix();
      document.getElementById('sniper-scope')!.style.display = 'none';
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

    // Handle continuous automatic AK-47 fire when holding mouse down
    if (isMouseDown && !player.isDead && player.isLocked) {
      const activeBlock = ui.getActiveBlock();
      if (activeBlock === BlockType.AK47) {
        fireWeapon(BlockType.AK47);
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
    const sinT = Math.sin(timeOfDay);
    const isNight = sinT < -0.6;
    (window as any).isNight = isNight; // Ensure window state matches
    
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
            const animalType = Math.floor(Math.random() * 4); // 0=COW, 1=SHEEP, 2=PIG, 3=CHICKEN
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
        // Quest Kill Check
        if (!(z as any).questWasDead) {
          (z as any).questWasDead = true;
          player.entertainment = Math.min(player.maxEntertainment, player.entertainment + 20.0);
          incrementZombieQuest();

          if ((z as any).tier === 'master') {
            masterZombiesKilledCount++;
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
        }
      }
    }

    // Update Indian Village NPCs (farmers, children)
    farmers.forEach(f => {
      if (world.isChunkLoaded(f.position.x, f.position.z)) f.update(dt);
    });
    children.forEach(c => {
      if (world.isChunkLoaded(c.position.x, c.position.z)) c.update(dt, world);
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
        if (world.isChunkLoaded(b.position.x, b.position.z)) b.update(dt, world);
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
        fv.update(dt, player.position, (damage) => {
          player.takeDamage(damage);
          audio.playHurtSound();
        });
      }
    });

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

