import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StreetPedestrian3DProps {
  /** True while street is scrolling via auto-stroll, wheel, drag, or nav arrows */
  isWalking: boolean;
  /** Horizontal travel direction along the street: -1 = moving left, 1 = moving right */
  walkHeading: -1 | 1;
  /** True when user pauses/hovers over a storefront so the character turns to look inside */
  isLookingAtShop: boolean;
  /** Syncs warm streetlamp vs cool daylight rim/fill lighting */
  isNight: boolean;
  /** Subtle ambient tilt offset (-0.35..0.35) toward the active hovered shop */
  gazeYawOffset?: number;
}

interface ActorRuntimeState {
  isWalking: boolean;
  walkHeading: -1 | 1;
  isLookingAtShop: boolean;
  isNight: boolean;
  gazeYawOffset: number;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(80, 80, 10, 80, 80, 76);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
    grad.addColorStop(0.48, 'rgba(2, 6, 23, 0.28)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function normalizeAngleDelta(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff;
}

const _dayKeyColor = new THREE.Color(0xfff5dc);
const _nightKeyColor = new THREE.Color(0xffce84);
const _daySkyColor = new THREE.Color(0xe0f2fe);
const _nightSkyColor = new THREE.Color(0x38bdf8);

/**
 * Sleek articulated 3D urban pedestrian (Three.js PBR + RoomEnvironment + 2-segment FK/IK gait):
 * - Articulated hips -> knees -> ankles -> sculpted sneakers with heel-to-toe & knee flex
 * - Articulated shoulders -> elbows -> forearms -> hands with natural elbow bend & smartwatch
 * - Pelvic twist counter-rotated against sculpted layered jacket torso, crossbody sling, & expressive head
 * - Software-WebGL probe + afterDraw pacing + clean resource disposal
 */
export function StreetPedestrian3D({
  isWalking,
  walkHeading,
  isLookingAtShop,
  isNight,
  gazeYawOffset = 0,
}: StreetPedestrian3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ActorRuntimeState>({
    isWalking,
    walkHeading,
    isLookingAtShop,
    isNight,
    gazeYawOffset,
  });

  useEffect(() => {
    stateRef.current = {
      isWalking,
      walkHeading,
      isLookingAtShop,
      isNight,
      gazeYawOffset,
    };
  }, [isWalking, walkHeading, isLookingAtShop, isNight, gazeYawOffset]);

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

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const initW = Math.max(container.clientWidth || 140, 100);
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
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Telephoto 3/4 street angle so feet & ground shadow rest cleanly ~14% above bottom canvas edge
    const camera = new THREE.PerspectiveCamera(28, initW / initH, 0.1, 30);
    camera.position.set(0, 1.16, 4.55);
    camera.lookAt(0, 0.86, 0);

    // Three-point warm/cool outdoor rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5dc, 1.9);
    keyLight.position.set(3.2, 4.8, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-2.8, 3.0, -2.6);
    scene.add(rimLight);

    // Soft oval contact shadow anchored on street asphalt
    const shadowTex = createContactShadowTexture();
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.72), shadowPlaneMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.01;
    scene.add(contactShadow);

