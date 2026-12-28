import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { type BladeId, type BladeItem, type FailurePhase, RACK_PALETTE } from '../../data/rackData';
import { ServerRack } from './ServerRack';
import { ServerRoom } from './ServerRoom';

interface RackSceneProps {
  activeBladeId: BladeId | null;
  focusedBladeId?: BladeId | null;
  hoveredBladeId?: BladeId | null;
  failureBladeId?: BladeId | null;
  failurePhase?: FailurePhase;
  explodedBladeId?: BladeId | null;
  selectedPartId?: string | null;
  cameraSection: number; // 0=hero room, 1..4=blades, 5=contact
  resetViewToken: number;
  isNight: boolean;
  onToggleBlade: (blade: BladeItem) => void;
  onHoverBlade?: (bladeId: BladeId | null) => void;
  onSelectPart?: (partId: string) => void;
  onBackgroundClick: () => void;
  onReady?: () => void;
  reducedMotion: boolean;
}

const DEFAULT_TARGET = new THREE.Vector3(0, 1.73, 0);
const BLADE_CAMERA_Y: Record<BladeId, number> = {
  cinebook: 2.70,
  'url-shortener': 2.08,
  'message-broker': 1.46,
  certifications: 0.84,
};

function CameraRig({
  activeBladeId,
  explodedBladeId,
  cameraSection,
  resetViewToken,
  controlsRef,
  reducedMotion,
}: {
  activeBladeId: BladeId | null;
  explodedBladeId: BladeId | null;
  cameraSection: number;
  resetViewToken: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();
  const desiredPos = useRef(new THREE.Vector3(3.95, 2.85, 8.2));
  const desiredTarget = useRef(DEFAULT_TARGET.clone());
  const isAnimating = useRef(false);
  const userInteracting = useRef(false);

  useEffect(() => {
    const isNarrow = size.width < 900;
    const aspect = size.width / Math.max(size.height, 1);
    const distScale = aspect < 0.8 ? 1.42 : aspect < 1.1 ? 1.1 : 1.0;

    if (activeBladeId) {
      const bayY = BLADE_CAMERA_Y[activeBladeId];
      const isExplodedView = explodedBladeId === activeBladeId;
      if (isNarrow) {
        desiredPos.current.set(
          (isExplodedView ? 3.2 : 2.95) * distScale,
          bayY + (isExplodedView ? 1.95 : 1.55),
          (isExplodedView ? 6.8 : 7.35) * distScale
        );
        desiredTarget.current.set(0, bayY - 0.05, isExplodedView ? 0.65 : 0.45);
      } else {
        desiredPos.current.set(
          isExplodedView ? 3.45 : 3.55,
          bayY + (isExplodedView ? 1.92 : 1.65),
          isExplodedView ? 6.35 : 7.75
        );
        desiredTarget.current.set(
          isExplodedView ? 0.55 : 0.42,
          bayY - (isExplodedView ? 0.02 : 0.16),
          isExplodedView ? 0.68 : 0.42
        );
      }
    } else if (cameraSection === 5) {
      // Contact stop — relaxed wide shot framed slightly left so Contact panel breathes
      if (isNarrow) {
        desiredPos.current.set(-3.2 * distScale, 2.75, 8.6 * distScale);
        desiredTarget.current.set(0, 1.7, -0.3);
      } else {
        desiredPos.current.set(-3.4, 2.8, 8.8);
        desiredTarget.current.set(0.4, 1.7, -0.3);
      }
    } else if (cameraSection >= 1 && cameraSection <= 4) {
      const bayY = [2.70, 2.08, 1.46, 0.84][cameraSection - 1];
      desiredPos.current.set(3.4 * distScale, bayY + 0.85, 6.9 * distScale);
      desiredTarget.current.set(0, bayY, 0.2);
    } else {
      // Grand opening server room shot — slight shift right so hero title owns left space on desktop!
      if (isNarrow) {
        desiredPos.current.set(3.9 * distScale, 2.85, 8.3 * distScale);
        desiredTarget.current.set(0, 1.72, -0.1);
      } else {
        desiredPos.current.set(4.15, 2.95, 8.4);
        desiredTarget.current.set(-0.78, 1.72, -0.1);
      }
    }

    isAnimating.current = true;
  }, [activeBladeId, explodedBladeId, cameraSection, resetViewToken, size.width, size.height]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      userInteracting.current = true;
      isAnimating.current = false;
    };
    const onEnd = () => {
      userInteracting.current = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
    };
  }, [controlsRef]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || userInteracting.current || !isAnimating.current) return;

    const dt = Math.min(delta, 0.05);
    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      controls.target.copy(desiredTarget.current);
      controls.update();
      isAnimating.current = false;
      return;
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, 4.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, 4.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, 4.6, dt);

    controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.current.x, 5.2, dt);
    controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.current.y, 5.2, dt);
    controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.current.z, 5.2, dt);
    controls.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.015 &&
      controls.target.distanceTo(desiredTarget.current) < 0.015
    ) {
      isAnimating.current = false;
    }
  });

  return null;
}

