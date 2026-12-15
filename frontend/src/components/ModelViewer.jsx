import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, RoundedBox, useGLTF, Center } from '@react-three/drei';
import { PROJECT_PREVIEW_MODELS } from './portfolioPreviewModels';
import PhaseStructuralModel from './PhaseStructuralModel';
import { getPreviewScene, PHASE_TRACK_SCENE } from './previewSceneConfig';
import { getMediaUrl } from '../utils/mediaUrl';

function FallbackModel() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#4a7c3f" roughness={0.9} />
      </mesh>
      <RoundedBox args={[2.4, 1.5, 2]} radius={0.05} position={[0, 0.75, 0]} castShadow>
        <meshStandardMaterial color="#eceff1" roughness={0.45} />
      </RoundedBox>
    </group>
  );
}

function UploadedGlbModel({ url }) {
  const { scene } = useGLTF(url);
  return (
    <Center>
      <primitive object={scene.clone()} scale={1.4} />
    </Center>
  );
}

function SceneContent({ modelUrl, projectKey, phase, discipline, phaseEngine }) {
  const safeKey =
    projectKey && PROJECT_PREVIEW_MODELS[projectKey] ? projectKey : 'colombo_house';

  try {
    if (modelUrl) {
      return (
        <Suspense fallback={<FallbackModel />}>
          <UploadedGlbModel url={modelUrl} />
        </Suspense>
      );
    }
    if (phaseEngine) {
      return <PhaseStructuralModel phase={phase} discipline={discipline} />;
    }
    const ProjectModel = PROJECT_PREVIEW_MODELS[safeKey];
    if (typeof ProjectModel === 'function') {
      return <ProjectModel phase={phase} discipline={discipline} />;
    }
  } catch {
    // Fall through to safe placeholder
  }
  return <FallbackModel />;
}

/** Pause GPU work when the canvas is off-screen or the tab is hidden */
function FrameGate({ active }) {
  const { invalidate, set } = useThree();
  const wasActive = useRef(active);

  useEffect(() => {
    set({ frameloop: active ? 'demand' : 'never' });
    if (active && !wasActive.current) invalidate();
    wasActive.current = active;
  }, [active, invalidate, set]);

  return null;
}

