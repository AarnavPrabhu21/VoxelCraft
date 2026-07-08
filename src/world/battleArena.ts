// ============================================================
// BattleArena — Full battle mode screen
//   - Red sky + dramatic fog
//   - Villains positioned in front, allies behind
//   - Animated 3‑2‑1‑FIGHT! countdown on screen
//   - All entities begin fighting after START
// ============================================================

import * as THREE from 'three';
import type { Zombie } from './zombie';
import type { Villager } from './villager';
import type { Pet }     from './pet';
import { audio } from '../audio/audio';

/* ---- public types ---------------------------------------- */
export interface BattleArenaConfig {
  scene:    THREE.Scene;
  player:   { position: THREE.Vector3; flyMode: boolean; health: number; maxHealth: number };
  world:    any; // Reference to World for building/updating chunks
  zombies:  Zombie[];
  masters:  any[];
  mahas:    any[];
  rajas:    any[];
  flyings:  any[];
  villagers: Villager[];
  pets:     Pet[];
  onBattleStart: () => void;    // called when countdown reaches 0 → player can fight
  onBattleEnd:   () => void;    // called when all villains dead or player dies
}

/* ---- colours --------------------------------------------- */
const ARENA_SKY_COLOR  = new THREE.Color(0x8b0000);   // dark blood red
const ARENA_FOG_NEAR   = 20;
const ARENA_FOG_FAR    = 70;
const NORMAL_SKY_COLOR = new THREE.Color(0x7ec0ee);
const NORMAL_FOG_NEAR  = 30;
const NORMAL_FOG_FAR   = 80;

/* ---- Arena world‑space anchor --- flat platform built high in the sky (y=58) */
const ARENA_CENTER = new THREE.Vector3(184, 58, -176);

/* ================================================================
   BattleArena class
   ================================================================ */
export class BattleArena {
  private cfg:       BattleArenaConfig;
  private overlay:   HTMLElement | null = null;
  private active:    boolean = false;
  private phase:     'waiting' | 'countdown' | 'fighting' | 'over' = 'waiting';
  private stage:     number = 1; // 1 = Horde (zombies + masters), 2 = Boss (Maha + Rajas)
  private countdownInterval: ReturnType<typeof setInterval> | null = null;
  private savedSkyColor: THREE.Color = NORMAL_SKY_COLOR.clone();
  private savedFogNear:  number = NORMAL_FOG_NEAR;
  private savedFogFar:   number = NORMAL_FOG_FAR;

  constructor(cfg: BattleArenaConfig) {
    this.cfg = cfg;
  }

  /* ── Public API ─────────────────────────────────────────── */

  /** Launch the battle arena sequence */
  public enter(): void {
    if (this.active) return;
    this.active = true;
    this.phase  = 'countdown';
    this.stage  = 1; // start with Horde wave (masters + standard zombies)

    // 1. Save current sky
    const col = this.cfg.scene.background as THREE.Color;
    if (col && col.isColor) this.savedSkyColor.copy(col);

    // 2. Red sky + heavy fog
    this.cfg.scene.background = ARENA_SKY_COLOR.clone();
    if (this.cfg.scene.fog instanceof THREE.Fog) {
      this.cfg.scene.fog.color.copy(ARENA_SKY_COLOR);
      this.cfg.scene.fog.near = ARENA_FOG_NEAR;
      this.cfg.scene.fog.far  = ARENA_FOG_FAR;
    }

    // 3. Load chunks at the sky arena center synchronously
    const world = this.cfg.world;
    world.loadChunksAroundSync(ARENA_CENTER.x, ARENA_CENTER.z, 2);

    // 4. Construct flat plane battle arena out of solid Stone blocks with Brick border walls
    // Range: x in [164..204], z in [-192..-160], y = 57 floor, y = 58..60 walls.
    for (let x = 164; x <= 204; x++) {
      for (let z = -192; z <= -160; z++) {
        // Floor (3 = STONE)
        world.setBlock(x, 57, z, 3);
        // Clear air space above floor
        for (let y = 58; y < 64; y++) {
          world.setBlock(x, y, z, 0); // 0 = AIR
        }
        // Walls (11 = BRICK)
        if (x === 164 || x === 204 || z === -192 || z === -160) {
          world.setBlock(x, 58, z, 11);
          world.setBlock(x, 59, z, 11);
          world.setBlock(x, 60, z, 11);
        }
      }
    }

    // Force rebuild chunk WebGL meshes synchronously so the platform renders immediately
    while ((world as any).chunkMeshingQueue.length > 0) {
      const chunk = (world as any).chunkMeshingQueue.shift()!;
      (world as any).rebuildChunkMeshes(chunk);
    }

    // 5. Teleport player to flat platform center
    const p = this.cfg.player;
    if (typeof (p as any).teleport === 'function') {
      (p as any).teleport(ARENA_CENTER.x, ARENA_CENTER.y + 0.1, ARENA_CENTER.z);
    } else {
      p.position.set(ARENA_CENTER.x, ARENA_CENTER.y + 0.1, ARENA_CENTER.z);
      if ((p as any).mesh) (p as any).mesh.position.copy(p.position);
    }
    (p as any).velocity?.set(0, 0, 0);
    (p as any).flyMode = false;

    // 6. Position Wave 1 standard + master enemies and hide bosses
    this._placeEnemies();

    // 7. Position allies behind the player
    this._placeAllies();

    // 8. Build and show the overlay
    this._buildOverlay();
    this._runCountdown();
  }

