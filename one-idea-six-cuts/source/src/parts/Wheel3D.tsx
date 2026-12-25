import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { C } from "../lib";
import { lacing } from "./Wheel";

/** Reflections for the metal, generated in code. */
export const Studio: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const p = new THREE.PMREMGenerator(gl);
    scene.environment = p.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.55;
  }, [gl, scene]);
  return null;
};

const lathe = (pts: [number, number][]) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 160); g.rotateX(Math.PI / 2); return g; };

export const Wheel3D: React.FC<{ spin: number }> = ({ spin }) => {
  const g = useMemo(() => {
    const ringOf = (r0: number, w: number, a0: number, a1: number, k = 1): [number, number][] =>
      Array.from({ length: 25 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 24; return [r0 + w * k * Math.cos(a), w * Math.sin(a)]; });
    return {
      tread: lathe(ringOf(1.79, 0.095, -1.05, 1.05, 1.15)),
      wallA: lathe(ringOf(1.79, 0.095, 1.05, 2.75, 1.15)),
      wallB: lathe(ringOf(1.79, 0.095, -2.75, -1.05, 1.15)),
      rim: lathe([[1.60, -0.045], [1.63, -0.07], [1.74, -0.075], [1.74, 0.075], [1.63, 0.07], [1.60, 0.045], [1.60, -0.045]]),
      hub: lathe([[0, -0.30], [0.055, -0.30], [0.055, -0.21], [0.19, -0.19], [0.19, -0.165], [0.075, -0.13], [0.065, 0], [0.075, 0.13], [0.19, 0.165], [0.19, 0.19], [0.055, 0.21], [0.055, 0.30], [0, 0.30]]),
      spokes: lacing(1.61, 0.175).map((s, i) => {
        const z = i % 2 ? 0.178 : -0.178, a = new THREE.Vector3(s.hx, s.hy, z), b = new THREE.Vector3(s.rx, s.ry, 0), v = b.clone().sub(a);
        return { len: v.length(), mid: a.clone().add(b).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()), end: b.clone().sub(v.clone().normalize().multiplyScalar(0.05)) };
      }),
    };
  }, []);
  return (
    <group rotation={[0, 0, spin]}>
      <mesh geometry={g.tread}><meshStandardMaterial color="#1b1c20" roughness={0.85} side={THREE.DoubleSide} /></mesh>
      {[g.wallA, g.wallB].map((w, i) => <mesh key={i} geometry={w}><meshStandardMaterial color={C.tan} roughness={0.7} side={THREE.DoubleSide} /></mesh>)}
      <mesh geometry={g.rim}><meshStandardMaterial color="#d5d9e0" metalness={0.95} roughness={0.24} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={g.hub}><meshStandardMaterial color="#e4e7ec" metalness={1} roughness={0.2} side={THREE.DoubleSide} /></mesh>
      {g.spokes.map((s, i) => (
        <group key={i}>
          <mesh position={s.mid} quaternion={s.q}><cylinderGeometry args={[0.0085, 0.0085, s.len, 10]} /><meshStandardMaterial color="#eef0f3" metalness={0.9} roughness={0.25} /></mesh>
          <mesh position={s.end} quaternion={s.q}><cylinderGeometry args={[0.017, 0.017, 0.09, 10]} /><meshStandardMaterial color={i === 0 ? C.red : "#c79a3a"} metalness={0.8} roughness={0.35} /></mesh>
        </group>
      ))}
      <mesh position={[0, -1.52, 0]}><cylinderGeometry args={[0.02, 0.02, 0.2, 12]} /><meshStandardMaterial color="#222" metalness={0.6} roughness={0.4} /></mesh>
    </group>
  );
};
