import { RoundedBox, Cylinder } from '@react-three/drei';
import { PROJECT_PHASES } from '../utils/constants';

/** Warm construction palette — aligned with portfolio 3D models (not flat white/gray). */
const P = {
  grass: '#43a047',
  grassRich: '#2e7d32',
  slab: '#78909c',
  concrete: '#b0bec5',
  concreteRaw: '#90a4ae',
  wall: '#e0e0e0',
  wallWarm: '#ececec',
  cream: '#fff8e1',
  roof: '#8d6e63',
  wood: '#5d4037',
  amber: '#ffb300',
  glass: '#4dd0e1',
  pool: '#00bcd4',
  poolGlow: '#18ffff',
  pipeHot: '#ef6c00',
  pipeCold: '#1565c0',
  asphalt: '#616161',
};

function phaseLevel(phase) {
  const index = PROJECT_PHASES.indexOf(phase);
  return index >= 0 ? index : PROJECT_PHASES.indexOf('finishing');
}

/** US-20: preset structural model that evolves with the project phase string. */
export default function PhaseStructuralModel({ phase = 'planning', discipline = 'custom_build' }) {
  const level = phaseLevel(phase);
  const isPool = discipline === 'luxury_pool';

  const showFoundation = level >= 1;
  const showStructure = level >= 2;
  const showMep = level >= 3;
  const showFinishing = level >= 4;
  const showHandover = level >= 5;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color={showHandover ? P.grass : P.grassRich} roughness={0.9} />
      </mesh>

      {level === 0 && (
        <group>
          <RoundedBox args={[3.2, 0.06, 2.4]} radius={0.02} position={[0, 0.03, 0]}>
            <meshStandardMaterial color={P.cream} transparent opacity={0.5} />
          </RoundedBox>
          {[
            [-1.4, 0.4, -1],
            [1.4, 0.4, -1],
            [-1.4, 0.4, 1],
            [1.4, 0.4, 1],
          ].map((pos, i) => (
            <Cylinder key={i} args={[0.04, 0.04, 0.8, 6]} position={pos} castShadow>
              <meshStandardMaterial color={P.amber} emissive="#ff6f00" emissiveIntensity={0.4} />
            </Cylinder>
          ))}
        </group>
      )}

      {showFoundation && (
        <RoundedBox args={[3, 0.2, 2.2]} radius={0.04} position={[0, 0.1, 0]} receiveShadow>
          <meshStandardMaterial color={P.slab} roughness={0.85} />
        </RoundedBox>
      )}

      {isPool && showFoundation && (
        <RoundedBox args={[1.6, 0.12, 1.1]} radius={0.06} position={[1.2, 0.08, 0.6]}>
          <meshStandardMaterial color={P.concreteRaw} roughness={0.9} />
        </RoundedBox>
      )}

      {showStructure && (
        <group>
          <RoundedBox args={[2.6, 1.8, 2]} radius={0.05} position={[0, 1.1, 0]} castShadow>
            <meshStandardMaterial color={P.concrete} roughness={0.72} />
          </RoundedBox>
          {!showFinishing && (
            <RoundedBox args={[2.7, 0.08, 2.1]} radius={0.02} position={[0, 2.05, 0]}>
              <meshStandardMaterial color={P.concreteRaw} roughness={0.6} />
            </RoundedBox>
          )}
        </group>
      )}

      {showMep && (
        <group>
          <Cylinder args={[0.05, 0.05, 1.4, 8]} position={[-0.5, 1.2, 0.3]} rotation={[0, 0, Math.PI / 2]}>
            <meshStandardMaterial color={P.pipeHot} emissive="#e65100" emissiveIntensity={0.3} />
          </Cylinder>
          <Cylinder args={[0.04, 0.04, 1.2, 8]} position={[0.4, 0.9, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={P.pipeCold} emissive="#0d47a1" emissiveIntensity={0.25} />
          </Cylinder>
        </group>
      )}

      {showFinishing && (
        <group>
          <RoundedBox args={[2.8, 0.15, 2.2]} radius={0.04} position={[0, 2.05, 0]} castShadow>
            <meshStandardMaterial color={P.roof} roughness={0.55} />
          </RoundedBox>
          {[-0.6, 0.6].map((x) => (
            <RoundedBox key={x} args={[0.5, 0.9, 0.06]} radius={0.02} position={[x, 1.1, 1.02]} castShadow>
              <meshStandardMaterial
                color={P.glass}
                transparent
                opacity={0.6}
                metalness={0.2}
                roughness={0.15}
                emissive="#0288d1"
                emissiveIntensity={0.08}
              />
            </RoundedBox>
          ))}
          <RoundedBox args={[2.6, 1.75, 2]} radius={0.05} position={[0, 1.08, 0]}>
            <meshStandardMaterial color={P.wallWarm} roughness={0.48} />
          </RoundedBox>
        </group>
      )}

      {isPool && showFinishing && (
        <RoundedBox args={[1.5, 0.1, 1]} radius={0.08} position={[1.2, 0.18, 0.6]}>
          <meshStandardMaterial
            color={P.pool}
            transparent
            opacity={0.88}
            emissive={P.poolGlow}
            emissiveIntensity={0.4}
          />
        </RoundedBox>
      )}

      {showHandover && (
        <group>
          <RoundedBox args={[1.2, 0.06, 2.8]} radius={0.02} position={[-2.2, 0.03, 0.5]}>
            <meshStandardMaterial color={P.asphalt} roughness={0.8} />
          </RoundedBox>
          {[-2.8, 2.6].map((x) => (
            <Cylinder key={x} args={[0.06, 0.08, 1.2, 6]} position={[x, 0.6, -2]} castShadow>
              <meshStandardMaterial color={P.wood} roughness={0.85} />
            </Cylinder>
          ))}
          {!isPool && (
            <RoundedBox args={[0.5, 0.35, 0.9]} radius={0.06} position={[-2, 0.2, 0.8]} castShadow>
              <meshStandardMaterial color="#263238" roughness={0.4} metalness={0.25} />
            </RoundedBox>
          )}
        </group>
      )}
    </group>
  );
}
