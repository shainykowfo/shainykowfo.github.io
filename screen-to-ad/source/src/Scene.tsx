import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { useOffthreadVideoTexture } from "@remotion/three";
import { staticFile } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { C, DISPLAY, Q, inOut, mix, out, ramp } from "./lib";

const rounded = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
};
const face = (w: number, h: number, r: number) => {
  const g = new THREE.ShapeGeometry(rounded(w, h, r), 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
};
const slab = (w: number, h: number, r: number, d: number, b: number) => { const g = new THREE.ExtrudeGeometry(rounded(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 24 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; };

/** Any screen recording, untouched, on a device. The texture skips tone mapping, so the scene light never tints it. */
const Device: React.FC<{ rec: string; w: number; h: number; r: number; d: number; edge: number; metal: string }> = ({ rec, w, h, r, d, edge, metal }) => {
  const map = useOffthreadVideoTexture({ src: staticFile(rec), toneMapped: false });
  if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.minFilter = THREE.LinearFilter; }
  const g = useMemo(() => ({ body: slab(w, h, r, d, 0.03), glass: face(w - 0.05, h - 0.05, r - 0.025), screen: face(w - edge, h - edge, r - edge / 2) }), []);
  return (
    <group>
      <mesh geometry={g.body} castShadow receiveShadow><meshStandardMaterial color={metal} metalness={0.9} roughness={0.32} /></mesh>
      <mesh geometry={g.glass} position-z={d / 2 + 0.001}><meshStandardMaterial color="#05070B" roughness={0.2} metalness={0.2} /></mesh>
      {map && <mesh geometry={g.screen} position-z={d / 2 + 0.004}><meshBasicMaterial map={map} toneMapped={false} fog={false} /></mesh>}
    </group>
  );
};

export const CAMPUS = [1.6, -7.2] as const;
const ROOM = [-0.9, -5.4] as const;
const rand = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const BLOCKS = (() => {
  const b: { x: number; z: number; w: number; d: number; h: number }[] = [];
  for (let gx = -15; gx <= 15; gx++) for (let gz = -22; gz <= 3; gz++) {
    const x = gx * 0.9, z = gz * 0.9, k = rand(), h = 0.16 + rand() * rand() * 0.95, w = 0.5 + rand() * 0.16, d = 0.5 + rand() * 0.16;
    if (Math.hypot(x - CAMPUS[0], z - CAMPUS[1]) < 1.15 || Math.hypot(x - ROOM[0], z - ROOM[1]) < 0.55 || (z > -2.1 && Math.abs(x) < 6.5) || k < 0.05) continue;
    const far = Math.hypot(x - CAMPUS[0], z - CAMPUS[1]);
    if ([2.35, 4.7].some((r) => Math.abs(far - r) < 0.47)) continue; // ring roads
    if (Math.abs(z - (CAMPUS[1] + 0.45)) < 0.36 && x > ROOM[0] && x < CAMPUS[0]) continue;
    b.push({ x, z, w, d, h: x > -2.4 && x < 3.4 && z > -6.7 && z < 0 ? h * 0.3 : h });
  }
  return b;
})();

const label = (text: string) => { const c = document.createElement("canvas"); c.width = 512; c.height = 160; const g = c.getContext("2d")!; g.font = `800 104px "${DISPLAY}"`; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const City: React.FC<{ t: number }> = ({ t }) => {
  const inst = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.95 }), BLOCKS.length), o = new THREE.Object3D();
    BLOCKS.forEach((b, i) => { o.position.set(b.x, b.h / 2, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = m.receiveShadow = true; return m;
  }, []);
  const tags = useMemo(() => [5, 10].map((n) => label(`${n} min`)), []);
  const pick = ramp(t, Q.ring, 0.5), path = ramp(t, Q.ring + 0.25, 0.9, inOut), zMid = CAMPUS[1] + 0.45;
  const L1 = Math.abs(ROOM[1] - zMid), L2 = CAMPUS[0] - ROOM[0], len = path * (L1 + L2), a = Math.min(len, L1), b = Math.max(0, len - L1);
  const hands = [-(2 * Math.PI) * (mix(48, 60, ramp(t, 0, 12, (x) => x)) / 60), -(2 * Math.PI) * (mix(8.8, 9, ramp(t, 0, 12, (x) => x)) / 12)];
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[90, 90]} /><meshStandardMaterial color="#6FA6D6" roughness={1} /></mesh>
      <primitive object={inst} />
      {[2.35, 4.7].map((r, i) => (
        <group key={r} position={[CAMPUS[0], 0.012, CAMPUS[1]]}>
          <mesh rotation-x={-Math.PI / 2}><ringGeometry args={[r - 0.06, r + 0.06, 160]} /><meshBasicMaterial color="#fff" /></mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, r + 0.34]}><planeGeometry args={[1.5, 0.47]} /><meshBasicMaterial map={tags[i]} transparent depthWrite={false} /></mesh>
        </group>
      ))}
      <group position={[CAMPUS[0], 0, CAMPUS[1]]}>
        <mesh position-y={0.2} castShadow receiveShadow><boxGeometry args={[1.5, 0.4, 0.7]} /><meshStandardMaterial color="#fff" roughness={0.9} /></mesh>
        <mesh position-y={1.0} castShadow receiveShadow><boxGeometry args={[0.52, 2.0, 0.52]} /><meshStandardMaterial color="#fff" roughness={0.9} /></mesh>
        <mesh position-y={2.24} rotation-y={Math.PI / 4} castShadow><coneGeometry args={[0.42, 0.5, 4]} /><meshStandardMaterial color={C.ink} roughness={0.8} /></mesh>
        <group position={[0, 1.68, 0.265]}>
          <mesh><circleGeometry args={[0.2, 48]} /><meshBasicMaterial color={C.ink} /></mesh>
          <mesh position-z={0.002}><circleGeometry args={[0.175, 48]} /><meshBasicMaterial color="#fff" /></mesh>
          {hands.map((h, i) => <group key={i} rotation-z={h} position-z={0.004 + i * 0.001}><mesh position-y={i ? 0.045 : 0.07}><planeGeometry args={[i ? 0.03 : 0.02, i ? 0.09 : 0.14]} /><meshBasicMaterial color={C.ink} /></mesh></group>)}
        </group>
      </group>
      <mesh position={[ROOM[0], (0.35 + 0.75 * pick) / 2, ROOM[1]]} castShadow><boxGeometry args={[0.62, 0.35 + 0.75 * pick, 0.62]} /><meshStandardMaterial color={new THREE.Color("#FFFFFF").lerp(new THREE.Color(C.coral), pick)} roughness={0.85} /></mesh>
      {path > 0 && <>
        <mesh position={[ROOM[0], 0.03, ROOM[1] - a / 2]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.12, a]} /><meshBasicMaterial color={C.coral} /></mesh>
        <mesh position={[ROOM[0] + b / 2 - 0.06 * (b > 0 ? 1 : 0), 0.031, zMid]} rotation-x={-Math.PI / 2}><planeGeometry args={[Math.max(b, 0.001), 0.12]} /><meshBasicMaterial color={C.coral} /></mesh>
        <mesh position={[ROOM[0] + b, 0.12, ROOM[1] - a]} castShadow><sphereGeometry args={[0.13, 32, 32]} /><meshStandardMaterial color={C.coral} roughness={0.5} /></mesh>
      </>}
    </group>
  );
};