  /** Call this every frame during battle to check win/lose */
  public update(): void {
    if (!this.active || this.phase !== 'fighting') return;

    if (this.stage === 1) {
      // Wave 1: check if all standard + master zombies on the platform floor are dead
      const aliveZombies = this.cfg.zombies.filter((z: any) => {
        const tier = z.tier;
        if (tier === 'raja' || tier === 'maha') return false; // skip bosses in wave 1 check
        return !z.isDead;
      });
      const aliveMasters = this.cfg.masters.filter((z: any) => !z.isDead);

      if (aliveZombies.length === 0 && aliveMasters.length === 0) {
        // Trigger Wave 2: Maha Boss Fight!
        this.stage = 2;
        this._spawnBossWave();
      }
    } else if (this.stage === 2) {
      // Wave 2: check if Maha Villains and Raja Bosses are dead
      if (this._allBossesDead()) {
        this._endBattle(true);
      }
    }

    if (this.cfg.player.health <= 0) {
      this._endBattle(false);
    }
  }

  private _spawnBossWave(): void {
    // Play dramatic quest success sound or shout
    audio.playQuestSuccessSound();
    
    // Display Alert Banner: BOSS WAVE!
    let banner = document.getElementById('pet-mode-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'pet-mode-banner';
      document.body.appendChild(banner);
    }
    banner.className = 'stay';
    banner.textContent = `⚠️ BOSS WAVE! THE MAHA VILLAIN APPEARS! ⚠️`;
    banner.style.opacity = '1';
    setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 4000);

    // Speak it
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('BOSS WAVE!');
        utter.rate = 0.75; utter.pitch = 0.35; utter.volume = 1;
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {}

    // Position Bosses in front of player
    const cx = ARENA_CENTER.x;
    const cy = ARENA_CENTER.y;
    const cz = ARENA_CENTER.z;

    // Teleport Maha Villains
    this.cfg.mahas.forEach((e, idx) => {
      e.position.set(cx + (idx - 1) * 3.5, cy + 0.1, cz + 10);
      e.mesh.position.copy(e.position);
      e.isDead = false;
      e.health = e.maxHealth;
      e.mesh.visible = true;
      e.isAggressive = true;
      e.targetPlayer = true;
    });

    // Teleport Rajas
    this.cfg.rajas.forEach((e, idx) => {
      e.position.set(cx + (idx - 1) * 4.5, cy + 0.1, cz + 14);
      e.mesh.position.copy(e.position);
      e.isDead = false;
      e.health = e.maxHealth;
      e.mesh.visible = true;
      e.isAggressive = true;
      e.targetPlayer = true;
    });

