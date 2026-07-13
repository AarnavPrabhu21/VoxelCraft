import * as THREE from 'three';
import { World } from './world';
import { Player } from '../player/player';
import { BlockType } from './block';
import { Zombie } from './zombie';
import { Villager } from './villager';
import { audio } from '../audio/audio';

export class RemotePlayer {
  public mesh = new THREE.Group();
  public position = new THREE.Vector3();
  
  private head!: THREE.Mesh;
  private torso!: THREE.Mesh;
  private leftArm!: THREE.Group;
  private rightArm!: THREE.Group;
  private leftLeg!: THREE.Group;
  private rightLeg!: THREE.Group;

  constructor(scene: THREE.Scene) {
    this.buildMesh();
    scene.add(this.mesh);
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
    this.position.copy(pos);
    this.mesh.position.copy(pos);
    this.mesh.rotation.y = rotY;
    this.head.rotation.x = rotX;

    // Leg/Arm swing animation if moving
    if (isMoving) {
      const t = performance.now() * 0.012;
      this.leftLeg.rotation.x = Math.sin(t) * 0.55;
      this.rightLeg.rotation.x = -Math.sin(t) * 0.55;
      this.leftArm.rotation.x = -Math.sin(t) * 0.55;
      this.rightArm.rotation.x = Math.sin(t) * 0.55;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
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

const peerOptions = {
  debug: 2,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun3.l.google.com:19302' },
      { urls: 'stun:stun4.l.google.com:19302' },
      // Free TURN servers for NAT traversal (critical for cross-network play)
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ]
  }
};

export class MultiplayerManager {
  private scene: THREE.Scene;
  private world: World;
  private player: Player;
  private loginUI: any;
  private onWorldSync: (seed: number, modifiedBlocksRecord: Record<string, number>) => void;
  private connectionTimeout: any = null;

  public peer: any = null;
  public conn: any = null;
  public isHost = false;
  public serverCode = '';
  public remotePlayer: RemotePlayer | null = null;
  private lastSendTime = 0;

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

  public sendBlockChange(x: number, y: number, z: number, type: BlockType) {
    if (this.conn && this.conn.open) {
      this.conn.send({
        type: 'block',
        data: [x, y, z, type]
      });
    }
  }

  private startHost() {
    const serverCode = Math.floor(10000 + Math.random() * 90000).toString();
    this.serverCode = serverCode;
    this.isHost = true;

    const codeDisplay = document.getElementById('server-code-display');
    if (codeDisplay) codeDisplay.textContent = serverCode;

    const hostDetails = document.getElementById('host-details');
    if (hostDetails) hostDetails.style.display = 'block';

    const connStatus = document.getElementById('connection-status');
    if (connStatus) connStatus.textContent = "Connecting to PeerJS server...";

    const Peer = (window as any).Peer;
    if (!Peer) {
      if (connStatus) connStatus.textContent = "❌ PeerJS script not loaded.";
      return;
    }

    // Destroy any previous peer
    if (this.peer) {
      try { this.peer.destroy(); } catch (_e) { /* ignore */ }
    }

    const peerId = 'vxc-' + serverCode;
    console.log('🟢 HOST: Creating Peer with ID:', peerId);
    this.peer = new Peer(peerId, peerOptions);

    this.peer.on('open', (id: string) => {
      console.log('🟢 HOST: Peer opened successfully with ID:', id);
      if (connStatus) connStatus.textContent = "✅ Server ready! Waiting for players... (Code: " + serverCode + ")";
    });

    this.peer.on('error', (err: any) => {
      console.error('🔴 HOST: PeerJS Error:', err.type, err);
      if (err.type === 'unavailable-id') {
        if (connStatus) connStatus.textContent = "❌ Code already in use. Please Host again.";
      } else {
        if (connStatus) connStatus.textContent = "❌ Connection error: " + err.type;
      }
    });

    this.peer.on('connection', (conn: any) => {
      console.log('🟢 HOST: Incoming connection from Guest!', conn.peer);
      this.conn = conn;
      this.setupConnectionHandlers(conn);
    });

    this.peer.on('disconnected', () => {
      console.warn('🟡 HOST: Disconnected from signaling server. Attempting reconnect...');
      if (connStatus) connStatus.textContent = "⚠️ Reconnecting to server...";
      try { this.peer.reconnect(); } catch (_e) { /* ignore */ }
    });
  }

  private startGuest(code: string) {
    const statusDiv = document.getElementById('join-status');
    if (statusDiv) {
      statusDiv.style.display = 'block';
      statusDiv.style.color = '#facc15';
      statusDiv.textContent = "Connecting to Host server " + code + "...";
    }

    const Peer = (window as any).Peer;
    if (!Peer) {
      if (statusDiv) statusDiv.textContent = "❌ PeerJS script not loaded.";
      return;
    }

    // If connection was already pending, clean it up
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_e) { /* ignore */ }
    }

    console.log('🔵 GUEST: Creating anonymous Peer...');
    this.peer = new Peer(peerOptions);
    this.isHost = false;

    let retryCount = 0;
    const maxRetries = 3;