const Sky: React.FC = () => {
  const m = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { lo: { value: new THREE.Color("#FBE3C8") }, mid: { value: new THREE.Color("#C2DEF0") }, hi: { value: new THREE.Color("#74B2E8") } },
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec3 d; uniform vec3 lo, mid, hi; void main(){ float y = normalize(d).y; vec3 c = mix(mix(lo, mid, smoothstep(0.0, 0.16, y)), hi, smoothstep(0.12, 0.42, y)); gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>\n }".replace("#include", "\n#include") }), []);
  return <mesh position={[0, 2.5, 0]} material={m} renderOrder={-1}><sphereGeometry args={[42, 96, 64]} /></mesh>;
};

type Cam = { p: number[]; l: number[]; s: number[] }; // position, target, picture shift as a share of the frame
const CAMS: Record<"tall" | "wide", Cam[]> = {
  tall: [
    { p: [3.3, 2.3, -0.2], l: [1.5, 1.35, -7.2], s: [0, 0.12] },
    { p: [0.9, 2.2, 8.5], l: [0, 1.5, 0], s: [0, -0.012] },
    { p: [0.3, 4.1, 1.5], l: [0.22, 0.75, -7.4], s: [0, 0.055] },
    { p: [-0.9, 1.3, 8.6], l: [0, 1.5, 0], s: [0, -0.01] },
    { p: [0.7, 3.0, 13.6], l: [0, 2.35, 0], s: [0, -0.005] },
  ],
  wide: [
    { p: [3.6, 1.9, -1.0], l: [1.4, 1.35, -7.2], s: [0.17, 0.04] },
    { p: [1.1, 2.0, 6.0], l: [0, 1.5, 0], s: [0.2, 0] },
    { p: [0.6, 3.5, 0.5], l: [0.3, 0.75, -7.4], s: [0.17, 0.08] },
    { p: [-0.9, 1.3, 5.7], l: [0, 1.5, 0], s: [0.2, 0] },
    { p: [1.7, 2.4, 9.8], l: [1.9, 1.7, 0], s: [0.13, 0.03] },
  ],
};
const BEATS = ["", "walk", "ring", "tour", "desk"];

