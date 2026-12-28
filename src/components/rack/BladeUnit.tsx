import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { type BladeId, type BladeItem, type FailurePhase, RACK_PALETTE } from '../../data/rackData';
import { createBladeLabelTexture } from './proceduralTextures';

interface BladeUnitProps {
  blade: BladeItem;
  yPosition: number;
  isOpen: boolean;
  isKeyboardFocused?: boolean;
  failurePhase?: FailurePhase;
  isExploded?: boolean;
  selectedPartId?: string | null;
  brushedMetalTex: THREE.CanvasTexture;
  isNight: boolean;
  onToggle: (blade: BladeItem) => void;
  onHover?: (bladeId: BladeId | null) => void;
  onSelectPart?: (partId: string) => void;
  onDragLock?: (locked: boolean) => void;
  reducedMotion: boolean;
}

const SLIDE_CLOSED_Z = 0;
const SLIDE_HOVER_Z = 0.16;
const SLIDE_OPEN_Z = 1.24;

const FACEPLATE_W = 2.18;
const FACEPLATE_H = 0.52;
const FACEPLATE_Z = 0.725;
const THUMBSCREWS: [number, number][] = [
  [-1.045, 0.165],
  [-1.045, -0.165],
  [1.045, 0.165],
  [1.045, -0.165],
];

function ExplodableGroup({
  targetPos,
  reducedMotion,
  children,
  onClickPart,
}: {
  targetPos: [number, number, number];
  reducedMotion: boolean;
  children: React.ReactNode;
  onClickPart?: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    if (reducedMotion) {
      ref.current.position.set(targetPos[0], targetPos[1], targetPos[2]);
      return;
    }
    const dt = Math.min(delta, 0.05);
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, targetPos[0], 7.5, dt);
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, targetPos[1], 7.5, dt);
    ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, targetPos[2], 7.5, dt);
  });

  return (
    <group
      ref={ref}
      position={targetPos}
      onClick={
        onClickPart
          ? (event) => {
              event.stopPropagation();
              onClickPart();
            }
          : undefined
      }
    >
      {children}
    </group>
  );
}

