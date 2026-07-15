// ============================================================
// Login UI - Google Auth overlay panel + user HUD chip
// ============================================================

import type { User } from './firebase';

export type LoginCallback = (user: User | null) => void;
export type SaveCallback = () => void;
export type LoadCallback = () => void;

export class LoginUI {
  private overlay: HTMLElement;
  private userChip: HTMLElement;
  private saveCallback: SaveCallback | null = null;
  private loadCallback: LoadCallback | null = null;
  private resetCallback: (() => void) | null = null;
  private restoreRequestCallback: ((key: string) => void) | null = null;

  constructor() {
    this.overlay = this.buildLoginOverlay();
    this.userChip = this.buildUserChip();
    document.body.appendChild(this.overlay);
    document.body.appendChild(this.userChip);
    this.wireEvents();
  }

  private buildLoginOverlay(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'login-overlay';
    el.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(5, 7, 20, 0.94);
      backdrop-filter: blur(20px);
      font-family: 'Inter', 'Segoe UI', sans-serif;
    `;

    el.innerHTML = `
      <div id="login-card" style="
        width: 420px;
        max-width: 92vw;
        background: linear-gradient(145deg, rgba(15,15,30,0.95) 0%, rgba(20,25,50,0.95) 100%);
        border: 1px solid rgba(99, 102, 241, 0.35);
        border-radius: 20px;
        padding: 36px 32px 28px;
        box-shadow: 0 25px 60px rgba(0,0,0,0.6), 0 0 60px rgba(99,102,241,0.08) inset;
        text-align: center;
        color: #fff;
        position: relative;
        overflow: hidden;
      ">
        <!-- Decorative gradient blur -->
        <div style="
          position:absolute; top:-60px; left:-60px;
          width:200px; height:200px;
          background: radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%);
          pointer-events:none;
        "></div>
        <div style="
          position:absolute; bottom:-60px; right:-60px;
          width:200px; height:200px;
          background: radial-gradient(circle, rgba(168,85,247,0.2) 0%, transparent 70%);
          pointer-events:none;
        "></div>

        <!-- Logo -->
        <div style="font-size: 48px; margin-bottom: 4px; filter: drop-shadow(0 0 12px rgba(99,102,241,0.6));">🧱</div>
        <h1 style="margin: 0 0 4px; font-size: 26px; font-weight: 800; background: linear-gradient(90deg, #818cf8, #c084fc); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">VoxelCraft</h1>
        <p style="margin: 0 0 28px; font-size: 12px; color: rgba(255,255,255,0.45); letter-spacing: 0.08em; text-transform: uppercase;">Open World Survival</p>

        <!-- NOT CONFIGURED WARNING -->
        <div id="firebase-warning" style="
          display: none;
          background: rgba(234, 179, 8, 0.12);
          border: 1px solid rgba(234, 179, 8, 0.4);
          border-radius: 10px;
          padding: 12px 16px;
          margin-bottom: 18px;
          font-size: 12px;
          color: #fde68a;
          text-align: left;
          line-height: 1.5;
        ">
          ⚠️ <strong>Firebase not configured.</strong><br>
          Open <code style="background:rgba(255,255,255,0.1);padding:1px 5px;border-radius:3px;">src/auth/firebase.ts</code> and replace the placeholder config with your real Firebase project keys to enable cloud saves.
          <br><br>
          You can still <strong>play without login</strong> — progress will be saved to browser localStorage.
        </div>

