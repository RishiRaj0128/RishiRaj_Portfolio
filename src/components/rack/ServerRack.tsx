import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  type BladeId,
  type BladeItem,
  type FailurePhase,
  BLADES,
  RACK_PALETTE,
} from '../../data/rackData';
import { BladeUnit } from './BladeUnit';
import { createDarkBrushedMetalTexture } from './proceduralTextures';

interface ServerRackProps {
  activeBladeId: BladeId | null;
  focusedBladeId?: BladeId | null;
  hoveredBladeId?: BladeId | null;
  failureBladeId?: BladeId | null;
  failurePhase?: FailurePhase;
  explodedBladeId?: BladeId | null;
  selectedPartId?: string | null;
  onToggleBlade: (blade: BladeItem) => void;
  onHoverBlade?: (bladeId: BladeId | null) => void;
  onSelectPart?: (partId: string) => void;
  onDragLock?: (locked: boolean) => void;
  reducedMotion: boolean;
  isNight: boolean;
}

const BLADE_Y_POSITIONS = [2.70, 2.08, 1.46, 0.84] as const;
const SHELF_DIVIDERS_Y = [3.01, 2.39, 1.77, 1.15, 0.53] as const;
const TOP_LOUVERS_Z = Array.from({ length: 8 }, (_, i) => -0.42 + i * 0.12);
const SIDE_VENT_Z = Array.from({ length: 6 }, (_, i) => -0.40 + i * 0.16);
const FOOT_COORDS: [number, number][] = [
  [-1.06, -0.60],
  [1.06, -0.60],
  [-1.06, 0.60],
  [1.06, 0.60],
];
const CORNER_POSTS: [number, number][] = [
  [-1.16, -0.71],
  [1.16, -0.71],
  [-1.16, 0.71],
  [1.16, 0.71],
];

function RailMountingHoles() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const rows = 24;
  const total = rows * 2;

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      const y = 0.40 + r * 0.122;
      for (const x of [-1.068, 1.068]) {
        dummy.position.set(x, y, 0.706);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [rows]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, total]}>
      <boxGeometry args={[0.026, 0.026, 0.012]} />
      <meshStandardMaterial color="#0A1224" roughness={0.85} metalness={0.1} />
    </instancedMesh>
  );
}

