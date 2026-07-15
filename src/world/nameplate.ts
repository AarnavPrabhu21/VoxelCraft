import * as THREE from 'three';

export interface NameplateData {
  x: number;
  y: number;
  z: number;
  text: string;
  shape: string; // 'square' | 'rectangle' | 'triangle' | 'custom'
  width: number;
  height: number;
  thickness: number;
  angle: number; // yaw angle facing
  textColor?: string;
  bgColor?: string;
}

export class NamePlate {
  public mesh = new THREE.Group();
  public data: NameplateData;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, data: NameplateData) {
    this.scene = scene;
    this.data = data;

    this.buildMesh();
    this.mesh.position.set(data.x + 0.5, data.y + 0.5, data.z + 0.5);
    // Rotate to face the direction placed
    this.mesh.rotation.y = data.angle;
    scene.add(this.mesh);
  }

  private buildMesh() {
    let w = 1.0;
    let h = 1.0;
    let t = 0.15;

    if (this.data.shape === 'rectangle') {
      w = 1.8;
      h = 0.8;
      t = 0.15;
    } else if (this.data.shape === 'triangle') {
      w = 1.2;
      h = 1.0;
      t = 0.15;
    } else if (this.data.shape === 'custom') {
      w = this.data.width;
      h = this.data.height;
      t = this.data.thickness;
    }

    // 1. Create plate geometry based on shape
    let boardGeo: THREE.BufferGeometry;
    
    if (this.data.shape === 'triangle') {
      // Custom triangular prism geometry
      const geom = new THREE.BufferGeometry();
      const vertices = new Float32Array([
        // front face
        0, h / 2, t / 2,      -w / 2, -h / 2, t / 2,     w / 2, -h / 2, t / 2,
        // back face
        0, h / 2, -t / 2,     w / 2, -h / 2, -t / 2,    -w / 2, -h / 2, -t / 2,
        // left side
        0, h / 2, t / 2,      0, h / 2, -t / 2,          -w / 2, -h / 2, -t / 2,
        -w / 2, -h / 2, -t / 2, -w / 2, -h / 2, t / 2,    0, h / 2, t / 2,
        // right side
        0, h / 2, t / 2,      w / 2, -h / 2, t / 2,      w / 2, -h / 2, -t / 2,
        w / 2, -h / 2, -t / 2,  0, h / 2, -t / 2,        0, h / 2, t / 2,
        // bottom side
        -w / 2, -h / 2, t / 2, -w / 2, -h / 2, -t / 2,    w / 2, -h / 2, -t / 2,
        w / 2, -h / 2, -t / 2,   w / 2, -h / 2, t / 2,     -w / 2, -h / 2, t / 2
      ]);

      const uvs = new Float32Array([
        // Front face (Centered UV triangle mapping)
        0.5, 1.0,   0.0, 0.0,   1.0, 0.0,
        // Back face
        0.5, 1.0,   1.0, 0.0,   0.0, 0.0,
        // Left
        0.5, 1.0,   0.5, 0.0,   0.0, 0.0,
        0.0, 0.0,   0.0, 1.0,   0.5, 1.0,
        // Right
        0.5, 1.0,   0.0, 0.0,   0.0, 1.0,
        0.0, 1.0,   0.5, 1.0,   0.5, 1.0,
        // Bottom
        0.0, 1.0,   0.0, 0.0,   1.0, 0.0,
        1.0, 0.0,   1.0, 1.0,   0.0, 1.0
      ]);

      geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geom.computeVertexNormals();
      boardGeo = geom;
    } else {
      boardGeo = new THREE.BoxGeometry(w, h, t);
    }

    // 2. Generate dynamic text canvas texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Background base
    ctx.fillStyle = this.data.bgColor || '#1e1b4b';
    ctx.fillRect(0, 0, 512, 256);

    // Inner wood grain stripes using translucent overlay accents
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let i = 20; i < 256; i += 40) {
      ctx.fillRect(0, i + (Math.random() - 0.5) * 6, 512, 6);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let i = 40; i < 256; i += 40) {
      ctx.fillRect(0, i + (Math.random() - 0.5) * 6, 512, 4);
    }

    // Border (Luxury Gold Metallic border frame)
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 236);

    // Gold corner dots
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(24, 24, 6, 0, Math.PI * 2);
    ctx.arc(488, 24, 6, 0, Math.PI * 2);
    ctx.arc(24, 232, 6, 0, Math.PI * 2);
    ctx.arc(488, 232, 6, 0, Math.PI * 2);
    ctx.fill();

    // Text rendering with drop shadow
    ctx.font = 'bold 36px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillText(this.data.text, 256 + 3, 128 + 3);

    // Front color
    ctx.fillStyle = this.data.textColor || '#ffffff';
    ctx.fillText(this.data.text, 256, 128);

    const textTex = new THREE.CanvasTexture(canvas);
    textTex.colorSpace = THREE.SRGBColorSpace;
    textTex.needsUpdate = true;

    // Materials
    const borderMat = new THREE.MeshLambertMaterial({ color: 0x4f46e5 }); // Indigo base borders
    const faceMat = new THREE.MeshBasicMaterial({ map: textTex });

    let mesh: THREE.Mesh;
    if (this.data.shape === 'triangle') {
      mesh = new THREE.Mesh(boardGeo, faceMat);
    } else {
      const materials = [
        borderMat, // right
        borderMat, // left
        borderMat, // top
        borderMat, // bottom
        faceMat,   // front
        faceMat    // back
      ];
      mesh = new THREE.Mesh(boardGeo, materials);
    }

    this.mesh.add(mesh);

    // Hanging connection cylinder rods at top
    const rodGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.4);
    const rodMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    
    const leftRod = new THREE.Mesh(rodGeo, rodMat);
    leftRod.position.set(-w / 3, h / 2 + 0.2, 0);
    this.mesh.add(leftRod);

    const rightRod = new THREE.Mesh(rodGeo, rodMat);
    rightRod.position.set(w / 3, h / 2 + 0.2, 0);
    this.mesh.add(rightRod);
  }

  public dispose() {
    this.scene.remove(this.mesh);
    this.mesh.traverse((child: any) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m: any) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }
}