    // Teleport Flyings
    this.cfg.flyings.forEach((e, idx) => {
      e.position.set(cx + (idx - 1) * 5.5, cy + 3.0, cz + 12);
      e.mesh.position.copy(e.position);
      e.isDead = false;
      e.health = e.maxHealth;
      e.mesh.visible = true;
      e.isAggressive = true;
    });
  }

  private _allBossesDead(): boolean {
    const aliveBosses = [
      ...this.cfg.mahas.filter((z: any) => !z.isDead),
      ...this.cfg.rajas.filter((z: any) => !z.isDead),
      ...this.cfg.flyings.filter((z: any) => !z.isDead)
    ];
    return aliveBosses.length === 0;
  }

  /** Whether battle is currently active */
  public isActive(): boolean { return this.active; }

  /** Whether fighting has started (countdown done) */
  public isFighting(): boolean { return this.phase === 'fighting'; }

  /* ── Private helpers ─────────────────────────────────────── */

  private _placeEnemies(): void {
    const cx = ARENA_CENTER.x;
    const cy = ARENA_CENTER.y;
    const cz = ARENA_CENTER.z;

    // Teleport bosses far away/underground initially (Wave 1)
    this.cfg.mahas.forEach(e => {
      e.position.set(cx, 10, cz);
      if (e.mesh) e.mesh.position.copy(e.position);
      e.isAggressive = false;
    });
    this.cfg.rajas.forEach(e => {
      e.position.set(cx, 10, cz);
      if (e.mesh) e.mesh.position.copy(e.position);
      e.isAggressive = false;
    });
    this.cfg.flyings.forEach(e => {
      e.position.set(cx, 10, cz);
      if (e.mesh) e.mesh.position.copy(e.position);
      e.isAggressive = false;
    });

    // Place Wave 1 standard + master zombies on the platform floor
    let row = 0, col = 0;
    const cols = 8;
    const rowGap = 2.5, colGap = 2.0;

    // Masters
    this.cfg.masters.forEach(z => {
      if (!z || !z.mesh) return;
      z.position.set(
        cx + (col - cols / 2) * colGap,
        cy + 0.1,
        cz + 8 + row * rowGap
      );
      z.mesh.position.copy(z.position);
      z.isAggressive = true;
      z.isDead = false;
      z.health = (z as any).maxHealth;
      z.mesh.visible = true;
      col++;
      if (col >= cols) { col = 0; row++; }
    });

    // Standard zombies
    this.cfg.zombies.forEach(z => {
      const tier = (z as any).tier;
      if (tier === 'raja' || tier === 'maha') return;
      if (!z || !z.mesh) return;

      z.position.set(
        cx + (col - cols / 2) * colGap,
        cy + 0.1,
        cz + 8 + row * rowGap
      );
      z.mesh.position.copy(z.position);
      (z as any).isAggressive = true;
      z.isDead = false;
      z.health = (z as any).maxHealth;
      z.mesh.visible = true;
      col++;
      if (col >= cols) { col = 0; row++; }
    });
  }

  private _placeAllies(): void {
    const cx = ARENA_CENTER.x;
    const cy = ARENA_CENTER.y;
    const cz = ARENA_CENTER.z;

    let row = 0, col = 0;
    const cols = 8;
    const colGap = 2.0, rowGap = 2.5;

    // Villagers line up BEHIND player (negative Z)
    this.cfg.villagers.forEach(v => {
      if (!v || !v.mesh) return;
      v.position.set(
        cx + (col - cols / 2) * colGap,
        cy + 0.1,
        cz - 6 - row * rowGap
      );
      v.mesh.position.copy(v.position);
      v.isDead = false;
      v.health = (v as any).maxHealth;
      v.mesh.visible = true;
      col++;
      if (col >= cols) { col = 0; row++; }
    });

    // Pets form a ring around the player's flanks
    this.cfg.pets.forEach((pet, i) => {
      if (!pet || !pet.mesh) return;
      const angle = (i / Math.max(1, this.cfg.pets.length)) * Math.PI * 2;
      pet.position.set(
        cx + Math.sin(angle) * 3.5,
        cy + 0.1,
        cz - 2 + Math.cos(angle) * 3.5
      );
      pet.mesh.position.copy(pet.position);
      pet.mesh.visible = true;
    });
  }

  /* ── Countdown UI ────────────────────────────────────────── */

  private _buildOverlay(): void {
    // Remove any existing overlay
    if (this.overlay) { this.overlay.remove(); this.overlay = null; }

    const el = document.createElement('div');
    el.id = 'battle-arena-overlay';
    el.style.cssText = `
      position: fixed; inset: 0; z-index: 70000;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      pointer-events: none;
      font-family: 'Impact', 'Arial Black', sans-serif;
    `;

    el.innerHTML = `
      <!-- Blood rain particles canvas -->
      <canvas id="battle-particles-canvas" style="
        position:absolute; inset:0; width:100%; height:100%; pointer-events:none;
      "></canvas>

      <!-- Arena title -->
      <div id="battle-title" style="
        font-size: clamp(28px, 6vw, 64px);
        color: #ff2222;
        text-shadow: 0 0 30px #ff0000, 0 0 60px #880000, 2px 2px 0 #000;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        margin-bottom: 12px;
        animation: battleTitlePulse 0.8s ease-in-out infinite alternate;
      ">⚔️ BATTLE ARENA ⚔️</div>

      <!-- VS line -->
      <div style="
        font-size: clamp(14px, 2.5vw, 22px);
        color: rgba(255,200,200,0.75);
        letter-spacing: 0.3em;
        text-transform: uppercase;
        margin-bottom: 24px;
        text-shadow: 0 0 10px #ff0000;
      ">YOUR ARMY  <span style="color:#ff4444">VS</span>  THE HORDE</div>

      <!-- Countdown number -->
      <div id="battle-countdown-num" style="
        font-size: clamp(80px, 20vw, 220px);
        color: #fff;
        text-shadow: 0 0 40px #ff0000, 0 0 80px #990000, 4px 4px 0 #000;
        line-height: 1;
        transform: scale(0);
        transition: transform 0.15s cubic-bezier(0.34,1.56,0.64,1);
        will-change: transform;
      ">3</div>

      <!-- START! banner (hidden initially) -->
      <div id="battle-start-banner" style="
        display: none;
        font-size: clamp(60px, 15vw, 180px);
        background: linear-gradient(90deg, #ff2222, #ff8800, #ff2222);
        background-size: 200% 100%;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        text-shadow: none;
        filter: drop-shadow(0 0 30px rgba(255,50,0,0.9));
        animation: battleStartFlash 0.15s steps(1) infinite, battleGradShift 0.5s linear infinite;
        letter-spacing: 0.08em;
      ">FIGHT!</div>

      <style>
        @keyframes battleTitlePulse {
          from { text-shadow: 0 0 20px #ff0000, 0 0 40px #660000, 2px 2px 0 #000; }
          to   { text-shadow: 0 0 40px #ff4444, 0 0 80px #cc0000, 2px 2px 0 #000; }
        }
        @keyframes battleStartFlash {
          0%  { opacity: 1; }
          50% { opacity: 0.7; }
        }
        @keyframes battleGradShift {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes countdownPop {
          0%   { transform: scale(0) rotate(-8deg); }
          50%  { transform: scale(1.2) rotate(3deg); }
          75%  { transform: scale(0.92); }
          100% { transform: scale(1); }
        }
        @keyframes countdownExit {
          0%   { transform: scale(1); opacity: 1; }
          100% { transform: scale(3); opacity: 0; }
        }
      </style>
    `;

    document.body.appendChild(el);
    this.overlay = el;

    // Start blood-rain particles
    this._runParticles();
  }

  private _runCountdown(): void {
    let count = 3;
    const numEl = document.getElementById('battle-countdown-num');

    // Animate in first number
    requestAnimationFrame(() => {
      if (numEl) {
        numEl.style.animation = 'countdownPop 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards';
      }
    });
    audio.playCountdownBeep(false);

    this.countdownInterval = setInterval(() => {
      if (!numEl) return;

      // Exit animation
      numEl.style.animation = 'countdownExit 0.35s ease-in forwards';

      setTimeout(() => {
        count--;
        if (count > 0) {
          numEl.textContent = String(count);
          audio.playCountdownBeep(count === 1);
          numEl.style.animation = 'countdownPop 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards';
        } else {
          // Show FIGHT!
          this._showFightBanner();
        }
      }, 350);

    }, 1000);
  }

  private _showFightBanner(): void {
    if (this.countdownInterval) { clearInterval(this.countdownInterval); this.countdownInterval = null; }

    const numEl  = document.getElementById('battle-countdown-num');
    const banner = document.getElementById('battle-start-banner');

    if (numEl) numEl.style.display = 'none';
    if (banner) banner.style.display = 'block';

    // Play START voice + epic sound
    audio.playBattleStartSound();
    this._speakStart();

    // Hide overlay after 1.8s and begin battle
    setTimeout(() => {
      if (this.overlay) {
        this.overlay.style.transition = 'opacity 0.6s';
        this.overlay.style.opacity    = '0';
        setTimeout(() => {
          if (this.overlay) { this.overlay.remove(); this.overlay = null; }
        }, 600);
      }
      this.phase = 'fighting';
      this.cfg.onBattleStart();
    }, 1800);
  }

  /** Use browser Speech Synthesis to shout "FIGHT!" */
  private _speakStart(): void {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('FIGHT!');
        utter.rate   = 0.75;
        utter.pitch  = 0.4;   // deep voice
        utter.volume = 1;
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {}
  }

  /* ── Blood-rain particle canvas ──────────────────────────── */
  private _runParticles(): void {
    const canvas = document.getElementById('battle-particles-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    interface Drop { x: number; y: number; len: number; spd: number; opacity: number; }
    const drops: Drop[] = [];
    for (let i = 0; i < 140; i++) {
      drops.push({
        x:       Math.random() * canvas.width,
        y:       Math.random() * canvas.height,
        len:     Math.random() * 22 + 6,
        spd:     Math.random() * 5 + 2,
        opacity: Math.random() * 0.5 + 0.15,
      });
    }

    let running = true;
    const tick = () => {
      if (!running || !this.overlay) return;
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const d of drops) {
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + 1, d.y + d.len);
        ctx.strokeStyle = `rgba(180,0,0,${d.opacity})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        d.y += d.spd;
        if (d.y > canvas.height) {
          d.y = -d.len;
          d.x = Math.random() * canvas.width;
        }
      }
      requestAnimationFrame(tick);
    };
    tick();
    // Stop when overlay is removed
    const observer = new MutationObserver(() => {
      if (!document.getElementById('battle-arena-overlay')) { running = false; observer.disconnect(); }
    });
    observer.observe(document.body, { childList: true });
  }

  /* ── Battle end ──────────────────────────────────────────── */
  private _endBattle(victory: boolean): void {
    if (this.phase === 'over') return;
    this.phase  = 'over';
    this.active = false;

    // Restore sky
    this.cfg.scene.background = this.savedSkyColor.clone();
    if (this.cfg.scene.fog instanceof THREE.Fog) {
      this.cfg.scene.fog.color.copy(this.savedSkyColor);
      this.cfg.scene.fog.near = this.savedFogNear;
      this.cfg.scene.fog.far  = this.savedFogFar;
    }

    // Show result banner
    this._showResultBanner(victory);

    this.cfg.onBattleEnd();
  }

  private _showResultBanner(victory: boolean): void {
    const el = document.createElement('div');
    el.id = 'battle-result-banner';
    el.style.cssText = `
      position: fixed; inset: 0; z-index: 70001;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      background: rgba(0,0,0,0.7);
      font-family: 'Impact','Arial Black',sans-serif;
      pointer-events: none;
    `;

    const icon  = victory ? '🏆' : '💀';
    const title = victory ? 'VICTORY!' : 'DEFEATED!';
    const color = victory ? '#ffd700' : '#ff2222';
    const glow  = victory ? '#cc8800' : '#880000';

    el.innerHTML = `
      <div style="font-size:72px; margin-bottom:8px; filter: drop-shadow(0 0 18px ${color})">${icon}</div>
      <div style="
        font-size: clamp(50px, 12vw, 130px);
        color: ${color};
        text-shadow: 0 0 40px ${glow}, 4px 4px 0 #000;
        letter-spacing: 0.1em;
        animation: battleTitlePulse 0.7s ease-in-out infinite alternate;
      ">${title}</div>
      <div style="
        color: rgba(255,255,255,0.6);
        font-size: 22px;
        margin-top:16px;
        font-family: 'Segoe UI',sans-serif;
        font-weight: 600;
      ">${victory ? 'Your army crushed the horde!' : 'The horde prevailed...'}</div>
    `;
    document.body.appendChild(el);

    // Speak result
    try {
      window.speechSynthesis?.cancel();
      const u = new SpeechSynthesisUtterance(victory ? 'Victory! Well done!' : 'Defeated! Better luck next time!');
      u.rate = 0.85; u.pitch = 0.5; u.volume = 1;
      window.speechSynthesis?.speak(u);
    } catch (_) {}

    // Remove banner after 4s
    setTimeout(() => {
      el.style.transition = 'opacity 0.8s';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 800);
    }, 4000);
  }

  /** Manual cleanup */
  public destroy(): void {
    if (this.countdownInterval) clearInterval(this.countdownInterval);
    if (this.overlay) { this.overlay.remove(); this.overlay = null; }
    const result = document.getElementById('battle-result-banner');
    if (result) result.remove();
    this.active = false;
    this.phase  = 'waiting';
  }
}
