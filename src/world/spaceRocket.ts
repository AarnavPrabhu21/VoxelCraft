import * as THREE from 'three';
import { audio } from '../audio/audio';

export class SpaceRocket {
  public mesh: THREE.Group;
  public launchPadMesh: THREE.Group;
  public position: THREE.Vector3;
  public isBoarded: boolean = false;
  public isLaunching: boolean = false;
  public altitude: number = 0; // in kilometers
  public countdownTimer: number = 0;
  public stageState: 'IDLE' | 'COUNTDOWN' | 'ASCENDING' | 'WARPING' | 'IN_SPACE' = 'IDLE';

  private rocketBody: THREE.Group;
  private thrusterFlames: THREE.Mesh[] = [];
  private smokeParticles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];

  constructor(x: number, y: number, z: number) {
    this.position = new THREE.Vector3(x, y, z);
    this.mesh = new THREE.Group();
    this.launchPadMesh = new THREE.Group();
    this.rocketBody = new THREE.Group();

    this.buildLaunchPad();
    this.buildRocketMesh();

    this.mesh.position.copy(this.position);
    this.launchPadMesh.position.copy(this.position);
  }

  private buildLaunchPad(): void {
    const padMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const steelMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

    // Concrete Launch Pad Base
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 1.2, 16), padMat);
    pad.position.y = 0.6;
    this.launchPadMesh.add(pad);

    // Launch Gantry Tower
    const towerGeo = new THREE.BoxGeometry(1.2, 16, 1.2);
    const tower = new THREE.Mesh(towerGeo, steelMat);
    tower.position.set(-4.5, 8.6, 0);
    this.launchPadMesh.add(tower);

    // Cross Support Gantry Arms
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.4, 0.4), steelMat);
      arm.position.set(-2.5, 3 + i * 3.5, 0);
      this.launchPadMesh.add(arm);
    }

    // Red Beacon Warning Light on top of Gantry
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), redMat);
    beacon.position.set(-4.5, 16.8, 0);
    this.launchPadMesh.add(beacon);
  }

  private buildRocketMesh(): void {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.1 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 });
    const accentMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 }); // SpaceX / NASA Red
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, roughness: 0.1 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.95 });

    // 1. Stage 1 Booster Core Fuselage
    const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 8.5, 16), hullMat);
    stage1.position.y = 5.25;
    this.rocketBody.add(stage1);

    // Red NASA / SpaceX Stripe
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.82, 0.6, 16), accentMat);
    stripe.position.y = 8.2;
    this.rocketBody.add(stripe);

    // 2. Stage 2 Payload & Cockpit Capsule
    const stage2 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 4.5, 16), hullMat);
    stage2.position.y = 11.25;
    this.rocketBody.add(stage2);

    // Nose Cone
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 16), darkMat);
    nose.position.y = 15.1;
    this.rocketBody.add(nose);

    // Cockpit Window Dome
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
    cockpit.position.set(0, 12.2, 1.25);
    cockpit.rotation.x = Math.PI / 4;
    this.rocketBody.add(cockpit);

    // 3. Stabilization Fins (4 Fins)
    const finGeo = new THREE.BoxGeometry(0.2, 2.5, 1.8);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeo, darkMat);
      const angle = (i * Math.PI) / 2;
      fin.position.set(Math.sin(angle) * 2.2, 2.2, Math.cos(angle) * 2.2);
      fin.rotation.y = angle;
      this.rocketBody.add(fin);
    }

    // 4. Heavy Rocket Nozzles (4 Engine Thrusters)
    const nozzleGeo = new THREE.CylinderGeometry(0.35, 0.6, 1.2, 12);
    const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const nozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      nozzle.position.set(Math.sin(angle) * 0.9, 0.6, Math.cos(angle) * 0.9);
      this.rocketBody.add(nozzle);

      // Thruster Flame Cone
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.8, 8), flameMat);
      flame.position.set(Math.sin(angle) * 0.9, -1.2, Math.cos(angle) * 0.9);
      flame.rotation.x = Math.PI;
      flame.visible = false;
      this.rocketBody.add(flame);
      this.thrusterFlames.push(flame);
    }

    this.mesh.add(this.rocketBody);
  }

  public board(): void {
    this.isBoarded = true;
    (window as any).loginUI?.showToast("🚀 BOARDED SPACEX ROCKET! Press [SPACE] or Tap Launch Button to Blast Off!", "success", 4000);
    this.showRocketHUD();
  }

  public exit(): void {
    this.isBoarded = false;
    this.hideRocketHUD();
  }

  public startLaunch(): void {
    if (this.stageState !== 'IDLE') return;
    this.stageState = 'COUNTDOWN';
    this.countdownTimer = 5.0; // 5 second countdown
    audio.playRocketLaunchSound();
    (window as any).loginUI?.showToast("🔥 IGNITION SEQUENCE STARTED! 5 Seconds to Blast Off!", "warning", 3000);
  }

  public update(dt: number, scene: THREE.Scene, camera: THREE.Camera, player: any, solarWorld: any, world?: any): void {
    // 1. Particle Effects for Smoke & Fire
    if (this.stageState === 'COUNTDOWN' || this.stageState === 'ASCENDING') {
      this.thrusterFlames.forEach(f => (f.visible = true));

      // Thruster flickering effect
      const flameScale = 1.0 + Math.random() * 0.4;
      this.thrusterFlames.forEach(f => f.scale.set(flameScale, flameScale * 1.2, flameScale));

      // Spawn Smoke Particles below rocket
      if (Math.random() < 0.8) {
        const pMat = new THREE.MeshBasicMaterial({
          color: Math.random() < 0.6 ? 0xff4500 : 0xd1d5db,
          transparent: true,
          opacity: 0.85
        });
        const pMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6 + Math.random() * 0.8, 0.6 + Math.random() * 0.8, 0.6 + Math.random() * 0.8), pMat);
        pMesh.position.set(
          this.position.x + (Math.random() - 0.5) * 3,
          this.position.y + (this.stageState === 'COUNTDOWN' ? 0.2 : 0),
          this.position.z + (Math.random() - 0.5) * 3
        );
        scene.add(pMesh);
        this.smokeParticles.push({
          mesh: pMesh,
          vel: new THREE.Vector3((Math.random() - 0.5) * 6, -Math.random() * 4 - 2, (Math.random() - 0.5) * 6),
          life: 0.8
        });
      }
    } else {
      this.thrusterFlames.forEach(f => (f.visible = false));
    }

    // Update Smoke Particles
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = p.life * 0.9;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        this.smokeParticles.splice(i, 1);
      }
    }

    // 2. Countdown Logic
    if (this.stageState === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      const secondsLeft = Math.ceil(this.countdownTimer);
      this.updateRocketHUD(`T-MINUS ${secondsLeft}s ... LAUNCH!`, `Ignition Boosters Active!`);

      if (this.countdownTimer <= 0) {
        this.stageState = 'ASCENDING';
        this.isLaunching = true;
        audio.playRocketLaunchSound();
        (window as any).loginUI?.showToast("🚀 LIFTOFF! Space Rocket Ascending to Karman Line (100km)!", "success", 3000);
      }
    }

    // 3. Ascending Launch Flight
    if (this.stageState === 'ASCENDING') {
      this.position.y += dt * 45.0; // Rapid rocket ascension speed
      this.altitude = Math.min(100, Math.floor((this.position.y - 1.0) / 3.0));
      this.mesh.position.copy(this.position);

      this.updateRocketHUD(`ALTITUDE: ${this.altitude} KM`, `Speed: ${(this.altitude * 280).toLocaleString()} km/h | Thrust 100%`);

      // Camera Follow Rocket Cockpit
      if (this.isBoarded) {
        player.position.copy(this.position).add(new THREE.Vector3(0, 12, 0));
        camera.position.copy(this.position).add(new THREE.Vector3(0, 15, 12));
        camera.lookAt(this.position.x, this.position.y + 12, this.position.z);
      }

      // 100km Karman Line Space Jump Threshold
      if (this.altitude >= 100) {
        this.stageState = 'WARPING';
        audio.playWarpSpeedSound();
        (window as any).loginUI?.showToast("🌌 ENTERING THE SOLAR SYSTEM! Hyperdrive Warp Jump Active!", "success", 4000);

        // Transition player into the Solar System World!
        setTimeout(() => {
          solarWorld.enterSolarSystem(player, scene, camera, world);
          this.stageState = 'IN_SPACE';
          this.hideRocketHUD();
        }, 1500);
      }
    }
  }

  private hudElement: HTMLElement | null = null;

  private showRocketHUD(): void {
    if (document.getElementById('rocket-hud')) return;

    this.hudElement = document.createElement('div');
    this.hudElement.id = 'rocket-hud';
    this.hudElement.style.position = 'fixed';
    this.hudElement.style.bottom = '110px';
    this.hudElement.style.left = '50%';
    this.hudElement.style.transform = 'translateX(-50%)';
    this.hudElement.style.background = 'rgba(15, 23, 42, 0.9)';
    this.hudElement.style.border = '2px solid #38bdf8';
    this.hudElement.style.borderRadius = '16px';
    this.hudElement.style.padding = '16px 28px';
    this.hudElement.style.color = '#ffffff';
    this.hudElement.style.fontFamily = 'sans-serif';
    this.hudElement.style.textAlign = 'center';
    this.hudElement.style.boxShadow = '0 0 25px rgba(56, 189, 248, 0.4)';
    this.hudElement.style.zIndex = '99999';

    this.hudElement.innerHTML = `
      <div style="font-size: 20px; font-weight: bold; color: #38bdf8; margin-bottom: 6px;">🚀 SPACEX SATURN V ROCKET</div>
      <div id="rocket-hud-status" style="font-size: 15px; color: #cbd5e1; margin-bottom: 12px;">STATUS: READY FOR BLAST OFF</div>
      <button id="rocket-launch-btn" style="
        background: linear-gradient(135deg, #ef4444, #dc2626);
        color: white;
        border: none;
        padding: 12px 28px;
        font-size: 16px;
        font-weight: bold;
        border-radius: 12px;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(239, 68, 68, 0.5);
      ">🔥 LAUNCH ROCKET TO SOLAR WORLD</button>
    `;

    document.body.appendChild(this.hudElement);

    document.getElementById('rocket-launch-btn')?.addEventListener('click', () => {
      this.startLaunch();
    });
  }

  private updateRocketHUD(title: string, sub: string): void {
    const statusEl = document.getElementById('rocket-hud-status');
    if (statusEl) {
      statusEl.innerHTML = `<span style="color: #facc15; font-weight: bold;">${title}</span><br/><span style="font-size: 13px; color: #94a3b8;">${sub}</span>`;
    }
  }

  private hideRocketHUD(): void {
    const el = document.getElementById('rocket-hud');
    if (el) el.remove();
  }
}