export const Scene: React.FC<{ t: number; tall: boolean; W: number; H: number }> = ({ t, tall, W, H }) => {
  const { gl, scene, camera } = useThree();
  useMemo(() => {
    scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.28;
    scene.background = null; scene.fog = new THREE.Fog("#FBE3C8", 11, 27);
  }, [gl, scene]);
  const at = BEATS.map((b, i) => (i ? Q[b] : -1)), i = at.filter((a) => t >= a).length - 1, k = i ? ramp(t, at[i], 0.85, inOut) : 1, set = CAMS[tall ? "tall" : "wide"], A = set[Math.max(0, i - 1)], B = set[i];
  const v = (n: "p" | "l" | "s") => B[n].map((x, j) => mix(A[n][j], x, k)), [px, py, pz] = v("p"), l = v("l"), s = v("s"), drift = t - Math.max(0, at[i]);
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = tall ? 38 : 34; cam.position.set(px + drift * (i % 2 ? -0.09 : 0.09), py, pz - drift * 0.05); cam.lookAt(l[0], l[1], l[2]);
  cam.setViewOffset(W, H, -s[0] * W, -s[1] * H, W, H); cam.updateProjectionMatrix();
  const rise = (a: number, b: number) => ramp(t, a, 0.8, out) * (1 - ramp(t, b, 0.5, inOut)), up = Math.max(rise(Q.walk + 0.28, Q.ring), rise(Q.tour + 0.1, 99)), desk = ramp(t, Q.desk + 0.1, 0.9, out), hour = ramp(t, 0, 13, (x) => x);
  const turn = i === 1 ? mix(0.5, -0.12, ramp(t, Q.walk, 1.6)) : i === 3 ? mix(-0.35, 0.1, ramp(t, Q.tour, 1.8)) : i === 4 ? mix(0.1, tall ? 0 : 0.16, ramp(t, Q.desk, 0.9)) : -0.12;
  const px2 = tall ? 1.3 * ramp(t, Q.desk, 0.85, inOut) : 0, from: [number, number, number] = [px2, 1.3, 0.2], to: [number, number, number] = tall ? [-0.22, 2.3, -0.55] : [2.98, 0.8, -0.5], fly = ramp(t, Q.sees - 0.42, 0.55, inOut);
  return (
    <>
      <hemisphereLight args={["#B9D8F5", "#5F8DBE", 1.25]} />
      <directionalLight castShadow position={[mix(9, 6.2, hour), mix(3.0, 6.4, hour), mix(-1.5, 2.2, hour)]} intensity={3.5} color={new THREE.Color("#FFBE7A").lerp(new THREE.Color("#FFE6C4"), hour)} shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-near={0.1} shadow-camera-far={40} target-position={[0, 0, -4]} />
      <Sky />
      <City t={t} />
      <group position={[px2, 1.5 - (1 - up) * 3.6, 0]} rotation={[-0.03, turn, 0]} visible={up > 0.001}><Device rec="rec/phone.mp4" w={1.42} h={3.0} r={0.2} d={0.15} edge={0.1} metal="#8C96A3" /></group>
      {desk > 0 && <group position={tall ? [0, 3.28 - (1 - desk) * 5, -0.9] : [3.2, 1.62 - (1 - desk) * 3.6, -0.7]} rotation={[0, tall ? 0 : -0.24, 0]}><Device rec="rec/desk.mp4" w={tall ? 4.8 : 4.3} h={tall ? 3.0 : 2.6875} r={0.12} d={0.12} edge={0.1} metal="#8C96A3" /></group>}
      {fly > 0 && fly < 1 && <mesh position={[mix(from[0], to[0], fly), mix(from[1], to[1], fly) + Math.sin(fly * Math.PI) * 0.7, mix(from[2], to[2], fly) + Math.sin(fly * Math.PI) * 0.9]} castShadow><sphereGeometry args={[0.17, 40, 40]} /><meshStandardMaterial color={C.coral} roughness={0.45} /></mesh>}
    </>
  );
};
