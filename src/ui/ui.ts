import { BlockType, BLOCKS } from '../world/block';
import { audio } from '../audio/audio';

export interface GameSettings {
  renderDistance: number;
  seed: number;
  gravity: number;
  flyMode: boolean;
}

export class UI {
  // Active settings
  public settings: GameSettings = {
    renderDistance: 4,
    seed: 12345,
    gravity: 26.0,
    flyMode: false
  };

  // Hotbar state
  public hotbarSlots: BlockType[] = [
    BlockType.MASTER_WEAPON, // ⚡ Alien Plasma Raygun!
    BlockType.GRASS,
    BlockType.DIRT,
    BlockType.STONE,
    BlockType.WOOD,
    BlockType.AK47,
    BlockType.AXE,
    BlockType.DIAMOND,
    BlockType.BRICK
  ];
  public activeSlotIndex = 0;
  public hotbarCounts: number[] = Array(9).fill(64);
  public coins: number = 250;
  public diamonds: number = 15;
  private targetHandEquip: 'right' | 'left' = 'right';

  // UI elements
  private overlay: HTMLElement;
  private menuTitle: HTMLElement;
  private playBtn: HTMLButtonElement;
  private playFreeBtn: HTMLButtonElement;
  private playStoryBtn: HTMLButtonElement;
  private modeSelectionContainer: HTMLElement;
  private settingsBtn: HTMLButtonElement;
  private settingsModal: HTMLElement;
  private controlsModal: HTMLElement;
  private closeSettingsBtn: HTMLButtonElement;
  private closeControlsBtn: HTMLButtonElement;
  private controlsBtn: HTMLButtonElement;
  
  // HUD elements
  private hud: HTMLElement;
  private hotbar: HTMLElement;
  private debugPanel: HTMLElement;
  private inventoryOverlay: HTMLElement;

  // Settings inputs
  private seedInput: HTMLInputElement;
  private renderDistanceInput: HTMLInputElement;
  private renderDistanceVal: HTMLElement;
  private gravityInput: HTMLInputElement;
  private gravityVal: HTMLElement;
  private flyModeCheckbox: HTMLInputElement;

  // Callback triggers
  private onPlayCallback: (() => void) | null = null;
  private onSettingsChangeCallback: (() => void) | null = null;
  private activeTab: 'blocks' | 'farming' | 'pets' | 'nameplate' | 'vehicles' = 'blocks';

  public currentNameplateDesign = {
    text: "Base Entrance",
    shape: "rectangle",
    width: 1.5,
    height: 0.6,
    thickness: 0.15,
    textColor: "#ffffff",
    bgColor: "#1e1b4b"
  };

  // FPS Counter
  private lastFpsTime = 0;
  private frameCount = 0;
  private fps = 0;