// Measures real frame rate after warm-up; switches to low-effects mode below 28 FPS.
function AdaptiveQualityMonitor({
  active,
  onLowEffects,
}: {
  active: boolean;
  onLowEffects: () => void;
}) {
  const startRef = useRef<number | null>(null);
  const sampleStartRef = useRef<number | null>(null);
  const framesRef = useRef(0);
  const triggeredRef = useRef(false);

  useFrame((state) => {
    if (!active || triggeredRef.current) return;
    const now = state.clock.getElapsedTime();
    if (startRef.current === null) {
      startRef.current = now;
      return;
    }
    // 1.5s warm-up skips initial shader compilation spikes
    if (now - startRef.current < 1.5) return;

    if (sampleStartRef.current === null) {
      sampleStartRef.current = now;
      framesRef.current = 0;
      return;
    }

    framesRef.current += 1;
    const elapsed = now - sampleStartRef.current;
    if (elapsed >= 2.0) {
      const avgFps = framesRef.current / elapsed;
      if (avgFps < 28) {
        triggeredRef.current = true;
        onLowEffects();
      } else {
        // Keep sampling cleanly in case the device later slows down
        sampleStartRef.current = now;
        framesRef.current = 0;
      }
    }
  });

  return null;
}

export function RackScene({
  activeBladeId,
  focusedBladeId = null,
  hoveredBladeId = null,
  failureBladeId = null,
  failurePhase = 'idle',
  explodedBladeId = null,
  selectedPartId = null,
  cameraSection,
  resetViewToken,
  isNight,
  onToggleBlade,
  onHoverBlade,
  onSelectPart,
  onBackgroundClick,
  onReady,
  reducedMotion,
}: RackSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [bladeDragging, setBladeDragging] = useState(false);
  const [lowEffects, setLowEffects] = useState(false);

  const bgColor = isNight ? '#0C1426' : '#EDF2FA';

  return (
    <div className="relative h-full w-full" data-low-effects={lowEffects ? 'true' : 'false'}>
      {lowEffects && (
        <span
          className="pointer-events-none absolute right-4 top-3 z-20 rounded-full border border-[#C9D6F2] bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#14213D]/75 backdrop-blur-sm md:right-auto md:top-auto md:left-6 md:bottom-6"
          role="status"
          aria-live="polite"
        >
          Low-effects mode
        </span>
      )}
      <Canvas
        shadows={lowEffects ? false : 'percentage'}
        dpr={lowEffects ? 1 : [1, 1.75]}
        camera={{ position: [4.15, 2.95, 8.4], fov: 32, near: 0.1, far: 60 }}
        gl={{
          antialias: !lowEffects,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isNight ? 1.08 : 1.03,
        }}
        onPointerMissed={() => onBackgroundClick()}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault();
            window.dispatchEvent(new Event('rack:webgl-lost'));
          });
          onReady?.();
        }}
        aria-label="Interactive 3D server room and rack portfolio for Rishi Raj"
        role="img"
      >
        <AdaptiveQualityMonitor
          active={!lowEffects && !reducedMotion}
          onLowEffects={() => setLowEffects(true)}
        />
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 13, 28]} />

      {/* Day / Night Studio Lighting */}
      <ambientLight
        intensity={isNight ? 0.34 : 0.62}
        color={isNight ? '#8AA8FF' : '#F7FAFF'}
      />
      <hemisphereLight
        args={[isNight ? '#5C82D8' : '#FFFFFF', isNight ? '#0C1426' : RACK_PALETTE.paleBlue, isNight ? 0.55 : 0.92]}
      />

      {/* Primary Key Light */}
      <directionalLight
        castShadow={!lowEffects}
        position={[5.5, 7.8, 6.2]}
        intensity={isNight ? 1.1 : 1.65}
        color={isNight ? '#D5E3FF' : '#FFFFFF'}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={3}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.8}
        shadow-camera-bottom={-1.8}
      />

      {/* Rim Light */}
      <directionalLight
        position={[-5.2, 4.4, -4.5]}
        intensity={isNight ? 1.65 : 0.95}
        color={isNight ? '#6892FF' : '#C9D6F2'}
      />

      {/* Front Fill */}
      <directionalLight
        position={[-2.2, 3.0, 6.0]}
        intensity={isNight ? 0.58 : 0.62}
        color={isNight ? '#ADC4FF' : '#FFFFFF'}
      />

      {/* Procedural Offline Studio Reflections */}
      <Environment resolution={256} frames={1} environmentIntensity={isNight ? 0.55 : 0.72}>
        <Lightformer
          form="rect"
          intensity={isNight ? 1.2 : 1.9}
          color={isNight ? '#6E94FF' : '#FFFFFF'}
          position={[0, 6, 3]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={[10, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={isNight ? 0.9 : 1.15}
          color={isNight ? '#2447D8' : RACK_PALETTE.paleBlue}
          position={[-6, 3, -2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color={isNight ? '#C9D6F2' : '#FFFFFF'}
          position={[6, 2.5, 3]}
          rotation={[0, -Math.PI / 2.5, 0]}
          scale={[6, 5, 1]}
        />
      </Environment>

      {/* Full-Screen Server Room: Floor Grid, Cables, Lit Ports, Flowing Request Packets */}
      <ServerRoom
        isNight={isNight}
        failurePhase={failurePhase}
        reducedMotion={reducedMotion}
        lowEffects={lowEffects}
      />

      {/* Center-Stage Brushed Metal & Glass Rack */}
      <ServerRack
        activeBladeId={activeBladeId}
        focusedBladeId={focusedBladeId}
        hoveredBladeId={hoveredBladeId}
        failureBladeId={failureBladeId}
        failurePhase={failurePhase}
        explodedBladeId={explodedBladeId}
        selectedPartId={selectedPartId}
        onToggleBlade={onToggleBlade}
        onHoverBlade={onHoverBlade}
        onSelectPart={onSelectPart}
        onDragLock={setBladeDragging}
        reducedMotion={reducedMotion}
        isNight={isNight}
      />

      {!lowEffects && (
        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={isNight ? 0.48 : 0.34}
          scale={11}
          blur={2.2}
          far={4.4}
          color={isNight ? '#040812' : RACK_PALETTE.ink}
          frames={1}
        />
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!bladeDragging}
        target={[-0.78, 1.72, -0.1]}
        enablePan={false}
        enableZoom={false}
        enableDamping={!reducedMotion}
        dampingFactor={0.07}
        minDistance={3.4}
        maxDistance={13.5}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2 - 0.04}
        minAzimuthAngle={-Math.PI * 0.65}
        maxAzimuthAngle={Math.PI * 0.65}
      />

      <CameraRig
        activeBladeId={activeBladeId}
        explodedBladeId={explodedBladeId}
        cameraSection={cameraSection}
        resetViewToken={resetViewToken}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />
      </Canvas>
    </div>
  );
}

export default RackScene;