        <!-- Google Sign-In Button -->
        <button id="google-login-btn" style="
          width: 100%;
          padding: 13px 20px;
          background: #fff;
          color: #1f2937;
          border: none;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 12px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.35);
          transition: all 0.2s ease;
          letter-spacing: 0.01em;
        " onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 8px 28px rgba(0,0,0,0.4)'"
           onmouseout="this.style.transform='translateY(0)';this.style.boxShadow='0 4px 20px rgba(0,0,0,0.35)'">
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Sign in with Google
        </button>

        <!-- Play without login -->
        <button id="skip-login-btn" style="
          width: 100%;
          padding: 11px 20px;
          background: rgba(255,255,255,0.06);
          color: rgba(255,255,255,0.65);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          letter-spacing: 0.01em;
          margin-bottom: 10px;
        " onmouseover="this.style.background='rgba(255,255,255,0.1)';this.style.color='#fff'"
           onmouseout="this.style.background='rgba(255,255,255,0.06)';this.style.color='rgba(255,255,255,0.65)'">
          ▶ Play as Guest (Load Save)
        </button>

        <!-- New Game (clears save) -->
        <button id="new-game-btn" style="
          width: 100%;
          padding: 11px 20px;
          background: rgba(239, 68, 68, 0.12);
          color: rgba(255,180,180,0.8);
          border: 1px solid rgba(239, 68, 68, 0.35);
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          letter-spacing: 0.01em;
        " onmouseover="this.style.background='rgba(239,68,68,0.22)';this.style.color='#fca5a5'"
           onmouseout="this.style.background='rgba(239,68,68,0.12)';this.style.color='rgba(255,180,180,0.8)'">
          🆕 New Game (Start Fresh)
        </button>

        <!-- Restore from Secret Key -->
        <button id="restore-key-btn" style="
          width: 100%;
          padding: 11px 20px;
          background: rgba(16, 185, 129, 0.12);
          color: rgba(167, 243, 208, 0.85);
          border: 1px solid rgba(16, 185, 129, 0.35);
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          letter-spacing: 0.01em;
          margin-top: 10px;
        " onmouseover="this.style.background='rgba(16,185,129,0.22)';this.style.color='#6ee7b7'"
           onmouseout="this.style.background='rgba(16,185,129,0.12)';this.style.color='rgba(167,243,208,0.85)'">
          🔑 Restore from Secret Key
        </button>

        <p style="margin-top: 20px; font-size: 11px; color: rgba(255,255,255,0.28); line-height: 1.5;">
          Cloud saves require Google sign-in. Guest progress is saved to browser storage and may be lost if cache is cleared.
        </p>
      </div>
    `;
    return el;
  }

  private buildUserChip(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'user-chip';
    el.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 8000;
      display: none;
      align-items: center;
      gap: 10px;
      background: rgba(10, 10, 25, 0.85);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(99, 102, 241, 0.3);
      border-radius: 50px;
      padding: 6px 14px 6px 8px;
      font-family: 'Inter', 'Segoe UI', sans-serif;
      color: #fff;
      font-size: 13px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.4);
      pointer-events: auto;
    `;

    el.innerHTML = `
      <img id="user-avatar" src="" alt="avatar" width="28" height="28" style="
        border-radius: 50%;
        border: 2px solid rgba(99,102,241,0.6);
        object-fit: cover;
        flex-shrink: 0;
      "/>
      <div style="display: flex; flex-direction: column; justify-content: center; text-align: left;">
        <span id="user-name" style="font-weight:600; font-size:12px; max-width:120px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></span>
        <span id="user-key" style="font-size: 8px; color: #a7f3d0; opacity: 0.85; font-family: monospace; letter-spacing: 0.05em; margin-top: 1px;"></span>
      </div>

      <button id="game-save-btn" title="Save game to cloud" style="
        background: linear-gradient(135deg, #4f46e5, #7c3aed);
        border: none;
        border-radius: 20px;
        color: #fff;
        padding: 4px 12px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        letter-spacing: 0.04em;
        transition: all 0.2s;
        white-space: nowrap;
      " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">💾 Save</button>

      <button id="game-load-btn" title="Load saved game" style="
        background: rgba(99,102,241,0.15);
        border: 1px solid rgba(99,102,241,0.35);
        border-radius: 20px;
        color: rgba(255,255,255,0.75);
        padding: 4px 12px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        letter-spacing: 0.04em;
        transition: all 0.2s;
        white-space: nowrap;
      " onmouseover="this.style.background='rgba(99,102,241,0.3)';this.style.color='#fff'" onmouseout="this.style.background='rgba(99,102,241,0.15)';this.style.color='rgba(255,255,255,0.75)'">📂 Load</button>

      <button id="game-reset-btn" title="Reset all progress and start fresh" style="
        background: rgba(239, 68, 68, 0.15);
        border: 1px solid rgba(239, 68, 68, 0.4);
        border-radius: 20px;
        color: #fca5a5;
        padding: 4px 12px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        letter-spacing: 0.04em;
        transition: all 0.2s;
        white-space: nowrap;
      " onmouseover="this.style.background='rgba(239, 68, 68, 0.3)';this.style.color='#fff'" onmouseout="this.style.background='rgba(239, 68, 68, 0.15)';this.style.color='#fca5a5'">🗑️ Reset</button>

      <button id="game-logout-btn" title="Sign out" style="
        background: none;
        border: none;
        color: rgba(255,255,255,0.35);
        cursor: pointer;
        font-size: 14px;
        padding: 2px 4px;
        transition: color 0.2s;
        line-height: 1;
      " onmouseover="this.style.color='#f43f5e'" onmouseout="this.style.color='rgba(255,255,255,0.35)'">✕</button>
    `;
    return el;
  }

  private wireEvents(): void {
    // Save
    document.getElementById('game-save-btn')?.addEventListener('click', () => {
      this.saveCallback?.();
    });

    // Load
    document.getElementById('game-load-btn')?.addEventListener('click', () => {
      this.loadCallback?.();
    });

    // Reset
    document.getElementById('game-reset-btn')?.addEventListener('click', () => {
      if (confirm('🚨 WARNING: Are you absolutely sure you want to erase all your progress? This will delete your save data and restart the game from scratch. This action CANNOT be undone.')) {
        this.resetCallback?.();
      }
    });

    // Restore from secret key
    document.getElementById('restore-key-btn')?.addEventListener('click', () => {
      const key = prompt('🔑 Enter your Secret Recovery Key to restore progress:');
      if (key && key.trim()) {
        this.restoreRequestCallback?.(key.trim());
      }
    });
  }

  /** Called when user triggers Google login */
  public onLoginRequest(cb: () => void): void {
    document.getElementById('google-login-btn')?.addEventListener('click', cb);
  }

  /** Called when guest button is pressed */
  public onGuestPlay(cb: () => void): void {
    document.getElementById('skip-login-btn')?.addEventListener('click', cb);
  }

  public onSave(cb: SaveCallback): void { this.saveCallback = cb; }
  public onLoad(cb: LoadCallback): void { this.loadCallback = cb; }
  public onReset(cb: () => void): void { this.resetCallback = cb; }
  public onRestoreRequest(cb: (key: string) => void): void { this.restoreRequestCallback = cb; }
  public onLogout(cb: () => void): void {
    document.getElementById('game-logout-btn')?.addEventListener('click', cb);
  }

  /** Whether the login overlay is currently visible */
  public isOverlayVisible(): boolean {
    return this.overlay.style.display !== 'none';
  }

  /** Show login overlay */
  public showOverlay(isConfigured: boolean): void {
    this.overlay.style.display = 'flex';
    const warning = document.getElementById('firebase-warning');
    if (warning) warning.style.display = isConfigured ? 'none' : 'block';
  }

  /** Hide login overlay and allow game to start */
  public hideOverlay(): void {
    this.overlay.style.display = 'none';
  }

  /** Show user chip with avatar / name after login */
  public showUserChip(user: User | null, recoveryKey?: string): void {
    const chip = document.getElementById('user-chip');
    const avatar = document.getElementById('user-avatar') as HTMLImageElement;
    const name = document.getElementById('user-name');
    const keyEl = document.getElementById('user-key');
    if (!chip) return;

    const resetBtn = document.getElementById('game-reset-btn') as HTMLButtonElement;

    if (user) {
      if (avatar) avatar.src = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'User')}&background=4f46e5&color=fff&size=28`;
      if (name) name.textContent = user.displayName || user.email || 'Player';
      if (keyEl) keyEl.textContent = recoveryKey ? `Key: ${recoveryKey}` : '';
      if (resetBtn) { resetBtn.title = 'Reset cloud progress'; resetBtn.textContent = '🗑️ Reset'; }
      chip.style.display = 'flex';
    } else {
      // Guest mode
      if (avatar) avatar.src = `https://ui-avatars.com/api/?name=Guest&background=334155&color=94a3b8&size=28`;
      if (name) name.textContent = 'Guest';
      if (keyEl) keyEl.textContent = recoveryKey ? `Key: ${recoveryKey}` : '';
      // Disable cloud save/load for guests
      const saveBtn = document.getElementById('game-save-btn') as HTMLButtonElement;
      const loadBtn = document.getElementById('game-load-btn') as HTMLButtonElement;
      if (saveBtn) { saveBtn.title = 'Sign in to save to cloud'; saveBtn.textContent = '💾 Local Save'; }
      if (loadBtn) { loadBtn.title = 'Sign in to load from cloud'; loadBtn.textContent = '📂 Local Load'; }
      if (resetBtn) { resetBtn.title = 'Reset local progress'; resetBtn.textContent = '🗑️ Local Reset'; }
      chip.style.display = 'flex';
    }
  }

  public hideUserChip(): void {
    const chip = document.getElementById('user-chip');
    if (chip) chip.style.display = 'none';
  }

  /** Show a floating notification toast */
  public showToast(message: string, type: 'success' | 'error' | 'info' = 'info', durationMs = 3000): void {
    let toast = document.getElementById('auth-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'auth-toast';
      document.body.appendChild(toast);
    }

    const colors = {
      success: { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.5)', icon: '✅' },
      error:   { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.5)',  icon: '❌' },
      info:    { bg: 'rgba(99,102,241,0.15)', border: 'rgba(99,102,241,0.5)', icon: 'ℹ️' }
    };
    const c = colors[type];

    toast.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: ${c.bg};
      border: 1px solid ${c.border};
      border-radius: 12px;
      padding: 12px 20px;
      color: #fff;
      font-family: 'Inter', 'Segoe UI', sans-serif;
      font-size: 13px;
      font-weight: 600;
      z-index: 99998;
      opacity: 0;
      transition: all 0.3s ease;
      backdrop-filter: blur(12px);
      white-space: nowrap;
      box-shadow: 0 8px 25px rgba(0,0,0,0.4);
    `;
    toast.textContent = `${c.icon}  ${message}`;

    requestAnimationFrame(() => {
      toast!.style.opacity = '1';
      toast!.style.transform = 'translateX(-50%) translateY(0)';
    });

    setTimeout(() => {
      toast!.style.opacity = '0';
      toast!.style.transform = 'translateX(-50%) translateY(20px)';
    }, durationMs);
  }

  /** Update save button state */
  public setSaveStatus(saving: boolean): void {
    const btn = document.getElementById('game-save-btn') as HTMLButtonElement;
    if (!btn) return;
    if (saving) {
      btn.textContent = '⏳ Saving...';
      btn.style.opacity = '0.7';
      btn.disabled = true;
    } else {
      btn.textContent = '💾 Save';
      btn.style.opacity = '1';
      btn.disabled = false;
    }
  }

  /** Destroy (hide) the entire UI */
  public destroy(): void {
    this.overlay.remove();
    this.userChip.remove();
  }
}