function CineBookInternals({
  isOpen,
  isFault,
  isExploded,
  selectedPartId,
  onSelectPart,
  reducedMotion,
  activeBlue,
}: {
  isOpen: boolean;
  isFault: boolean;
  isExploded: boolean;
  selectedPartId: string | null;
  onSelectPart?: (partId: string) => void;
  reducedMotion: boolean;
  activeBlue: string;
}) {
  const isSel = (id: string) => selectedPartId === id;

  return (
    <group>
      {/* 1. GitHub Actions CI/CD Heatsink Bus */}
      <ExplodableGroup
        targetPos={isExploded ? [-0.22, 0.34, -0.05] : [0, 0, 0]}
        reducedMotion={reducedMotion}
        onClickPart={isExploded ? () => onSelectPart?.('github-actions') : undefined}
      >
        <group position={[0, -0.09, 0.18]}>
          <mesh castShadow receiveShadow position={[-0.625, -0.06, 0]}>
            <boxGeometry args={[0.42, 0.06, 0.56]} />
            <meshStandardMaterial color={RACK_PALETTE.slateMetal} roughness={0.42} metalness={0.46} />
          </mesh>
          {[ -0.78, -0.702, -0.624, -0.546, -0.468 ].map((x, idx) => (
            <mesh key={idx} castShadow receiveShadow position={[x, 0.05, 0]}>
              <boxGeometry args={[0.028, 0.18, 0.52]} />
              <meshStandardMaterial
                color={isSel('github-actions') ? activeBlue : RACK_PALETTE.ink}
                roughness={0.36}
                metalness={0.56}
              />
            </mesh>
          ))}
          <mesh position={[-0.625, 0.145, 0]}>
            <boxGeometry args={[0.41, 0.022, 0.075]} />
            <meshStandardMaterial
              color={activeBlue}
              emissive={activeBlue}
              emissiveIntensity={isSel('github-actions') ? 1.15 : 0.25}
              roughness={0.28}
            />
          </mesh>
        </group>
      </ExplodableGroup>

      {/* 2. Spring Boot Compute Module */}
      <ExplodableGroup
        targetPos={isExploded ? [-0.04, 0.44, 0.12] : [0, 0, 0]}
        reducedMotion={reducedMotion}
        onClickPart={isExploded ? () => onSelectPart?.('spring-boot') : undefined}
      >
        <group position={[-0.08, -0.08, 0.12]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.50, 0.22, 0.64]} />
            <meshStandardMaterial
              color={isSel('spring-boot') ? '#243C7A' : RACK_PALETTE.ink}
              roughness={0.42}
              metalness={0.4}
            />
          </mesh>
          <mesh position={[0, 0.118, 0]}>
            <boxGeometry args={[0.44, 0.022, 0.56]} />
            <meshStandardMaterial
              color={activeBlue}
              emissive={activeBlue}
              emissiveIntensity={isSel('spring-boot') ? 1.0 : 0.2}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0.14, 0.132, 0.18]}>
            <boxGeometry args={[0.09, 0.012, 0.04]} />
            <meshStandardMaterial
              color={isFault ? RACK_PALETTE.coral : activeBlue}
              emissive={isFault ? RACK_PALETTE.coral : activeBlue}
              emissiveIntensity={isFault ? 1.5 : isOpen ? 1.2 : 0.5}
              roughness={0.28}
            />
          </mesh>
        </group>
      </ExplodableGroup>

      {/* 3. PostgreSQL Primary Storage Caddy */}
      <ExplodableGroup
        targetPos={isExploded ? [0.16, 0.22, -0.14] : [0, 0, 0]}
        reducedMotion={reducedMotion}
        onClickPart={isExploded ? () => onSelectPart?.('postgresql') : undefined}
      >
        <group position={[0.38, -0.09, 0.08]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.18, 0.22]} />
            <meshStandardMaterial
              color={isSel('postgresql') ? '#DCE8FF' : RACK_PALETTE.faceplate}
              roughness={0.42}
              metalness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.096, 0]}>
            <boxGeometry args={[0.20, 0.016, 0.044]} />
            <meshStandardMaterial
              color={activeBlue}
              emissive={activeBlue}
              emissiveIntensity={isSel('postgresql') ? 1.2 : 0.2}
              roughness={0.3}
            />
          </mesh>
        </group>
      </ExplodableGroup>

      {/* 4. Redis Cache Caddy */}
      <ExplodableGroup
        targetPos={isExploded ? [0.22, 0.38, 0.24] : [0, 0, 0]}
        reducedMotion={reducedMotion}
        onClickPart={isExploded ? () => onSelectPart?.('redis') : undefined}
      >
        <group position={[0.38, -0.09, 0.36]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.18, 0.22]} />
            <meshStandardMaterial
              color={isSel('redis') ? '#DCE8FF' : RACK_PALETTE.faceplate}
              roughness={0.42}
              metalness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.096, 0]}>
            <boxGeometry args={[0.20, 0.016, 0.044]} />
            <meshStandardMaterial
              color={isSel('redis') ? RACK_PALETTE.coral : activeBlue}
              emissive={isSel('redis') ? RACK_PALETTE.coral : activeBlue}
              emissiveIntensity={isSel('redis') ? 1.1 : 0.2}
              roughness={0.3}
            />
          </mesh>
        </group>
      </ExplodableGroup>

      {/* 5. Kubernetes Orchestration Array (twin fan cooling deck) */}
      <ExplodableGroup
        targetPos={isExploded ? [0.34, 0.24, 0.05] : [0, 0, 0]}
        reducedMotion={reducedMotion}
        onClickPart={isExploded ? () => onSelectPart?.('kubernetes') : undefined}
      >
        {[-0.14, 0.22].map((zOff, idx) => (
          <group key={idx} position={[0.74, -0.09, zOff]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.30, 0.18, 0.30]} />
              <meshStandardMaterial
                color={isSel('kubernetes') ? '#243C7A' : RACK_PALETTE.slateMetal}
                roughness={0.45}
                metalness={0.36}
              />
            </mesh>
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry args={[0.115, 0.115, 0.02, 24]} />
              <meshStandardMaterial
                color={isSel('kubernetes') ? activeBlue : RACK_PALETTE.ink}
                emissive={isSel('kubernetes') ? activeBlue : '#000000'}
                emissiveIntensity={isSel('kubernetes') ? 0.55 : 0}
                roughness={0.38}
                metalness={0.45}
              />
            </mesh>
            <mesh position={[0, 0.106, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.014, 18]} />
              <meshStandardMaterial color={RACK_PALETTE.paleBlue} roughness={0.32} metalness={0.5} />
            </mesh>
          </group>
        ))}
      </ExplodableGroup>
    </group>
  );
}

