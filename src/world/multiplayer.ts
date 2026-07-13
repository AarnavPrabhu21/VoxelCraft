import * as THREE from 'three';
import { World } from './world';
import { Player } from '../player/player';
import { BlockType } from './block';
import { Zombie } from './zombie';
import { Villager } from './villager';
import { audio } from '../audio/audio';
import { db } from '../auth/firebase';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot
} from 'firebase/firestore';

export class RemotePlayer {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  
  private head!: THREE.Mesh;
  private torso!: THREE.Mesh;
  private leftArm!: THREE.Group;
  private rightArm!: THREE.Group;
  private leftLeg!: THREE.Group;
  private rightLeg!: THREE.Group;

  public targetPosition = new THREE.Vector3();
  public targetRotY = 0;
  public targetRotX = 0;
  public isMoving = false;

  constructor(scene: THREE.Scene) {
    this.buildMesh();
    scene.add(this.mesh);
    
    // Initialize target position to avoid starting at (0,0,0) before first update
    this.targetPosition.copy(this.mesh.position);
  }
  
  private buildMesh() {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdbac });
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0xe11d48 }); // Crimson red shirt for Player 2
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a }); // Indigo pants for Player 2
    
    // Head: centered at Y=1.5, 0.32 size
    const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    this.head = new THREE.Mesh(headGeo, skinMat);
    this.head.position.y = 1.5;
    this.mesh.add(this.head);

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.05, 0.03, 0.02);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2563eb }); // Blue eyes
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat); leftEye.position.set(-0.06, 0.04, 0.162); this.head.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat); rightEye.position.set(0.06, 0.04, 0.162); this.head.add(rightEye);
    
    // Torso: Y=1.0 relative to feet
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.6, 0.2);
    this.torso = new THREE.Mesh(torsoGeo, shirtMat);
    this.torso.position.y = 1.0;
    this.mesh.add(this.torso);
    
    // Arms
    const armGeo = new THREE.BoxGeometry(0.11, 0.55, 0.11);
    this.leftArm = new THREE.Group(); this.leftArm.position.set(-0.25, 1.25, 0);
    const lArmMesh = new THREE.Mesh(armGeo, skinMat); lArmMesh.position.y = -0.255; this.leftArm.add(lArmMesh);
    this.mesh.add(this.leftArm);

    this.rightArm = new THREE.Group(); this.rightArm.position.set(0.25, 1.25, 0);
    const rArmMesh = new THREE.Mesh(armGeo, skinMat); rArmMesh.position.y = -0.255; this.rightArm.add(rArmMesh);
    this.mesh.add(this.rightArm);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.13, 0.7, 0.13);
    this.leftLeg = new THREE.Group(); this.leftLeg.position.set(-0.11, 0.7, 0);
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat); lLegMesh.position.y = -0.35; this.leftLeg.add(lLegMesh);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group(); this.rightLeg.position.set(0.11, 0.7, 0);
    const rLegMesh = new THREE.Mesh(legGeo, pantsMat); rLegMesh.position.y = -0.35; this.rightLeg.add(rLegMesh);
    this.mesh.add(this.rightLeg);
  }

  public update(pos: THREE.Vector3, rotY: number, rotX: number, isMoving: boolean) {
    this.targetPosition.copy(pos);
    this.targetRotY = rotY;
    this.targetRotX = rotX;
    this.isMoving = isMoving;
  }

  public tick(_dt: number) {
    // Smooth linear interpolation (lerping) for ultra-smooth movement on client-side
    this.mesh.position.lerp(this.targetPosition, 0.2);
    this.position.copy(this.mesh.position);

    // Smooth rotation updates
    this.mesh.rotation.y += (this.targetRotY - this.mesh.rotation.y) * 0.2;
    this.head.rotation.x += (this.targetRotX - this.head.rotation.x) * 0.2;

    // Leg/Arm swing animation if moving
    if (this.isMoving) {
      const t = performance.now() * 0.012;
      this.leftLeg.rotation.x = Math.sin(t) * 0.55;
      this.rightLeg.rotation.x = -Math.sin(t) * 0.55;
      this.leftArm.rotation.x = -Math.sin(t) * 0.55;
      this.rightArm.rotation.x = Math.sin(t) * 0.55;
    } else {
      this.leftLeg.rotation.x += (0 - this.leftLeg.rotation.x) * 0.2;
      this.rightLeg.rotation.x += (0 - this.rightLeg.rotation.x) * 0.2;
      this.leftArm.rotation.x += (0 - this.leftArm.rotation.x) * 0.2;
      this.rightArm.rotation.x += (0 - this.rightArm.rotation.x) * 0.2;
    }
  }

  public destroy(scene: THREE.Scene) {
    scene.remove(this.mesh);
    this.mesh.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }
}

