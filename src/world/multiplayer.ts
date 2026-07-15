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

  public targetPosition = new THREE.Vector3();
  public targetRotY = 0;
  public targetRotX = 0;
  public isMoving = false;

  constructor(scene: THREE.Scene) {
    this.buildMesh();
    scene.add(this.mesh);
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
    this.mesh.position.lerp(this.targetPosition, 0.25);
    this.position.copy(this.mesh.position);

    this.mesh.rotation.y += (this.targetRotY - this.mesh.rotation.y) * 0.25;
    this.head.rotation.x += (this.targetRotX - this.head.rotation.x) * 0.25;

    if (this.isMoving) {
      const t = performance.now() * 0.012;
      this.leftLeg.rotation.x = Math.sin(t) * 0.55;
      this.rightLeg.rotation.x = -Math.sin(t) * 0.55;
      this.leftArm.rotation.x = -Math.sin(t) * 0.55;
      this.rightArm.rotation.x = Math.sin(t) * 0.55;
    } else {
      this.leftLeg.rotation.x += (0 - this.leftLeg.rotation.x) * 0.25;
      this.rightLeg.rotation.x += (0 - this.rightLeg.rotation.x) * 0.25;
      this.leftArm.rotation.x += (0 - this.leftArm.rotation.x) * 0.25;
      this.rightArm.rotation.x += (0 - this.rightArm.rotation.x) * 0.25;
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
  private ui: any;
  private onWorldSync: (seed: number, modifiedBlocksRecord: Record<string, number>) => void;

  public isHost = false;
  public serverCode = '';
  public remotePlayer: RemotePlayer | null = null;

  private client: any = null;
  private clientId = '';
  private topic = '';
  
  private isConnected = false;
  private lastPositionSend = 0;
  private connectionTimeout: any = null;
  private pingInterval: any = null;

  constructor(
    scene: THREE.Scene,
    world: World,
    player: Player,
    _zombies: Zombie[],
    _villagers: Villager[],
    loginUI: any,
    ui: any,
    onWorldSync: (seed: number, modifiedBlocksRecord: Record<string, number>) => void
  ) {
    this.scene = scene;
    this.world = world;
    this.player = player;
    this.loginUI = loginUI;
    this.ui = ui;
    this.onWorldSync = onWorldSync;

    this.clientId = 'player-' + Math.floor(Math.random() * 1000000).toString(16);
    this.setupUI();
    this.checkUrlParams();
  }

  private setupUI() {
    document.getElementById('multiplayer-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      document.getElementById('multiplayer-modal')?.classList.add('active');
    });

    document.getElementById('close-multiplayer-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      document.getElementById('multiplayer-modal')?.classList.remove('active');
    });

    document.getElementById('host-game-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      this.startHost();
    });

    document.getElementById('join-game-submit-btn')?.addEventListener('click', () => {
      audio.playClickSound();
      const input = document.getElementById('join-code-input') as HTMLInputElement;
      if (input && input.value.trim().length > 0) {
        this.startGuest(input.value.trim());
      }
    });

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
    this.publish({
      type: 'block',
      data: [x, y, z, type]
    });
  }

  public sendChatMessage(senderName: string, text: string) {
    this.publish({
      type: 'chat',
      senderName: senderName,
      text: text
    });
  }

  private publish(payload: any) {
    if (this.client && this.client.connected) {
      payload.sender = this.clientId;
      this.client.publish(this.topic, JSON.stringify(payload));
    }
  }

  private connectMQTT(roomCode: string, onOpen: () => void, onError: (err: string) => void) {
    this.cleanupLobby();

    this.topic = `voxelcraft/rooms/${roomCode}`;
    const mqtt = (window as any).mqtt;
    if (!mqtt) {
      onError("MQTT script load failed.");
      return;
    }

    console.log(`[Multiplayer] Connecting to global MQTT broker on topic: ${this.topic}`);
    this.client = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
      clientId: this.clientId,
      clean: true,
      connectTimeout: 5000,
      reconnectPeriod: 2000
    });

    this.client.on('connect', () => {
      console.log("[Multiplayer] MQTT Connected successfully.");
      this.client.subscribe(this.topic, (err: any) => {
        if (!err) {
          onOpen();
        } else {
          onError("Topic subscription failed.");
        }
      });
    });

    this.client.on('error', (err: any) => {
      console.error("[Multiplayer] MQTT Error:", err);
      onError("Broker connection failed.");
    });

    this.client.on('message', (_topic: string, message: any) => {
      try {
        const msg = JSON.parse(message.toString());
        if (msg.sender === this.clientId) return; // Skip echo of our own messages
        this.handleMessage(msg);
      } catch (err) {
        console.error("[Multiplayer] Message parse error:", err);
      }
    });

    this.client.on('close', () => {
      console.log("[Multiplayer] MQTT Connection closed.");
    });
  }

  private startHost() {
    const serverCode = Math.floor(10000 + Math.random() * 90000).toString();
    this.serverCode = serverCode;
    this.isHost = true;
    this.isConnected = false;

    const codeDisplay = document.getElementById('server-code-display');
    if (codeDisplay) codeDisplay.textContent = serverCode;

    const hostDetails = document.getElementById('host-details');
    if (hostDetails) hostDetails.style.display = 'block';

    const connStatus = document.getElementById('connection-status');
    if (connStatus) connStatus.textContent = "Connecting to global relay...";

    this.connectMQTT(serverCode,
      () => {
        if (connStatus) connStatus.textContent = "✅ Server ready! Waiting for guest... (Code: " + serverCode + ")";
        this.loginUI.showToast("🏡 Cloud lobby hosted successfully!", "success", 2000);

        this.pingInterval = setInterval(() => {
          if (!this.isConnected) {
            this.publish({ type: 'host_ping' });
          }
        }, 1000);
      },
      (err) => {
        if (connStatus) connStatus.textContent = "❌ Failed: " + err;
      }
    );
  }

  private startGuest(code: string) {
    const statusDiv = document.getElementById('join-status');
    if (statusDiv) {
      statusDiv.style.display = 'block';
      statusDiv.style.color = '#facc15';
      statusDiv.textContent = "Connecting to server " + code + "...";
    }
    this.isHost = false;
    this.isConnected = false;

    this.connectionTimeout = setTimeout(() => {
      if (!this.isConnected) {
        if (statusDiv) {
          statusDiv.style.color = '#f87171';
          statusDiv.textContent = "❌ Connection timed out. Make sure Host has clicked 'Host New Game'!";
        }
        document.exitPointerLock();
        this.cleanupLobby();
      }
    }, 15000);

    // Request pointer lock synchronously on direct click gesture
    document.body.requestPointerLock();

    this.connectMQTT(code,
      () => {
        this.publish({ type: 'guest_ping' });
      },
      (err) => {
        if (statusDiv) {
          statusDiv.style.color = '#f87171';
          statusDiv.textContent = "❌ Failed: " + err;
        }
        document.exitPointerLock();
      }
    );
  }

  private handleMessage(msg: any) {
    const connStatus = document.getElementById('connection-status');

    if (msg.type === 'host_ping' && !this.isHost && !this.isConnected) {
      this.publish({ type: 'guest_ping' });
    }
    else if (msg.type === 'guest_ping' && this.isHost && !this.isConnected) {
      this.isConnected = true;
      clearInterval(this.pingInterval);

      this.loginUI.showToast("👥 Guest joined! Click screen to lock mouse.", "success", 5000);
      if (connStatus) connStatus.textContent = "👥 Connected with Player!";
      
      // Update UI title and play buttons
      const menuTitle = document.getElementById('menu-title');
      if (menuTitle) menuTitle.innerText = "Multiplayer Game Ready!";
      const playBtn = document.getElementById('play-btn');
      if (playBtn) playBtn.innerText = "Resume Game & Play";

      document.getElementById('multiplayer-modal')?.classList.remove('active');
      
      // Properly hide pause menu using UI lock manager so hotkeys / inventory reactivate
      this.ui.setLockStatus(true);
      this.player.isLocked = true;
      document.body.requestPointerLock();

      const blocksRecord: Record<string, number> = {};
      this.world.modifiedBlocks.forEach((val, key) => {
        blocksRecord[key] = val;
      });

      this.publish({
        type: 'sync',
        seed: this.world.seed,
        blocks: blocksRecord
      });
    }
    else if (msg.type === 'sync' && !this.isHost && !this.isConnected) {
      this.isConnected = true;
      if (this.connectionTimeout) {
        clearTimeout(this.connectionTimeout);
        this.connectionTimeout = null;
      }

      this.loginUI.showToast("🌍 Synchronizing world with Host...", "info");
      this.onWorldSync(msg.seed, msg.blocks);

      document.getElementById('multiplayer-modal')?.classList.remove('active');
      
      // Properly hide pause menu using UI lock manager so hotkeys / inventory reactivate
      this.ui.setLockStatus(true);
      this.player.isLocked = true;
      document.body.requestPointerLock();
    }
    else if (msg.type === 'pos') {
      const [x, y, z, rotY, rotX, isMoving] = msg.data;
      if (!this.remotePlayer) {
        this.remotePlayer = new RemotePlayer(this.scene);
        this.remotePlayer.targetPosition.set(x, y, z);
        this.remotePlayer.mesh.position.set(x, y, z);

        if (!this.isHost) {
          this.player.teleport(x, y + 2, z);
          this.loginUI.showToast("⚡ Teleported to Host's location!", "success", 3000);
        }
      }
      this.remotePlayer.update(new THREE.Vector3(x, y, z), rotY, rotX, isMoving);
    }
    else if (msg.type === 'block') {
      const [bx, by, bz, blockType] = msg.data;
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
    else if (msg.type === 'chat') {
      const event = new CustomEvent('mp-chat-message', {
        detail: { sender: msg.senderName || 'Friend', text: msg.text }
      });
      window.dispatchEvent(event);
    }
    else if (msg.type === 'disconnected') {
      this.loginUI.showToast("🔌 Friend disconnected.", "error");
      this.cleanupLobby();
    }
  }

  private cleanupLobby() {
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.remotePlayer) {
      this.remotePlayer.destroy(this.scene);
      this.remotePlayer = null;
    }
    if (this.client) {
      try {
        this.publish({ type: 'disconnected' });
        this.client.end();
      } catch (_e) {}
      this.client = null;
    }
    this.isConnected = false;
  }

  public update(dt: number) {
    if (this.remotePlayer) {
      this.remotePlayer.tick(dt);
    }

    if (this.client && this.client.connected && this.isConnected) {
      const now = performance.now();
      if (now - this.lastPositionSend > 40.0) { // 25 updates per second
        this.lastPositionSend = now;

        const velocity = (this.player as any).velocity || new THREE.Vector3();
        const isMoving = Math.abs(velocity.x) > 0.05 || Math.abs(velocity.z) > 0.05;

        this.publish({
          type: 'pos',
          data: [
            parseFloat(this.player.position.x.toFixed(2)),
            parseFloat(this.player.position.y.toFixed(2)),
            parseFloat(this.player.position.z.toFixed(2)),
            parseFloat(this.player.camera.rotation.y.toFixed(2)),
            parseFloat(this.player.camera.rotation.x.toFixed(2)),
            isMoving
          ]
        });
      }
    }
  }
}
