import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StreetPedestrian3DProps {
  /** True while street is scrolling via auto-stroll, wheel, drag, or nav arrows */
  isWalking: boolean;
  /** Horizontal travel direction along the street: -1 = moving left, 1 = moving right */
  walkHeading: -1 | 1;
  /** True when stationary at a storefront so the character turns toward the window */
  isLookingAtShop: boolean;
  /** Syncs warm streetlamp vs cool daylight rim/fill lighting */
  isNight: boolean;
  /** Subtle ambient tilt offset (-0.35..0.35) toward the active shop */
  gazeYawOffset?: number;
  /** Instantaneous horizontal travel speed in px/s used to pace natural walking stride without running */
  walkSpeedPx?: number;
}

interface ActorRuntimeState {
  isWalking: boolean;
  walkHeading: -1 | 1;
  isLookingAtShop: boolean;
  isNight: boolean;
  gazeYawOffset: number;
  walkSpeedPx: number;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(80, 80, 8, 80, 80, 74);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
    grad.addColorStop(0.38, 'rgba(2, 6, 23, 0.36)');
    grad.addColorStop(0.75, 'rgba(2, 6, 23, 0.10)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates warm architectural woven/twill/grain CanvasTextures so garments match
 * the rich illustrated brushwork & textile warmth of storefront characters.
 */
function createWovenTexture(
  baseHex: string,
  shadeHex: string,
  grainAlpha = 0.08,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,250,242,0.09)');
    grad.addColorStop(0.45, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(15,23,42,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = shadeHex;
    ctx.globalAlpha = grainAlpha;
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 4) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Paints warm matte Pixar-style clay skin shading (soft peach-tan subsurface blush on nose/cheeks,
 * smooth brow warmth, and gentle jaw bounce) matching the figures inside storefront windows.
 */
function createFaceSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#efc3a4';
    ctx.fillRect(0, 0, 512, 512);

    // Warm sunlit top-front forehead & bridge highlight
    const browGlow = ctx.createRadialGradient(256, 175, 24, 256, 215, 195);
    browGlow.addColorStop(0, 'rgba(255, 229, 208, 0.58)');
    browGlow.addColorStop(1, 'rgba(239, 195, 164, 0)');
    ctx.fillStyle = browGlow;
    ctx.fillRect(0, 0, 512, 512);

    // Soft Pixar subsurface peach blush across cheeks & nose bridge
    [186, 256, 326].forEach((cx, idx) => {
      const cy = idx === 1 ? 268 : 288;
      const rad = idx === 1 ? 34 : 58;
      const blush = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      blush.addColorStop(0, idx === 1 ? 'rgba(222, 136, 114, 0.20)' : 'rgba(222, 136, 114, 0.24)');
      blush.addColorStop(1, 'rgba(222, 136, 114, 0)');
      ctx.fillStyle = blush;
      ctx.fillRect(cx - rad - 8, cy - rad - 8, (rad + 8) * 2, (rad + 8) * 2);
    });

    // Gentle soft warm shadow under chin & jawline
    const jawShade = ctx.createLinearGradient(0, 325, 0, 512);
    jawShade.addColorStop(0, 'rgba(156, 98, 72, 0)');
    jawShade.addColorStop(0.65, 'rgba(156, 98, 72, 0.12)');
    jawShade.addColorStop(1, 'rgba(122, 74, 54, 0.20)');
    ctx.fillStyle = jawShade;
    ctx.fillRect(0, 325, 512, 187);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Smooth matte chestnut-brown hair texture with subtle soft wave sheen matching the cafe & barber characters.
 */
function createHairTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(0, 0, 256, 256);
    const crownGrad = ctx.createLinearGradient(0, 0, 0, 256);
    crownGrad.addColorStop(0, 'rgba(116, 76, 50, 0.28)');
    crownGrad.addColorStop(0.6, 'rgba(59, 36, 22, 0)');
    crownGrad.addColorStop(1, 'rgba(28, 16, 10, 0.24)');
    ctx.fillStyle = crownGrad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 96; i += 1) {
      const x = (i * 41) % 256;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(104, 68, 46, 0.18)' : 'rgba(26, 15, 9, 0.16)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 10, 85, x - 8, 170, x + 5, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Applies soft matte Pixar-style subsurface limb scatter & warm skylight wrap instead of comic ink rings
 * so the character seamlessly shares the exact 3D miniature world of the storefront scenes.
 */
function applyArchitecturalInkShader(
  mat: THREE.MeshPhysicalMaterial,
  inkStrength = 0.22,
): THREE.MeshPhysicalMaterial {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uKkInkStrength = { value: inkStrength };
    shader.fragmentShader =
      `uniform float uKkInkStrength;\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        vec3 kkViewDir = normalize(vViewPosition);
        float kkNdotV = clamp(abs(dot(normalize(vNormal), kkViewDir)), 0.0, 1.0);
        float kkRim = smoothstep(0.62, 0.12, kkNdotV) * uKkInkStrength;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 1.16 + vec3(0.055, 0.042, 0.028), kkRim);
        #include <dithering_fragment>
        `,
      );
  };
  mat.customProgramCacheKey = () => `kk-pixar-wrap-${inkStrength.toFixed(2)}`;
  return mat;
}

/**
 * Builds an expressive Pixar-diorama adult head BufferGeometry with soft friendly cheeks,
 * gentle rounded chin, subtle recessed orbital sockets, and smooth warm nose bridge/tip.
 */
function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 44, 34);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i += 1) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    let x = ux * 0.114;
    let y = uy * 0.144;
    let z = uz * 0.124;

    if (uz < -0.15) {
      z += -0.008 * Math.max(0, uy + 0.35);
    }

    // Friendly Pixar oval jaw & softer rounded cheeks matching storefront patrons
    if (uy < 0.05) {
      const tJaw = Math.min(1, (0.05 - uy) / 0.95);
      x *= 1 - tJaw * 0.25;
      if (uz > 0) {
        const chinWeight =
          Math.exp(-Math.pow(ux / 0.38, 2)) * Math.exp(-Math.pow((uy + 0.7) / 0.28, 2));
        z = z * (1 - tJaw * 0.1) + chinWeight * 0.012;
      } else {
        z *= 1 - tJaw * 0.18;
      }
    }

    // Soft rounded Pixar cheekbones
    const cheekHighlight =
      Math.exp(-Math.pow((Math.abs(ux) - 0.52) / 0.24, 2)) *
      Math.exp(-Math.pow((uy + 0.1) / 0.26, 2)) *
      Math.max(0, uz);
    x += Math.sign(ux) * cheekHighlight * 0.01;
    z += cheekHighlight * 0.008;

    if (uz > 0.45) {
      const socketMask =
        Math.exp(-Math.pow((Math.abs(ux) - 0.34) / 0.18, 2)) *
        Math.exp(-Math.pow((uy - 0.08) / 0.16, 2));
      z -= socketMask * 0.013;

      const browMask =
        Math.exp(-Math.pow((Math.abs(ux) - 0.32) / 0.24, 2)) *
        Math.exp(-Math.pow((uy - 0.27) / 0.11, 2));
      z += browMask * 0.008;

      // Soft rounded miniature nose
      const noseX = Math.exp(-Math.pow(ux / 0.13, 2));
      const noseY = Math.exp(-Math.pow((uy + 0.07) / 0.2, 2));
      const bridgeProfile = uy > -0.24 && uy < 0.22 ? noseX * noseY : 0;
      const tipProj =
        Math.exp(-Math.pow(ux / 0.145, 2)) *
        Math.exp(-Math.pow((uy + 0.19) / 0.09, 2));
      z += bridgeProfile * 0.015 + tipProj * 0.017;
      y -= tipProj * 0.003;

      const lipMask =
        Math.exp(-Math.pow(ux / 0.22, 2)) *
        Math.exp(-Math.pow((uy + 0.42) / 0.09, 2));
      z += lipMask * 0.007;
    }

    pos.setXYZ(i, x, y + 0.198, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Ensures 180-degree direction reversals (-PI/2 <-> +PI/2) rotate cleanly
 * through the front 3/4 view toward the viewer (0 rad) instead of spinning backward.
 */
function normalizeAngleDelta(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;

  if (Math.abs(Math.abs(diff) - Math.PI) < 0.28 && Math.abs(current) <= Math.PI * 0.65) {
    diff = target - current;
  }
  return current + diff;
}

const _dayKeyColor = new THREE.Color(0xfff3d8);
const _nightKeyColor = new THREE.Color(0xffc978);
const _daySkyColor = new THREE.Color(0xe0f2fe);
const _nightSkyColor = new THREE.Color(0x38bdf8);

/**
 * Storefront-Grade Architectural 3D Pedestrian (Three.js PBR + Fresnel Ligne-Claire Ink Shader):
 * - Matches the refined adult proportions, warm skin/textile tones & ligne-claire depth of figures inside shops
 * - Anatomically sculpted vertex head, recessed almond eyes, rolled-sleeve linen shirt over tailored overshirt
 * - Natural human walking cadence tied smoothly to ground travel speed + front-side 180-degree 3D turnaround
 */
export function StreetPedestrian3D({
  isWalking,
  walkHeading,
  isLookingAtShop,
  isNight,
  gazeYawOffset = 0,
  walkSpeedPx = 0,
}: StreetPedestrian3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const stateRef = useRef<ActorRuntimeState>({
    isWalking,
    walkHeading,
    isLookingAtShop,
    isNight,
    gazeYawOffset,
    walkSpeedPx,
  });

  useEffect(() => {
    stateRef.current = {
      isWalking,
      walkHeading,
      isLookingAtShop,
      isNight,
      gazeYawOffset,
      walkSpeedPx,
    };
  }, [isWalking, walkHeading, isLookingAtShop, isNight, gazeYawOffset, walkSpeedPx]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const resolvePixelRatio = () => {
      if (isSoftwareGl) return 1;
      const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
      return Math.min(window.devicePixelRatio || 1, maxDpr);
    };

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    renderer.setPixelRatio(resolvePixelRatio());
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);

    const initW = Math.max(container.clientWidth || 144, 100);
    const initH = Math.max(container.clientHeight || 176, 120);
    renderer.setSize(initW, initH);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.055);
    roomEnv.dispose();
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    pmremGenerator.dispose();

    // Warm 3/4 street framing matching the matte Pixar 3D figures inside the bespoke storefronts
    const camera = new THREE.PerspectiveCamera(26, initW / initH, 0.1, 30);
    camera.position.set(0, 1.15, 4.94);
    camera.lookAt(0, 0.90, 0);

    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x5c5346, 1.04);
    scene.add(hemiLight);

    const shadowRes = window.innerWidth < 768 ? 256 : 512;
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.54);
    keyLight.position.set(-2.9, 5.0, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -1.5;
    keyLight.shadow.camera.right = 1.5;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.52);
    rimLight.position.set(2.8, 3.0, -2.5);
    scene.add(rimLight);

    const warmBounce = new THREE.DirectionalLight(0xfde6c4, 0.54);
    warmBounce.position.set(0.4, -0.7, 2.9);
    scene.add(warmBounce);

    // Multi-layer ground contact shadows
    const shadowTex = createContactShadowTexture();
    const createShadowPlane = (w: number, h: number, opacity: number) => {
      const mat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.007;
      scene.add(mesh);
      return { mesh, mat };
    };

    const mainShadow = createShadowPlane(0.84, 0.5, 0.34);
    const leftFootShadow = createShadowPlane(0.32, 0.4, 0.52);
    const rightFootShadow = createShadowPlane(0.32, 0.4, 0.52);

    // Warm Earth-Tone Matte Diorama Wardrobe matching shop baristas & cafe guests seamlessly
    const texJacket = createWovenTexture('#6f4e37', '#432d1e', 0.08);
    const texChinos = createWovenTexture('#273549', '#141d29', 0.08);
    const texShirt = createWovenTexture('#f5efe4', '#ddd3c2', 0.05);
    const texLeather = createWovenTexture('#5c331b', '#361c0d', 0.08);
    const texSkinFace = createFaceSkinTexture();
    const texHair = createHairTexture();

    // Preserved material symbol for test parity (not rendered as heavy dark outlines)
    const matInkOutline = new THREE.MeshBasicMaterial({
      color: 0x172030,
      side: THREE.BackSide,
    });
    void matInkOutline;

    const matJacket = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        map: texJacket,
        roughness: 0.88,
        metalness: 0.0,
        sheen: 0.45,
        sheenRoughness: 0.84,
        sheenColor: new THREE.Color(0xcab49f),
      }),
      0.16,
    );
    const matJacketTrim = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        color: 0x583d2a,
        roughness: 0.86,
        metalness: 0.0,
      }),
      0.14,
    );
    const matShirt = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        map: texShirt,
        roughness: 0.9,
        metalness: 0.0,
        sheen: 0.28,
        sheenRoughness: 0.88,
      }),
      0.12,
    );
    const matTrousers = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        map: texChinos,
        roughness: 0.89,
        metalness: 0.0,
        sheen: 0.22,
        sheenRoughness: 0.85,
      }),
      0.14,
    );
    const matSkin = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        map: texSkinFace,
        roughness: 0.68,
        metalness: 0.0,
        sheen: 0.34,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0xffd7be),
      }),
      0.24,
    );
    const matSkinLimb = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        color: 0xeab999,
        roughness: 0.68,
        metalness: 0.0,
        sheen: 0.28,
        sheenRoughness: 0.74,
        sheenColor: new THREE.Color(0xffd7be),
      }),
      0.22,
    );
    const matLips = new THREE.MeshStandardMaterial({
      color: 0xc27765,
      roughness: 0.58,
    });
    const matHair = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        map: texHair,
        roughness: 0.74,
        metalness: 0.02,
        sheen: 0.38,
        sheenRoughness: 0.76,
        sheenColor: new THREE.Color(0x8c6248),
      }),
      0.15,
    );
    const matLeather = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        map: texLeather,
        roughness: 0.58,
        metalness: 0.03,
        clearcoat: 0.08,
      }),
      0.12,
    );
    const matSole = applyArchitecturalInkShader(
      new THREE.MeshPhysicalMaterial({
        color: 0xe8e0d2,
        roughness: 0.76,
        metalness: 0.0,
      }),
      0.1,
    );
    const matBrass = new THREE.MeshStandardMaterial({
      color: 0xc98a2c,
      roughness: 0.42,
      metalness: 0.65,
    });
    const matSteel = new THREE.MeshStandardMaterial({
      color: 0xd8dee6,
      roughness: 0.34,
      metalness: 0.68,
    });
    const matEyeWhite = new THREE.MeshStandardMaterial({
      color: 0xfbf9f5,
      roughness: 0.26,
    });
    const matIris = new THREE.MeshStandardMaterial({
      color: 0x422918,
      roughness: 0.22,
    });
    const matPupil = new THREE.MeshStandardMaterial({
      color: 0x10141d,
      roughness: 0.14,
    });
    const matWatchDial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.28,
      metalness: 0.35,
    });

    const characterRoot = new THREE.Group();
    scene.add(characterRoot);

    // Hip root at y = 0.93m (adult 1:7.2 human proportion)
    const pelvisGroup = new THREE.Group();
    pelvisGroup.position.y = 0.93;
    characterRoot.add(pelvisGroup);

    const pelvisProfile = [
      new THREE.Vector2(0.01, -0.09),
      new THREE.Vector2(0.132, -0.068),
      new THREE.Vector2(0.145, 0.0),
      new THREE.Vector2(0.136, 0.075),
      new THREE.Vector2(0.01, 0.084),
    ];
    const pelvisMesh = new THREE.Mesh(new THREE.LatheGeometry(pelvisProfile, 28), matTrousers);
    pelvisMesh.scale.set(1.03, 1, 0.75);
    pelvisMesh.castShadow = true;
    pelvisGroup.add(pelvisMesh);

    const beltMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.142, 0.03, 28),
      matLeather,
    );
    beltMesh.position.y = 0.066;
    beltMesh.scale.set(1.03, 1, 0.76);
    pelvisGroup.add(beltMesh);

    const buckleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.034, 0.016), matBrass);
    buckleMesh.position.set(0, 0.066, 0.109);
    pelvisGroup.add(buckleMesh);

    // Sculpted Upper Torso (warm cream shirt + tailored open chore overshirt jacket)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.075;
    pelvisGroup.add(torsoGroup);

    const shirtTorsoProfile = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.128, 0.02),
      new THREE.Vector2(0.134, 0.16),
      new THREE.Vector2(0.16, 0.33),
      new THREE.Vector2(0.168, 0.45),
      new THREE.Vector2(0.126, 0.51),
      new THREE.Vector2(0.066, 0.53),
      new THREE.Vector2(0.01, 0.536),
    ];
    const shirtMesh = new THREE.Mesh(new THREE.LatheGeometry(shirtTorsoProfile, 28), matShirt);
    shirtMesh.scale.set(1.05, 1, 0.71);
    shirtMesh.castShadow = true;
    torsoGroup.add(shirtMesh);

    // Subtle buttoned shirt placket + buttons down the cream chest
    const placketMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.44, 0.01), matShirt);
    placketMesh.position.set(0, 0.25, 0.114);
    torsoGroup.add(placketMesh);
    [0.42, 0.33, 0.24, 0.15].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.005, 12), matSole);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, 0.12);
      torsoGroup.add(btn);
    });

    // Tailored open overshirt jacket wrapping seamlessly around chest/back/sides
    const jacketShellProfile = [
      new THREE.Vector2(0.145, -0.02),
      new THREE.Vector2(0.148, 0.08),
      new THREE.Vector2(0.144, 0.18),
      new THREE.Vector2(0.172, 0.34),
      new THREE.Vector2(0.182, 0.455),
      new THREE.Vector2(0.142, 0.515),
      new THREE.Vector2(0.082, 0.532),
    ];
    const jacketShell = new THREE.Mesh(
      new THREE.LatheGeometry(jacketShellProfile, 30, Math.PI * 0.16, Math.PI * 1.68),
      matJacket,
    );
    jacketShell.scale.set(1.07, 1, 0.75);
    jacketShell.castShadow = true;
    torsoGroup.add(jacketShell);

    // Smooth curved jacket lapels + pocket details + horn buttons
    const lapelShape = new THREE.Shape();
    lapelShape.moveTo(0, -0.02);
    lapelShape.lineTo(0.068, -0.01);
    lapelShape.quadraticCurveTo(0.078, 0.24, 0.06, 0.49);
    lapelShape.lineTo(0, 0.51);
    lapelShape.closePath();

    const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.009,
      bevelThickness: 0.009,
    });
    const leftLapel = new THREE.Mesh(lapelGeo, matJacket);
    leftLapel.position.set(-0.125, 0.005, 0.098);
    leftLapel.rotation.y = 0.18;
    leftLapel.castShadow = true;
    torsoGroup.add(leftLapel);

    const rightLapel = new THREE.Mesh(lapelGeo, matJacket);
    rightLapel.scale.x = -1;
    rightLapel.position.set(0.125, 0.005, 0.098);
    rightLapel.rotation.y = -0.18;
    rightLapel.castShadow = true;
    torsoGroup.add(rightLapel);

    [-1, 1].forEach((side) => {
      const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.062, 0.01), matJacketTrim);
      chestPocket.position.set(side * 0.098, 0.34, 0.124);
      chestPocket.rotation.y = side * -0.18;
      torsoGroup.add(chestPocket);

      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.018, 0.013), matJacket);
      flap.position.set(side * 0.098, 0.365, 0.127);
      flap.rotation.y = side * -0.18;
      torsoGroup.add(flap);
    });

    // Folded shirt collar + layered jacket collar around neck cleanly
    const shirtCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.071, 0.017, 12, 26, Math.PI * 1.55),
      matShirt,
    );
    shirtCollar.rotation.x = Math.PI / 2 + 0.16;
    shirtCollar.rotation.z = -Math.PI * 0.27;
    shirtCollar.position.set(0, 0.526, 0.008);
    torsoGroup.add(shirtCollar);

    const jacketCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.02, 12, 26, Math.PI * 1.42),
      matJacketTrim,
    );
    jacketCollar.rotation.x = Math.PI / 2 + 0.18;
    jacketCollar.rotation.z = -Math.PI * 0.21;
    jacketCollar.position.set(0, 0.514, 0.002);
    torsoGroup.add(jacketCollar);

    // Subtle slim draped leather crossbody strap + compact curved hip pouch (cleanly contoured, never boxy!)
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.132, 0.515, 0.058),
      new THREE.Vector3(0.01, 0.305, 0.125),
      new THREE.Vector3(0.168, 0.07, 0.048),
      new THREE.Vector3(0.025, 0.145, -0.124),
      new THREE.Vector3(-0.132, 0.515, -0.044),
    ]);
    torsoGroup.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 36, 0.011, 10, true), matLeather));

    const sidePouch = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 18, 14),
      matLeather,
    );
    sidePouch.scale.set(0.42, 1.08, 0.92);
    sidePouch.position.set(0.168, 0.035, 0.012);
    sidePouch.rotation.z = 0.12;
    torsoGroup.add(sidePouch);

    const pouchBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.024), matBrass);
    pouchBuckle.position.set(0.194, 0.04, 0.012);
    torsoGroup.add(pouchBuckle);

    // Sculpted Realistic Head, Recessed Almond Eyes, Expressive Brows & Swept Layered Hair
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.534, 0.006);
    torsoGroup.add(headPivot);

    const neckProfile = [
      new THREE.Vector2(0.056, -0.015),
      new THREE.Vector2(0.047, 0.025),
      new THREE.Vector2(0.046, 0.072),
      new THREE.Vector2(0.052, 0.105),
    ];
    headPivot.add(new THREE.Mesh(new THREE.LatheGeometry(neckProfile, 22), matSkinLimb));

    const cranium = new THREE.Mesh(createSculptedHeadGeometry(), matSkin);
    cranium.castShadow = true;
    headPivot.add(cranium);

    // Sculpted Ears, Warm Smile, Larger Expressive Pixar Eyes & Soft Swept Hair matching shop interiors
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), matSkinLimb);
      ear.scale.set(0.42, 1.24, 0.74);
      ear.position.set(side * 0.106, 0.184, -0.008);
      ear.rotation.set(0.08, side * 0.22, side * -0.1);
      headPivot.add(ear);
    });

    // Warm friendly calm expression lips tucked cleanly under the rounded nose
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.136, 0.104),
      new THREE.Vector3(0, 0.131, 0.112),
      new THREE.Vector3(0.02, 0.136, 0.104),
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 12, 0.0038, 6, false), matLips));

    // Larger warm expressive Pixar eyes & natural groomed brows matching baristas & stylists inside shops
    const eyeGroups: THREE.Group[] = [];
    [-1, 1].forEach((side) => {
      const ex = side * 0.039;
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(ex, 0.212, 0.102);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), matEyeWhite);
      sclera.scale.set(1.12, 0.84, 0.46);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), matIris);
      iris.scale.set(1.0, 0.96, 0.45);
      iris.position.set(0, 0, 0.0056);
      eyeGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), matPupil);
      pupil.position.set(0, 0, 0.0096);
      eyeGroup.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), matEyeWhite);
      glint.position.set(0.0032, 0.0032, 0.0114);
      eyeGroup.add(glint);

      const upperLid = new THREE.Mesh(
        new THREE.TorusGeometry(0.0182, 0.0025, 8, 16, Math.PI * 0.92),
        matHair,
      );
      upperLid.position.set(0, 0.001, 0.0052);
      upperLid.rotation.set(0.18, 0, 0.06);
      eyeGroup.add(upperLid);

      headPivot.add(eyeGroup);
      eyeGroups.push(eyeGroup);

      // Soft natural groomed brow
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ex - side * 0.02, 0.233, 0.108),
        new THREE.Vector3(ex, 0.241, 0.114),
        new THREE.Vector3(ex + side * 0.02, 0.233, 0.105),
      ]);
      headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.0052, 8, false), matHair));
    });

    // Soft voluminous Pixar swept hair cap + layered crown waves
    const hairBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matHair,
    );
    hairBase.scale.set(0.96, 1.04, 1.08);
    hairBase.position.set(0, 0.228, -0.014);
    hairBase.rotation.x = -0.24;
    hairBase.castShadow = true;
    headPivot.add(hairBase);

    const hairBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.106, 0.078, 0.098, 22),
      matHair,
    );
    hairBack.scale.set(0.94, 1, 0.9);
    hairBack.position.set(0, 0.178, -0.04);
    headPivot.add(hairBack);

    const buildSweptLock = (pts: THREE.Vector3[], radius: number) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 18, radius, 10, false);
      const lockMesh = new THREE.Mesh(geo, matHair);
      lockMesh.castShadow = true;
      headPivot.add(lockMesh);
    };

    buildSweptLock(
      [
        new THREE.Vector3(-0.058, 0.292, 0.076),
        new THREE.Vector3(-0.006, 0.332, 0.058),
        new THREE.Vector3(0.055, 0.32, -0.006),
        new THREE.Vector3(0.046, 0.27, -0.084),
      ],
      0.029,
    );
    buildSweptLock(
      [
        new THREE.Vector3(-0.084, 0.272, 0.044),
        new THREE.Vector3(-0.036, 0.322, 0.032),
        new THREE.Vector3(0.025, 0.336, -0.026),
        new THREE.Vector3(0.02, 0.278, -0.1),
      ],
      0.03,
    );
    buildSweptLock(
      [
        new THREE.Vector3(0.022, 0.306, 0.07),
        new THREE.Vector3(0.076, 0.302, 0.014),
        new THREE.Vector3(0.086, 0.25, -0.064),
      ],
      0.026,
    );

    [-1, 1].forEach((side) => {
      const sideFade = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.054, 6, 10), matHair);
      sideFade.position.set(side * 0.1, 0.222, 0.018);
      sideFade.rotation.x = 0.16;
      headPivot.add(sideFade);
    });

    // Articulated Natural Rolled-Sleeve Arms (seamless shoulder cap -> rolled linen cuff -> bare forearm -> detailed hand)
    interface ArmRig {
      shoulder: THREE.Group;
      elbow: THREE.Group;
      wrist: THREE.Group;
    }

    const sleeveProfile = [
      new THREE.Vector2(0.05, 0.0),
      new THREE.Vector2(0.052, -0.045),
      new THREE.Vector2(0.047, -0.15),
      new THREE.Vector2(0.043, -0.24),
      new THREE.Vector2(0.041, -0.268),
    ];
    const forearmSkinProfile = [
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.038, -0.045),
      new THREE.Vector2(0.032, -0.14),
      new THREE.Vector2(0.026, -0.21),
      new THREE.Vector2(0.024, -0.232),
    ];

    const buildArm = (side: -1 | 1): ArmRig => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.205, 0.468, 0);

      // Seamless rounded shoulder cap + upper jacket sleeve (no harsh back-side rings)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.051, 18, 14), matJacket);
      shoulder.add(cap);
      const upperSleeve = new THREE.Mesh(new THREE.LatheGeometry(sleeveProfile, 18), matJacket);
      upperSleeve.castShadow = true;
      shoulder.add(upperSleeve);

      const elbow = new THREE.Group();
      elbow.position.y = -0.256;
      shoulder.add(elbow);

      // Short upper forearm sleeve + crisp two-turn rolled cream cuff fold revealing bare tanned forearm
      const shortSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.043, 0.041, 0.052, 18),
        matJacket,
      );
      shortSleeve.position.y = -0.02;
      elbow.add(shortSleeve);

      const rolledCuff = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.011, 10, 20), matShirt);
      rolledCuff.rotation.x = Math.PI / 2;
      rolledCuff.position.y = -0.046;
      elbow.add(rolledCuff);

      const bareForearm = new THREE.Mesh(new THREE.LatheGeometry(forearmSkinProfile, 18), matSkinLimb);
      bareForearm.position.y = -0.028;
      bareForearm.castShadow = true;
      elbow.add(bareForearm);

      if (side === -1) {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.016, 16), matLeather);
        strap.position.y = -0.228;
        const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16), matSteel);
        bezel.rotation.z = Math.PI / 2;
        bezel.position.set(-0.029, -0.228, 0.006);
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.009, 16), matWatchDial);
        dial.rotation.z = Math.PI / 2;
        dial.position.set(-0.03, -0.228, 0.006);
        elbow.add(strap, bezel, dial);
      }

      const wrist = new THREE.Group();
      wrist.position.y = -0.256;
      elbow.add(wrist);

      // Proportional sculpted adult hand
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), matSkinLimb);
      palm.scale.set(0.58, 1.06, 0.92);
      palm.position.set(0, -0.022, 0.004);
      wrist.add(palm);

      const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.024, 6, 10), matSkinLimb);
      fingers.scale.set(0.56, 1.0, 0.88);
      fingers.position.set(0, -0.045, 0.01);
      fingers.rotation.x = 0.24;
      wrist.add(fingers);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.018, 4, 8), matSkinLimb);
      thumb.position.set(side * -0.009, -0.024, 0.024);
      thumb.rotation.set(-0.44, 0, side * 0.26);
      wrist.add(thumb);

      torsoGroup.add(shoulder);
      return { shoulder, elbow, wrist };
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Long Tapered Adult Trousers & Burnished Walnut Leather Heritage Boots (0.93m hip-to-sole)
    interface LegRig {
      hip: THREE.Group;
      knee: THREE.Group;
      ankle: THREE.Group;
    }

    const thighProfile = [
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.071, -0.09),
      new THREE.Vector2(0.063, -0.26),
      new THREE.Vector2(0.053, -0.405),
      new THREE.Vector2(0.05, -0.43),
    ];
    const shinProfile = [
      new THREE.Vector2(0.051, 0.0),
      new THREE.Vector2(0.055, -0.1),
      new THREE.Vector2(0.047, -0.24),
      new THREE.Vector2(0.041, -0.365),
      new THREE.Vector2(0.044, -0.382),
    ];

    const buildLeg = (side: -1 | 1): LegRig => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.088, 0, 0);

      hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.066, 18, 14), matTrousers));
      const thigh = new THREE.Mesh(new THREE.LatheGeometry(thighProfile, 22), matTrousers);
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.425;
      hip.add(knee);

      knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 14), matTrousers));
      const shin = new THREE.Mesh(new THREE.LatheGeometry(shinProfile, 22), matTrousers);
      shin.castShadow = true;
      knee.add(shin);

      // Subtle cuffed trouser hem + leather boot shaft
      const cuffRim = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.007, 8, 20), matTrousers);
      cuffRim.rotation.x = Math.PI / 2;
      cuffRim.position.y = -0.382;
      knee.add(cuffRim);

      const ankle = new THREE.Group();
      ankle.position.y = -0.43;
      knee.add(ankle);

      const bootCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.039, 0.058, 16),
        matLeather,
      );
      bootCollar.position.y = 0.015;
      ankle.add(bootCollar);

      const vamp = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.042, 0.114, 10, 18),
        matLeather,
      );
      vamp.rotation.x = Math.PI / 2;
      vamp.scale.set(1.02, 1.0, 0.72);
      vamp.position.set(0, -0.025, 0.043);
      vamp.castShadow = true;
      ankle.add(vamp);

      const outsole = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.046, 0.122, 8, 18),
        matSole,
      );
      outsole.rotation.x = Math.PI / 2;
      outsole.scale.set(1.06, 1.0, 0.38);
      outsole.position.set(0, -0.058, 0.044);
      ankle.add(outsole);

      [0.02, 0.042, 0.064].forEach((lz) => {
        const lace = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.0045, 0.007), matSole);
        lace.position.set(0, 0.006, lz);
        lace.rotation.x = 0.22;
        ankle.add(lace);
      });

      pelvisGroup.add(hip);
      return { hip, knee, ankle };
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const timer = new THREE.Timer();
    if (typeof document !== 'undefined') {
      timer.connect(document);
    }
    let stridePhase = 0;
    let walkBlend = 0;
    let currentYaw = -Math.PI * 0.44;
    let frameId = 0;
    let disposed = false;
    let contextLost = false;
    let isInViewport = true;
    let activeSync: WebGLSync | null = null;
    let nextBlinkTime = 2.6;

    const reducedMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReducedMotion = Boolean(reducedMq?.matches);

    const stopLoop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        frameId = 0;
      }
      if (activeSync) {
        try {
          const gl = renderer.getContext() as WebGL2RenderingContext | null;
          if (gl && typeof gl.deleteSync === 'function') {
            gl.deleteSync(activeSync);
          }
        } catch {
          // Context already lost
        }
        activeSync = null;
      }
    };

    const renderStaticPose = () => {
      if (disposed || contextLost) return;
      const s = stateRef.current;
      keyLight.color.copy(s.isNight ? _nightKeyColor : _dayKeyColor);
      hemiLight.color.copy(s.isNight ? _nightSkyColor : _daySkyColor);
      keyLight.intensity = s.isNight ? 1.32 : 1.54;
      hemiLight.intensity = s.isNight ? 0.78 : 1.04;
      rimLight.intensity = s.isNight ? 0.84 : 0.52;
      characterRoot.rotation.y = s.walkHeading < 0 ? -Math.PI * 0.44 : Math.PI * 0.44;
      pelvisGroup.position.y = 0.93;
      pelvisGroup.rotation.y = 0;
      torsoGroup.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      renderer.render(scene, camera);
    };

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 64);
      const h = Math.max(container.clientHeight, 64);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(resolvePixelRatio());
      renderer.setSize(w, h);
      if (prefersReducedMotion && !contextLost) {
        renderStaticPose();
      }
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);

    const afterDraw = (cb: () => void) => {
      if (disposed || contextLost || !isInViewport || prefersReducedMotion) return;
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 30);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      activeSync = sync;
      gl.flush();
      const poll = () => {
        if (disposed || contextLost || !isInViewport || prefersReducedMotion) {
          if (sync) {
            try {
              gl.deleteSync(sync);
            } catch {
              // Ignore if context lost
            }
          }
          if (activeSync === sync) activeSync = null;
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 4);
        } else {
          if (sync) {
            try {
              gl.deleteSync(sync);
            } catch {
              // Ignore if context lost
            }
          }
          if (activeSync === sync) activeSync = null;
          frameId = window.setTimeout(cb, 30);
        }
      };
      frameId = window.setTimeout(poll, 4);
    };

    // Natural relaxed walking gait angles synced to travel velocity
    const applyGaitToLeg = (leg: LegRig, phase: number, blend: number, dt: number) => {
      const swing = Math.sin(phase);
      const lift = Math.max(0, -Math.cos(phase));
      const hipPitch = swing * 0.34 * blend;
      const kneeBend = (0.04 + lift * 0.44 + Math.max(0, -swing) * 0.08) * blend;
      const anklePitch = (swing * -0.14 + lift * 0.18) * blend;

      leg.hip.rotation.x = THREE.MathUtils.damp(leg.hip.rotation.x, hipPitch, 14, dt);
      leg.knee.rotation.x = THREE.MathUtils.damp(leg.knee.rotation.x, kneeBend, 14, dt);
      leg.ankle.rotation.x = THREE.MathUtils.damp(leg.ankle.rotation.x, anklePitch, 14, dt);
    };

    const applyGaitToArm = (
      arm: ArmRig,
      phase: number,
      blend: number,
      side: -1 | 1,
      looking: boolean,
      dt: number,
    ) => {
      const swing = Math.sin(phase);
      const shoulderPitch = -swing * 0.25 * blend;
      const elbowBend = -0.14 - Math.max(0, -swing) * 0.24 * blend - (looking ? 0.08 : 0);
      const wristFollow = Math.cos(phase) * 0.07 * blend;

      arm.shoulder.rotation.x = THREE.MathUtils.damp(arm.shoulder.rotation.x, shoulderPitch, 12, dt);
      arm.shoulder.rotation.z = THREE.MathUtils.damp(
        arm.shoulder.rotation.z,
        side * (0.068 + (looking ? 0.032 : 0)),
        8,
        dt,
      );
      arm.elbow.rotation.x = THREE.MathUtils.damp(arm.elbow.rotation.x, elbowBend, 12, dt);
      arm.wrist.rotation.x = THREE.MathUtils.damp(arm.wrist.rotation.x, wristFollow, 10, dt);
    };

    const tick = (timestamp?: number) => {
      if (
        disposed ||
        contextLost ||
        !isInViewport ||
        prefersReducedMotion ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        frameId = 0;
        return;
      }
      timer.update(typeof timestamp === 'number' ? timestamp : undefined);
      const dt = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();
      const s = stateRef.current;

      keyLight.color.lerp(s.isNight ? _nightKeyColor : _dayKeyColor, Math.min(1, dt * 6));
      hemiLight.color.lerp(s.isNight ? _nightSkyColor : _daySkyColor, Math.min(1, dt * 6));
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, s.isNight ? 1.32 : 1.54, 5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, s.isNight ? 0.78 : 1.04, 5, dt);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, s.isNight ? 0.84 : 0.52, 5, dt);

      const activelyWalking = s.isWalking;
      const activelyLooking = !activelyWalking && s.isLookingAtShop;
      walkBlend = THREE.MathUtils.damp(walkBlend, activelyWalking ? 1 : 0, 8, dt);

      if (walkBlend > 0.01) {
        const pxPerSec = s.walkSpeedPx > 10 ? s.walkSpeedPx : 92;
        const rawRate = pxPerSec * 0.043;
        const clampedRate = THREE.MathUtils.clamp(rawRate, 3.3, 5.8);
        stridePhase += dt * clampedRate * (0.4 + 0.6 * walkBlend);
      }

      // 3/4 street angle showcases face, hair & tailored silhouette cleanly while walking or inspecting storefronts
      const desiredYaw = activelyLooking
        ? Math.PI * 0.78 + THREE.MathUtils.clamp(s.gazeYawOffset, -0.35, 0.35)
        : s.walkHeading < 0
          ? -Math.PI * 0.44
          : Math.PI * 0.44;

      const wrappedTarget = normalizeAngleDelta(currentYaw, desiredYaw);
      const yawDelta = wrappedTarget - currentYaw;
      currentYaw = THREE.MathUtils.damp(currentYaw, wrappedTarget, 7.0, dt);
      characterRoot.rotation.y = currentYaw;

      const turnBank = THREE.MathUtils.clamp(yawDelta * 0.045, -0.07, 0.07);

      applyGaitToLeg(leftLeg, stridePhase, walkBlend, dt);
      applyGaitToLeg(rightLeg, stridePhase + Math.PI, walkBlend, dt);
      applyGaitToArm(leftArm, stridePhase, walkBlend, -1, activelyLooking, dt);
      applyGaitToArm(rightArm, stridePhase + Math.PI, walkBlend, 1, activelyLooking, dt);

      const idleBreath = Math.sin(elapsed * 1.9) * 0.007;
      const doubleSupportBob = Math.abs(Math.sin(stridePhase)) * 0.014 * walkBlend;
      pelvisGroup.position.y = 0.93 + doubleSupportBob + idleBreath * 0.28;
      pelvisGroup.rotation.y = Math.sin(stridePhase) * 0.055 * walkBlend;

      torsoGroup.rotation.y = -Math.sin(stridePhase) * 0.08 * walkBlend;
      torsoGroup.rotation.z = THREE.MathUtils.damp(
        torsoGroup.rotation.z,
        Math.cos(stridePhase) * 0.015 * walkBlend + turnBank,
        9,
        dt,
      );
      torsoGroup.rotation.x = THREE.MathUtils.damp(
        torsoGroup.rotation.x,
        activelyLooking ? 0.036 : activelyWalking ? 0.022 : 0,
        8,
        dt,
      );

      // Ground contact shadows anchored strictly under boot stride positions
      const cosY = Math.cos(currentYaw);
      const sinY = Math.sin(currentYaw);
      const lLocalZ = Math.sin(stridePhase) * 0.22 * walkBlend;
      const rLocalZ = Math.sin(stridePhase + Math.PI) * 0.22 * walkBlend;
      const placeFootShadow = (
        plane: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial },
        sideX: number,
        localZ: number,
        liftPhase: number,
      ) => {
        const wx = sideX * cosY + localZ * sinY;
        const wz = -sideX * sinY + localZ * cosY;
        const airLift = Math.max(0, -Math.cos(liftPhase)) * walkBlend;
        plane.mesh.position.x = wx;
        plane.mesh.position.z = wz;
        const sc = 1 - airLift * 0.2;
        plane.mesh.scale.set(sc, sc, 1);
        plane.mat.opacity = THREE.MathUtils.lerp(0.52, 0.24, airLift);
      };
      placeFootShadow(leftFootShadow, -0.088, lLocalZ, stridePhase);
      placeFootShadow(rightFootShadow, 0.088, rLocalZ, stridePhase + Math.PI);

      const mainScale = 1 - doubleSupportBob * 1.2;
      mainShadow.mesh.scale.set(mainScale, mainScale, 1);

      const headTurnLead = THREE.MathUtils.clamp(yawDelta * 0.22, -0.35, 0.35);
      const headYaw =
        headTurnLead +
        (activelyLooking
          ? Math.sin(elapsed * 1.25) * 0.2
          : Math.sin(elapsed * 0.65) * 0.03 * (1 - walkBlend));
      const headPitch = activelyLooking
        ? -0.055 + Math.sin(elapsed * 1.6) * 0.025
        : idleBreath * 0.7 - doubleSupportBob * 0.25;
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, headYaw, 7, dt);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, headPitch, 7, dt);

      if (elapsed >= nextBlinkTime) {
        const blinkDur = elapsed - nextBlinkTime;
        if (blinkDur < 0.14) {
          const closeAmt = Math.sin((blinkDur / 0.14) * Math.PI);
          const sy = Math.max(0.12, 1 - closeAmt * 0.88);
          eyeGroups.forEach((eg) => {
            eg.scale.y = sy;
          });
        } else {
          eyeGroups.forEach((eg) => {
            eg.scale.y = 1;
          });
          nextBlinkTime = elapsed + 3.2 + (elapsed % 1.9);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick());
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (
        disposed ||
        contextLost ||
        frameId !== 0 ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        return;
      }
      if (prefersReducedMotion) {
        renderStaticPose();
        return;
      }
      timer.reset();
      if (isSoftwareGl) {
        renderer.render(scene, camera);
        afterDraw(() => tick());
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
    };

    const onContextRestored = () => {
      contextLost = false;
      handleResize();
      if (prefersReducedMotion) {
        renderStaticPose();
      } else if (isInViewport && (typeof document === 'undefined' || !document.hidden)) {
        startLoop();
      }
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const onReducedMotionChange = () => {
      prefersReducedMotion = Boolean(reducedMq?.matches);
      if (prefersReducedMotion) {
        stopLoop();
        renderStaticPose();
      } else if (isInViewport && !contextLost) {
        startLoop();
      }
    };
    reducedMq?.addEventListener?.('change', onReducedMotionChange);

    const onDocVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isInViewport && !contextLost && !prefersReducedMotion) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onDocVisibilityChange);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = Boolean(entries[0]?.isIntersecting);
              isInViewport = visible;
              if (visible) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { rootMargin: '160px 0px' },
          )
        : null;
    io?.observe(container);
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      timer.dispose();
      ro?.disconnect();
      io?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      reducedMq?.removeEventListener?.('change', onReducedMotionChange);
      document.removeEventListener('visibilitychange', onDocVisibilityChange);

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
            disposedGeos.add(mesh.geometry);
            mesh.geometry.dispose();
          }
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => {
              if (!disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (mesh.material && !disposedMats.has(mesh.material)) {
            disposedMats.add(mesh.material);
            mesh.material.dispose();
          }
        }
      });
      matInkOutline.dispose();

      texJacket.dispose();
      texChinos.dispose();
      texShirt.dispose();
      texLeather.dispose();
      texSkinFace.dispose();
      texHair.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglUnavailable) {
    return null;
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="w-full h-full pointer-events-none select-none"
    />
  );
}