// --- ULTRA-REALISTIC PROCEDURAL CANVAS TEXTURE GENERATOR ---
function createProceduralPlanetTexture(type: 'sun' | 'mercury' | 'venus' | 'earth' | 'earth_cloud' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'ring'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (type === 'sun') {
    const grad = ctx.createRadialGradient(256, 128, 10, 256, 128, 256);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.25, '#fff7ed');
    grad.addColorStop(0.55, '#facc15');
    grad.addColorStop(0.85, '#f97316');
    grad.addColorStop(1, '#ea580c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    for (let i = 0; i < 500; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 256, Math.random() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'mercury') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#334155';
    for (let i = 0; i < 350; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 256, Math.random() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'venus') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.3, '#fde047');
    grad.addColorStop(0.7, '#eab308');
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 256, Math.random() * 120, 5);
    }
  } else if (type === 'earth') {
    ctx.fillStyle = '#0284c7'; // Deep Ocean
    ctx.fillRect(0, 0, 512, 256);
    // Green / Brown Continents
    ctx.fillStyle = '#15803d';
    for (let i = 0; i < 22; i++) {
      const cx = Math.random() * 512;
      const cy = Math.random() * 256;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 35 + Math.random() * 55, 25 + Math.random() * 45, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Polar Caps
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 20);
    ctx.fillRect(0, 236, 512, 20);
  } else if (type === 'earth_cloud') {
    ctx.clearRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 70; i++) {
      ctx.beginPath();
      ctx.ellipse(Math.random() * 512, Math.random() * 256, 45 + Math.random() * 65, 10 + Math.random() * 14, Math.random() * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'mars') {
    ctx.fillStyle = '#c2410c'; // Rust iron oxide
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#7c2d12';
    for (let i = 0; i < 45; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 256, Math.random() * 100, Math.random() * 35);
    }
    // Polar ice cap
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 240, 512, 16);
  } else if (type === 'jupiter') {
    for (let y = 0; y < 256; y += 8) {
      const colors = ['#d97706', '#b45309', '#fef3c7', '#78350f', '#fde047'];
      ctx.fillStyle = colors[Math.floor(y / 8) % colors.length];
      ctx.fillRect(0, y, 512, 8);
    }
    // Great Red Spot
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(320, 160, 40, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'saturn') {
    for (let y = 0; y < 256; y += 6) {
      const colors = ['#fde047', '#fef08a', '#eab308', '#ca8a04'];
      ctx.fillStyle = colors[Math.floor(y / 6) % colors.length];
      ctx.fillRect(0, y, 512, 6);
    }
  } else if (type === 'uranus') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#67e8f9');
    grad.addColorStop(0.5, '#06b6d4');
    grad.addColorStop(1, '#0891b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
  } else if (type === 'neptune') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, '#0284c7');
    grad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(0, 140, 512, 8);
  } else if (type === 'ring') {
    ctx.clearRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 4) {
      if (x > 200 && x < 230) continue; // Cassini division opacity gap!
      ctx.fillStyle = `rgba(253, 224, 71, ${0.4 + Math.random() * 0.5})`;
      ctx.fillRect(x, 0, 2, 256);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// 🌌 DYNAMIC AAA MULTI-PLANET ALIEN WORLD SYSTEM
export class SolarWorld {
  public isInSolarWorld: boolean = false;
  public solarGroup: THREE.Group;
  public planetDimensionsGroup: THREE.Group;
  public planets: { mesh: THREE.Group | THREE.Mesh; rotSpeed: number; name: string; pos: THREE.Vector3 }[] = [];
  
  private earthCloudLayer: THREE.Mesh | null = null;
  private spaceSuitActive: boolean = false;
  private currentPromptPlanet: string | null = null;
  public activePlanetDimension: string | null = null;

  // Dynamic Animated Particles & Anti-Gravity Objects for Planet Worlds
  private animatedElements: { mesh: THREE.Object3D; type: string; speed: number; rotAxis?: string }[] = [];
  private animTimer: number = 0;

  constructor() {
    this.solarGroup = new THREE.Group();
    this.planetDimensionsGroup = new THREE.Group();
  }

  public buildSolarSystem(scene: THREE.Scene): void {
    // 1. 3,000 Multi-Spectral Star Particles
    const starGeo = new THREE.BufferGeometry();
    const starCount = 3000;
    const posArray = new Float32Array(starCount * 3);
    const colorArray = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount * 3; i += 3) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 500 + Math.random() * 500;

      posArray[i] = r * Math.sin(phi) * Math.cos(theta);
      posArray[i + 1] = 1000 + r * Math.sin(phi) * Math.sin(theta);
      posArray[i + 2] = r * Math.cos(phi);

      const colorType = Math.random();
      if (colorType < 0.6) {
        colorArray[i] = 1.0; colorArray[i + 1] = 1.0; colorArray[i + 2] = 1.0;
      } else if (colorType < 0.85) {
        colorArray[i] = 0.49; colorArray[i + 1] = 0.83; colorArray[i + 2] = 0.98;
      } else {
        colorArray[i] = 0.99; colorArray[i + 1] = 0.94; colorArray[i + 2] = 0.54;
      }
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
    const starMat = new THREE.PointsMaterial({ size: 2.4, vertexColors: true, transparent: true, opacity: 0.95 });
    const starPoints = new THREE.Points(starGeo, starMat);
    this.solarGroup.add(starPoints);

    // 2. Cosmic Nebulae Glowing Dust Clouds
    for (let i = 0; i < 4; i++) {
      const nebMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x4c1d95 : 0x0e7490,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide
      });
      const nebMesh = new THREE.Mesh(new THREE.PlaneGeometry(350, 250), nebMat);
      const angle = (i * Math.PI * 2) / 4;
      nebMesh.position.set(Math.sin(angle) * 350, 1080, Math.cos(angle) * 350);
      nebMesh.rotation.y = angle;
      this.solarGroup.add(nebMesh);
    }

    // 3. ☀️ Central High-Graphics Sun
    const sunTex = createProceduralPlanetTexture('sun');
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(32, 32, 32), sunMat);
    sun.position.set(0, 1120, -380);
    this.solarGroup.add(sun);

    const coronaMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.35, side: THREE.BackSide });
    const corona = new THREE.Mesh(new THREE.SphereGeometry(38, 32, 32), coronaMat);
    corona.position.copy(sun.position);
    this.solarGroup.add(corona);

    const sunLight = new THREE.PointLight(0xffedd5, 1.4, 1400);
    sunLight.position.copy(sun.position);
    this.solarGroup.add(sunLight);

    // 4. 🪨 Mercury
    const mercPos = new THREE.Vector3(70, 1040, -220);
    const mercTex = createProceduralPlanetTexture('mercury');
    const mercury = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 24), new THREE.MeshStandardMaterial({ map: mercTex, roughness: 0.9 }));
    mercury.position.copy(mercPos);
    this.solarGroup.add(mercury);
    this.planets.push({ mesh: mercury, rotSpeed: 0.008, name: 'Mercury', pos: mercPos });

    // 5. 🟡 Venus
    const venusPos = new THREE.Vector3(-110, 1050, -180);
    const venusTex = createProceduralPlanetTexture('venus');
    const venus = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 24), new THREE.MeshStandardMaterial({ map: venusTex, roughness: 0.4 }));
    venus.position.copy(venusPos);
    this.solarGroup.add(venus);
    this.planets.push({ mesh: venus, rotSpeed: 0.006, name: 'Venus', pos: venusPos });

    // 6. 🌍 Ultra-Realistic Earth & Cloud Layer
    const earthPos = new THREE.Vector3(-220, 1070, -80);
    const earthGroup = new THREE.Group();
    earthGroup.position.copy(earthPos);

    const earthTex = createProceduralPlanetTexture('earth');
    const earth = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 32), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.5 }));
    earthGroup.add(earth);

    const cloudTex = createProceduralPlanetTexture('earth_cloud');
    this.earthCloudLayer = new THREE.Mesh(
      new THREE.SphereGeometry(14.5, 32, 32),
      new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.8 })
    );
    earthGroup.add(this.earthCloudLayer);

    this.solarGroup.add(earthGroup);
    this.planets.push({ mesh: earthGroup, rotSpeed: 0.005, name: 'Earth', pos: earthPos });

    // 7. 🔴 Mars
    const marsPos = new THREE.Vector3(180, 1065, 90);
    const marsGroup = new THREE.Group();
    marsGroup.position.copy(marsPos);
    const marsTex = createProceduralPlanetTexture('mars');
    const mars = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 24), new THREE.MeshStandardMaterial({ map: marsTex, roughness: 0.8 }));
    marsGroup.add(mars);
    this.solarGroup.add(marsGroup);
    this.planets.push({ mesh: marsGroup, rotSpeed: 0.006, name: 'Mars', pos: marsPos });

    // 8. 🪐 Jupiter
    const jupPos = new THREE.Vector3(-290, 1110, 240);
    const jupiterGroup = new THREE.Group();
    jupiterGroup.position.copy(jupPos);
    const jupTex = createProceduralPlanetTexture('jupiter');
    const jupiter = new THREE.Mesh(new THREE.SphereGeometry(26, 32, 32), new THREE.MeshStandardMaterial({ map: jupTex, roughness: 0.5 }));
    jupiterGroup.add(jupiter);
    this.solarGroup.add(jupiterGroup);
    this.planets.push({ mesh: jupiterGroup, rotSpeed: 0.009, name: 'Jupiter', pos: jupPos });

    // 9. 🪐 Saturn
    const satPos = new THREE.Vector3(320, 1130, 280);
    const saturnGroup = new THREE.Group();
    saturnGroup.position.copy(satPos);
    const satTex = createProceduralPlanetTexture('saturn');
    const saturn = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 32), new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.5 }));
    saturnGroup.add(saturn);

    const ringTex = createProceduralPlanetTexture('ring');
    const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(28, 48, 32), ringMat);
    ring.rotation.x = Math.PI / 3;
    saturnGroup.add(ring);
    this.solarGroup.add(saturnGroup);
    this.planets.push({ mesh: saturnGroup, rotSpeed: 0.004, name: 'Saturn', pos: satPos });

    // 10. 🔵 Uranus & Neptune
    const uranPos = new THREE.Vector3(-360, 1150, -120);
    const uranTex = createProceduralPlanetTexture('uranus');
    const uranus = new THREE.Mesh(new THREE.SphereGeometry(15, 24, 24), new THREE.MeshStandardMaterial({ map: uranTex, roughness: 0.4 }));
    uranus.position.copy(uranPos);
    this.solarGroup.add(uranus);
    this.planets.push({ mesh: uranus, rotSpeed: 0.005, name: 'Uranus', pos: uranPos });

    const nepPos = new THREE.Vector3(380, 1160, -220);
    const nepTex = createProceduralPlanetTexture('neptune');
    const neptune = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 24), new THREE.MeshStandardMaterial({ map: nepTex, roughness: 0.4 }));
    neptune.position.copy(nepPos);
    this.solarGroup.add(neptune);
    this.planets.push({ mesh: neptune, rotSpeed: 0.005, name: 'Neptune', pos: nepPos });

    // 11. 🌕 MOON BASE SURFACE
    const lunarRockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    const moonSurface = new THREE.Mesh(new THREE.BoxGeometry(70, 4, 70), lunarRockMat);
    moonSurface.position.set(0, 1000, 0);
    this.solarGroup.add(moonSurface);

    const domeMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.1 });
    const habitatDome = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    habitatDome.position.set(-18, 1002, -18);
    this.solarGroup.add(habitatDome);

    const padMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
    const returnPad = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.4, 16), padMat);
    returnPad.position.set(0, 1002.2, 0);
    this.solarGroup.add(returnPad);

    // Build All 7 Distinct Alien Planet Dimensions!
    this.buildAll7AlienPlanetDimensions();

    this.solarGroup.visible = false;
    scene.add(this.solarGroup);
    scene.add(this.planetDimensionsGroup);
  }

  // --- BUILD DISTINCT 3D WORLDS FOR ALL 7 PLANETS ---
  private buildAll7AlienPlanetDimensions(): void {
    // 🪨 1. MERCURY WORLD (Y = 2500)
    this.buildPlanetWorld('MercuryWorld', 2500, 0x1e293b, 0x450a0a, 'Obsidian Hangar', 0xe2e8f0, 'Solar Cyborg');

    // 🟡 2. VENUS WORLD (Y = 2800)
    this.buildPlanetWorld('VenusWorld', 2800, 0xca8a04, 0x581c87, 'Lava-Proof Fortress', 0xef4444, 'Thermal Scientist');

    // 🔴 3. MARS WORLD (Y = 3000)
    this.buildPlanetWorld('MarsWorld', 3000, 0xb91c1c, 0x7c2d12, 'Biosphere Dome', 0x22c55e, 'Martian Cyber Warrior');

    // 🪐 4. JUPITER WORLD (Y = 3300)
    this.buildPlanetWorld('JupiterWorld', 3300, 0xfef3c7, 0xb45309, 'Hover Aero-Pod', 0xf59e0b, 'Jovian Storm Pilot');

    // 🪐 5. SATURN WORLD (Y = 3500)
    this.buildPlanetWorld('SaturnWorld', 3500, 0xfacc15, 0xeab308, 'Ring Crystal Tower', 0xfacc15, 'Golden Monarch');

    // 🔵 6. URANUS WORLD (Y = 3800)
    this.buildPlanetWorld('UranusWorld', 3800, 0x67e8f9, 0x0891b2, 'Methane Ice Spire', 0x06b6d4, 'Cyan Ice Glider');

    // 🔵 7. NEPTUNE WORLD (Y = 4000)
    this.buildPlanetWorld('NeptuneWorld', 4000, 0x0284c7, 0x1e3a8a, 'Sapphire Pod Dome', 0x38bdf8, 'Sapphire Guardian');

    this.planetDimensionsGroup.visible = false;
  }

  private buildPlanetWorld(groupName: string, posY: number, floorColor: number, _skyColorHex: number, houseStyleName: string, npcSkinColor: number, npcTitle: string): void {
    const worldGroup = new THREE.Group();
    worldGroup.name = groupName;
    worldGroup.position.set(0, posY, 0);

    // 1. Terrain Surface
    const floorMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.8 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(90, 4, 90), floorMat);
    floor.position.set(0, 0, 0);
    worldGroup.add(floor);

    // 2. Distinct Architectural Alien Houses & Spire Outposts
    for (let i = 0; i < 4; i++) {
      const houseGroup = new THREE.Group();
      if (houseStyleName.includes('Dome')) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: floorColor, transparent: true, opacity: 0.5 }));
        dome.position.y = 2;
        houseGroup.add(dome);
      } else if (houseStyleName.includes('Tower') || houseStyleName.includes('Spire')) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 4.0, 18, 8), new THREE.MeshBasicMaterial({ color: floorColor }));
        tower.position.y = 9;
        houseGroup.add(tower);
      } else {
        const fort = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshStandardMaterial({ color: floorColor }));
        fort.position.y = 3;
        houseGroup.add(fort);
      }

      const angle = (i * Math.PI * 2) / 4;
      const hx = Math.sin(angle) * 26;
      const hz = Math.cos(angle) * 26;
      houseGroup.position.set(hx, 0, hz);
      worldGroup.add(houseGroup);

      // 3. Unique Alien NPCs
      const npc = this.createAlienNPC(npcSkinColor, npcTitle);
      npc.position.set(hx + 2, 2.2, hz + 2);
      worldGroup.add(npc);
    }

    // 4. Dynamic Animated Particles (Dust, Crystals, Heat vent particles!)
    for (let p = 0; p < 15; p++) {
      const pMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.6 + Math.random() * 0.4), new THREE.MeshBasicMaterial({ color: floorColor }));
      const pa = Math.random() * Math.PI * 2;
      const pr = 10 + Math.random() * 30;
      pMesh.position.set(Math.sin(pa) * pr, 4 + Math.random() * 12, Math.cos(pa) * pr);
      worldGroup.add(pMesh);
      this.animatedElements.push({ mesh: pMesh, type: 'crystal_bob', speed: 1.5 + Math.random() });
    }

    // 5. Spacecraft Return Teleporter Pad
    const teleporter = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.4, 16), new THREE.MeshBasicMaterial({ color: floorColor }));
    teleporter.position.set(0, 2.2, 0);
    worldGroup.add(teleporter);

    this.planetDimensionsGroup.add(worldGroup);
  }

  // --- HELPER: CREATE 3D ALIEN NPC MESH ---
  private createAlienNPC(skinColor: number, name: string): THREE.Group {
    const npc = new THREE.Group();
    npc.name = name;

    const bodyMat = new THREE.MeshLambertMaterial({ color: skinColor });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const visorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.4), darkMat);
    torso.position.y = 1.0;
    npc.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), bodyMat);
    head.position.y = 1.85;
    npc.add(head);

    // Visor
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.1), visorMat);
    visor.position.set(0, 1.9, 0.26);
    npc.add(visor);

    // Antenna
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4), bodyMat);
    ant.position.set(0, 2.2, 0);
    npc.add(ant);

    return npc;
  }

  public enterSolarSystem(player: any, scene: THREE.Scene, camera: THREE.Camera, world?: any): void {
    this.isInSolarWorld = true;
    this.solarGroup.visible = true;
    this.planetDimensionsGroup.visible = false;
    this.activePlanetDimension = null;

    if (world && world.setChunksVisible) {
      world.setChunksVisible(false);
    }

    scene.background = new THREE.Color(0x000000);
    scene.fog = null;

    player.position.set(0, 1003.0, 0);
    camera.position.set(0, 1004.5, 8);

    this.spaceSuitActive = true;
    if (this.spaceSuitActive) {
      player.gravity = 4.5;
      player.jumpImpulse = 10.0;
    }

    (window as any).loginUI?.showToast("👨‍🚀 LANDED IN DEEP SPACE MOON BASE! Fly near any Planet to Enter World!", "success", 5000);
    this.showSolarHUD(player, scene, camera, world);
  }

  // --- ENTER CUSTOM ALIEN PLANET WORLD DIMENSION ---
  public enterPlanetDimension(planetName: string, player: any, scene: THREE.Scene, camera: THREE.Camera): void {
    this.activePlanetDimension = planetName;
    this.solarGroup.visible = false;
    this.planetDimensionsGroup.visible = true;

    let targetY = 3000;
    let skyColorHex = 0x7c2d12;

    if (planetName === 'Mercury') {
      targetY = 2500; skyColorHex = 0x450a0a;
      (window as any).loginUI?.showToast("🪨 ENTERED MERCURY WORLD! Intense Solar Glare & Obsidian Outpost!", "success", 5000);
    } else if (planetName === 'Venus') {
      targetY = 2800; skyColorHex = 0xca8a04;
      (window as any).loginUI?.showToast("🟡 ENTERED VENUS WORLD! Toxic Sulfur Cloud Sky & Lava Fortress!", "success", 5000);
    } else if (planetName === 'Mars') {
      targetY = 3000; skyColorHex = 0x7c2d12;
      (window as any).loginUI?.showToast("🔴 ENTERED MARS WORLD! Rust Iron Sky & Cyber Martian Warriors!", "success", 5000);
    } else if (planetName === 'Jupiter') {
      targetY = 3300; skyColorHex = 0xb45309;
      (window as any).loginUI?.showToast("🪐 ENTERED JUPITER WORLD! Amber Gas Sky & Hover Aero-Pods!", "success", 5000);
    } else if (planetName === 'Saturn') {
      targetY = 3500; skyColorHex = 0xeab308;
      (window as any).loginUI?.showToast("🪐 ENTERED SATURN WORLD! Ring Glow Sky & Golden Crystal Spire Towers!", "success", 5000);
    } else if (planetName === 'Uranus') {
      targetY = 3800; skyColorHex = 0x0891b2;
      (window as any).loginUI?.showToast("🔵 ENTERED URANUS WORLD! Methane Glacier Sky & Cyan Ice Aliens!", "success", 5000);
    } else if (planetName === 'Neptune') {
      targetY = 4000; skyColorHex = 0x1e3a8a;
      (window as any).loginUI?.showToast("🔵 ENTERED NEPTUNE WORLD! Deep Sapphire Ice Sky & Sub-Zero Domes!", "success", 5000);
    }

    scene.background = new THREE.Color(skyColorHex);

    player.position.set(0, targetY + 3.0, 0);
    camera.position.set(0, targetY + 4.5, 6);
  }

  public returnToEarth(player: any, scene: THREE.Scene, camera: THREE.Camera, world?: any): void {
    this.isInSolarWorld = false;
    this.solarGroup.visible = false;
    this.planetDimensionsGroup.visible = false;
    this.activePlanetDimension = null;

    if (world && world.setChunksVisible) {
      world.setChunksVisible(true);
    }

    scene.background = new THREE.Color(0x7ec0ee);

    player.gravity = 26.0;
    player.jumpImpulse = 8.5;
    player.position.set(0, 64.0, 0);
    camera.position.set(0, 65.5, 0);

    this.hideLandingModal();
    const hud = document.getElementById('solar-hud');
    if (hud) hud.remove();

    (window as any).loginUI?.showToast("🌍 RETURNED SAFELY TO EARTH!", "success", 3000);
  }

  public update(dt: number, player: any, scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.isInSolarWorld) return;

    this.animTimer += dt;

    // 1. Rotate cloud layer & planets in space
    if (this.earthCloudLayer) {
      this.earthCloudLayer.rotation.y += dt * 0.08;
    }

    this.planets.forEach(p => {
      p.mesh.rotation.y += p.rotSpeed * dt * 8;
    });

    // 2. Animate Dynamic Particles & Floating Crystals in Planet Worlds
    this.animatedElements.forEach(el => {
      if (el.type === 'crystal_bob') {
        el.mesh.position.y += Math.sin(this.animTimer * el.speed) * 0.015;
        el.mesh.rotation.y += dt * 0.8;
      }
    });

    // 3. PROXIMITY DETECTION TO PLANETS
    if (!this.activePlanetDimension) {
      let closePlanet: string | null = null;
      for (const p of this.planets) {
        const dist = player.position.distanceTo(p.pos);
        if (dist < 55.0) {
          closePlanet = p.name;
          break;
        }
      }

      if (closePlanet && closePlanet !== this.currentPromptPlanet) {
        this.currentPromptPlanet = closePlanet;
        this.showLandingModal(closePlanet, player, scene, camera);
      } else if (!closePlanet && this.currentPromptPlanet) {
        this.currentPromptPlanet = null;
        this.hideLandingModal();
      }
    }
  }

  // --- INTERACTIVE PLANET LANDING CONFIRMATION MODAL ---
  private showLandingModal(planetName: string, player: any, scene: THREE.Scene, camera: THREE.Camera): void {
    let modal = document.getElementById('planet-landing-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'planet-landing-modal';
      modal.style.position = 'fixed';
      modal.style.bottom = '120px';
      modal.style.left = '50%';
      modal.style.transform = 'translateX(-50%)';
      modal.style.background = 'rgba(15, 23, 42, 0.95)';
      modal.style.border = '2px solid #38bdf8';
      modal.style.borderRadius = '16px';
      modal.style.padding = '18px 28px';
      modal.style.color = '#ffffff';
      modal.style.fontFamily = 'sans-serif';
      modal.style.textAlign = 'center';
      modal.style.boxShadow = '0 0 30px rgba(56, 189, 248, 0.5)';
      modal.style.zIndex = '99999';
      document.body.appendChild(modal);
    }

    modal.style.display = 'block';
    modal.innerHTML = `
      <div style="font-size: 18px; font-weight: bold; color: #38bdf8; margin-bottom: 6px;">🪐 APPROACHING ${planetName.toUpperCase()}!</div>
      <div style="font-size: 13px; color: #cbd5e1; margin-bottom: 14px;">Would you like to land and explore ${planetName} World?</div>
      <div style="display: flex; gap: 12px; justify-content: center;">
        <button id="planet-yes-btn" style="
          background: linear-gradient(135deg, #22c55e, #16a34a);
          color: white; border: none; padding: 10px 22px; font-weight: bold; border-radius: 10px; cursor: pointer;
        ">YES - ENTER PLANET</button>
        <button id="planet-no-btn" style="
          background: linear-gradient(135deg, #64748b, #475569);
          color: white; border: none; padding: 10px 22px; font-weight: bold; border-radius: 10px; cursor: pointer;
        ">NO - STAY IN ORBIT</button>
      </div>
    `;

    document.getElementById('planet-yes-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      this.hideLandingModal();
      this.enterPlanetDimension(planetName, player, scene, camera);
    });

    document.getElementById('planet-no-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      this.hideLandingModal();
    });
  }

  private hideLandingModal(): void {
    const modal = document.getElementById('planet-landing-modal');
    if (modal) modal.style.display = 'none';
  }

  private showSolarHUD(player: any, scene: THREE.Scene, camera: THREE.Camera, world?: any): void {
    if (document.getElementById('solar-hud')) return;

    const hud = document.createElement('div');
    hud.id = 'solar-hud';
    hud.style.position = 'fixed';
    hud.style.top = '80px';
    hud.style.right = '20px';
    hud.style.background = 'rgba(15, 23, 42, 0.9)';
    hud.style.border = '2px solid #a855f7';
    hud.style.borderRadius = '16px';
    hud.style.padding = '14px 20px';
    hud.style.color = '#ffffff';
    hud.style.fontFamily = 'sans-serif';
    hud.style.zIndex = '99999';

    hud.innerHTML = `
      <div style="font-size: 16px; font-weight: bold; color: #a855f7;">🌌 DYNAMIC MULTI-PLANET SOLAR SYSTEM</div>
      <div style="font-size: 13px; color: #cbd5e1; margin-top: 4px;">👨‍🚀 Space Suit: ACTIVE (Low Gravity)</div>
      <div style="font-size: 13px; color: #38bdf8; margin-top: 2px;">🪐 7 Unique Alien Worlds & Dynamic Animation</div>
      <button id="return-earth-btn" style="
        margin-top: 10px;
        background: linear-gradient(135deg, #0284c7, #0369a1);
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 10px;
        cursor: pointer;
        font-weight: bold;
        width: 100%;
        box-shadow: 0 4px 12px rgba(2, 132, 199, 0.4);
      ">🌍 Return to Earth</button>
    `;

    document.body.appendChild(hud);

    document.getElementById('return-earth-btn')?.addEventListener('click', () => {
      this.returnToEarth(player, scene, camera, world);
    });
  }
}