    // Tactile PBR materials with Physical sheen & clearcoat accents
    const matCoat = new THREE.MeshPhysicalMaterial({
      color: 0x0f766e, // Modern deep teal tailored overshirt jacket
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.65,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0x5eead4),
    });
    const matInnerKnit = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.4,
      sheenRoughness: 0.7,
    });
    const matTrousers = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b, // Crisp tailored charcoal-slate trousers
      roughness: 0.82,
      metalness: 0.03,
      sheen: 0.35,
      sheenRoughness: 0.65,
    });
    const matSneakerUpper = new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.18,
    });
    const matSneakerAccent = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      roughness: 0.36,
      metalness: 0.12,
    });
    const matSole = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.35,
    });
    const matSkin = new THREE.MeshPhysicalMaterial({
      color: 0xe6b596,
      roughness: 0.48,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0xffd6ba),
    });
    const matHair = new THREE.MeshPhysicalMaterial({
      color: 0x231712,
      roughness: 0.66,
      metalness: 0.04,
      sheen: 0.45,
      sheenColor: new THREE.Color(0x5c4033),
    });
    const matLeather = new THREE.MeshPhysicalMaterial({
      color: 0x92400e, // Rich cognac crossbody sling
      roughness: 0.38,
      metalness: 0.12,
      clearcoat: 0.28,
    });
    const matMetal = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.92,
    });
    const matFrames = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.18,
      metalness: 0.65,
      clearcoat: 0.7,
    });
    const matEyeWhite = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
    });
    const matEyeDark = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      roughness: 0.1,
      clearcoat: 0.9,
    });
    const matWatchScreen = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.4,
    });

    // Root pivoted cleanly at y = 0 (street ground level)
    const characterRoot = new THREE.Group();
    scene.add(characterRoot);

    // Pelvis assembly (controls vertical gait bob + pelvic yaw twist)
    const pelvisGroup = new THREE.Group();
    pelvisGroup.position.y = 0.85;
    characterRoot.add(pelvisGroup);

    const pelvisMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.145, 0.13, 18),
      matTrousers,
    );
    pelvisMesh.position.y = 0.01;
    pelvisMesh.scale.set(1.06, 1, 0.78);
    pelvisGroup.add(pelvisMesh);

    const beltMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.159, 0.159, 0.036, 18),
      matLeather,
    );
    beltMesh.position.y = 0.075;
    beltMesh.scale.set(1.06, 1, 0.79);
    pelvisGroup.add(beltMesh);

    const buckleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.042, 0.02), matMetal);
    buckleMesh.position.set(0, 0.075, 0.125);
    pelvisGroup.add(buckleMesh);

    // Upper Torso & Jacket assembly (counter-rotates naturally against pelvis)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.08;
    pelvisGroup.add(torsoGroup);

    // Tapered sculptural knit chest core
    const innerTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.14, 0.46, 20),
      matInnerKnit,
    );
    innerTorso.scale.set(1.12, 1, 0.74);
    innerTorso.position.y = 0.24;
    innerTorso.castShadow = true;
    torsoGroup.add(innerTorso);

    // Sculpted open coat shell wrapping sides & back cleanly
    const coatBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.192, 0.165, 0.48, 22, 1, false, Math.PI * 0.22, Math.PI * 1.56),
      matCoat,
    );
    coatBack.scale.set(1.14, 1, 0.78);
    coatBack.position.y = 0.235;
    coatBack.castShadow = true;
    torsoGroup.add(coatBack);

    // Left & right jacket front lapels with smooth beveled ExtrudeGeometry
    const lapelShape = new THREE.Shape();
    lapelShape.moveTo(0, 0);
    lapelShape.lineTo(0.075, 0.01);
    lapelShape.quadraticCurveTo(0.09, 0.24, 0.068, 0.44);
    lapelShape.lineTo(0, 0.45);
    lapelShape.closePath();

    const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    });
    const leftLapel = new THREE.Mesh(lapelGeo, matCoat);
    leftLapel.position.set(-0.135, 0.01, 0.112);
    leftLapel.rotation.y = 0.18;
    const rightLapel = new THREE.Mesh(lapelGeo, matCoat);
    rightLapel.scale.x = -1;
    rightLapel.position.set(0.135, 0.01, 0.112);
    rightLapel.rotation.y = -0.18;
    torsoGroup.add(leftLapel, rightLapel);

    // Rolled turtleneck collar
    const collarMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.028, 12, 22),
      matInnerKnit,
    );
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.set(0, 0.475, 0.01);
    torsoGroup.add(collarMesh);

    // Diagonal crossbody leather sling + sleek rear messenger pouch
    const slingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.46, 0.07),
      new THREE.Vector3(0.02, 0.28, 0.145),
      new THREE.Vector3(0.18, 0.08, 0.07),
      new THREE.Vector3(0.04, 0.14, -0.14),
      new THREE.Vector3(-0.15, 0.46, -0.04),
    ]);
    const slingStrap = new THREE.Mesh(
      new THREE.TubeGeometry(slingCurve, 28, 0.016, 8, true),
      matLeather,
    );
    torsoGroup.add(slingStrap);

    const slingPackShape = new THREE.Shape();
    slingPackShape.moveTo(-0.12, -0.13);
    slingPackShape.lineTo(0.12, -0.13);
    slingPackShape.quadraticCurveTo(0.14, 0.0, 0.11, 0.14);
    slingPackShape.lineTo(-0.11, 0.14);
    slingPackShape.quadraticCurveTo(-0.14, 0.0, -0.12, -0.13);
    const slingPackGeo = new THREE.ExtrudeGeometry(slingPackShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    slingPackGeo.center();
    const slingPack = new THREE.Mesh(slingPackGeo, matLeather);
    slingPack.position.set(0.02, 0.22, -0.175);
    slingPack.rotation.z = -0.12;
    slingPack.castShadow = true;
    torsoGroup.add(slingPack);

    const slingClasp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.018), matMetal);
    slingClasp.position.set(0.02, 0.23, -0.232);
    slingClasp.rotation.z = -0.12;
    torsoGroup.add(slingClasp);

    // Sculpted Head, Neck, Hair & Expressive Face
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.49, 0.01);
    torsoGroup.add(headPivot);

    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.064, 0.1, 14), matSkin);
    neckMesh.position.y = 0.035;
    headPivot.add(neckMesh);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 20), matSkin);
    cranium.scale.set(0.92, 1.08, 0.96);
    cranium.position.y = 0.205;
    cranium.castShadow = true;
    headPivot.add(cranium);

    // Subtle sculpted ears
    const earGeo = new THREE.SphereGeometry(0.032, 10, 10);
    const leftEar = new THREE.Mesh(earGeo, matSkin);
    leftEar.scale.set(0.55, 1.15, 0.8);
    leftEar.position.set(-0.145, 0.195, -0.005);
    const rightEar = leftEar.clone();
    rightEar.position.x = 0.145;
    headPivot.add(leftEar, rightEar);

    // Subtle nose bridge
    const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.028, 6, 8), matSkin);
    nose.position.set(0, 0.195, 0.152);
    nose.rotation.x = -0.18;
    headPivot.add(nose);

    // Layered swept modern hair
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.163, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      matHair,
    );
    hairCrown.scale.set(0.95, 1.06, 1.0);
    hairCrown.position.set(0, 0.222, -0.012);
    hairCrown.rotation.x = -0.22;
    headPivot.add(hairCrown);

    const hairWaveFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.115, 8, 12), matHair);
    hairWaveFront.rotation.z = Math.PI * 0.44;
    hairWaveFront.rotation.y = 0.18;
    hairWaveFront.position.set(0.018, 0.335, 0.078);
    headPivot.add(hairWaveFront);

    const hairBackTaper = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.11, 0.11, 16), matHair);
    hairBackTaper.scale.set(0.94, 1, 0.85);
    hairBackTaper.position.set(0, 0.165, -0.045);
    headPivot.add(hairBackTaper);

    // Expressive eyes (sclera + dark iris + specular sparkle) + slim eyeglasses
    [-1, 1].forEach((side) => {
      const ex = side * 0.054;
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), matEyeWhite);
      sclera.scale.set(1.05, 0.92, 0.6);
      sclera.position.set(ex, 0.215, 0.135);
      headPivot.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), matEyeDark);
      iris.position.set(ex, 0.215, 0.148);
      headPivot.add(iris);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), matEyeWhite);
      glint.position.set(ex + 0.004, 0.22, 0.159);
      headPivot.add(glint);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.011, 0.012), matHair);
      brow.position.set(ex, 0.248, 0.142);
      brow.rotation.z = side * -0.08;
      headPivot.add(brow);

      // Sleek glasses rim
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 18), matFrames);
      rim.position.set(ex, 0.215, 0.158);
      headPivot.add(rim);
    });
    const glassesBridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.008), matFrames);
    glassesBridge.position.set(0, 0.22, 0.16);
    headPivot.add(glassesBridge);

    // 2-Segment Articulated Arms (Shoulder -> UpperArm -> Elbow -> Forearm -> Sculpted Hand)
    interface ArmRig {
      shoulder: THREE.Group;
      elbow: THREE.Group;
    }

    const buildArm = (side: -1 | 1): ArmRig => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.245, 0.425, 0);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), matCoat);
      shoulder.add(shoulderCap);

      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.048, 0.23, 14),
        matCoat,
      );
      upperArm.position.y = -0.115;
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.235;
      shoulder.add(elbow);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), matCoat);
      elbow.add(elbowJoint);

      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.047, 0.039, 0.21, 14),
        matCoat,
      );
      forearm.position.y = -0.11;
      forearm.castShadow = true;
      elbow.add(forearm);

      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.041, 0.038, 0.025, 14),
        matInnerKnit,
      );
      cuff.position.y = -0.215;
      elbow.add(cuff);

      // Smartwatch on left wrist
      if (side === -1) {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 12), matFrames);
        strap.position.y = -0.235;
        const dial = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.012), matWatchScreen);
        dial.position.set(-0.036, -0.235, 0.012);
        elbow.add(strap, dial);
      }

      const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.036, 6, 10), matSkin);
      hand.scale.set(0.78, 1.0, 0.96);
      hand.position.y = -0.268;
      elbow.add(hand);

      torsoGroup.add(shoulder);
      return { shoulder, elbow };
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // 2-Segment Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Ankle -> Sculpted Sneaker)
    interface LegRig {
      hip: THREE.Group;
      knee: THREE.Group;
      ankle: THREE.Group;
    }

    const buildLeg = (side: -1 | 1): LegRig => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.095, 0, 0);

      const hipSphere = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), matTrousers);
      hip.add(hipSphere);

      const thigh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.06, 0.37, 16),
        matTrousers,
      );
      thigh.position.y = -0.185;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.375;
      hip.add(knee);

      const kneeSphere = new THREE.Mesh(new THREE.SphereGeometry(0.059, 14, 12), matTrousers);
      knee.add(kneeSphere);

      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.059, 0.047, 0.34, 16),
        matTrousers,
      );
      shin.position.y = -0.17;
      shin.castShadow = true;
      knee.add(shin);

      // Clean rolled trouser cuff + subtle ankle sock
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.011, 8, 18), matTrousers);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.34;
      knee.add(cuff);

      const sock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.038, 0.045, 12),
        matInnerKnit,
      );
      sock.position.y = -0.365;
      knee.add(sock);

      const ankle = new THREE.Group();
      ankle.position.y = -0.39;
      knee.add(ankle);

      // Sculpted rounded modern running sneaker
      const vamp = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.05, 0.115, 8, 14),
        matSneakerUpper,
      );
      vamp.rotation.x = Math.PI / 2;
      vamp.scale.set(1.06, 1.0, 0.78);
      vamp.position.set(0, -0.025, 0.045);
      vamp.castShadow = true;
      ankle.add(vamp);

      const heelAccent = new THREE.Mesh(
        new THREE.CylinderGeometry(0.049, 0.052, 0.045, 14),
        matSneakerAccent,
      );
      heelAccent.position.set(0, -0.02, -0.015);
      ankle.add(heelAccent);

      const outsole = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.054, 0.125, 8, 14),
        matSole,
      );
      outsole.rotation.x = Math.PI / 2;
      outsole.scale.set(1.1, 1.0, 0.42);
      outsole.position.set(0, -0.062, 0.046);
      ankle.add(outsole);

      pelvisGroup.add(hip);
      return { hip, knee, ankle };
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 64);
      const h = Math.max(container.clientHeight, 64);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);

    const clock = new THREE.Clock();
    let stridePhase = 0;
    let walkBlend = 0;
    let currentYaw = -Math.PI / 2;
    let frameId = 0;
    let disposed = false;
    let isInViewport = true;

    const afterDraw = (cb: () => void) => {
      if (disposed || !isInViewport) return;
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || !isInViewport) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyGaitToLeg = (leg: LegRig, phase: number, blend: number) => {
      // Real bipedal swing + rear-foot push-off knee bend & ankle flex
      const swing = Math.sin(phase);
      const lift = Math.max(0, -Math.cos(phase)); // peaks during mid-swing recovery
      const hipPitch = swing * 0.48 * blend;
      const kneeBend = (0.08 + lift * 0.72 + Math.max(0, -swing) * 0.14) * blend;
      const anklePitch = (swing * -0.14 + lift * 0.24) * blend;

      leg.hip.rotation.x = THREE.MathUtils.damp(leg.hip.rotation.x, hipPitch, 18, 0.032);
      leg.knee.rotation.x = THREE.MathUtils.damp(leg.knee.rotation.x, kneeBend, 18, 0.032);
      leg.ankle.rotation.x = THREE.MathUtils.damp(leg.ankle.rotation.x, anklePitch, 18, 0.032);
    };

    const applyGaitToArm = (arm: ArmRig, phase: number, blend: number, side: -1 | 1, looking: boolean) => {
      const swing = Math.sin(phase);
      // Opposite arm swings forward; elbow bends naturally on forward upswing
      const shoulderPitch = -swing * 0.42 * blend;
      const elbowBend = -0.18 - Math.max(0, -swing) * 0.46 * blend - (looking ? 0.1 : 0);

      arm.shoulder.rotation.x = shoulderPitch;
      arm.shoulder.rotation.z = THREE.MathUtils.damp(
        arm.shoulder.rotation.z,
        side * (0.08 + (looking ? 0.04 : 0)),
        8,
        0.032,
      );
      arm.elbow.rotation.x = elbowBend;
    };

    const tick = () => {
      if (disposed || !isInViewport) {
        frameId = 0;
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.06);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;

      // Sync Day/Night temperature cleanly
      keyLight.color.lerp(s.isNight ? _nightKeyColor : _dayKeyColor, Math.min(1, dt * 6));
      hemiLight.color.lerp(s.isNight ? _nightSkyColor : _daySkyColor, Math.min(1, dt * 6));
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, s.isNight ? 1.48 : 1.9, 5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, s.isNight ? 0.65 : 0.9, 5, dt);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, s.isNight ? 1.18 : 0.92, 5, dt);

      const activelyWalking = s.isWalking;
      const activelyLooking = !activelyWalking && s.isLookingAtShop;
      walkBlend = THREE.MathUtils.damp(walkBlend, activelyWalking ? 1 : 0, 10, dt);

      if (walkBlend > 0.01) {
        stridePhase += dt * (4.4 + 4.4 * walkBlend);
      }

      // Direction: -1 walks left (-PI/2), +1 walks right (+PI/2), looking rotates 3/4 toward shops (-Z) only when stationary
      const desiredYaw = activelyLooking
        ? Math.PI * 0.85 + THREE.MathUtils.clamp(s.gazeYawOffset, -0.35, 0.35)
        : s.walkHeading < 0
          ? -Math.PI / 2
          : Math.PI / 2;

      const wrappedTarget = normalizeAngleDelta(currentYaw, desiredYaw);
      currentYaw = THREE.MathUtils.damp(currentYaw, wrappedTarget, 9, dt);
      characterRoot.rotation.y = currentYaw;

      // Natural 2-segment gait kinematics
      applyGaitToLeg(leftLeg, stridePhase, walkBlend);
      applyGaitToLeg(rightLeg, stridePhase + Math.PI, walkBlend);
      applyGaitToArm(leftArm, stridePhase, walkBlend, -1, activelyLooking);
      applyGaitToArm(rightArm, stridePhase + Math.PI, walkBlend, 1, activelyLooking);

      // Pelvis twist + subtle stride bob + torso counter-rotation
      const idleBreath = Math.sin(elapsed * 2.1) * 0.012;
      const doubleSupportBob = Math.abs(Math.sin(stridePhase)) * 0.028 * walkBlend;
      pelvisGroup.position.y = 0.85 + doubleSupportBob + idleBreath * 0.35;
      pelvisGroup.rotation.y = Math.sin(stridePhase) * 0.075 * walkBlend;

      torsoGroup.rotation.y = -Math.sin(stridePhase) * 0.11 * walkBlend;
      torsoGroup.rotation.z = Math.cos(stridePhase) * 0.025 * walkBlend;
      torsoGroup.rotation.x = THREE.MathUtils.damp(
        torsoGroup.rotation.x,
        activelyLooking ? 0.055 : activelyWalking ? 0.045 : 0,
        8,
        dt,
      );

      // Ground contact shadow stays anchored & scales subtly with stride
      const shadowScale = 1 - doubleSupportBob * 1.8;
      contactShadow.scale.set(shadowScale, shadowScale, 1);

      // Expressive curious head glance into shop windows only when stationary & hovering a shop
      const headYaw = activelyLooking ? Math.sin(elapsed * 1.35) * 0.24 : Math.sin(elapsed * 0.7) * 0.04 * (1 - walkBlend);
      const headPitch = activelyLooking ? -0.08 + Math.sin(elapsed * 1.8) * 0.035 : idleBreath * 0.9;
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, headYaw, 6, dt);
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, headPitch, 6, dt);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (disposed || frameId !== 0) return;
      clock.getDelta();
      if (isSoftwareGl) {
        renderer.render(scene, camera);
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = Boolean(entries[0]?.isIntersecting);
              isInViewport = visible;
              if (visible) {
                startLoop();
              } else {
                window.cancelAnimationFrame(frameId);
                window.clearTimeout(frameId);
                frameId = 0;
              }
            },
            { rootMargin: '160px 0px' },
          )
        : null;
    io?.observe(container);
    startLoop();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro?.disconnect();
      io?.disconnect();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="w-full h-full pointer-events-none select-none"
    />
  );
}
