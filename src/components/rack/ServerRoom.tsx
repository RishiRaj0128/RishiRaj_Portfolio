import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type FailurePhase, RACK_PALETTE } from '../../data/rackData';
import {
  createBackGlowTexture,
  createFloorReflectionTexture,
  createFloorTileTexture,
  createPetrolDawnWallTexture,
} from './proceduralTextures';

interface ServerRoomProps {
  isNight: boolean;
  failurePhase: FailurePhase;
  reducedMotion: boolean;
  lowEffects?: boolean;
}

const MAX_PACKETS_PER_CABLE = 7;

export function ServerRoom({
  isNight,
  failurePhase,
  reducedMotion,
  lowEffects = false,
}: ServerRoomProps) {
  const activePacketCount = lowEffects ? 2 : MAX_PACKETS_PER_CABLE;
  const floorTex = useMemo(() => createFloorTileTexture(isNight), [isNight]);
  const wallTex = useMemo(() => createPetrolDawnWallTexture(), []);
  const backGlowTex = useMemo(() => createBackGlowTexture(isNight), [isNight]);
  const reflectionTex = useMemo(() => createFloorReflectionTexture(isNight), [isNight]);

  const primaryPacketsRef = useRef<THREE.InstancedMesh>(null);
  const backupPacketsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Curved floor data & power cables originating cleanly from flush floor grommets (no floating boxes)
  const { primaryCurve, backupCurve, primaryGeo, backupGeo, powerGeo } = useMemo(() => {
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.15, 0.015, -3.55),
      new THREE.Vector3(-1.75, 0.036, -2.25),
      new THREE.Vector3(-1.25, 0.036, -1.45),
      new THREE.Vector3(-0.75, 0.036, -1.05),
      new THREE.Vector3(-0.62, 0.52, -0.78),
    ]);
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.15, 0.015, -3.55),
      new THREE.Vector3(1.72, 0.036, -2.18),
      new THREE.Vector3(1.22, 0.036, -1.28),
      new THREE.Vector3(0.76, 0.036, -1.02),
      new THREE.Vector3(0.62, 0.52, -0.78),
    ]);
    const pwCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.015, -4.15),
      new THREE.Vector3(-0.18, 0.028, -2.2),
      new THREE.Vector3(0.0, 0.17, -0.76),
    ]);

    return {
      primaryCurve: pCurve,
      backupCurve: bCurve,
      primaryGeo: new THREE.TubeGeometry(pCurve, 40, 0.034, 10, false),
      backupGeo: new THREE.TubeGeometry(bCurve, 40, 0.034, 10, false),
      powerGeo: new THREE.TubeGeometry(pwCurve, 28, 0.026, 8, false),
    };
  }, []);

  useEffect(() => () => floorTex.dispose(), [floorTex]);
  useEffect(() => () => wallTex.dispose(), [wallTex]);
  useEffect(() => () => backGlowTex.dispose(), [backGlowTex]);
  useEffect(() => () => reflectionTex.dispose(), [reflectionTex]);
  useEffect(() => () => {
    primaryGeo.dispose();
    backupGeo.dispose();
    powerGeo.dispose();
  }, [primaryGeo, backupGeo, powerGeo]);

  useFrame((state) => {
    const t = reducedMotion ? 0.25 : state.clock.getElapsedTime();
    const isFault = failurePhase === 'fault';
    const point = new THREE.Vector3();

    if (primaryPacketsRef.current) {
      primaryPacketsRef.current.count = activePacketCount;
      for (let i = 0; i < activePacketCount; i++) {
        const u = isFault
          ? (i + 0.35) / activePacketCount
          : (i / activePacketCount + t * 0.22) % 1;
        primaryCurve.getPointAt(Math.min(0.99, Math.max(0.01, u)), point);
        dummy.position.copy(point);
        dummy.position.y += 0.012;
        const s = isFault ? 0.85 : 1;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        primaryPacketsRef.current.setMatrixAt(i, dummy.matrix);
      }
      primaryPacketsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (backupPacketsRef.current) {
      backupPacketsRef.current.count = activePacketCount;
      for (let i = 0; i < activePacketCount; i++) {
        const speed = isFault ? 0.42 : 0.16;
        const u = (i / activePacketCount + t * speed + 0.4) % 1;
        backupCurve.getPointAt(Math.min(0.99, Math.max(0.01, u)), point);
        dummy.position.copy(point);
        dummy.position.y += 0.012;
        const s = isFault ? 1.25 : 0.9;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        backupPacketsRef.current.setMatrixAt(i, dummy.matrix);
      }
      backupPacketsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const isFault = failurePhase === 'fault';
  const cableColor = isNight ? '#1B2947' : '#23353A';
  const activeBlue = isNight ? '#4F7BFF' : RACK_PALETTE.blue;

  return (
    <group name="server-room">
      {/* Raised-tile server room floor (Petrol Dawn Day: #4E7378 with faint #9FC3C4 grid) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <planeGeometry args={[42, 42]} />
        <meshStandardMaterial
          map={floorTex}
          roughness={isNight ? 0.44 : 0.48}
          metalness={isNight ? 0.25 : 0.18}
        />
      </mesh>

      {/* Lightweight soft rack reflection on the floor right in front of the plinth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 2.05]} renderOrder={1}>
        <planeGeometry args={[2.9, 3.0]} />
        <meshBasicMaterial
          map={reflectionTex}
          transparent
          opacity={isNight ? 0.85 : 0.72}
          depthWrite={false}
        />
      </mesh>

      {/* Architectural rear wall (Petrol Dawn Day gradient #A9C9C9 -> #6F9A9E; Night unchanged) */}
      <group position={[0, 3.8, -4.6]}>
        <mesh receiveShadow>
          <boxGeometry args={[30, 8.2, 0.2]} />
          {isNight ? (
            <meshStandardMaterial color="#101A31" roughness={0.82} metalness={0.04} />
          ) : (
            <meshStandardMaterial map={wallTex} roughness={0.88} metalness={0.02} />
          )}
        </mesh>

        {/* Subtle vertical architectural wall seams */}
        {[-6.5, -3.25, 0, 3.25, 6.5].map((wx) => (
          <mesh key={wx} position={[wx, 0, 0.11]}>
            <boxGeometry args={[0.035, 8.0, 0.035]} />
            <meshStandardMaterial
              color={isNight ? '#1D2D4F' : '#6A9498'}
              roughness={0.65}
              metalness={0.14}
            />
          </mesh>
        ))}

        {/* Baseboard cable raceway */}
        <mesh position={[0, -3.62, 0.14]}>
          <boxGeometry args={[30, 0.40, 0.14]} />
          <meshStandardMaterial
            color={isNight ? '#1B2947' : '#3E6267'}
            roughness={0.58}
            metalness={0.22}
          />
        </mesh>

        {/* Horizontal glowing blue accent rail */}
        <mesh position={[0, 2.38, 0.16]}>
          <boxGeometry args={[10.5, 0.048, 0.05]} />
          <meshStandardMaterial
            color={activeBlue}
            emissive={activeBlue}
            emissiveIntensity={isNight ? 1.55 : 0.45}
            toneMapped={!isNight}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Backlight glow behind the rack (#F4D9B8 warm Petrol Dawn glow in Day; blue in Night) */}
      <mesh position={[0, 2.05, -2.15]}>
        <planeGeometry args={[isNight ? 8.8 : 10.6, isNight ? 6.8 : 7.8]} />
        <meshBasicMaterial
          map={backGlowTex}
          transparent
          opacity={isNight ? 0.95 : 0.96}
          depthWrite={false}
        />
      </mesh>

      {/* Overhead studio linear light strips */}
      {[-1.9, 1.9].map((lx) => (
        <mesh key={lx} position={[lx, 5.2, 0.2]}>
          <boxGeometry args={[0.14, 0.06, 4.2]} />
          <meshStandardMaterial
            color={isNight ? '#C9D6F2' : '#FFF4E6'}
            emissive={isNight ? '#4F7BFF' : '#F4D9B8'}
            emissiveIntensity={isNight ? 0.9 : 0.65}
          />
        </mesh>
      ))}

      {/* Flush raised-floor cable grommets replacing the old floating pedestal boxes */}
      {[
        [-2.15, -3.55],
        [2.15, -3.55],
        [-0.35, -4.15],
      ].map(([gx, gz], idx) => (
        <group key={idx} position={[gx, 0.008, gz]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.28, 0.016, 0.22]} />
            <meshStandardMaterial color={isNight ? '#1D2D4F' : '#2E494D'} roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.18, 0.008, 0.08]} />
            <meshStandardMaterial color="#0A1224" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Curved floor data & power cables */}
      <mesh geometry={primaryGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={isFault ? '#6E304C' : cableColor}
          roughness={0.42}
          metalness={0.34}
        />
      </mesh>
      <mesh geometry={backupGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={isFault ? activeBlue : cableColor}
          roughness={0.42}
          metalness={0.34}
        />
      </mesh>
      <mesh geometry={powerGeo} castShadow receiveShadow>
        <meshStandardMaterial color={isNight ? '#263659' : '#2C4247'} roughness={0.55} metalness={0.28} />
      </mesh>

      {/* Flowing Request Packets — Primary Cable */}
      <instancedMesh ref={primaryPacketsRef} args={[undefined, undefined, MAX_PACKETS_PER_CABLE]}>
        <sphereGeometry args={[0.056, 12, 12]} />
        <meshStandardMaterial
          color={isFault ? RACK_PALETTE.coral : activeBlue}
          emissive={isFault ? RACK_PALETTE.coral : activeBlue}
          emissiveIntensity={isFault ? 1.5 : 1.35}
          toneMapped={false}
          roughness={0.18}
        />
      </instancedMesh>

      {/* Flowing Request Packets — Redundant Backup Cable */}
      <instancedMesh ref={backupPacketsRef} args={[undefined, undefined, MAX_PACKETS_PER_CABLE]}>
        <sphereGeometry args={[0.056, 12, 12]} />
        <meshStandardMaterial
          color={activeBlue}
          emissive={activeBlue}
          emissiveIntensity={isFault ? 1.75 : 1.15}
          toneMapped={false}
          roughness={0.18}
        />
      </instancedMesh>
    </group>
  );
}