  constructor() {
    // Select elements from DOM
    this.overlay = document.getElementById('menu-overlay')!;
    this.menuTitle = document.getElementById('menu-title')!;
    this.playBtn = document.getElementById('play-btn') as HTMLButtonElement;
    this.playFreeBtn = document.getElementById('play-free-btn') as HTMLButtonElement;
    this.playStoryBtn = document.getElementById('play-story-btn') as HTMLButtonElement;
    this.modeSelectionContainer = document.getElementById('mode-selection-container')!;
    this.settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement;
    this.controlsBtn = document.getElementById('controls-btn') as HTMLButtonElement;
    this.settingsModal = document.getElementById('settings-modal')!;
    this.controlsModal = document.getElementById('controls-modal')!;
    this.closeSettingsBtn = document.getElementById('close-settings-btn') as HTMLButtonElement;
    this.closeControlsBtn = document.getElementById('close-controls-btn') as HTMLButtonElement;

    this.hud = document.getElementById('hud')!;
    this.hotbar = document.getElementById('hotbar')!;
    this.debugPanel = document.getElementById('debug-panel')!;
    this.inventoryOverlay = document.getElementById('inventory-overlay')!;

    this.seedInput = document.getElementById('world-seed') as HTMLInputElement;
    this.renderDistanceInput = document.getElementById('render-distance') as HTMLInputElement;
    this.renderDistanceVal = document.getElementById('render-distance-val')!;
    this.gravityInput = document.getElementById('gravity-input') as HTMLInputElement;
    this.gravityVal = document.getElementById('gravity-val')!;
    this.flyModeCheckbox = document.getElementById('fly-checkbox') as HTMLInputElement;

    // Bind tab clicks
    const tabBlocks = document.getElementById('tab-btn-blocks') as HTMLButtonElement;
    const tabFarming = document.getElementById('tab-btn-farming') as HTMLButtonElement;
    const tabPets = document.getElementById('tab-btn-pets') as HTMLButtonElement;
    const tabNameplate = document.getElementById('tab-btn-nameplate') as HTMLButtonElement;
    const tabVehicles = document.getElementById('tab-btn-vehicles') as HTMLButtonElement;

    const setTabActive = (tab: 'blocks' | 'farming' | 'pets' | 'nameplate' | 'vehicles') => {
      this.activeTab = tab;
      
      [tabBlocks, tabFarming, tabPets, tabNameplate, tabVehicles].forEach(btn => {
        if (btn) {
          btn.classList.remove('active-tab-btn');
          btn.classList.add('btn-secondary');
          btn.style.background = 'rgba(255,255,255,0.06)';
          btn.style.color = 'rgba(255,255,255,0.7)';
          btn.style.borderColor = 'rgba(255,255,255,0.15)';
        }
      });

      let activeBtn = tabBlocks;
      if (tab === 'farming') activeBtn = tabFarming;
      if (tab === 'pets') activeBtn = tabPets;
      if (tab === 'nameplate') activeBtn = tabNameplate;
      if (tab === 'vehicles') activeBtn = tabVehicles;

      if (activeBtn) {
        activeBtn.classList.remove('btn-secondary');
        activeBtn.classList.add('active-tab-btn');
        activeBtn.style.background = 'var(--color-primary)';
        activeBtn.style.color = '#fff';
        activeBtn.style.borderColor = 'var(--color-primary)';
      }

      // Toggle display of grid vs custom designer
      const gridContainer = document.getElementById('inventory-grid-container')!;
      const designerPanel = document.getElementById('nameplate-designer-panel')!;
      if (tab === 'nameplate') {
        gridContainer.classList.add('hidden');
        designerPanel.classList.remove('hidden');
      } else {
        gridContainer.classList.remove('hidden');
        designerPanel.classList.add('hidden');
        this.renderInventory();
      }
    };

    tabBlocks?.addEventListener('click', () => { audio.playClickSound(); setTabActive('blocks'); });
    tabFarming?.addEventListener('click', () => { audio.playClickSound(); setTabActive('farming'); });
    tabPets?.addEventListener('click', () => { audio.playClickSound(); setTabActive('pets'); });
    tabNameplate?.addEventListener('click', () => { audio.playClickSound(); setTabActive('nameplate'); });
    tabVehicles?.addEventListener('click', () => { audio.playClickSound(); setTabActive('vehicles'); });

    this.setupListeners();
    this.renderHotbar();
    this.renderInventory();
    this.updateHUDBlockLabel();
    this.createQuestHUD();
  }

  public onPlay(callback: () => void): void {
    this.onPlayCallback = callback;
  }

  public onSettingsChange(callback: () => void): void {
    this.onSettingsChangeCallback = callback;
  }

