import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type FailurePhase, RACK_PALETTE } from '../../data/rackData';
import { createFloorTileTexture, createNightGlowTexture } from './proceduralTextures';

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
  const nightGlowTex = useMemo(() => createNightGlowTexture(), []);
  const primaryPacketsRef = useRef<THREE.InstancedMesh>(null);
  const backupPacketsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Curved floor cable routes from patch junction box to rack rear ports
  const { primaryCurve, backupCurve, primaryGeo, backupGeo, powerGeo } = useMemo(() => {
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.65, 0.16, -1.65),
      new THREE.Vector3(-1.95, 0.045, -1.55),
      new THREE.Vector3(-1.25, 0.045, -1.45),
      new THREE.Vector3(-0.75, 0.045, -1.05),
      new THREE.Vector3(-0.62, 0.52, -0.78),
    ]);
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.65, 0.16, -1.55),
      new THREE.Vector3(1.88, 0.045, -1.48),
      new THREE.Vector3(1.22, 0.045, -1.28),
      new THREE.Vector3(0.76, 0.045, -1.02),
      new THREE.Vector3(0.62, 0.52, -0.78),
    ]);
    const pwCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.65, 0.10, -1.40),
      new THREE.Vector3(-1.60, 0.032, -0.92),
      new THREE.Vector3(-0.20, 0.032, -0.90),
      new THREE.Vector3(0.0, 0.17, -0.76),
    ]);

    return {
      primaryCurve: pCurve,
      backupCurve: bCurve,
      primaryGeo: new THREE.TubeGeometry(pCurve, 36, 0.036, 10, false),
      backupGeo: new THREE.TubeGeometry(bCurve, 36, 0.036, 10, false),
      powerGeo: new THREE.TubeGeometry(pwCurve, 28, 0.028, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      floorTex.dispose();
    };
  }, [floorTex]);

  useEffect(() => {
    return () => {
      nightGlowTex.dispose();
    };
  }, [nightGlowTex]);

  useEffect(() => {
    return () => {
      primaryGeo.dispose();
      backupGeo.dispose();
      powerGeo.dispose();
    };
  }, [primaryGeo, backupGeo, powerGeo]);

  // Animate request packets flowing along primary & backup cables
  useFrame((state) => {
    const t = reducedMotion ? 0.25 : state.clock.getElapsedTime();
    const isFault = failurePhase === 'fault';
    const point = new THREE.Vector3();

    if (primaryPacketsRef.current) {
      primaryPacketsRef.current.count = activePacketCount;
      for (let i = 0; i < activePacketCount; i++) {
        // On fault: primary cable packets stop dead!
        const u = isFault
          ? (i + 0.35) / activePacketCount
          : (i / activePacketCount + t * 0.22) % 1;
        primaryCurve.getPointAt(Math.min(0.99, Math.max(0.01, u)), point);
        dummy.position.copy(point);
        dummy.position.y += 0.01;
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
        // On fault: traffic reroutes faster through the redundant backup cable!
        const speed = isFault ? 0.42 : 0.16;
        const u = (i / activePacketCount + t * speed + 0.4) % 1;
        backupCurve.getPointAt(Math.min(0.99, Math.max(0.01, u)), point);
        dummy.position.copy(point);
        dummy.position.y += 0.01;
        const s = isFault ? 1.25 : 0.9;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        backupPacketsRef.current.setMatrixAt(i, dummy.matrix);
      }
      backupPacketsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const isFault = failurePhase === 'fault';
  const wallColor = isNight ? '#101A31' : '#E9EFF9';
  const wallTrim = isNight ? '#1D2D4F' : '#CBD6EC';
  const boxColor = isNight ? '#1B2947' : RACK_PALETTE.ink;
  const activeBlue = isNight ? '#4F7BFF' : RACK_PALETTE.blue;

  return (
    <group name="server-room">
      {/* Raised tile server room floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial
          map={floorTex}
          roughness={isNight ? 0.44 : 0.62}
          metalness={isNight ? 0.25 : 0.1}
        />
      </mesh>

      {/* Architectural rear wall framing the server room */}
      <group position={[0, 3.6, -4.6]}>
        <mesh receiveShadow>
          <boxGeometry args={[26, 7.6, 0.2]} />
          <meshStandardMaterial color={wallColor} roughness={0.82} metalness={0.04} />
        </mesh>
        {/* Subtle vertical architectural wall seams */}
        {[-6, -3, 0, 3, 6].map((wx) => (
          <mesh key={wx} position={[wx, 0, 0.11]}>
            <boxGeometry args={[0.04, 7.4, 0.04]} />
            <meshStandardMaterial color={wallTrim} roughness={0.6} metalness={0.18} />
          </mesh>
        ))}
        {/* Baseboard cable raceway (light brushed architectural trim in Day mode) */}
        <mesh position={[0, -3.38, 0.14]}>
          <boxGeometry args={[26, 0.42, 0.14]} />
          <meshStandardMaterial
            color={isNight ? '#1B2947' : '#CBD6EC'}
            roughness={0.55}
            metalness={0.22}
          />
        </mesh>
        {/* Subtle horizontal glowing ceiling rail */}
        <mesh position={[0, 2.35, 0.16]}>
          <boxGeometry args={[10.5, 0.055, 0.06]} />
          <meshStandardMaterial
            color={activeBlue}
            emissive={activeBlue}
            emissiveIntensity={isNight ? 1.55 : 0.55}
            toneMapped={!isNight}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Subtle blue silhouette separation glow behind rack in Night mode */}
      {isNight && (
        <mesh position={[0, 2.0, -2.8]}>
          <planeGeometry args={[8.5, 6.5]} />
          <meshBasicMaterial
            map={nightGlowTex}
            transparent
            opacity={0.95}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Overhead studio linear light strips */}
      {[-1.9, 1.9].map((lx) => (
        <mesh key={lx} position={[lx, 5.2, 0.2]}>
          <boxGeometry args={[0.14, 0.06, 4.2]} />
          <meshStandardMaterial
            color={isNight ? '#C9D6F2' : '#FFFFFF'}
            emissive={isNight ? '#4F7BFF' : '#FFFFFF'}
            emissiveIntensity={isNight ? 0.9 : 0.65}
          />
        </mesh>
      ))}

      {/* Left & Right floor patch junction pedestals with lit ports */}
      {[-2.8, 2.8].map((px, idx) => (
        <group key={px} position={[px, 0.22, -1.62]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.44, 0.52]} />
            <meshStandardMaterial color={boxColor} roughness={0.5} metalness={0.34} />
          </mesh>
          <mesh position={[0, 0.23, 0]}>
            <boxGeometry args={[0.56, 0.025, 0.46]} />
            <meshStandardMaterial
              color={isNight ? '#263659' : RACK_PALETTE.paleBlue}
              roughness={0.48}
              metalness={0.2}
            />
          </mesh>
          {/* Lit port bank facing the front */}
          {[-0.16, -0.05, 0.06, 0.17].map((portX, pi) => (
            <group key={pi} position={[portX, 0.04, 0.268]}>
              <mesh>
                <boxGeometry args={[0.075, 0.065, 0.014]} />
                <meshStandardMaterial color="#0A1224" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.048, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
                <meshStandardMaterial
                  color={idx === 0 && isFault ? RACK_PALETTE.coral : activeBlue}
                  emissive={idx === 0 && isFault ? RACK_PALETTE.coral : activeBlue}
                  emissiveIntensity={idx === 0 && isFault ? 1.5 : 1.05}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Curved floor cables */}
      <mesh geometry={primaryGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={isFault ? '#6E304C' : boxColor}
          roughness={0.42}
          metalness={0.32}
        />
      </mesh>
      <mesh geometry={backupGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color={isFault ? activeBlue : boxColor}
          roughness={0.42}
          metalness={0.32}
        />
      </mesh>
      <mesh geometry={powerGeo} castShadow receiveShadow>
        <meshStandardMaterial color={isNight ? '#263659' : '#314164'} roughness={0.55} metalness={0.25} />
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