function OtherBladeInternals({
  id,
  isOpen,
  failurePhase,
  isExploded,
  selectedPartId,
  onSelectPart,
  reducedMotion,
  activeBlue,
}: {
  id: BladeId;
  isOpen: boolean;
  failurePhase: FailurePhase;
  isExploded: boolean;
  selectedPartId: string | null;
  onSelectPart?: (partId: string) => void;
  reducedMotion: boolean;
  activeBlue: string;
}) {
  const isFault = failurePhase === 'fault';
  const isRecovered = failurePhase === 'recovered';
  const isSel = (partId: string) => selectedPartId === partId;

  if (id === 'url-shortener') {
    return (
      <group>
        {/* Redis Streams rails */}
        <ExplodableGroup
          targetPos={isExploded ? [-0.24, 0.34, 0.05] : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.('redis-streams') : undefined}
        >
          {[-0.28, -0.02, 0.24].map((zPos, idx) => (
            <group key={idx} position={[-0.44, -0.09, zPos]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.88, 0.09, 0.13]} />
                <meshStandardMaterial
                  color={isSel('redis-streams') ? '#243C7A' : RACK_PALETTE.ink}
                  roughness={0.44}
                  metalness={0.38}
                />
              </mesh>
              <mesh position={[0, 0.052, 0]}>
                <boxGeometry args={[0.80, 0.018, 0.055]} />
                <meshStandardMaterial
                  color={isFault ? RACK_PALETTE.coral : activeBlue}
                  emissive={isFault ? RACK_PALETTE.coral : activeBlue}
                  emissiveIntensity={
                    isFault ? 1.0 : isSel('redis-streams') ? 1.1 : isOpen ? 0.35 + idx * 0.12 : 0.12
                  }
                  roughness={0.3}
                />
              </mesh>
            </group>
          ))}
        </ExplodableGroup>

        {/* Circuit Breaker module */}
        <ExplodableGroup
          targetPos={isExploded ? [0, 0.44, 0.08] : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.('circuit-breaker') : undefined}
        >
          <group position={[0.26, -0.06, 0.08]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.24, 0.56]} />
              <meshStandardMaterial
                color={isSel('circuit-breaker') ? '#243C7A' : RACK_PALETTE.slateMetal}
                roughness={0.42}
                metalness={0.4}
              />
            </mesh>
            <mesh position={[0, 0.132, 0]}>
              <boxGeometry args={[0.24, 0.036, 0.16]} />
              <meshStandardMaterial
                color={isFault ? RACK_PALETTE.coral : activeBlue}
                emissive={isFault ? RACK_PALETTE.coral : activeBlue}
                emissiveIntensity={isFault ? 0.85 : isSel('circuit-breaker') ? 1.0 : isRecovered ? 0.4 : 0.12}
                roughness={0.28}
              />
            </mesh>
          </group>
        </ExplodableGroup>

        {/* k6 Load Bank capacitor array */}
        <ExplodableGroup
          targetPos={isExploded ? [0.28, 0.28, 0.04] : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.('load-bank') : undefined}
        >
          {[
            [0.64, -0.14],
            [0.82, -0.14],
            [0.64, 0.14],
            [0.82, 0.14],
          ].map(([cx, cz], idx) => (
            <group key={idx} position={[cx, -0.06, cz]}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.065, 0.065, 0.22, 20]} />
                <meshStandardMaterial
                  color={isSel('load-bank') ? '#DCE8FF' : RACK_PALETTE.faceplate}
                  roughness={0.36}
                  metalness={0.28}
                />
              </mesh>
              <mesh position={[0, 0.115, 0]}>
                <cylinderGeometry args={[0.048, 0.048, 0.014, 18]} />
                <meshStandardMaterial
                  color={isSel('load-bank') ? activeBlue : RACK_PALETTE.ink}
                  roughness={0.42}
                  metalness={0.42}
                />
              </mesh>
            </group>
          ))}
        </ExplodableGroup>
      </group>
    );
  }

  if (id === 'message-broker') {
    return (
      <group>
        {/* ClusterController replication bus */}
        <ExplodableGroup
          targetPos={isExploded ? [0, 0.28, -0.18] : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.('cluster-controller') : undefined}
        >
          <mesh position={[0, -0.11, -0.12]}>
            <boxGeometry args={[1.64, 0.04, 0.08]} />
            <meshStandardMaterial
              color={isSel('cluster-controller') ? activeBlue : RACK_PALETTE.slateMetal}
              roughness={0.45}
              metalness={0.38}
            />
          </mesh>
        </ExplodableGroup>

        {/* Center Leader Node */}
        <ExplodableGroup
          targetPos={isExploded ? [0, 0.44, 0.12] : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.('leader-node') : undefined}
        >
          <group position={[0, -0.04, 0.12]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.28, 0.56]} />
              <meshStandardMaterial
                color={isSel('leader-node') ? '#243C7A' : RACK_PALETTE.ink}
                roughness={0.44}
                metalness={0.38}
              />
            </mesh>
            <mesh position={[0, 0.148, 0]}>
              <boxGeometry args={[0.36, 0.018, 0.48]} />
              <meshStandardMaterial
                color={isFault ? RACK_PALETTE.coral : isRecovered ? RACK_PALETTE.faceplate : activeBlue}
                emissive={isFault ? RACK_PALETTE.coral : !isRecovered ? activeBlue : '#000000'}
                emissiveIntensity={isFault ? 0.8 : isSel('leader-node') ? 0.9 : 0.2}
                roughness={0.3}
              />
            </mesh>
          </group>
        </ExplodableGroup>

        {/* ISR Follower Nodes */}
        {[-0.58, 0.58].map((fx, idx) => {
          const isElected = isRecovered && idx === 0;
          return (
            <ExplodableGroup
              key={fx}
              targetPos={isExploded ? [idx === 0 ? -0.22 : 0.22, 0.24, 0.08] : [0, 0, 0]}
              reducedMotion={reducedMotion}
              onClickPart={isExploded ? () => onSelectPart?.('isr-followers') : undefined}
            >
              <group position={[fx, -0.08, 0.12]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.42, 0.20, 0.56]} />
                  <meshStandardMaterial
                    color={isSel('isr-followers') ? '#243C7A' : RACK_PALETTE.slateMetal}
                    roughness={0.44}
                    metalness={0.36}
                  />
                </mesh>
                <mesh position={[0, 0.108, 0]}>
                  <boxGeometry args={[0.36, 0.018, 0.48]} />
                  <meshStandardMaterial
                    color={isElected ? activeBlue : RACK_PALETTE.faceplate}
                    emissive={isElected ? activeBlue : '#000000'}
                    emissiveIntensity={isElected ? 0.7 : 0}
                    roughness={0.32}
                  />
                </mesh>
              </group>
            </ExplodableGroup>
          );
        })}

        {/* MetadataService durable log sled */}
        <ExplodableGroup
          targetPos={isExploded ? [0, 0.18, -0.26] : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.('metadata-service') : undefined}
        >
          <mesh castShadow receiveShadow position={[0, -0.10, -0.34]}>
            <boxGeometry args={[1.66, 0.12, 0.16]} />
            <meshStandardMaterial
              color={isSel('metadata-service') ? '#DCE8FF' : RACK_PALETTE.faceplateMuted}
              roughness={0.48}
              metalness={0.2}
            />
          </mesh>
        </ExplodableGroup>
      </group>
    );
  }

  // Certifications — twin credential plaques
  return (
    <group>
      {[
        { px: -0.46, partId: 'aws-cert', offset: [-0.18, 0.30, 0.06] as [number, number, number] },
        { px: 0.46, partId: 'iit-cert', offset: [0.18, 0.30, 0.06] as [number, number, number] },
      ].map(({ px, partId, offset }) => (
        <ExplodableGroup
          key={partId}
          targetPos={isExploded ? offset : [0, 0, 0]}
          reducedMotion={reducedMotion}
          onClickPart={isExploded ? () => onSelectPart?.(partId) : undefined}
        >
          <group position={[px, -0.11, 0.08]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.78, 0.11, 0.72]} />
              <meshStandardMaterial
                color={isSel(partId) ? '#243C7A' : RACK_PALETTE.ink}
                roughness={0.46}
                metalness={0.38}
              />
            </mesh>
            <mesh receiveShadow position={[0, 0.062, 0]}>
              <boxGeometry args={[0.68, 0.024, 0.62]} />
              <meshStandardMaterial color={RACK_PALETTE.faceplate} roughness={0.38} metalness={0.14} />
            </mesh>
            <mesh position={[0, 0.078, -0.16]}>
              <boxGeometry args={[0.48, 0.012, 0.065]} />
              <meshStandardMaterial
                color={activeBlue}
                emissive={activeBlue}
                emissiveIntensity={isSel(partId) ? 0.9 : 0.18}
                roughness={0.28}
              />
            </mesh>
          </group>
        </ExplodableGroup>
      ))}
    </group>
  );
}