export function ServerRack({
  activeBladeId,
  focusedBladeId = null,
  hoveredBladeId = null,
  failureBladeId = null,
  failurePhase = 'idle',
  explodedBladeId = null,
  selectedPartId = null,
  onToggleBlade,
  onHoverBlade,
  onSelectPart,
  onDragLock,
  reducedMotion,
  isNight,
}: ServerRackProps) {
  const heartbeatRef = useRef<THREE.MeshStandardMaterial>(null);
  const glassDoorRef = useRef<THREE.Group>(null);
  const darkMetalTex = useMemo(() => createDarkBrushedMetalTexture(), []);

  useEffect(() => {
    return () => {
      darkMetalTex.dispose();
    };
  }, [darkMetalTex]);

  // Glass door swings open cleanly whenever a blade is active/hovered/focused
  const doorShouldOpen = Boolean(activeBladeId || hoveredBladeId || focusedBladeId);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (heartbeatRef.current) {
      if (reducedMotion) {
        heartbeatRef.current.emissiveIntensity = isNight ? 1.5 : 1.15;
      } else {
        const t = state.clock.getElapsedTime();
        heartbeatRef.current.emissiveIntensity =
          (isNight ? 1.25 : 0.85) + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6));
      }
    }

    if (glassDoorRef.current) {
      const targetAngle = doorShouldOpen ? -Math.PI * 0.48 : 0;
      if (reducedMotion) {
        glassDoorRef.current.rotation.y = targetAngle;
      } else {
        glassDoorRef.current.rotation.y = THREE.MathUtils.damp(
          glassDoorRef.current.rotation.y,
          targetAngle,
          6.2,
          dt
        );
      }
    }
  });

  const activeBlue = isNight ? '#5C85FF' : RACK_PALETTE.blue;
  const sidePanelColor = isNight ? '#2B3B5C' : '#354863';
  const chassisColor = isNight ? '#1E2A42' : '#1E2A3D';

  return (
    <group name="server-rack" position={[0, 0, 0]}>
      {/* === FOUR MACHINED LEVELING FEET === */}
      {FOOT_COORDS.map(([fx, fz], idx) => (
        <mesh key={idx} castShadow receiveShadow position={[fx, 0.05, fz]}>
          <cylinderGeometry args={[0.105, 0.125, 0.10, 24]} />
          <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.5} metalness={0.42} />
        </mesh>
      ))}

      {/* === BOTTOM PLINTH === */}
      <mesh castShadow receiveShadow position={[0, 0.17, 0]}>
        <boxGeometry args={[2.46, 0.14, 1.56]} />
        <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.46} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.17, 0.785]}>
        <boxGeometry args={[2.22, 0.018, 0.012]} />
        <meshStandardMaterial
          color={activeBlue}
          emissive={activeBlue}
          emissiveIntensity={isNight ? 0.9 : 0.35}
          roughness={0.28}
        />
      </mesh>

      {/* === FOUR BRUSHED CORNER UPRIGHTS WITH THIN GLOWING BLUE EDGES === */}
      {CORNER_POSTS.map(([px, pz], idx) => (
        <group key={idx} position={[px, 1.79, pz]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.12, 3.10, 0.12]} />
            <meshStandardMaterial color={chassisColor} map={darkMetalTex} roughness={0.34} metalness={0.58} />
          </mesh>
          {/* Thin glowing blue front vertical edge strips */}
          {pz > 0 && (
            <mesh position={[px > 0 ? -0.056 : 0.056, 0, 0.062]}>
              <boxGeometry args={[0.014, 3.04, 0.008]} />
              <meshStandardMaterial
                color={activeBlue}
                emissive={activeBlue}
                emissiveIntensity={isNight ? 1.15 : 0.62}
                roughness={0.22}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* Inner vertical mounting rails */}
      <mesh receiveShadow position={[-1.068, 1.79, 0.69]}>
        <boxGeometry args={[0.068, 3.08, 0.03]} />
        <meshStandardMaterial color={RACK_PALETTE.slateMetal} roughness={0.48} metalness={0.44} />
      </mesh>
      <mesh receiveShadow position={[1.068, 1.79, 0.69]}>
        <boxGeometry args={[0.068, 3.08, 0.03]} />
        <meshStandardMaterial color={RACK_PALETTE.slateMetal} roughness={0.48} metalness={0.44} />
      </mesh>
      <RailMountingHoles />

      {/* === LEFT & RIGHT VENTED SIDE PANELS === */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.18, 1.79, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.06, 3.08, 1.32]} />
            <meshStandardMaterial
              color={sidePanelColor}
              map={darkMetalTex}
              roughness={0.38}
              metalness={0.52}
            />
          </mesh>
          <mesh position={[side * 0.033, 1.10, 0]}>
            <boxGeometry args={[0.014, 0.05, 1.24]} />
            <meshStandardMaterial color="#3A4B6C" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[side * 0.033, -1.10, 0]}>
            <boxGeometry args={[0.014, 0.05, 1.24]} />
            <meshStandardMaterial color="#3A4B6C" roughness={0.42} metalness={0.55} />
          </mesh>
          {SIDE_VENT_Z.map((vz, idx) => (
            <mesh key={idx} position={[side * 0.033, 0, vz]}>
              <boxGeometry args={[0.012, 1.78, 0.042]} />
              <meshStandardMaterial color="#0D1422" roughness={0.62} metalness={0.38} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === REAR ENCLOSURE WITH LIT PORT BANK === */}
      <mesh castShadow receiveShadow position={[0, 1.79, -0.71]}>
        <boxGeometry args={[2.22, 3.08, 0.06]} />
        <meshStandardMaterial color={sidePanelColor} roughness={0.58} metalness={0.2} />
      </mesh>
      {[2.55, 1.79, 1.03].map((ry, idx) => (
        <mesh key={idx} castShadow position={[0, ry, -0.755]}>
          <boxGeometry args={[2.04, 0.09, 0.04]} />
          <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.48} metalness={0.38} />
        </mesh>
      ))}
      <mesh position={[0, 2.98, -0.745]}>
        <boxGeometry args={[1.64, 0.34, 0.018]} />
        <meshStandardMaterial color={RACK_PALETTE.slateMetal} roughness={0.6} metalness={0.28} />
      </mesh>
      {/* Rear glowing network ports where floor cables terminate */}
      {[-0.62, 0.62].map((rx) => (
        <group key={rx} position={[rx, 0.52, -0.758]}>
          <mesh>
            <boxGeometry args={[0.20, 0.14, 0.04]} />
            <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.04, -0.025]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.012, 12]} />
            <meshStandardMaterial
              color={activeBlue}
              emissive={activeBlue}
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* === INTERNAL SHELF DIVIDERS === */}
      {SHELF_DIVIDERS_Y.map((sy, idx) => (
        <mesh key={idx} receiveShadow position={[0, sy, 0.01]}>
          <boxGeometry args={[2.18, 0.036, 1.28]} />
          <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.54} metalness={0.32} />
        </mesh>
      ))}

      {/* === TOP FIXED STATUS HEADER BEZEL === */}
      <group position={[0, 3.19, 0.70]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.20, 0.30, 0.08]} />
          <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.42} metalness={0.4} />
        </mesh>
        <mesh position={[-0.48, 0, 0.044]}>
          <boxGeometry args={[1.00, 0.032, 0.01]} />
          <meshStandardMaterial
            color={activeBlue}
            emissive={activeBlue}
            emissiveIntensity={isNight ? 1.15 : 0.4}
            roughness={0.28}
          />
        </mesh>
        {/* Top port LED cluster: Blue healthy, Pale Blue link, Unlit Coral alert */}
        <mesh position={[0.74, 0, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.014, 18]} />
          <meshStandardMaterial
            ref={heartbeatRef}
            color={activeBlue}
            emissive={activeBlue}
            emissiveIntensity={1.15}
            toneMapped={false}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0.82, 0, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.014, 16]} />
          <meshStandardMaterial
            color={RACK_PALETTE.paleBlue}
            emissive={RACK_PALETTE.paleBlue}
            emissiveIntensity={isNight ? 0.8 : 0.45}
            toneMapped={false}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0.89, 0, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.014, 16]} />
          <meshStandardMaterial
            color="#6E304C"
            emissive={RACK_PALETTE.coral}
            emissiveIntensity={0.04}
            roughness={0.38}
          />
        </mesh>
      </group>

      {/* === BOTTOM FIXED PSU / BLANKING BEZEL === */}
      <group position={[0, 0.37, 0.70]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.20, 0.24, 0.08]} />
          <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.48} metalness={0.36} />
        </mesh>
        <mesh position={[0, 0, 0.044]}>
          <boxGeometry args={[1.92, 0.08, 0.01]} />
          <meshStandardMaterial color={RACK_PALETTE.slateMetal} roughness={0.58} metalness={0.28} />
        </mesh>
      </group>

      {/* === TOP CAP LID WITH COOLING LOUVERS === */}
      <mesh castShadow receiveShadow position={[0, 3.40, 0]}>
        <boxGeometry args={[2.48, 0.12, 1.58]} />
        <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.42} metalness={0.42} />
      </mesh>
      <mesh position={[0, 3.40, 0.795]}>
        <boxGeometry args={[2.44, 0.024, 0.014]} />
        <meshStandardMaterial
          color={activeBlue}
          emissive={activeBlue}
          emissiveIntensity={isNight ? 0.95 : 0.35}
          roughness={0.28}
        />
      </mesh>
      <mesh receiveShadow position={[0, 3.462, -0.02]}>
        <boxGeometry args={[2.06, 0.018, 1.12]} />
        <meshStandardMaterial color={sidePanelColor} roughness={0.52} metalness={0.2} />
      </mesh>
      {TOP_LOUVERS_Z.map((lz, idx) => (
        <mesh key={idx} position={[0, 3.473, lz]}>
          <boxGeometry args={[1.82, 0.014, 0.048]} />
          <meshStandardMaterial color={RACK_PALETTE.slateMetal} roughness={0.62} metalness={0.28} />
        </mesh>
      ))}

      {/* === FOUR BLADE BAYS === */}
      {BLADES.map((blade, index) => (
        <BladeUnit
          key={blade.id}
          blade={blade}
          yPosition={BLADE_Y_POSITIONS[index]}
          isOpen={activeBladeId === blade.id}
          isKeyboardFocused={focusedBladeId === blade.id}
          failurePhase={failureBladeId === blade.id ? failurePhase : 'idle'}
          isExploded={explodedBladeId === blade.id}
          selectedPartId={activeBladeId === blade.id ? selectedPartId : null}
          brushedMetalTex={darkMetalTex}
          isNight={isNight}
          onToggle={onToggleBlade}
          onHover={onHoverBlade}
          onSelectPart={onSelectPart}
          onDragLock={onDragLock}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* === HINGED GLASS RACK DOOR (pivots around left front upright) === */}
      <group
        ref={glassDoorRef}
        position={[-1.21, 1.79, 0.89]}
        name="glass-rack-door"
      >
        {/* Offset frame centered across front opening */}
        <group position={[1.21, 0, 0]}>
          {/* Lightweight specular tempered glass pane */}
          <mesh raycast={() => null}>
            <boxGeometry args={[2.24, 3.04, 0.022]} />
            <meshPhysicalMaterial
              color={isNight ? '#8BB0FF' : '#C9DDF2'}
              transparent
              opacity={isNight ? 0.14 : 0.13}
              roughness={0.05}
              metalness={0.22}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              reflectivity={0.9}
              depthWrite={false}
            />
          </mesh>
          {/* Slim brushed door frame rails */}
          <mesh position={[-1.13, 0, 0]}>
            <boxGeometry args={[0.045, 3.12, 0.038]} />
            <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.38} metalness={0.5} />
          </mesh>
          <mesh position={[1.13, 0, 0]}>
            <boxGeometry args={[0.045, 3.12, 0.038]} />
            <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.38} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.54, 0]}>
            <boxGeometry args={[2.30, 0.045, 0.038]} />
            <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.38} metalness={0.5} />
          </mesh>
          <mesh position={[0, -1.54, 0]}>
            <boxGeometry args={[2.30, 0.045, 0.038]} />
            <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.38} metalness={0.5} />
          </mesh>
          {/* Door vertical blue handle strip on right edge */}
          <mesh position={[1.05, 0, 0.034]}>
            <boxGeometry args={[0.026, 0.56, 0.024]} />
            <meshStandardMaterial
              color={activeBlue}
              emissive={activeBlue}
              emissiveIntensity={isNight ? 0.7 : 0.2}
              roughness={0.28}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