export class MultiplayerManager {
  private scene: THREE.Scene;
  private world: World;
  private player: Player;
  private loginUI: any;
  private onWorldSync: (seed: number, modifiedBlocksRecord: Record<string, number>) => void;

  public isHost = false;
  public serverCode = '';
  public remotePlayer: RemotePlayer | null = null;

  private lobbyDocRef: any = null;
  private unsubscribeLobbyListener: (() => void) | null = null;
  
  private lastPositionSend = 0;
  private lastPositionSentData: any = null;
  private lastProcessedBlockTimestamp = 0;

  constructor(
    scene: THREE.Scene,
    world: World,
    player: Player,
    _zombies: Zombie[],
    _villagers: Villager[],
    loginUI: any,
    _ui: any,
    onWorldSync: (seed: number, modifiedBlocksRecord: Record<string, number>) => void
  ) {
    this.scene = scene;
    this.world = world;
    this.player = player;
    this.loginUI = loginUI;
    this.onWorldSync = onWorldSync;

    this.setupUI();
    this.checkUrlParams();
  }

  private setupUI() {
    // Modal toggle listeners
    document.getElementById('multiplayer-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      document.getElementById('multiplayer-modal')?.classList.add('active');
    });

    document.getElementById('close-multiplayer-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      document.getElementById('multiplayer-modal')?.classList.remove('active');
    });

    // Host action
    document.getElementById('host-game-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      this.startHost();
    });

    // Join action
    document.getElementById('join-game-submit-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      const input = document.getElementById('join-code-input') as HTMLInputElement;
      if (input && input.value.trim().length > 0) {
        this.startGuest(input.value.trim());
      }
    });

    // Copy link action
    document.getElementById('copy-invite-link-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      const inviteLink = `${window.location.origin}${window.location.pathname}?server=${this.serverCode}`;
      navigator.clipboard.writeText(inviteLink).then(() => {
        this.loginUI.showToast("📋 Invite link copied to clipboard!", "success");
      }).catch(() => {
        this.loginUI.showToast("Invite link: " + inviteLink, "info", 5000);
      });
    });
  }

  private checkUrlParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const serverParam = urlParams.get('server');
    if (serverParam) {
      setTimeout(() => {
        document.getElementById('multiplayer-modal')?.classList.add('active');
        const joinInput = document.getElementById('join-code-input') as HTMLInputElement;
        if (joinInput) joinInput.value = serverParam;
      }, 1000);
    }
  }

  public setWorld(newWorld: World) {
    this.world = newWorld;
  }

  public async sendBlockChange(x: number, y: number, z: number, type: BlockType) {
    if (this.lobbyDocRef) {
      try {
        await updateDoc(this.lobbyDocRef, {
          lastBlockChange: {
            x,
            y,
            z,
            type,
            sender: this.isHost ? 'host' : 'guest',
            timestamp: Date.now()
          }
        });
      } catch (err) {
        console.error("Firestore block sync error:", err);
      }
    }
  }

  private async startHost() {
    const serverCode = Math.floor(10000 + Math.random() * 90000).toString();
    this.serverCode = serverCode;
    this.isHost = true;

    const codeDisplay = document.getElementById('server-code-display');
    if (codeDisplay) codeDisplay.textContent = serverCode;

    const hostDetails = document.getElementById('host-details');
    if (hostDetails) hostDetails.style.display = 'block';

    const connStatus = document.getElementById('connection-status');
    if (connStatus) connStatus.textContent = "Creating cloud session...";

    if (!db) {
      if (connStatus) connStatus.textContent = "❌ Firestore not configured.";
      return;
    }

    this.cleanupLobby();

    // Map modified blocks Record
    const blocksRecord: Record<string, number> = {};
    this.world.modifiedBlocks.forEach((val, key) => {
      blocksRecord[key] = val;
    });

    try {
      this.lobbyDocRef = doc(db, 'multiplayer_lobbies', serverCode);
      await setDoc(this.lobbyDocRef, {
        seed: this.world.seed,
        modifiedBlocks: blocksRecord,
        hostLastActive: Date.now(),
        guestLastActive: 0,
        hostPos: [this.player.position.x, this.player.position.y, this.player.position.z, 0, 0, false],
        guestPos: null,
        lastBlockChange: null
      });

      if (connStatus) connStatus.textContent = "✅ Server ready! Waiting for guest to join... (Code: " + serverCode + ")";
      this.loginUI.showToast("☁️ Cloud lobby created successfully!", "success", 2000);

      // Listen to Guest activity
      let guestAlreadyJoined = false;
      this.unsubscribeLobbyListener = onSnapshot(this.lobbyDocRef, (docSnap: any) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data() as any;

        // Detect Guest join
        if (data.guestLastActive > 0 && !guestAlreadyJoined) {
          guestAlreadyJoined = true;
          this.loginUI.showToast("👥 Guest joined the game!", "success");
          if (connStatus) connStatus.textContent = "👥 Connected with Player!";
          document.getElementById('multiplayer-modal')?.classList.remove('active');
          
          const menuOverlay = document.getElementById('menu-overlay');
          if (menuOverlay) menuOverlay.style.display = 'none';
          this.player.isLocked = true;
          document.body.requestPointerLock();
        }

        // Apply Guest position
        if (data.guestPos) {
          const [gx, gy, gz, rotY, rotX, isMoving] = data.guestPos;
          if (!this.remotePlayer) {
            this.remotePlayer = new RemotePlayer(this.scene);
            this.remotePlayer.targetPosition.set(gx, gy, gz);
            this.remotePlayer.mesh.position.set(gx, gy, gz);
          }
          this.remotePlayer.update(new THREE.Vector3(gx, gy, gz), rotY, rotX, isMoving);
        }

        // Apply Guest block changes
        if (data.lastBlockChange && data.lastBlockChange.sender === 'guest') {
          const { x, y, z, type, timestamp } = data.lastBlockChange;
          if (timestamp > this.lastProcessedBlockTimestamp) {
            this.lastProcessedBlockTimestamp = timestamp;
            this.applyRemoteBlockChange(x, y, z, type);
          }
        }
      });

    } catch (err: any) {
      console.error("Firestore hosting error:", err);
      if (connStatus) connStatus.textContent = "❌ Hosting failed: " + err.message;
    }
  }

  private async startGuest(code: string) {
    const statusDiv = document.getElementById('join-status');
    if (statusDiv) {
      statusDiv.style.display = 'block';
      statusDiv.style.color = '#facc15';
      statusDiv.textContent = "Locating server " + code + "...";
    }

    if (!db) {
      if (statusDiv) statusDiv.textContent = "❌ Firestore not configured.";
      return;
    }

    this.cleanupLobby();

    try {
      this.lobbyDocRef = doc(db, 'multiplayer_lobbies', code);
      const docSnap = await getDoc(this.lobbyDocRef);

      if (!docSnap.exists()) {
        if (statusDiv) {
          statusDiv.style.color = '#f87171';
          statusDiv.textContent = "❌ Server not found. Ensure Host has started and shared the correct code.";
        }
        return;
      }

      const data = docSnap.data() as any;
      this.isHost = false;
      this.serverCode = code;

      if (statusDiv) statusDiv.textContent = "🌍 Synchronizing world with Host...";
      this.onWorldSync(data.seed, data.modifiedBlocks);

      // Set guest join state
      await updateDoc(this.lobbyDocRef, {
        guestLastActive: Date.now(),
        guestPos: [this.player.position.x, this.player.position.y, this.player.position.z, 0, 0, false]
      });

      this.loginUI.showToast("👥 Connected to host server!", "success", 2000);
      document.getElementById('multiplayer-modal')?.classList.remove('active');
      const menuOverlay = document.getElementById('menu-overlay');
      if (menuOverlay) menuOverlay.style.display = 'none';
      this.player.isLocked = true;
      document.body.requestPointerLock();

      // Listen to updates from Host
      let firstPosReceived = false;
      this.unsubscribeLobbyListener = onSnapshot(this.lobbyDocRef, (docSnap: any) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data() as any;

        // Apply Host position
        if (data.hostPos) {
          const [hx, hy, hz, rotY, rotX, isMoving] = data.hostPos;
          if (!this.remotePlayer) {
            this.remotePlayer = new RemotePlayer(this.scene);
            this.remotePlayer.targetPosition.set(hx, hy, hz);
            this.remotePlayer.mesh.position.set(hx, hy, hz);

            // Auto-teleport Guest to Host's coordinates upon initial join to prevent spawning far away
            if (!firstPosReceived) {
              firstPosReceived = true;
              console.log("👥 First Host position received. Teleporting to:", hx, hy, hz);
              this.player.teleport(hx, hy + 2, hz);
              this.loginUI.showToast("⚡ Teleported to Host's location!", "success", 3000);
            }
          }
          this.remotePlayer.update(new THREE.Vector3(hx, hy, hz), rotY, rotX, isMoving);
        }

        // Apply Host block changes
        if (data.lastBlockChange && data.lastBlockChange.sender === 'host') {
          const { x, y, z, type, timestamp } = data.lastBlockChange;
          if (timestamp > this.lastProcessedBlockTimestamp) {
            this.lastProcessedBlockTimestamp = timestamp;
            this.applyRemoteBlockChange(x, y, z, type);
          }
        }
      });

    } catch (err: any) {
      console.error("Firestore join error:", err);
      if (statusDiv) {
        statusDiv.style.color = '#f87171';
        statusDiv.textContent = "❌ Connection failed: " + err.message;
      }
    }
  }

  private applyRemoteBlockChange(bx: number, by: number, bz: number, blockType: BlockType) {
    this.world.setBlock(bx, by, bz, blockType, false, true);
    if (blockType === BlockType.AIR) {
      audio.playBreakSound();
      for (let i = 0; i < 8; i++) {
        const particleGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
        const mat = new THREE.MeshBasicMaterial({ color: 0x808080 });
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.set(bx + 0.5, by + 0.5, bz + 0.5);
        this.scene.add(mesh);
        setTimeout(() => {
          this.scene.remove(mesh);
          particleGeo.dispose();
          mat.dispose();
        }, 800);
      }
    } else {
      audio.playPlaceSound();
    }
  }

  private cleanupLobby() {
    if (this.unsubscribeLobbyListener) {
      this.unsubscribeLobbyListener();
      this.unsubscribeLobbyListener = null;
    }
    if (this.remotePlayer) {
      this.remotePlayer.destroy(this.scene);
      this.remotePlayer = null;
    }
    this.lobbyDocRef = null;
  }

  public update(dt: number) {
    // Smoothly tick remote player mesh interpolation
    if (this.remotePlayer) {
      this.remotePlayer.tick(dt);
    }

    // Sync local player position to Firestore (throttled to once every 150ms to respect quota)
    if (this.lobbyDocRef) {
      const now = performance.now();
      if (now - this.lastPositionSend > 150.0) {
        this.lastPositionSend = now;

        const velocity = (this.player as any).velocity || new THREE.Vector3();
        const isMoving = Math.abs(velocity.x) > 0.05 || Math.abs(velocity.z) > 0.05;

        const posData = [
          parseFloat(this.player.position.x.toFixed(2)),
          parseFloat(this.player.position.y.toFixed(2)),
          parseFloat(this.player.position.z.toFixed(2)),
          parseFloat(this.player.camera.rotation.y.toFixed(2)),
          parseFloat(this.player.camera.rotation.x.toFixed(2)),
          isMoving
        ];

        // Only send if the data has actually changed to save document writes
        const currentDataStr = JSON.stringify(posData);
        if (currentDataStr !== this.lastPositionSentData) {
          this.lastPositionSentData = currentDataStr;

          const updateObj: Record<string, any> = {};
          if (this.isHost) {
            updateObj.hostPos = posData;
            updateObj.hostLastActive = Date.now();
          } else {
            updateObj.guestPos = posData;
            updateObj.guestLastActive = Date.now();
          }

          updateDoc(this.lobbyDocRef, updateObj).catch(err => {
            console.error("Firestore pos sync error:", err);
          });
        }
      }
    }
  }
}