export default function ModelViewer({
  phase = 'finishing',
  discipline,
  projectKey = null,
  projectTitle = null,
  modelUrl = null,
  className = 'h-80',
  variant = 'light',
  active = true,
  phaseEngine = false,
}) {
  const isDark = variant === 'dark';
  const resolvedModelUrl = modelUrl ? getMediaUrl(modelUrl) : null;
  const phaseLabel = phase ? phase.replace(/_/g, ' ') : 'finishing';
  const label = phaseEngine
    ? `${projectTitle || 'Your project'} · ${phaseLabel} phase (3D structural preview)`
    : projectTitle ||
      (discipline ? discipline.replace(/_/g, ' ') : null) ||
      `Phase: ${phase}`;

  const isAerialPool = !resolvedModelUrl && !phaseEngine && projectKey === 'dananjaya';
  const isResortCompound = !resolvedModelUrl && !phaseEngine && projectKey === 'wild_culture';
  const isInterior =
    !resolvedModelUrl && !phaseEngine && (projectKey === 'kegalle_bathroom' || projectKey === 'bokundara');
  const cameraPosition = resolvedModelUrl
    ? [6, 4.5, 6]
    : phaseEngine
      ? [6.5, 4, 6.5]
      : isAerialPool
      ? [4.5, 9, 4.5]
      : isResortCompound
        ? [9, 7, 9]
        : isInterior
          ? [4.2, 2.8, 4.2]
          : [7, 5.5, 7];
  const orbitTarget = resolvedModelUrl
    ? [0, 0.4, 0]
    : isAerialPool
      ? [0, 0.15, 0]
      : isResortCompound
        ? [0.3, 0.35, 0.8]
        : isInterior
          ? [0, 1, -0.2]
          : [0, 0.6, 0];
  const minDistance = resolvedModelUrl ? 3 : isAerialPool ? 7 : isResortCompound ? 8 : isInterior ? 3.5 : 6;
  const maxDistance = resolvedModelUrl ? 18 : isAerialPool ? 18 : isResortCompound ? 20 : isInterior ? 12 : 16;
  const scene = phaseEngine
    ? PHASE_TRACK_SCENE
    : getPreviewScene(
        projectKey && PROJECT_PREVIEW_MODELS[projectKey] ? projectKey : 'colombo_house',
        isDark
      );
  const showPoolGlow =
    !resolvedModelUrl &&
    ((phaseEngine && discipline === 'luxury_pool') ||
      (!phaseEngine &&
        (projectKey === 'wild_culture' ||
          projectKey === 'dananjaya' ||
          projectKey === 'yala_leopard' ||
          projectKey === 'gaga_bees' ||
          projectKey === 'sky_sea' ||
          projectKey === 'kethaka_aga')));
  const showWarmGlow =
    (phaseEngine && !resolvedModelUrl) ||
    (!resolvedModelUrl &&
      !phaseEngine &&
      (projectKey === 'wild_culture' ||
        projectKey === 'bokundara' ||
        projectKey === 'gaga_bees' ||
        projectKey === 'kegalle_bathroom'));

  return (
    <div
      className={`overflow-hidden ${
        isDark
          ? 'rounded-none border-0 bg-transparent'
          : 'rounded-xl border border-stone-200 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-50'
      } ${className}`}
    >
      <Suspense
        fallback={
          <div
            className={`flex h-full min-h-[200px] items-center justify-center text-sm ${
              isDark ? 'text-slate-400' : 'text-stone-500'
            }`}
          >
            Loading 3D model...
          </div>
        }
      >
        <Canvas
          shadows
          dpr={[1, 1.25]}
          frameloop="demand"
          camera={{ position: cameraPosition, fov: 38 }}
          gl={{
            antialias: false,
            powerPreference: 'high-performance',
            toneMappingExposure: scene.exposure,
          }}
          performance={{ min: 0.5 }}
        >
          <FrameGate active={active} />
          <color attach="background" args={[scene.bg]} />
          <fog attach="fog" args={[scene.fog, scene.fogNear, scene.fogFar]} />
          <ambientLight intensity={scene.ambient + 0.15} />
          <hemisphereLight intensity={0.9} groundColor={scene.hemiGround} color={scene.hemiSky} />
          <directionalLight
            position={[10, 14, 8]}
            intensity={scene.sun}
            castShadow
            shadow-mapSize={[512, 512]}
            shadow-camera-far={28}
            shadow-camera-left={-7}
            shadow-camera-right={7}
            shadow-camera-top={7}
            shadow-camera-bottom={-7}
          />
          <directionalLight position={[-8, 6, -6]} intensity={scene.fill} color={scene.fillColor} />
          {showPoolGlow && (
            <pointLight position={[0, 1.2, 0.5]} intensity={0.45} color="#18ffff" distance={10} decay={2} />
          )}
          {showWarmGlow && (
            <pointLight position={[0, 2, 0]} intensity={0.35} color="#ffab40" distance={8} decay={2} />
          )}
          <SceneContent
            modelUrl={resolvedModelUrl}
            projectKey={projectKey}
            phase={phase}
            discipline={discipline}
            phaseEngine={phaseEngine}
          />
          <OrbitControls
            enablePan={false}
            enableDamping
            dampingFactor={0.12}
            minDistance={minDistance}
            maxDistance={maxDistance}
            maxPolarAngle={Math.PI / 2.15}
            target={orbitTarget}
            makeDefault
          />
        </Canvas>
      </Suspense>
      <p
        className={`border-t px-4 py-2 text-center text-xs ${
          isDark ? 'border-white/5 bg-slate-950/60 text-slate-400' : 'border-stone-200 bg-white text-stone-500'
        }`}
      >
        {label} · Drag to rotate · Scroll to zoom
        {resolvedModelUrl ? ' · Custom uploaded model' : ''}
      </p>
    </div>
  );
}