    const attemptConnect = () => {
      const targetId = 'vxc-' + code;
      console.log(`🔵 GUEST: Attempting connection to ${targetId} (attempt ${retryCount + 1}/${maxRetries})...`);
      if (statusDiv) {
        statusDiv.style.color = '#facc15';
        statusDiv.textContent = `Connecting to Host ${code}... (attempt ${retryCount + 1}/${maxRetries})`;
      }

      const conn = this.peer.connect(targetId);
      this.conn = conn;

      // Set a connection timeout (20 seconds per attempt)
      this.connectionTimeout = setTimeout(() => {
        if (this.conn && !this.conn.open) {
          retryCount++;
          console.warn(`🟡 GUEST: Connection attempt ${retryCount} timed out.`);
          
          if (retryCount < maxRetries) {
            console.log('🔵 GUEST: Retrying connection...');
            try { this.conn.close(); } catch (_e) { /* ignore */ }
            this.conn = null;
            attemptConnect();
          } else {
            console.error('🔴 GUEST: All connection attempts failed.');
            if (statusDiv) {
              statusDiv.style.color = '#f87171';
              statusDiv.textContent = "❌ Connection timed out after " + maxRetries + " attempts. Ensure the Host has started the game and shared the correct code.";
            }
            try { this.conn.close(); } catch (_e) { /* ignore */ }
            this.conn = null;
          }
        }
      }, 20000);

      this.setupConnectionHandlers(conn);
    };

    this.peer.on('open', (id: string) => {
      console.log('🔵 GUEST: Peer opened with ID:', id);
      attemptConnect();
    });

    this.peer.on('error', (err: any) => {
      console.error('🔴 GUEST: PeerJS Error:', err.type, err);
      if (statusDiv) {
        statusDiv.style.color = '#f87171';
        if (err.type === 'peer-unavailable') {
          retryCount++;
          if (retryCount < maxRetries) {
            console.log('🔵 GUEST: Host not found, retrying in 3 seconds...');
            statusDiv.textContent = `Host not found. Retrying in 3s... (attempt ${retryCount + 1}/${maxRetries})`;
            setTimeout(() => attemptConnect(), 3000);
          } else {
            statusDiv.textContent = "❌ Host not found after " + maxRetries + " attempts. Ensure Host has started and shared the correct 5-digit code!";
          }
        } else {
          statusDiv.textContent = "❌ Connection failed: " + err.type;
        }
      }
    });

    this.peer.on('disconnected', () => {
      console.warn('🟡 GUEST: Disconnected from signaling server. Attempting reconnect...');
      try { this.peer.reconnect(); } catch (_e) { /* ignore */ }
    });
  }

  private setupConnectionHandlers(conn: any) {
    const statusDiv = document.getElementById('join-status');
    const connStatus = document.getElementById('connection-status');

    const handleOpen = () => {
      if (this.connectionTimeout) {
        clearTimeout(this.connectionTimeout);
        this.connectionTimeout = null;
      }

      document.getElementById('multiplayer-modal')?.classList.remove('active');
      this.loginUI.showToast("👥 Connected to multiplayer game!", "success");

      const menuOverlay = document.getElementById('menu-overlay');
      if (menuOverlay) menuOverlay.style.display = 'none';
      this.player.isLocked = true;
      document.body.requestPointerLock();

      if (this.isHost) {
        // Send seed and modified blocks
        const blocksRecord: Record<string, number> = {};
        this.world.modifiedBlocks.forEach((val, key) => {
          blocksRecord[key] = val;
        });

        conn.send({
          type: 'sync',
          seed: this.world.seed,
          blocks: blocksRecord
        });

        if (connStatus) connStatus.textContent = "👥 Connected with Player!";
      } else {
        if (statusDiv) statusDiv.textContent = "👥 Connected!";
      }
    };

    if (conn.open) {
      handleOpen();
    } else {
      conn.on('open', handleOpen);
    }

    conn.on('data', (data: any) => {
      if (!data) return;

      if (data.type !== 'pos') {
        console.log("📡 Multiplayer Data Package Received:", data.type, data);
      }

      if (data.type === 'sync') {
        this.loginUI.showToast("🌍 Synchronizing world with Host...", "info");
        this.onWorldSync(data.seed, data.blocks);
      } 
      else if (data.type === 'pos') {
        const [x, y, z, rotY, rotX, isMoving] = data.data;
        if (!this.remotePlayer) {
          this.remotePlayer = new RemotePlayer(this.scene);
          
          // Auto-teleport Guest to Host's coordinates upon initial join to prevent spawning far away
          if (!this.isHost) {
            console.log("👥 First Host position packet received. Teleporting Guest to Host coordinates:", x, y, z);
            this.player.teleport(x, y + 2, z);
            this.loginUI.showToast("⚡ Teleported to Host's location!", "success", 3000);
          }
        }
        this.remotePlayer.update(new THREE.Vector3(x, y, z), rotY, rotX, isMoving);
      } 
      else if (data.type === 'block') {
        const [bx, by, bz, blockType] = data.data;
        this.world.setBlock(bx, by, bz, blockType, false, true);
        if (blockType === BlockType.AIR) {
          audio.playBreakSound();
          for (let i = 0; i < 8; i++) {
            // Spawn break particles locally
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
    });

    conn.on('close', () => {
      this.loginUI.showToast("🔌 Remote player disconnected.", "error");
      if (this.remotePlayer) {
        this.remotePlayer.destroy(this.scene);
        this.remotePlayer = null;
      }
      this.conn = null;
    });
  }

  public update(_dt: number) {
    if (this.conn && this.conn.open) {
      const now = performance.now();
      if (now - this.lastSendTime > 40.0) { // 25 times per second
        this.lastSendTime = now;

        const velocity = (this.player as any).velocity || new THREE.Vector3();
        const isMoving = Math.abs(velocity.x) > 0.05 || Math.abs(velocity.z) > 0.05;

        this.conn.send({
          type: 'pos',
          data: [
            this.player.position.x,
            this.player.position.y,
            this.player.position.z,
            this.player.camera.rotation.y,
            this.player.camera.rotation.x,
            isMoving
          ]
        });
      }
    }
  }
}