export function BladeUnit({
  blade,
  yPosition,
  isOpen,
  isKeyboardFocused = false,
  failurePhase = 'idle',
  isExploded = false,
  selectedPartId = null,
  brushedMetalTex,
  isNight,
  onToggle,
  onHover,
  onSelectPart,
  onDragLock,
  reducedMotion,
}: BladeUnitProps) {
  const groupRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.MeshStandardMaterial>(null);
  const alertLedRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hovered, setHovered] = useState(false);

  // Pointer drag-to-pull-out tracking
  const dragStateRef = useRef<{ active: boolean; startY: number; dragged: boolean }>({
    active: false,
    startY: 0,
    dragged: false,
  });

  const interactive = blade.implemented;
  const isFault = failurePhase === 'fault';
  const isRecovered = failurePhase === 'recovered';
  const activeBlue = isNight ? '#4F7BFF' : RACK_PALETTE.blue;

  useEffect(() => {
    return () => {
      if (interactive) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [interactive]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (groupRef.current) {
      const targetZ = !interactive
        ? -0.02
        : isOpen
          ? SLIDE_OPEN_Z
          : hovered || isKeyboardFocused
            ? SLIDE_HOVER_Z
            : SLIDE_CLOSED_Z;

      // Subtle lift on hover / keyboard focus
      const targetY =
        yPosition + (!isOpen && (hovered || isKeyboardFocused) && !reducedMotion ? 0.028 : 0);
      const targetX = isFault && !reducedMotion ? Math.sin(t * 28) * 0.02 : 0;

      if (reducedMotion) {
        groupRef.current.position.set(0, yPosition, targetZ);
      } else {
        const lambda = isOpen ? 8.2 : 11;
        groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, targetZ, lambda, dt);
        groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 10, dt);
        groupRef.current.position.x = isFault
          ? targetX
          : THREE.MathUtils.damp(groupRef.current.position.x, 0, 14, dt);
      }
    }

    if (beaconRef.current) {
      if (!interactive) {
        beaconRef.current.emissiveIntensity = 0.08;
      } else if (isFault) {
        beaconRef.current.emissiveIntensity = reducedMotion
          ? 1.6
          : 1.1 + 1.4 * (0.5 + 0.5 * Math.sin(t * 10));
      } else if (reducedMotion) {
        beaconRef.current.emissiveIntensity = isOpen ? 1.8 : 1.15;
      } else {
        const phase = blade.slot * 0.65;
        const pulse = 0.5 + 0.5 * Math.sin(t * (isOpen ? 4.2 : 1.9) + phase);
        beaconRef.current.emissiveIntensity = (isNight ? 1.15 : 0.85) + pulse * 0.65;
      }
    }

    if (alertLedRef.current) {
      alertLedRef.current.emissiveIntensity = isFault
        ? reducedMotion
          ? 1.7
          : 1.2 + 0.9 * (0.5 + 0.5 * Math.sin(t * 12))
        : 0.04;
    }
  });

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    event.stopPropagation();
    setHovered(true);
    onHover?.(blade.id);
    document.body.style.cursor = 'grab';
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    event.stopPropagation();
    setHovered(false);
    onHover?.(null);
    if (!dragStateRef.current.active) {
      document.body.style.cursor = 'auto';
    }
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    event.stopPropagation();
    dragStateRef.current = { active: true, startY: event.clientY, dragged: false };
    onDragLock?.(true);
    document.body.style.cursor = 'grabbing';
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!dragStateRef.current.active) return;
    const dy = event.clientY - dragStateRef.current.startY;
    if (Math.abs(dy) > 18) {
      dragStateRef.current.dragged = true;
    }
  };

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    if (!dragStateRef.current.active) return;
    event.stopPropagation();
    const { dragged, startY } = dragStateRef.current;
    const dy = event.clientY - startY;
    dragStateRef.current.active = false;
    onDragLock?.(false);
    document.body.style.cursor = hovered ? 'grab' : 'auto';

    if (dragged) {
      // Pull downward/out opens; push upward/in closes
      if (dy > 18 && !isOpen) onToggle(blade);
      else if (dy < -18 && isOpen) onToggle(blade);
    } else {
      onToggle(blade);
    }
  };

  const highlighted = hovered || isKeyboardFocused || isOpen;
  const labelTex = useMemo(
    () => createBladeLabelTexture(blade.id, blade.code, blade.title, highlighted),
    [blade.id, blade.code, blade.title, highlighted]
  );

  useEffect(() => {
    return () => {
      labelTex.dispose();
    };
  }, [labelTex]);

  return (
    <group
      ref={groupRef}
      position={[0, yPosition, 0]}
      name={`blade-${blade.id}`}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Internal chassis tray */}
      <mesh castShadow receiveShadow position={[0, -0.20, 0.07]}>
        <boxGeometry args={[2.02, 0.04, 1.24]} />
        <meshStandardMaterial
          color={isNight ? '#223354' : RACK_PALETTE.paleBlue}
          roughness={0.5}
          metalness={0.28}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[-0.99, -0.02, 0.07]}>
        <boxGeometry args={[0.04, 0.36, 1.24]} />
        <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.44} metalness={0.42} />
      </mesh>
      <mesh castShadow receiveShadow position={[0.99, -0.02, 0.07]}>
        <boxGeometry args={[0.04, 0.36, 1.24]} />
        <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.44} metalness={0.42} />
      </mesh>
      <mesh position={[-1.02, -0.05, 0.02]}>
        <boxGeometry args={[0.025, 0.11, 1.14]} />
        <meshStandardMaterial color="#9BB0D4" roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh position={[1.02, -0.05, 0.02]}>
        <boxGeometry args={[0.025, 0.11, 1.14]} />
        <meshStandardMaterial color="#9BB0D4" roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, -0.02, -0.53]}>
        <boxGeometry args={[1.98, 0.36, 0.04]} />
        <meshStandardMaterial color={RACK_PALETTE.ink} roughness={0.48} metalness={0.38} />
      </mesh>

      {/* Modular internal hardware */}
      {blade.id === 'cinebook' ? (
        <CineBookInternals
          isOpen={isOpen}
          isFault={isFault}
          isExploded={isExploded}
          selectedPartId={selectedPartId}
          onSelectPart={onSelectPart}
          reducedMotion={reducedMotion}
          activeBlue={activeBlue}
        />
      ) : (
        <OtherBladeInternals
          id={blade.id}
          isOpen={isOpen}
          failurePhase={failurePhase}
          isExploded={isExploded}
          selectedPartId={selectedPartId}
          onSelectPart={onSelectPart}
          reducedMotion={reducedMotion}
          activeBlue={activeBlue}
        />
      )}

      {/* === FRONT FACEPLATE (separates cleanly when exploded!) === */}
      <ExplodableGroup
        targetPos={isExploded ? [0, 0, 0.42] : [0, 0, 0]}
        reducedMotion={reducedMotion}
        onClickPart={
          isExploded
            ? () => {
                if (blade.id === 'cinebook') onSelectPart?.('react');
                else if (blade.id === 'url-shortener') onSelectPart?.('url-faceplate');
                else if (blade.id === 'message-broker') onSelectPart?.('broker-faceplate');
              }
            : undefined
        }
      >
        <mesh castShadow receiveShadow position={[0, 0, FACEPLATE_Z]}>
          <boxGeometry args={[FACEPLATE_W, FACEPLATE_H, 0.048]} />
          <meshStandardMaterial color="#0E1525" map={brushedMetalTex} roughness={0.34} metalness={0.58} />
        </mesh>

        {/* Crisp dark brushed metal faceplate with large readable blade name & icon */}
        <mesh receiveShadow position={[-0.14, 0, FACEPLATE_Z + 0.028]}>
          <boxGeometry args={[1.66, FACEPLATE_H - 0.06, 0.016]} />
          <meshStandardMaterial
            map={labelTex}
            roughness={0.44}
            metalness={0.18}
          />
        </mesh>

        {/* Distinct glowing top & bottom accent edge strips when highlighted or active */}
        <mesh position={[0, FACEPLATE_H * 0.5 - 0.012, FACEPLATE_Z + 0.032]}>
          <boxGeometry args={[FACEPLATE_W - 0.14, 0.014, 0.008]} />
          <meshStandardMaterial
            color={isFault ? RACK_PALETTE.coral : activeBlue}
            emissive={isFault ? RACK_PALETTE.coral : activeBlue}
            emissiveIntensity={isFault ? 1.4 : highlighted ? 1.05 : 0.25}
            roughness={0.22}
          />
        </mesh>

        {THUMBSCREWS.map(([tx, ty], idx) => (
          <mesh key={idx} position={[tx, ty, FACEPLATE_Z + 0.032]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.022, 16]} />
            <meshStandardMaterial color="#8BA0C4" roughness={0.24} metalness={0.78} />
          </mesh>
        ))}

        {/* === DISTINCT 3D FRONT-PANEL MOTIF PER BLADE (right side bay) === */}
        <group position={[0.48, 0, FACEPLATE_Z + 0.038]}>
          {blade.id === 'cinebook' && (
            <group>
              {/* Recessed widescreen cinema display + 2x4 seat matrix */}
              <mesh position={[0, 0.085, 0]}>
                <boxGeometry args={[0.32, 0.095, 0.012]} />
                <meshStandardMaterial
                  color="#183068"
                  emissive={activeBlue}
                  emissiveIntensity={highlighted ? 0.9 : 0.42}
                  roughness={0.2}
                />
              </mesh>
              {[0, 1].map((row) =>
                [0, 1, 2, 3].map((col) => (
                  <mesh key={`${row}-${col}`} position={[-0.11 + col * 0.074, -0.025 - row * 0.068, 0.004]}>
                    <boxGeometry args={[0.052, 0.044, 0.012]} />
                    <meshStandardMaterial
                      color={col === 1 && row === 0 ? '#7AA2FF' : isFault ? RACK_PALETTE.coral : '#2D4E9E'}
                      emissive={col === 1 && row === 0 ? '#7AA2FF' : isFault ? RACK_PALETTE.coral : activeBlue}
                      emissiveIntensity={isFault ? 0.9 : highlighted ? 0.55 : 0.2}
                      roughness={0.28}
                    />
                  </mesh>
                ))
              )}
            </group>
          )}

          {blade.id === 'url-shortener' && (
            <group>
              {/* Twin link blocks connected by glowing redirect bridge */}
              <mesh position={[-0.10, 0.035, 0.004]}>
                <boxGeometry args={[0.10, 0.09, 0.016]} />
                <meshStandardMaterial color="#1F3050" roughness={0.34} metalness={0.55} />
              </mesh>
              <mesh position={[0.10, -0.035, 0.004]}>
                <boxGeometry args={[0.10, 0.09, 0.016]} />
                <meshStandardMaterial color="#1F3050" roughness={0.34} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0, 0.012]} rotation={[0, 0, -0.35]}>
                <boxGeometry args={[0.20, 0.024, 0.01]} />
                <meshStandardMaterial
                  color={isFault ? RACK_PALETTE.coral : activeBlue}
                  emissive={isFault ? RACK_PALETTE.coral : activeBlue}
                  emissiveIntensity={isFault ? 1.2 : highlighted ? 0.95 : 0.45}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0.10, -0.035, 0.014]}>
                <boxGeometry args={[0.042, 0.042, 0.008]} />
                <meshStandardMaterial
                  color="#9EB7FF"
                  emissive="#5C85FF"
                  emissiveIntensity={0.65}
                />
              </mesh>
            </group>
          )}

          {blade.id === 'message-broker' && (
            <group>
              {/* Three connected cluster nodes (elevated leader + 2 followers) */}
              <mesh position={[-0.06, 0.02, 0.002]} rotation={[0, 0, 0.85]}>
                <boxGeometry args={[0.13, 0.016, 0.008]} />
                <meshStandardMaterial color={activeBlue} emissive={activeBlue} emissiveIntensity={0.45} />
              </mesh>
              <mesh position={[0.06, 0.02, 0.002]} rotation={[0, 0, -0.85]}>
                <boxGeometry args={[0.13, 0.016, 0.008]} />
                <meshStandardMaterial color={activeBlue} emissive={activeBlue} emissiveIntensity={0.45} />
              </mesh>
              <mesh position={[0, -0.072, 0.002]}>
                <boxGeometry args={[0.20, 0.014, 0.008]} />
                <meshStandardMaterial color="#5C85FF" emissive="#5C85FF" emissiveIntensity={0.35} />
              </mesh>
              {/* Leader node */}
              <mesh position={[0, 0.08, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.046, 0.046, 0.018, 20]} />
                <meshStandardMaterial
                  color={isFault ? RACK_PALETTE.coral : activeBlue}
                  emissive={isFault ? RACK_PALETTE.coral : activeBlue}
                  emissiveIntensity={isFault ? 1.4 : highlighted ? 0.95 : 0.55}
                  roughness={0.22}
                />
              </mesh>
              {/* Two follower nodes */}
              {[-0.10, 0.10].map((nx, idx) => (
                <mesh key={nx} position={[nx, -0.072, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.036, 0.036, 0.016, 18]} />
                  <meshStandardMaterial
                    color={isRecovered && idx === 0 ? activeBlue : '#7AA2FF'}
                    emissive={isRecovered && idx === 0 ? activeBlue : '#3B5FC0'}
                    emissiveIntensity={isRecovered && idx === 0 ? 1.15 : 0.4}
                    roughness={0.26}
                  />
                </mesh>
              ))}
            </group>
          )}

          {blade.id === 'certifications' && (
            <group>
              {/* Two raised brushed credential badge plaques */}
              {[-0.085, 0.085].map((bx) => (
                <group key={bx} position={[bx, 0, 0.004]}>
                  <mesh>
                    <boxGeometry args={[0.135, 0.22, 0.014]} />
                    <meshStandardMaterial color="#1D2B45" roughness={0.34} metalness={0.5} />
                  </mesh>
                  <mesh position={[0, 0.06, 0.01]}>
                    <boxGeometry args={[0.095, 0.022, 0.006]} />
                    <meshStandardMaterial
                      color={activeBlue}
                      emissive={activeBlue}
                      emissiveIntensity={highlighted ? 0.9 : 0.45}
                    />
                  </mesh>
                  <mesh position={[0, -0.01, 0.01]}>
                    <boxGeometry args={[0.085, 0.016, 0.006]} />
                    <meshStandardMaterial color="#C9D6F2" roughness={0.4} />
                  </mesh>
                  <mesh position={[0, -0.055, 0.01]}>
                    <boxGeometry args={[0.062, 0.016, 0.006]} />
                    <meshStandardMaterial color="#7AA2FF" roughness={0.4} />
                  </mesh>
                </group>
              ))}
            </group>
          )}
        </group>

        {/* Status LED cluster */}
        <group position={[0.72, 0, FACEPLATE_Z + 0.036]}>
          <mesh>
            <boxGeometry args={[0.082, 0.30, 0.012]} />
            <meshStandardMaterial color="#0A101D" roughness={0.46} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.082, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 18]} />
            <meshStandardMaterial
              ref={beaconRef}
              color={isFault ? RACK_PALETTE.coral : activeBlue}
              emissive={isFault ? RACK_PALETTE.coral : activeBlue}
              emissiveIntensity={1.2}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 16]} />
            <meshStandardMaterial
              color={RACK_PALETTE.paleBlue}
              emissive={RACK_PALETTE.paleBlue}
              emissiveIntensity={isOpen ? 0.95 : 0.45}
              toneMapped={false}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[0, -0.072, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 16]} />
            <meshStandardMaterial
              ref={alertLedRef}
              color={isFault ? RACK_PALETTE.coral : '#5E2740'}
              emissive={RACK_PALETTE.coral}
              emissiveIntensity={0.04}
              toneMapped={!isFault}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Twin machined blue grab handles positioned clear of icon and LEDs */}
        {[-0.955, 0.925].map((hx, idx) => (
          <group key={idx} position={[hx, 0, FACEPLATE_Z + 0.036]}>
            <mesh castShadow position={[0, 0.145, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.022, 0.095, 16]} />
              <meshStandardMaterial color={activeBlue} roughness={0.28} metalness={0.44} />
            </mesh>
            <mesh castShadow position={[0, -0.145, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.022, 0.095, 16]} />
              <meshStandardMaterial color={activeBlue} roughness={0.28} metalness={0.44} />
            </mesh>
            <mesh castShadow position={[0, 0, 0.094]}>
              <boxGeometry args={[0.042, 0.34, 0.032]} />
              <meshStandardMaterial
                color={activeBlue}
                emissive={activeBlue}
                emissiveIntensity={highlighted ? 0.32 : 0.08}
                roughness={0.24}
                metalness={0.42}
              />
            </mesh>
          </group>
        ))}
      </ExplodableGroup>
    </group>
  );
}