  private setupListeners(): void {
    // Prevent spacebar from auto-triggering button actions
    window.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.code === 'Space') {
        if (document.activeElement instanceof HTMLButtonElement) {
          e.preventDefault();
          document.activeElement.blur();
        }
      }
    });

    // Blur any button on click so they do not retain focus
    document.addEventListener('click', (e) => {
      if (e.target instanceof HTMLButtonElement) {
        e.target.blur();
      }
    });

    // Helper function for full screen
    const requestFullscreenIfMobile = () => {
      const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      if (isTouch) {
        const docEl = document.documentElement as any;
        const requestMethod = docEl.requestFullscreen || 
                              docEl.webkitRequestFullscreen || 
                              docEl.mozRequestFullScreen || 
                              docEl.msRequestFullscreen;
        if (requestMethod) {
          requestMethod.call(docEl).catch((err: any) => {
            console.warn("Fullscreen request rejected:", err);
          });
        }
      }
    };

    // 1. Play Button (Resume)
    this.playBtn.addEventListener('click', () => {
      audio.playClickSound();
      requestFullscreenIfMobile();
      if (this.onPlayCallback) this.onPlayCallback();
    });

    // Free Mode Start Button
    this.playFreeBtn.addEventListener('click', () => {
      audio.playClickSound();
      const isInPauseMenu = this.playBtn.style.display !== 'none';
      if (isInPauseMenu) {
        if (confirm("Restart game in Free Mode? This will reset your current session!")) {
          (window as any).setGameState('FREE_MODE', true);
        }
      } else {
        requestFullscreenIfMobile();
        (window as any).setGameState('FREE_MODE');
      }
    });

    // Story Mode Start Button
    this.playStoryBtn.addEventListener('click', () => {
      audio.playClickSound();
      const isInPauseMenu = this.playBtn.style.display !== 'none';
      if (isInPauseMenu) {
        if (confirm("Restart game in Story Mode? This will reset your current session!")) {
          (window as any).setGameState('STORY_AGE_SELECT');
        }
      } else {
        requestFullscreenIfMobile();
        (window as any).setGameState('STORY_AGE_SELECT');
      }
    });

    // Story Age Select Buttons
    document.getElementById('btn-story-8-18')?.addEventListener('click', () => {
      audio.playClickSound();
      requestFullscreenIfMobile();
      (window as any).setGameState('STORY_8_18', true);
    });

    document.getElementById('btn-story-18-55')?.addEventListener('click', () => {
      audio.playClickSound();
      if (typeof (window as any).loginUI !== 'undefined') {
        (window as any).loginUI.showToast("🔒 Phase 2: Ages 18–55 is Coming Soon!", "info", 2500);
      }
    });

    document.getElementById('btn-story-55-100')?.addEventListener('click', () => {
      audio.playClickSound();
      if (typeof (window as any).loginUI !== 'undefined') {
        (window as any).loginUI.showToast("🔒 Phase 3: Ages 55–100+ is Coming Soon!", "info", 2500);
      }
    });
    
    document.getElementById('btn-story-back')?.addEventListener('click', () => {
      audio.playClickSound();
      (window as any).setGameState('MENU');
    });

    // Auto-start logic if we just restarted from the pause menu
    const autoMode = localStorage.getItem('autoStartGameMode');
    if (autoMode) {
      localStorage.removeItem('autoStartGameMode');
      setTimeout(() => {
        if (typeof (window as any).setGameState === 'function') {
          (window as any).setGameState(autoMode);
        }
      }, 300);
    }

    // 2. Settings Modal open/close
    this.settingsBtn.addEventListener('click', () => {
      audio.playClickSound();
      this.settingsModal.classList.add('active');
    });
    this.closeSettingsBtn.addEventListener('click', () => {
      audio.playClickSound();
      this.settingsModal.classList.remove('active');
    });

    // 3. Controls Modal open/close
    this.controlsBtn.addEventListener('click', () => {
      audio.playClickSound();
      this.controlsModal.classList.add('active');
    });
    this.closeControlsBtn.addEventListener('click', () => {
      audio.playClickSound();
      this.controlsModal.classList.remove('active');
    });

    this.seedInput.value = this.settings.seed.toString();
    
    const triggerSeedUpdate = () => {
      const rawVal = this.seedInput.value.trim();
      let seedVal = parseInt(rawVal);
      
      if (isNaN(seedVal)) {
        let hash = 5381;
        for (let i = 0; i < rawVal.length; i++) {
          hash = ((hash << 5) + hash) + rawVal.charCodeAt(i);
          hash = hash & hash;
        }
        seedVal = Math.abs(hash);
      }
      
      this.settings.seed = seedVal;
      if (this.onSettingsChangeCallback) this.onSettingsChangeCallback();
    };

    this.seedInput.addEventListener('change', triggerSeedUpdate);
    document.getElementById('rebuild-world-btn')!.addEventListener('click', () => {
      audio.playClickSound();
      (window as any)._forceWorldRebuild = true;
      triggerSeedUpdate();
    });

    this.renderDistanceInput.value = this.settings.renderDistance.toString();
    this.renderDistanceVal.innerText = this.settings.renderDistance.toString();
    this.renderDistanceInput.addEventListener('input', () => {
      const val = parseInt(this.renderDistanceInput.value);
      this.settings.renderDistance = val;
      this.renderDistanceVal.innerText = val.toString();
      if (this.onSettingsChangeCallback) this.onSettingsChangeCallback();
    });

    this.gravityInput.value = this.settings.gravity.toString();
    this.gravityVal.innerText = this.settings.gravity.toString();
    this.gravityInput.addEventListener('input', () => {
      const val = parseFloat(this.gravityInput.value);
      this.settings.gravity = val;
      this.gravityVal.innerText = val.toString();
      if (this.onSettingsChangeCallback) this.onSettingsChangeCallback();
    });

    this.flyModeCheckbox.checked = this.settings.flyMode;
    this.flyModeCheckbox.addEventListener('change', () => {
      this.settings.flyMode = this.flyModeCheckbox.checked;
      if (this.onSettingsChangeCallback) this.onSettingsChangeCallback();
    });

    const sheetsUrlInput = document.getElementById('sheets-url-input') as HTMLInputElement;
    if (sheetsUrlInput) {
      sheetsUrlInput.value = localStorage.getItem('voxelcraft_sheets_url') || 'https://script.google.com/macros/s/AKfycbwga-_2lMrdKNERMIRNZzpZ_TJnPl2v1D2JaiUuzXqb5hK_6Iyb3zPLBf0-cXyYyhE7/exec';
      sheetsUrlInput.addEventListener('input', () => {
        localStorage.setItem('voxelcraft_sheets_url', sheetsUrlInput.value.trim());
      });
    }

    // Nameplate designer UI logic
    const npShapeSelect = document.getElementById('np-shape-select') as HTMLSelectElement;
    const npCustomDims = document.getElementById('np-custom-dimensions') as HTMLElement;
    npShapeSelect?.addEventListener('change', () => {
      if (npShapeSelect.value === 'custom') {
        npCustomDims.style.display = 'flex';
      } else {
        npCustomDims.style.display = 'none';
      }
    });

    const npCraftBtn = document.getElementById('np-craft-btn');
    npCraftBtn?.addEventListener('click', () => {
      audio.playClickSound();
      
      const txtInput = document.getElementById('np-text-input') as HTMLInputElement;
      const wInput = document.getElementById('np-custom-w') as HTMLInputElement;
      const hInput = document.getElementById('np-custom-h') as HTMLInputElement;
      const tInput = document.getElementById('np-custom-t') as HTMLInputElement;

      const textColorInput = document.getElementById('np-text-color') as HTMLInputElement;
      const bgColorInput = document.getElementById('np-bg-color') as HTMLInputElement;

      this.currentNameplateDesign = {
        text: txtInput?.value || "Base Entrance",
        shape: npShapeSelect?.value || "rectangle",
        width: parseFloat(wInput?.value) || 1.5,
        height: parseFloat(hInput?.value) || 0.6,
        thickness: parseFloat(tInput?.value) || 0.15,
        textColor: textColorInput?.value || "#ffffff",
        bgColor: bgColorInput?.value || "#1e1b4b"
      };

      // Equip NAME_PLATE in selected hand
      const blockId = BlockType.NAME_PLATE;
      if (this.targetHandEquip === 'right') {
        this.hotbarSlots[this.activeSlotIndex] = blockId;
        this.hotbarCounts[this.activeSlotIndex] = 64;
        this.renderHotbar();
        this.updateHUDBlockLabel();
      } else {
        this.leftHandBlock = blockId;
        this.updateHandLabels();
      }

      this.toggleInventory(); // Close inventory to place it!
      
      // Notify player
      let banner = document.getElementById('pet-mode-banner');
      if (banner) {
        banner.className = 'follow';
        banner.textContent = `🏷️ Custom Nameplate Prepared! Place it now.`;
        banner.style.opacity = '1';
        setTimeout(() => { if (banner) banner.style.opacity = '0'; }, 2200);
      }
    });

    // 5. Hotbar Selection via Number Keys (1-9) and toggles
    window.addEventListener('keydown', (e) => {
      // Ignore if user is typing inside an input field
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLSelectElement) return;

      const isInventoryOpen = !this.inventoryOverlay.classList.contains('hidden');
      const isMenuOpen = !this.overlay.classList.contains('hidden');
      
      // If the pause menu is active and inventory is closed, ignore other controls
      if (isMenuOpen && !isInventoryOpen) {
        return;
      }
      
      if (e.code.startsWith('Digit') && !isInventoryOpen && !e.shiftKey) {
        const digit = parseInt(e.code.replace('Digit', ''));
        if (digit >= 1 && digit <= 9) {
          audio.playClickSound();
          this.activeSlotIndex = digit - 1;
          this.updateHotbarSelection();
        }
      }

      // Toggle Debug screen with F3 or N
      if ((e.code === 'KeyN' || e.code === 'F3') && !isInventoryOpen) {
        e.preventDefault();
        this.debugPanel.classList.toggle('active');
      }

      // Toggle Inventory screen with E or I key (handles international layouts)
      if (e.code === 'KeyE' || e.code === 'KeyI' || e.key === 'e' || e.key === 'E' || e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        this.toggleInventory();
      }
    });

    // Hotbar selection via Mouse Wheel
    window.addEventListener('wheel', (e) => {
      if (document.pointerLockElement === null) return;

      if (e.deltaY > 0) {
        this.activeSlotIndex = (this.activeSlotIndex + 1) % 9;
      } else {
        this.activeSlotIndex = (this.activeSlotIndex - 1 + 9) % 9;
      }
      this.updateHotbarSelection();
    });

    // Close inventory on ESC or click close
    document.getElementById('close-inventory-btn')?.addEventListener('click', () => {
      this.toggleInventory();
    });

    // Hand Selector Buttons
    const rBtn = document.getElementById('select-hand-right-btn') as HTMLButtonElement;
    const lBtn = document.getElementById('select-hand-left-btn') as HTMLButtonElement;

    rBtn?.addEventListener('click', () => {
      audio.playClickSound();
      this.targetHandEquip = 'right';
      rBtn.style.background = 'var(--color-primary)';
      rBtn.style.borderColor = 'var(--color-primary)';
      rBtn.style.color = '#fff';

      lBtn.style.background = 'rgba(255,255,255,0.06)';
      lBtn.style.borderColor = 'rgba(255,255,255,0.15)';
      lBtn.style.color = 'rgba(255,255,255,0.7)';
    });

    lBtn?.addEventListener('click', () => {
      audio.playClickSound();
      this.targetHandEquip = 'left';
      lBtn.style.background = 'var(--color-primary)';
      lBtn.style.borderColor = 'var(--color-primary)';
      lBtn.style.color = '#fff';

      rBtn.style.background = 'rgba(255,255,255,0.06)';
      rBtn.style.borderColor = 'rgba(255,255,255,0.15)';
      rBtn.style.color = 'rgba(255,255,255,0.7)';
    });
  }

  // Toggle Creative Inventory Modal
  public toggleInventory(): void {
    try {
      audio.playClickSound();
      const isHidden = this.inventoryOverlay.classList.contains('hidden');
      
      const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      if (!isHidden) {
        this.inventoryOverlay.classList.add('hidden');
        // If we close, resume game control
        if (!isTouch) {
          document.body.requestPointerLock();
        }
      } else {
        this.inventoryOverlay.classList.remove('hidden');
        // Release pointer lock so user can click in the inventory
        if (!isTouch && document.pointerLockElement) {
          document.exitPointerLock();
        }
      }
    } catch (e) {
      console.warn("Inventory toggle error:", e);
    }
  }

  // Render the hotbar slots and assign correct procedural face background textures
  private renderHotbar(): void {
    this.hotbar.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const blockId = this.hotbarSlots[i];
      const slot = document.createElement('div');
      slot.classList.add('hotbar-slot');
      if (i === this.activeSlotIndex) slot.classList.add('active');

      const icon = document.createElement('div');
      icon.classList.add('block-icon');
      icon.style.backgroundImage = 'url()'; // Fallback
      icon.classList.add(`block-type-${blockId}`);

      slot.appendChild(icon);

      // Render count badge if slot contains an item and count is greater than 1
      if (blockId !== BlockType.AIR && (blockId as number) !== 0) {
        // Weapons (Sword, Axe, Gun, RPG, etc.) shouldn't display numbers
        const isWeapon = (
          blockId === BlockType.SWORD ||
          blockId === BlockType.GDHA ||
          blockId === BlockType.GUN ||
          blockId === BlockType.AK47 ||
          blockId === BlockType.RPG ||
          blockId === BlockType.AXE ||
          blockId === BlockType.WATERING_CAN ||
          blockId === BlockType.SNIPER ||
          blockId === BlockType.DETONATOR ||
          blockId === BlockType.MOBILE_PHONE
        );

        if (!isWeapon) {
          const countBadge = document.createElement('div');
          countBadge.style.position = 'absolute';
          countBadge.style.bottom = '2px';
          countBadge.style.right = '4px';
          countBadge.style.fontSize = '10px';
          countBadge.style.color = '#ffffff';
          countBadge.style.fontWeight = '900';
          countBadge.style.textShadow = '1px 1px 1px #000';
          countBadge.innerText = this.hotbarCounts[i].toString();
          slot.appendChild(countBadge);
        }
      }
      
      // Click slot to select it manually
      slot.addEventListener('click', () => {
        audio.playClickSound();
        this.activeSlotIndex = i;
        this.updateHotbarSelection();
      });

      this.hotbar.appendChild(slot);
    }
  }

  private updateHotbarSelection(): void {
    const slots = this.hotbar.querySelectorAll('.hotbar-slot');
    slots.forEach((slot, index) => {
      if (index === this.activeSlotIndex) {
        slot.classList.add('active');
      } else {
        slot.classList.remove('active');
      }
    });
    this.updateHUDBlockLabel();
  }

  private updateHUDBlockLabel(): void {
    const blockId = this.getActiveBlock();
    const config = BLOCKS[blockId];
    const label = document.getElementById('selected-block-label')!;
    label.innerText = config ? config.name : '';
    
    // Animate label fade-in/out
    label.classList.remove('fade-out');
    label.classList.add('visible');
    
    // Clear previous timeouts
    if ((label as any).timeoutId) clearTimeout((label as any).timeoutId);
    
    (label as any).timeoutId = setTimeout(() => {
      label.classList.add('fade-out');
    }, 2000);
  }

  // Render Creative Inventory grid dynamically
  private renderInventory(): void {
    const grid = document.getElementById('inventory-grid')!;
    grid.innerHTML = '';

    // Show all available blocks except AIR
    const availableBlocks = Object.keys(BLOCKS)
      .map(id => parseInt(id) as BlockType)
      .filter(id => id !== BlockType.AIR);

    const filteredBlocks = availableBlocks.filter(blockId => {
      const isPetEgg = (blockId >= BlockType.SPAWN_DOG && blockId <= BlockType.SPAWN_RAT);
      
      const isFarming = (
        blockId === BlockType.APPLE ||
        blockId === BlockType.APPLE_SEED ||
        blockId === BlockType.WHEAT_SEED ||
        blockId === BlockType.RICE_SEED ||
        blockId === BlockType.MANGO_SEED ||
        blockId === BlockType.WHEAT ||
        blockId === BlockType.RICE ||
        blockId === BlockType.MANGO ||
        blockId === BlockType.CROP_SPROUT ||
        blockId === BlockType.CROP_GROWING ||
        blockId === BlockType.WATERING_CAN ||
        blockId === BlockType.SEAWEED ||
        blockId === BlockType.MEAT
      );

      const isVehicle = (
        blockId === BlockType.SPAWN_BULLDOZER ||
        blockId === BlockType.SPAWN_SPORTS_CAR ||
        blockId === BlockType.SPAWN_HELICOPTER ||
        blockId === BlockType.SPAWN_TANK ||
        blockId === BlockType.SPAWN_BOAT ||
        blockId === BlockType.SPAWN_AIRPLANE ||
        blockId === BlockType.SPAWN_SUBMARINE ||
        blockId === BlockType.SPAWN_SPACEX_ROCKET ||
        blockId === BlockType.SPAWN_ALIEN_UFO
      );

      if (this.activeTab === 'pets') {
        return isPetEgg;
      } else if (this.activeTab === 'farming') {
        return isFarming;
      } else if (this.activeTab === 'vehicles') {
        return isVehicle;
      } else {
        return !isPetEgg && !isFarming && !isVehicle && blockId !== BlockType.NAME_PLATE;
      }
    });

    filteredBlocks.forEach(blockId => {
      const cell = document.createElement('div');
      cell.classList.add('inventory-cell');

      const icon = document.createElement('div');
      icon.classList.add('block-icon');
      icon.classList.add(`block-type-${blockId}`);

      const label = document.createElement('div');
      label.classList.add('block-name');
      label.innerText = BLOCKS[blockId as BlockType].name;

      cell.appendChild(icon);
      cell.appendChild(label);

      // Click cell = assign to targeted hand (Right or Left hand)
      cell.addEventListener('click', () => {
        audio.playClickSound();
        if (this.targetHandEquip === 'right') {
          this.hotbarSlots[this.activeSlotIndex] = blockId;
          this.hotbarCounts[this.activeSlotIndex] = 64;
          this.renderHotbar();
          this.updateHUDBlockLabel();
        } else {
          this.leftHandBlock = blockId;
          this.updateHandLabels();
        }
        this.toggleInventory();
      });

      // Shortcut: Right-click = always assign to LEFT hand
      cell.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        audio.playClickSound();
        this.leftHandBlock = blockId;
        this.updateHandLabels();
        this.toggleInventory();
      });

      grid.appendChild(cell);
    });

    // Show hand-assignment legend
    this.ensureHandLegend();
  }

  private ensureHandLegend(): void {
    const existingLegend = document.getElementById('hand-assignment-legend');
    if (existingLegend) return;

    const legend = document.createElement('div');
    legend.id = 'hand-assignment-legend';
    legend.style.cssText = `
      margin-top: 14px;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 12px;
      color: rgba(255,255,255,0.55);
      text-align: center;
      line-height: 1.6;
    `;
    legend.innerHTML = `
      <strong style="color:rgba(255,255,255,0.8);">Hand Assignment:</strong><br>
      🖱️ <b>Left Click</b> = equip in <span style="color:#86efac">Right Hand</span> &nbsp;|&nbsp;
      🖱️ <b>Right Click</b> = equip in <span style="color:#93c5fd">Left Hand</span>
    `;
    const grid = document.getElementById('inventory-grid');
    if (grid && grid.parentElement) {
      grid.parentElement.appendChild(legend);
    }
  }

  private updateHandLabels(): void {
    const rLabel = document.getElementById('fp-right-hand-label');
    const lLabel = document.getElementById('fp-left-hand-label');
    if (rLabel) rLabel.textContent = BLOCKS[this.getActiveBlock()]?.name || 'Empty';
    if (lLabel) lLabel.textContent = BLOCKS[this.leftHandBlock]?.name || 'Empty';
  }

  // ── Left-hand (secondary) block slot ──────────────────────
  public leftHandBlock: BlockType = BlockType.AIR;

  // Get current active block type selected in hotbar (RIGHT hand / primary)
  public getActiveBlock(): BlockType {
    return this.hotbarSlots[this.activeSlotIndex];
  }

  // Get left-hand block (secondary)
  public getLeftHandBlock(): BlockType {
    return this.leftHandBlock;
  }

  public getActiveSlotIndex(): number {
    return this.activeSlotIndex;
  }

  public setSlot(slotIndex: number, blockId: BlockType): void {
    this.hotbarSlots[slotIndex] = blockId;
    this.renderHotbar();
    this.updateHUDBlockLabel();
  }

  // Updates overlay status when pointer lock is lost/gained
  public setLockStatus(locked: boolean, isPlayerDead: boolean = false): void {
    const isInventoryOpen = !this.inventoryOverlay.classList.contains('hidden');
    const isCutscene = (window as any).storyManager?.isCutsceneActive === true;

    if (locked) {
      this.overlay.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this.inventoryOverlay.classList.add('hidden'); // Close inventory if mouse locked
    } else {
      this.hud.classList.add('hidden');
      if (isPlayerDead || isCutscene) {
        this.overlay.classList.add('hidden'); // Hide pause screen during cutscenes or death!
      } else if (isInventoryOpen) {
        this.overlay.classList.add('hidden'); // Hide pause screen, show inventory
      } else {
        this.overlay.classList.remove('hidden');
        this.menuTitle.innerText = "Game Paused";
        this.playBtn.innerText = "Resume Game";
        this.playBtn.style.display = 'block';
        if (this.modeSelectionContainer) {
          // Keep it visible on pause but change text to indicate restart
          this.modeSelectionContainer.style.display = 'flex';
          this.playFreeBtn.innerText = "Restart Free Mode";
          this.playStoryBtn.innerText = "Restart Story Mode";
          
          // Optionally add some top margin so it looks separated from "Resume"
          this.modeSelectionContainer.style.marginTop = '10px';
        }
      }
    }
  }

  // Update Settings checkbox dynamically if player triggers keybinds (like FlyMode with 'F')
  public syncPlayerState(flyActive: boolean): void {
    this.settings.flyMode = flyActive;
    this.flyModeCheckbox.checked = flyActive;
  }

  // Update Debug Display metrics
  public updateDebug(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    chunkX: number, chunkZ: number
  ): void {
    // 1. Calculate FPS
    const now = performance.now();
    this.frameCount++;
    if (now - this.lastFpsTime >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsTime));
      this.frameCount = 0;
      this.lastFpsTime = now;
    }

    // 2. Format HTML
    this.debugPanel.innerHTML = `
      <div class="debug-title">DEBUG INFO (F3)</div>
      <div>FPS: <span class="val">${this.fps}</span></div>
      <div>XYZ: <span class="val">${x.toFixed(2)} / ${y.toFixed(2)} / ${z.toFixed(2)}</span></div>
      <div>Velocity: <span class="val">${vx.toFixed(1)}, ${vy.toFixed(1)}, ${vz.toFixed(1)}</span></div>
      <div>Chunk: <span class="val">${chunkX}, ${chunkZ}</span></div>
      <div>Render Dist: <span class="val">${this.settings.renderDistance} chunks</span></div>
      <div>Seed: <span class="val">${this.settings.seed}</span></div>
      <div>Fly Mode: <span class="val">${this.settings.flyMode ? 'ON' : 'OFF'}</span></div>
      <div style="margin-top: 10px; font-size: 10px; opacity: 0.7;">Press ESC to pause / configure settings</div>
    `;
  }

  // Update HUD dial compass and rotate zombie pointer skull
  public updateCompass(playerYaw: number, playerPos: { x: number; z: number }, zombiePos: { x: number; z: number }, zombieAlive: boolean): void {
    const needle = document.getElementById('compass-needle');
    if (needle) {
      const yawDeg = (playerYaw * 180) / Math.PI;
      needle.style.transform = `translate(-50%, -50%) rotate(${-yawDeg}deg)`;
    }

    const marker = document.getElementById('zombie-marker');
    if (marker) {
      if (zombieAlive) {
        const dx = zombiePos.x - playerPos.x;
        const dz = zombiePos.z - playerPos.z;
        const angleToZombie = Math.atan2(dx, dz);
        const relativeAngle = angleToZombie - playerYaw;
        const relativeDeg = (relativeAngle * 180) / Math.PI;

        marker.style.opacity = '1';
        marker.style.transform = `translate(-50%, -50%) rotate(${relativeDeg}deg) translate(0px, -28px) rotate(${-relativeDeg}deg)`;
      } else {
        marker.style.opacity = '0';
      }
    }
  }

  private createQuestHUD(): void {
    const questContainer = document.createElement('div');
    questContainer.id = 'quest-hud';
    questContainer.style.display = 'none';
    questContainer.innerHTML = `
      <div class="quest-header">📋 ACTIVE TASKS</div>
      <div class="quest-item" id="quest-explore">
        <span class="quest-checkbox">⬜</span> Find the Village <span class="quest-indicator" id="quest-explore-dist">(0m)</span>
      </div>
      <div class="quest-item" id="quest-zombies">
        <span class="quest-checkbox">⬜</span> Defeat 5 Zombies <span class="quest-indicator" id="quest-zombies-count">(0/5)</span>
      </div>
      <div class="quest-item" id="quest-diamonds">
        <span class="quest-checkbox">⬜</span> Mine 3 Diamonds <span class="quest-indicator" id="quest-diamonds-count">(0/3)</span>
      </div>
    `;
    this.hud.appendChild(questContainer);

    // Create a big quest victory banner in the body (hidden by default)
    const victoryBanner = document.createElement('div');
    victoryBanner.id = 'quest-victory';
    victoryBanner.className = 'hidden';
    victoryBanner.innerHTML = `
      <div class="victory-title">QUEST COMPLETED</div>
      <div class="victory-subtitle">Hero of the Village</div>
    `;
    document.body.appendChild(victoryBanner);
  }

  // Quest state update helpers
  public updateQuestExplore(distance: number, completed: boolean): void {
    const item = document.getElementById('quest-explore');
    const distSpan = document.getElementById('quest-explore-dist');
    if (!item || !distSpan) return;

    if (completed) {
      item.classList.add('completed');
      item.querySelector('.quest-checkbox')!.textContent = '✅';
      distSpan.textContent = '(Arrived!)';
    } else {
      distSpan.textContent = `(${Math.floor(distance)}m)`;
    }
  }

  public updateQuestZombies(count: number, completed: boolean): void {
    const item = document.getElementById('quest-zombies');
    const countSpan = document.getElementById('quest-zombies-count');
    if (!item || !countSpan) return;

    countSpan.textContent = `(${count}/5)`;
    if (completed) {
      item.classList.add('completed');
      item.querySelector('.quest-checkbox')!.textContent = '✅';
    }
  }

  public updateQuestDiamonds(count: number, completed: boolean): void {
    const item = document.getElementById('quest-diamonds');
    const countSpan = document.getElementById('quest-diamonds-count');
    if (!item || !countSpan) return;

    countSpan.textContent = `(${count}/3)`;
    if (completed) {
      item.classList.add('completed');
      item.querySelector('.quest-checkbox')!.textContent = '✅';
    }
  }

  public showQuestVictory(): void {
    const banner = document.getElementById('quest-victory');
    if (banner && banner.classList.contains('hidden')) {
      banner.classList.remove('hidden');
      audio.playQuestSuccessSound(); // Play arpeggio sound!
      setTimeout(() => {
        banner.classList.add('hidden');
      }, 5000);
    }
  }

  // Survival Inventory Helper: Add broken blocks to inventory/hotbar
  public addItemToHotbar(blockId: BlockType, amount: number = 1): void {
    if (blockId === BlockType.AIR || (blockId as number) === 0) return;

    // 1. Weapons shouldn't stack
    const isWeapon = (
      blockId === BlockType.SWORD ||
      blockId === BlockType.GDHA ||
      blockId === BlockType.GUN ||
      blockId === BlockType.AK47 ||
      blockId === BlockType.RPG ||
      blockId === BlockType.AXE ||
      blockId === BlockType.WATERING_CAN ||
      blockId === BlockType.SNIPER ||
      blockId === BlockType.DETONATOR ||
      blockId === BlockType.MOBILE_PHONE
    );

    if (!isWeapon) {
      // Check if item already exists in hotbar
      for (let i = 0; i < 9; i++) {
        if (this.hotbarSlots[i] === blockId) {
          this.hotbarCounts[i] = Math.min(64, this.hotbarCounts[i] + amount);
          this.renderHotbar();
          return;
        }
      }
    }

    // 2. Find first empty slot
    for (let i = 0; i < 9; i++) {
      if (this.hotbarSlots[i] === BlockType.AIR || (this.hotbarSlots[i] as number) === 0) {
        this.hotbarSlots[i] = blockId;
        this.hotbarCounts[i] = amount;
        this.renderHotbar();
        this.updateHUDBlockLabel();
        return;
      }
    }

    // 3. Fallback: replace active slot if full
    this.hotbarSlots[this.activeSlotIndex] = blockId;
    this.hotbarCounts[this.activeSlotIndex] = amount;
    this.renderHotbar();
    this.updateHUDBlockLabel();
  }

  // Survival Inventory Helper: Decrement count when placing blocks
  public consumeItemFromActiveSlot(): void {
    const idx = this.activeSlotIndex;
    const blockId = this.hotbarSlots[idx];
    if (blockId === BlockType.AIR || (blockId as number) === 0) return;

    // Weapons are never consumed
    const isWeapon = (
      blockId === BlockType.SWORD ||
      blockId === BlockType.GDHA ||
      blockId === BlockType.GUN ||
      blockId === BlockType.AK47 ||
      blockId === BlockType.RPG ||
      blockId === BlockType.AXE ||
      blockId === BlockType.WATERING_CAN ||
      blockId === BlockType.SNIPER ||
      blockId === BlockType.DETONATOR ||
      blockId === BlockType.MOBILE_PHONE ||
      blockId === BlockType.LAPTOP
    );
    if (isWeapon) return;

    this.hotbarCounts[idx]--;
    if (this.hotbarCounts[idx] <= 0) {
      this.hotbarSlots[idx] = BlockType.AIR;
      this.hotbarCounts[idx] = 0;
    }
    this.renderHotbar();
    this.updateHUDBlockLabel();
  }

  // Update Currency HUD counters
  public updateCurrency(coinsDelta: number = 0, diamondsDelta: number = 0): void {
    this.coins += coinsDelta;
    this.diamonds += diamondsDelta;

    const coinsElem = document.getElementById('hud-coins-count');
    const diamondsElem = document.getElementById('hud-diamonds-count');

    if (coinsElem) coinsElem.innerText = this.coins.toString();
    if (diamondsElem) diamondsElem.innerText = this.diamonds.toString();
  }
}
