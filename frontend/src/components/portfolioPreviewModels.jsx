import { RoundedBox, Cylinder, Sphere } from '@react-three/drei';
import { resolveProjectModelKey } from './projectModelKeys';

export { resolveProjectModelKey };

/** Saturated palette matched to portfolio photography */
const C = {
  grass: '#66bb6a',
  grassRich: '#43a047',
  grassDeep: '#2e7d32',
  pool: '#00e5ff',
  poolMid: '#00bcd4',
  poolDeep: '#0091ea',
  poolGlow: '#18ffff',
  wood: '#a1887f',
  woodDeck: '#8d5524',
  woodWarm: '#d7a86e',
  concrete: '#eceff1',
  concreteRaw: '#b0bec5',
  white: '#ffffff',
  cream: '#fff8e1',
  ochre: '#ffb300',
  ochreWall: '#f9a825',
  terracotta: '#e64a19',
  terracottaRoof: '#d84315',
  marble: '#fafafa',
  amber: '#ffc107',
  glass: '#4dd0e1',
  nightWater: '#1565c0',
  duskSky: '#3949ab',
  foliage: '#1b5e20',
  foliageLight: '#66bb6a',
  rust: '#bf360c',
  charcoal: '#263238',
};

function Ground({ color = C.grassRich, size = 16 }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color={color} roughness={0.88} />
    </mesh>
  );
}

function Glass({ position, size = [1, 1, 0.05], rotation = [0, 0, 0] }) {
  return (
    <RoundedBox args={size} radius={0.02} position={position} rotation={rotation} castShadow>
      <meshStandardMaterial
        color={C.glass}
        metalness={0.35}
        roughness={0.12}
        transparent
        opacity={0.55}
        emissive="#4fc3f7"
        emissiveIntensity={0.12}
      />
    </RoundedBox>
  );
}

function PoolWater({ args, radius = 0.05, position, glow = 0.28, color = C.pool }) {
  return (
    <RoundedBox args={args} radius={radius} position={position}>
      <meshStandardMaterial
        color={color}
        metalness={0.15}
        roughness={0.18}
        transparent
        opacity={0.92}
        emissive={C.poolGlow}
        emissiveIntensity={glow}
      />
    </RoundedBox>
  );
}

function Concrete({ position, size, color = C.concreteRaw }) {
  return (
    <RoundedBox args={size} radius={0.04} position={position} castShadow>
      <meshStandardMaterial color={color} roughness={0.68} />
    </RoundedBox>
  );
}

/** Colombo 07 — brutalist L-plan two-storey with central tower & carport */
export function ColomboHouseModel() {
  return (
    <group>
      <Ground color={C.grass} />
      <RoundedBox args={[1.8, 0.04, 4.2]} radius={0.02} position={[-0.2, 0.02, 2.6]} receiveShadow>
        <meshStandardMaterial color="#78909c" roughness={0.75} />
      </RoundedBox>
      <Concrete position={[0, 1.35, 0]} size={[1.1, 2.7, 1.1]} color="#c5c5c5" />
      {[-0.18, 0.18].map((z) => (
        <Glass key={z} position={[0.56, 1.5, z]} size={[0.08, 1.6, 0.22]} />
      ))}
      <Concrete position={[-1.55, 0.75, 0.35]} size={[2.2, 1.5, 2]} color="#e0e0e0" />
      <Concrete position={[-1.55, 2.05, 0.2]} size={[2.4, 1.35, 1.7]} color={C.white} />
      <RoundedBox args={[2.5, 0.1, 1.8]} radius={0.02} position={[-1.55, 2.78, 0.2]} castShadow>
        <meshStandardMaterial color="#ececec" roughness={0.5} />
      </RoundedBox>
      {[-0.9, -0.2, 0.5].map((x) => (
        <Glass key={`l-${x}`} position={[x, 0.8, 1.38]} size={[0.55, 1.1, 0.05]} />
      ))}
      {[-0.7, 0.1].map((x) => (
        <Glass key={`u-${x}`} position={[x, 2.1, 1.18]} size={[0.5, 0.9, 0.05]} />
      ))}
      <Concrete position={[1.35, 0.75, 0.8]} size={[1.6, 1.5, 2.2]} color="#e0e0e0" />
      <Concrete position={[1.55, 2, 0.5]} size={[1.9, 1.2, 1.6]} color={C.white} />
      <group position={[2.5, 0, 1.2]}>
        <RoundedBox args={[1.6, 0.08, 2.4]} radius={0.02} position={[0, 1.55, 0]} castShadow>
          <meshStandardMaterial color="#f0f0f0" />
        </RoundedBox>
        <Cylinder args={[0.05, 0.05, 1.5, 8]} position={[-0.6, 0.75, 0.9]} castShadow>
          <meshStandardMaterial color="#757575" metalness={0.4} />
        </Cylinder>
        <Cylinder args={[0.05, 0.05, 1.5, 8]} position={[0.6, 0.75, 0.9]} castShadow>
          <meshStandardMaterial color="#757575" metalness={0.4} />
        </Cylinder>
        <RoundedBox args={[0.55, 0.35, 0.95]} radius={0.08} position={[-0.35, 0.2, 0.5]} castShadow>
          <meshStandardMaterial color="#263238" roughness={0.4} metalness={0.3} />
        </RoundedBox>
        <RoundedBox args={[0.55, 0.35, 0.95]} radius={0.08} position={[0.35, 0.2, 0.5]} castShadow>
          <meshStandardMaterial color="#1a1a1a" roughness={0.35} metalness={0.35} />
        </RoundedBox>
      </group>
    </group>
  );
}

function WarmGlow({ position, size = [1, 0.8, 0.04], intensity = 1.1 }) {
  return (
    <RoundedBox args={size} radius={0.02} position={position}>
      <meshStandardMaterial color="#ffecb3" emissive="#ff9100" emissiveIntensity={intensity} />
    </RoundedBox>
  );
}

function PalmTree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <Cylinder args={[0.08, 0.1, 1.5, 8]} position={[0, 0.75, 0]} castShadow>
        <meshStandardMaterial color="#6d4c41" roughness={0.85} />
      </Cylinder>
      {[0, 1, 2, 3, 4].map((i) => (
        <RoundedBox
          key={i}
          args={[0.14, 0.7, 0.24]}
          radius={0.05}
          position={[
            Math.cos((i / 5) * Math.PI * 2) * 0.4,
            1.45 + (i % 2) * 0.06,
            Math.sin((i / 5) * Math.PI * 2) * 0.4,
          ]}
          rotation={[0.35, (i / 5) * Math.PI * 2, 0.15]}
          castShadow
        >
          <meshStandardMaterial color={C.foliage} roughness={0.5} />
        </RoundedBox>
      ))}
      <Sphere args={[0.05, 6, 6]} position={[0, 0.08, 0]}>
        <meshStandardMaterial color="#ffab00" emissive="#ff6d00" emissiveIntensity={1} />
      </Sphere>
    </group>
  );
}

function ShadeTree({ position, scale = 1, foliage = C.foliageLight }) {
  return (
    <group position={position} scale={scale}>
      <Cylinder args={[0.12, 0.16, 0.75, 10]} position={[0, 0.38, 0]} castShadow>
        <meshStandardMaterial color="#6d4c41" roughness={0.88} />
      </Cylinder>
      <Sphere args={[0.5, 16, 16]} position={[0, 1, 0]} castShadow>
        <meshStandardMaterial color={foliage} roughness={0.58} />
      </Sphere>
      <Sphere args={[0.38, 14, 14]} position={[0.25, 1.2, 0.15]} castShadow>
        <meshStandardMaterial color={C.grassRich} roughness={0.52} />
      </Sphere>
    </group>
  );
}

function LatticeParapet({ width, depth, y, yPos }) {
  const segments = Math.floor(width * 3);
  return (
    <group position={[0, yPos, 0]}>
      {Array.from({ length: segments }).map((_, i) => {
        const t = i / segments;
        const x = -width / 2 + t * width;
        return (
          <RoundedBox
            key={`front-${i}`}
            args={[0.04, 0.12, 0.04]}
            radius={0.01}
            position={[x, y, depth / 2]}
            castShadow
          >
            <meshStandardMaterial color="#212121" roughness={0.85} />
          </RoundedBox>
        );
      })}
    </group>
  );
}

/** Wild Culture Hotel — luxury retreat compound: pool, glass pavilion, alfresco deck */
export function WildCultureModel() {
  return (
    <group>
      <Ground color={C.grassDeep} />

      {/* Lawn between pond and buildings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.8]} receiveShadow>
        <planeGeometry args={[8, 3]} />
        <meshStandardMaterial color={C.grassRich} roughness={0.85} />
      </mesh>

      {/* Foreground reflection pond + fountain (cover photo) */}
      <RoundedBox args={[5.5, 0.16, 2.8]} radius={0.35} position={[0, 0.02, 2.6]}>
        <meshStandardMaterial
          color={C.nightWater}
          metalness={0.25}
          roughness={0.15}
          transparent
          opacity={0.9}
          emissive="#283593"
          emissiveIntensity={0.18}
        />
      </RoundedBox>
      <group position={[0.6, 0.12, 2.4]}>
        {[0, 1, 2, 3].map((i) => (
          <Sphere
            key={i}
            args={[0.2 + (i % 2) * 0.1, 10, 10]}
            position={[(i - 1.5) * 0.28, 0.1 + i * 0.08, (i % 2) * 0.15]}
            castShadow
          >
            <meshStandardMaterial color="#e0e0e0" roughness={0.7} />
          </Sphere>
        ))}
        <Cylinder args={[0.025, 0.025, 0.65, 6]} position={[0, 0.55, 0]}>
          <meshStandardMaterial color="#4fc3f7" emissive="#00b0ff" emissiveIntensity={0.75} />
        </Cylinder>
      </group>

      {/* Glass dining pavilion — warm lit interior */}
      <group position={[0, 0, -0.2]}>
        <RoundedBox args={[4.2, 0.08, 2.4]} radius={0.02} position={[0, 0.04, 0]} receiveShadow>
          <meshStandardMaterial color="#424242" roughness={0.7} />
        </RoundedBox>
        <Cylinder args={[0.07, 0.09, 1.25, 8]} position={[-1.85, 0.62, 0]} castShadow>
          <meshStandardMaterial color="#1a1a1a" />
        </Cylinder>
        <Cylinder args={[0.07, 0.09, 1.25, 8]} position={[1.85, 0.62, 0]} castShadow>
          <meshStandardMaterial color="#1a1a1a" />
        </Cylinder>
        <RoundedBox args={[4, 0.1, 2.2]} radius={0.02} position={[0, 1.28, 0]} castShadow>
          <meshStandardMaterial color="#263238" />
        </RoundedBox>
        <LatticeParapet width={4} depth={2.2} y={0.06} yPos={1.28} />
        {[-1.2, -0.4, 0.4, 1.2].map((x) => (
          <Glass key={x} position={[x, 0.68, 1.12]} size={[0.7, 1, 0.05]} />
        ))}
        <WarmGlow position={[0, 0.7, 0]} size={[3.2, 0.9, 1.6]} intensity={0.85} />
        {[-1.1, -0.35, 0.35, 1.1].map((x) => (
          <group key={`lounge-${x}`} position={[x, 0.1, 1.55]}>
            <RoundedBox args={[0.5, 0.1, 0.24]} radius={0.03} castShadow>
              <meshStandardMaterial color={C.wood} />
            </RoundedBox>
            <RoundedBox args={[0.38, 0.06, 0.18]} radius={0.02} position={[0, 0.14, 0.12]} castShadow>
              <meshStandardMaterial color={C.woodDeck} />
            </RoundedBox>
          </group>
        ))}
      </group>

      {/* Infinity pool deck + lit pool */}
      <group position={[2.8, 0, 0.5]}>
        <RoundedBox args={[3.2, 0.06, 4.2]} radius={0.02} position={[0, 0.03, 0]} receiveShadow>
          <meshStandardMaterial color="#90a4ae" roughness={0.5} />
        </RoundedBox>
        <PoolWater args={[1.4, 0.22, 3.6]} position={[-0.2, 0.11, 0]} glow={0.45} color={C.pool} />
        <RoundedBox args={[0.08, 0.22, 3.5]} radius={0.01} position={[-0.95, 0.11, 0]}>
          <meshStandardMaterial color={C.white} emissive="#80deea" emissiveIntensity={0.4} />
        </RoundedBox>
        {/* Pool lodge — dark roof veranda */}
        <RoundedBox args={[1.3, 0.95, 3.8]} radius={0.04} position={[1.1, 0.48, 0]} castShadow>
          <meshStandardMaterial color={C.cream} roughness={0.4} />
        </RoundedBox>
        <mesh position={[1.1, 1.08, 0]} rotation={[0, 0, 0]} castShadow>
          <boxGeometry args={[1.4, 0.12, 4]} />
          <meshStandardMaterial color="#37474f" roughness={0.7} />
        </mesh>
        {[-1.2, 0, 1.2].map((z) => (
          <Cylinder key={z} args={[0.07, 0.08, 0.95, 8]} position={[0.35, 0.48, z]} castShadow>
            <meshStandardMaterial color="#fafafa" />
          </Cylinder>
        ))}
        <WarmGlow position={[1.1, 0.55, 0]} size={[0.9, 0.6, 3]} intensity={0.75} />
        {[-1.3, 0, 1.3].map((z) => (
          <PalmTree key={z} position={[-1.6, 0, z]} scale={0.85} />
        ))}
      </group>

      {/* Alfresco bar deck — grid roof pavilion */}
      <group position={[-2.6, 0, 1.2]}>
        <RoundedBox args={[2.4, 0.07, 2.8]} radius={0.02} position={[0, 0.035, 0]} receiveShadow>
          <meshStandardMaterial color="#546e7a" roughness={0.6} />
        </RoundedBox>
        {[-0.9, 0.9].map((x) =>
          [-1, 1].map((z) => (
            <Cylinder key={`${x}-${z}`} args={[0.05, 0.06, 1.15, 8]} position={[x, 0.58, z]} castShadow>
              <meshStandardMaterial color="#212121" metalness={0.35} />
            </Cylinder>
          ))
        )}
        {[-0.45, 0, 0.45].map((x) => (
          <RoundedBox key={`beam-x-${x}`} args={[0.03, 0.03, 2.6]} radius={0.005} position={[x, 1.14, 0]} castShadow>
            <meshStandardMaterial color="#212121" metalness={0.4} />
          </RoundedBox>
        ))}
        {[-0.9, 0, 0.9].map((z) => (
          <RoundedBox key={`beam-z-${z}`} args={[2, 0.03, 0.03]} radius={0.005} position={[0, 1.14, z]} castShadow>
            <meshStandardMaterial color="#212121" metalness={0.4} />
          </RoundedBox>
        ))}
        <RoundedBox args={[2.1, 0.04, 2.5]} radius={0.01} position={[0, 1.17, 0]}>
          <meshStandardMaterial color="#cfd8dc" transparent opacity={0.35} roughness={0.2} metalness={0.2} />
        </RoundedBox>
        {[-0.5, 0.5].map((x) => (
          <group key={x} position={[x, 0.1, 0]}>
            <RoundedBox args={[0.75, 0.18, 0.75]} radius={0.08} position={[0, 0.12, 0]} castShadow>
              <meshStandardMaterial color="#90a4ae" roughness={0.75} />
            </RoundedBox>
            {[-0.35, 0.35].map((dx) =>
              [-0.35, 0.35].map((dz) => (
                <RoundedBox
                  key={`${dx}-${dz}`}
                  args={[0.28, 0.32, 0.28]}
                  radius={0.06}
                  position={[dx, 0.32, dz]}
                  castShadow
                >
                  <meshStandardMaterial color={C.wood} roughness={0.65} />
                </RoundedBox>
              ))
            )}
          </group>
        ))}
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.95, 0]}>
            <coneGeometry args={[0.18, 0.28, 12]} />
            <meshStandardMaterial color="#ff9100" emissive="#ff6d00" emissiveIntensity={0.85} />
          </mesh>
        ))}
      </group>

      {/* Resort landscaping */}
      <ShadeTree position={[-3.5, 0, -1.5]} scale={1.3} foliage={C.foliage} />
      <ShadeTree position={[4.2, 0, 2.5]} scale={1.15} foliage={C.grassRich} />
      <ShadeTree position={[-3, 0, 2.8]} scale={1} foliage={C.foliageLight} />
      {[-2.5, 3.5].map((x) => (
        <Sphere key={x} args={[0.06, 6, 6]} position={[x, 0.12, -1.8]}>
          <meshStandardMaterial color="#ffab00" emissive="#ff6d00" emissiveIntensity={0.9} />
        </Sphere>
      ))}
    </group>
  );
}

/** Yala Leopard — freeform pool, stick fence, thatched cabana */
export function YalaLeopardModel() {
  return (
    <group>
      <Ground color={C.grass} />
      <RoundedBox args={[4.8, 0.05, 3.6]} radius={0.02} position={[0, 0.025, 0]} receiveShadow>
        <meshStandardMaterial color={C.concrete} roughness={0.5} />
      </RoundedBox>
      <PoolWater args={[3.8, 0.22, 2.4]} radius={0.35} position={[0, 0.11, 0.3]} glow={0.35} color={C.poolMid} />
      <Cylinder args={[0.03, 0.03, 0.7, 8]} position={[1.5, 0.35, 1.2]} rotation={[0.25, 0, 0]}>
        <meshStandardMaterial color="#cfd8dc" metalness={0.85} roughness={0.2} />
      </Cylinder>
      {[-0.6, -0.2, 0.2, 0.6].map((x, i) => (
        <RoundedBox key={x} args={[0.35, 0.45, 0.35]} radius={0.04} position={[x, 0.25, -0.8]} castShadow>
          <meshStandardMaterial color={C.wood} roughness={0.65} />
        </RoundedBox>
      ))}
      {Array.from({ length: 18 }).map((_, i) => (
        <Cylinder
          key={i}
          args={[0.015, 0.02, 0.7 + (i % 4) * 0.15, 4]}
          position={[-2 + i * 0.22, 0.35, -1.6]}
          castShadow
        >
          <meshStandardMaterial color={C.woodDeck} roughness={0.85} />
        </Cylinder>
      ))}
      <group position={[0, 0, -1.6]}>
        <Cylinder args={[0.06, 0.08, 1.1, 8]} position={[-0.5, 0.55, 0]} castShadow>
          <meshStandardMaterial color="#5d4037" />
        </Cylinder>
        <Cylinder args={[0.06, 0.08, 1.1, 8]} position={[0.5, 0.55, 0]} castShadow>
          <meshStandardMaterial color="#5d4037" />
        </Cylinder>
        <Cylinder args={[0.9, 1.1, 0.28, 14]} position={[0, 1.15, 0]} castShadow>
          <meshStandardMaterial color="#e6b422" roughness={0.82} />
        </Cylinder>
      </group>
    </group>
  );
}

/** Gaga Bees — infinity pool, thatched bungalows row */
export function GagaBeesModel() {
  return (
    <group>
      <Ground color={C.grassRich} />
      <RoundedBox args={[4.2, 0.06, 2.8]} radius={0.02} position={[0, 0.03, 1.2]} receiveShadow>
        <meshStandardMaterial color="#cfd8dc" roughness={0.55} />
      </RoundedBox>
      <PoolWater args={[3.6, 0.24, 2.2]} position={[0, 0.12, 1.2]} glow={0.4} color={C.poolDeep} />
      <RoundedBox args={[0.9, 0.12, 1.4]} radius={0.04} position={[1.1, 0.06, 1.5]} castShadow>
        <meshStandardMaterial color={C.poolDeep} transparent opacity={0.88} emissive={C.poolGlow} emissiveIntensity={0.2} metalness={0.15} roughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.6, 0.12, 0.35]} radius={0.08} position={[1.6, 0.1, 0.5]} rotation={[0, 0.3, 0]} castShadow>
        <meshStandardMaterial color={C.ochre} roughness={0.5} />
      </RoundedBox>
      {[-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => (
        <group key={x} position={[x, 0, -1.8 - (i % 2) * 0.3]}>
          <RoundedBox args={[1.1, 0.85, 1]} radius={0.04} position={[0, 0.42, 0]} castShadow>
            <meshStandardMaterial color={C.woodWarm} roughness={0.7} />
          </RoundedBox>
          <mesh position={[0, 1.05, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.95, 0.65, 4]} />
            <meshStandardMaterial color="#d4a017" roughness={0.8} />
          </mesh>
          <Sphere args={[0.06, 8, 8]} position={[0, 0.7, 0.52]}>
            <meshStandardMaterial color="#ffab00" emissive="#ff6d00" emissiveIntensity={0.85} />
          </Sphere>
        </group>
      ))}
      {[-0.8, 0.8].map((x) => (
        <group key={x} position={[x, 0, 0.2]}>
          <Cylinder args={[0.35, 0.35, 0.04, 12]} position={[0, 0.55, 0]}>
            <meshStandardMaterial color="#e53935" />
          </Cylinder>
          <Cylinder args={[0.02, 0.02, 0.55, 6]} position={[0, 0.28, 0]}>
            <meshStandardMaterial color="#616161" />
          </Cylinder>
        </group>
      ))}
    </group>
  );
}

/** SKY SEA — white L-hotel, courtyard pool, zigzag balconies */
export function SkySeaModel() {
  return (
    <group>
      <Ground color={C.grass} />
      <RoundedBox args={[4.5, 0.05, 2.8]} radius={0.02} position={[0.3, 0.025, 0.8]} receiveShadow>
        <meshStandardMaterial color={C.concrete} />
      </RoundedBox>
      <PoolWater args={[3.2, 0.22, 1.8]} position={[0.2, 0.11, 0.9]} glow={0.38} color="#29b6f6" />
      <Concrete position={[-1.8, 0.55, -0.8]} size={[3.6, 1.1, 1.4]} color={C.white} />
      <Concrete position={[-1.8, 1.65, -0.8]} size={[3.6, 1, 1.4]} color={C.white} />
      <Concrete position={[-1.8, 2.65, -0.8]} size={[3.6, 0.9, 1.4]} color="#f5f5f5" />
      {[-0.6, 0.2, 1].map((x) => (
        <Cylinder key={x} args={[0.08, 0.1, 2.6, 10]} position={[x, 1.3, 0.05]} castShadow>
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </Cylinder>
      ))}
      {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((x) => (
        <Glass key={x} position={[x, 0.55, 0.02]} size={[0.55, 0.75, 0.04]} />
      ))}
      {[-2.2, -1.2, -0.2, 0.6, 1.4, 2.2].map((x, i) => (
        <RoundedBox key={x} args={[0.5, 0.35, 0.06]} radius={0.01} position={[x, 1.55, 0.05]} castShadow>
          <meshStandardMaterial color="#ffffff" />
        </RoundedBox>
      ))}
      <Concrete position={[1.6, 0.45, 1.6]} size={[1.8, 0.9, 1.2]} color="#fafafa" />
      {[-0.2, 0.5, 1.2].map((x) => (
        <group key={x} position={[x, 0, 1.5]}>
          <Cylinder args={[0.04, 0.05, 0.9, 8]} position={[0, 0.45, 0]} castShadow>
            <meshStandardMaterial color="#5d4037" />
          </Cylinder>
          <Sphere args={[0.22, 10, 10]} position={[0, 1.05, 0]} castShadow>
            <meshStandardMaterial color={C.grassRich} />
          </Sphere>
        </group>
      ))}
      {[-0.5, 0.4, 1.3].map((x) => (
        <RoundedBox key={x} args={[0.5, 0.08, 0.22]} radius={0.02} position={[x, 0.12, 2.1]} castShadow>
          <meshStandardMaterial color="#5d4037" roughness={0.65} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Bokundara — interior living room cutaway with stairs & marble wall */
export function BokundaraModel() {
  return (
    <group>
      <RoundedBox args={[5, 0.08, 4]} radius={0.02} position={[0, 0.04, 0]} receiveShadow>
        <meshStandardMaterial color={C.wood} roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[4.8, 2.4, 0.12]} radius={0.02} position={[0, 1.2, -1.9]} castShadow>
        <meshStandardMaterial color={C.marble} roughness={0.28} />
      </RoundedBox>
      <RoundedBox args={[0.12, 2.2, 3.8]} radius={0.01} position={[2.35, 1.1, 0]} castShadow>
        <meshStandardMaterial color="#fafafa" roughness={0.2} metalness={0.05} />
      </RoundedBox>
      <RoundedBox args={[0.5, 2.2, 3.8]} radius={0.02} position={[-2.1, 1.1, 0]} castShadow>
        <meshStandardMaterial color="#5d4037" roughness={0.7} />
      </RoundedBox>
      <Glass position={[-2.35, 1, 0.5]} size={[0.06, 1.8, 2.8]} />
      <RoundedBox args={[2.2, 0.45, 0.75]} radius={0.08} position={[0.2, 0.35, 0.3]} castShadow>
        <meshStandardMaterial color="#cfd8dc" roughness={0.55} />
      </RoundedBox>
      <RoundedBox args={[0.55, 0.5, 0.55]} radius={0.1} position={[-0.8, 0.35, 0.8]} castShadow>
        <meshStandardMaterial color={C.ochreWall} roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.55, 0.5, 0.55]} radius={0.1} position={[0.5, 0.35, 1]} castShadow>
        <meshStandardMaterial color={C.ochreWall} roughness={0.4} />
      </RoundedBox>
      <Cylinder args={[0.35, 0.35, 0.04, 16]} position={[0.3, 2.15, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#fff176" emissive="#ffeb3b" emissiveIntensity={0.65} />
      </Cylinder>
      <Cylinder args={[0.22, 0.22, 0.03, 16]} position={[0.3, 2.2, 0.2]} rotation={[Math.PI / 2, 0, 0.5]}>
        <meshStandardMaterial color={C.white} emissive="#fff59d" emissiveIntensity={0.55} />
      </Cylinder>
      {[
        [1.5, 0.2, -0.5],
        [1.7, 0.38, -0.35],
        [1.9, 0.56, -0.2],
        [2.1, 0.74, -0.05],
      ].map((pos, i) => (
        <RoundedBox key={i} args={[0.45, 0.06, 0.25]} radius={0.015} position={pos} rotation={[0, -0.4, 0]} castShadow>
          <meshStandardMaterial color="#8d6e63" roughness={0.55} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.04, 1.6, 1.2]} radius={0.01} position={[1.8, 1, -0.3]}>
        <meshStandardMaterial color="#81d4fa" transparent opacity={0.55} emissive="#4fc3f7" emissiveIntensity={0.08} metalness={0.2} roughness={0.15} />
      </RoundedBox>
    </group>
  );
}

/** Galle Estate — ochre colonial bungalow, veranda columns, hip roof */
export function GalleEstateModel() {
  return (
    <group>
      <Ground color={C.grassRich} />
      {[-1.5, -0.5, 0.5, 1.5].map((x, i) => (
        <RoundedBox key={x} args={[0.45, 0.05, 0.45]} radius={0.04} position={[x, 0.025, 2.5 - i * 0.3]} receiveShadow>
          <meshStandardMaterial color="#757575" roughness={0.8} />
        </RoundedBox>
      ))}
      <RoundedBox args={[4.6, 0.25, 2.4]} radius={0.03} position={[0, 0.12, 0]} receiveShadow>
        <meshStandardMaterial color="#616161" roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[4.4, 1.05, 2.2]} radius={0.04} position={[0, 0.65, -0.15]} castShadow>
        <meshStandardMaterial color={C.ochreWall} roughness={0.58} />
      </RoundedBox>
      <RoundedBox args={[4.6, 0.1, 1.3]} radius={0.02} position={[0, 0.12, 1.35]} receiveShadow>
        <meshStandardMaterial color="#424242" roughness={0.75} />
      </RoundedBox>
      {[-1.5, -0.5, 0.5, 1.5].map((x) => (
        <Cylinder key={x} args={[0.11, 0.13, 1.15, 12]} position={[x, 0.62, 1.35]} castShadow>
          <meshStandardMaterial color={C.ochre} roughness={0.5} />
        </Cylinder>
      ))}
      <mesh position={[0, 1.35, -0.15]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.3, 0.7, 4]} />
        <meshStandardMaterial color={C.terracottaRoof} roughness={0.58} />
      </mesh>
      <RoundedBox args={[0.55, 0.7, 0.08]} radius={0.03} position={[0, 0.5, 1.42]} castShadow>
        <meshStandardMaterial color="#3e2723" />
      </RoundedBox>
      <RoundedBox args={[0.45, 0.35, 0.06]} radius={0.02} position={[1.8, 0.25, 1.3]} castShadow>
        <meshStandardMaterial color="#5d4037" />
      </RoundedBox>
      <Sphere args={[0.55, 14, 14]} position={[2.8, 0.9, 0.5]} castShadow>
        <meshStandardMaterial color={C.grassRich} roughness={0.6} />
      </Sphere>
      <Sphere args={[0.4, 12, 12]} position={[2.5, 1.2, 0.8]} castShadow>
        <meshStandardMaterial color={C.foliageLight} />
      </Sphere>
    </group>
  );
}

function PodChair({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.42, 0]} castShadow scale={[0.9, 1.05, 0.85]}>
        <sphereGeometry args={[0.38, 16, 16]} />
        <meshStandardMaterial color="#2c1810" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.38, 0.12]} rotation={[0.35, 0, 0]}>
        <sphereGeometry args={[0.32, 14, 14]} />
        <meshStandardMaterial color="#fafafa" roughness={0.55} />
      </mesh>
      <Cylinder args={[0.34, 0.34, 0.05, 16]} position={[0, 0.28, 0.05]} rotation={[0.15, 0, 0]}>
        <meshStandardMaterial color="#ffffff" roughness={0.45} />
      </Cylinder>
    </group>
  );
}

function LoungeChair({ position, rotation = 0 }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[0.42, 0.1, 0.75]} radius={0.03} position={[0, 0.14, 0]} castShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.42, 0.28, 0.08]} radius={0.02} position={[0, 0.32, -0.28]} rotation={[-0.45, 0, 0]} castShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.04, 0.12, 0.7]} radius={0.01} position={[-0.18, 0.06, 0]} castShadow>
        <meshStandardMaterial color="#212121" metalness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.04, 0.12, 0.7]} radius={0.01} position={[0.18, 0.06, 0]} castShadow>
        <meshStandardMaterial color="#212121" metalness={0.4} />
      </RoundedBox>
    </group>
  );
}

function PoolLadder({ position }) {
  return (
    <group position={position}>
      <Cylinder args={[0.025, 0.025, 0.55, 8]} position={[-0.12, 0.28, 0]} castShadow>
        <meshStandardMaterial color="#cfd8dc" metalness={0.85} roughness={0.25} />
      </Cylinder>
      <Cylinder args={[0.025, 0.025, 0.55, 8]} position={[0.12, 0.28, 0]} castShadow>
        <meshStandardMaterial color="#cfd8dc" metalness={0.85} roughness={0.25} />
      </Cylinder>
      <RoundedBox args={[0.28, 0.03, 0.03]} radius={0.01} position={[0, 0.52, 0]} rotation={[0, 0, 0]} castShadow>
        <meshStandardMaterial color="#cfd8dc" metalness={0.85} roughness={0.25} />
      </RoundedBox>
    </group>
  );
}

/** Dananjaya Godagama — timber deck, rectangular tiled pool, pods, loungers, pergola */
export function DananjayaModel() {
  return (
    <group>
      <Ground color={C.grassDeep} />

      {/* Perimeter planting */}
      <RoundedBox args={[5.4, 0.4, 0.5]} radius={0.03} position={[0, 0.2, -2.5]} receiveShadow>
        <meshStandardMaterial color="#78909c" roughness={0.82} />
      </RoundedBox>
      <RoundedBox args={[0.5, 0.4, 4.8]} radius={0.03} position={[2.55, 0.2, 0]} receiveShadow>
        <meshStandardMaterial color="#78909c" roughness={0.82} />
      </RoundedBox>
      {[-1.6, -0.5, 0.6, 1.6].map((x) => (
        <Sphere key={`back-${x}`} args={[0.14, 8, 8]} position={[x, 0.42, -2.5]}>
          <meshStandardMaterial color={C.foliageLight} roughness={0.65} />
        </Sphere>
      ))}
      {[0.4, 1.4, 2.4].map((z) => (
        <Sphere key={`side-${z}`} args={[0.16, 8, 8]} position={[2.55, 0.45, z]}>
          <meshStandardMaterial color={C.grassRich} roughness={0.62} />
        </Sphere>
      ))}

      {/* Timber deck */}
      <RoundedBox args={[4.6, 0.07, 4]} radius={0.02} position={[0, 0.035, 0]} receiveShadow>
        <meshStandardMaterial color={C.woodDeck} roughness={0.62} />
      </RoundedBox>

      {/* Pool coping */}
      <RoundedBox args={[3.1, 0.05, 1.95]} radius={0.02} position={[0, 0.1, 0]} receiveShadow>
        <meshStandardMaterial color={C.white} roughness={0.35} />
      </RoundedBox>
      {/* Pool water — blue mosaic tone */}
      <PoolWater args={[2.85, 0.18, 1.7]} position={[0, 0.09, 0]} glow={0.42} color="#1e88e5" />

      <PoolLadder position={[1.55, 0, 0.35]} />
      <PoolLadder position={[1.55, 0, -0.45]} />

      {/* Pod chairs — far side of pool */}
      <PodChair position={[-0.75, 0.07, -1.35]} />
      <PodChair position={[0.75, 0.07, -1.35]} />

      {/* Lounge chairs — right deck */}
      <LoungeChair position={[1.75, 0.07, -0.55]} rotation={-Math.PI / 2} />
      <LoungeChair position={[1.75, 0.07, 0.05]} rotation={-Math.PI / 2} />
      <LoungeChair position={[1.75, 0.07, 0.65]} rotation={-Math.PI / 2} />

      {/* Corner pergola — flat grid, one corner */}
      <group position={[-1.85, 0.07, 1.55]}>
        {[
          [-0.45, 0.45],
          [0.45, 0.45],
          [-0.45, -0.45],
          [0.45, -0.45],
        ].map(([x, z]) => (
          <Cylinder key={`${x}-${z}`} args={[0.035, 0.035, 0.75, 8]} position={[x, 0.38, z]} castShadow>
            <meshStandardMaterial color="#212121" metalness={0.55} roughness={0.35} />
          </Cylinder>
        ))}
        {[-0.2, 0.2].map((z) => (
          <RoundedBox key={`beam-z-${z}`} args={[1, 0.04, 0.04]} radius={0.01} position={[0, 0.76, z]} castShadow>
            <meshStandardMaterial color="#212121" metalness={0.5} />
          </RoundedBox>
        ))}
        {[-0.2, 0.2].map((x) => (
          <RoundedBox key={`beam-x-${x}`} args={[0.04, 0.04, 1]} radius={0.01} position={[x, 0.76, 0]} castShadow>
            <meshStandardMaterial color="#212121" metalness={0.5} />
          </RoundedBox>
        ))}
        <Sphere args={[0.2, 10, 10]} position={[0, 0.25, 0]}>
          <meshStandardMaterial color={C.grassRich} roughness={0.7} />
        </Sphere>
      </group>

      {/* Entry steps — left side */}
      {[0, 1, 2].map((i) => (
        <RoundedBox
          key={i}
          args={[0.55, 0.12, 0.9]}
          radius={0.02}
          position={[-2.35, 0.06 + i * 0.12, -0.3 + i * 0.15]}
          receiveShadow
        >
          <meshStandardMaterial color="#bdbdbd" roughness={0.8} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Kethaka Aga — rectangular infinity pool, pebble deck, covered patio, paddy views */
export function KethakaAgaModel() {
  return (
    <group>
      <Ground color="#8bc34a" size={18} />
      {/* Rice-paddy strips beyond the pool */}
      {[-3.8, -2.6, 2.6, 3.8].map((z) => (
        <RoundedBox key={z} args={[14, 0.04, 0.85]} radius={0.02} position={[0, 0.02, z]} receiveShadow>
          <meshStandardMaterial color="#9ccc65" roughness={0.9} />
        </RoundedBox>
      ))}
      {/* Coconut palms */}
      {[
        [-4.2, -2.2],
        [4.4, -1.8],
        [-3.8, 2.4],
        [4.1, 2.8],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cylinder args={[0.08, 0.12, 2.4, 8]} position={[0, 1.2, 0]} castShadow>
            <meshStandardMaterial color="#6d4c41" roughness={0.85} />
          </Cylinder>
          {[0, 1, 2, 3, 4].map((j) => (
            <RoundedBox
              key={j}
              args={[0.9, 0.06, 0.22]}
              radius={0.02}
              position={[Math.cos((j / 5) * Math.PI * 2) * 0.35, 2.35, Math.sin((j / 5) * Math.PI * 2) * 0.35]}
              rotation={[0.35, (j / 5) * Math.PI * 2, 0.2]}
              castShadow
            >
              <meshStandardMaterial color={C.foliage} roughness={0.7} />
            </RoundedBox>
          ))}
        </group>
      ))}

      {/* Pebble-bordered deck */}
      <RoundedBox args={[5.2, 0.08, 3.6]} radius={0.03} position={[0, 0.04, 0]} receiveShadow>
        <meshStandardMaterial color="#b0bec5" roughness={0.75} />
      </RoundedBox>
      <RoundedBox args={[4.6, 0.05, 3]} radius={0.02} position={[0, 0.09, 0.1]} receiveShadow>
        <meshStandardMaterial color="#eceff1" roughness={0.45} />
      </RoundedBox>

      {/* Infinity-edge rectangular pool */}
      <PoolWater args={[3.6, 0.22, 2.1]} position={[0, 0.12, 0.15]} glow={0.4} color="#00bcd4" />
      {/* Infinity spill edge toward paddies */}
      <RoundedBox args={[3.4, 0.06, 0.18]} radius={0.02} position={[0, 0.08, 1.35]} castShadow>
        <meshStandardMaterial
          color={C.poolDeep}
          transparent
          opacity={0.85}
          emissive={C.poolGlow}
          emissiveIntensity={0.25}
          roughness={0.2}
        />
      </RoundedBox>

      {/* Covered patio seating */}
      <group position={[0, 0, -1.55]}>
        {[
          [-1.2, -0.55],
          [1.2, -0.55],
          [-1.2, 0.55],
          [1.2, 0.55],
        ].map(([x, z]) => (
          <Cylinder key={`${x}-${z}`} args={[0.05, 0.06, 1.35, 8]} position={[x, 0.72, z]} castShadow>
            <meshStandardMaterial color="#5d4037" roughness={0.7} />
          </Cylinder>
        ))}
        <RoundedBox args={[2.8, 0.08, 1.5]} radius={0.02} position={[0, 1.42, 0]} castShadow>
          <meshStandardMaterial color="#efebe9" roughness={0.55} />
        </RoundedBox>
        <RoundedBox args={[1.4, 0.35, 0.55]} radius={0.06} position={[0, 0.28, 0.1]} castShadow>
          <meshStandardMaterial color={C.woodWarm} roughness={0.6} />
        </RoundedBox>
        <RoundedBox args={[0.45, 0.4, 0.45]} radius={0.08} position={[-0.75, 0.3, 0.15]} castShadow>
          <meshStandardMaterial color="#78909c" roughness={0.5} />
        </RoundedBox>
        <RoundedBox args={[0.45, 0.4, 0.45]} radius={0.08} position={[0.75, 0.3, 0.15]} castShadow>
          <meshStandardMaterial color="#78909c" roughness={0.5} />
        </RoundedBox>
      </group>

      {/* Loungers on deck */}
      {[-1.1, 1.1].map((x) => (
        <group key={x} position={[x, 0.12, 0.9]}>
          <RoundedBox args={[0.55, 0.08, 1.1]} radius={0.03} position={[0, 0.04, 0]} castShadow>
            <meshStandardMaterial color="#fff8e1" roughness={0.55} />
          </RoundedBox>
          <RoundedBox args={[0.55, 0.35, 0.08]} radius={0.02} position={[0, 0.2, -0.5]} castShadow>
            <meshStandardMaterial color="#fff8e1" roughness={0.55} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

/** Kegalle — modern bathroom: marble walls, floating vanity, vessel sink, rainfall shower */
export function KegalleBathroomModel() {
  return (
    <group>
      {/* Floor */}
      <RoundedBox args={[4.2, 0.08, 3.4]} radius={0.02} position={[0, 0.04, 0]} receiveShadow>
        <meshStandardMaterial color="#eceff1" roughness={0.35} metalness={0.08} />
      </RoundedBox>
      {/* Back marble wall */}
      <RoundedBox args={[4, 2.4, 0.12]} radius={0.02} position={[0, 1.25, -1.55]} castShadow>
        <meshStandardMaterial color={C.marble} roughness={0.22} metalness={0.12} />
      </RoundedBox>
      {/* Side walls */}
      <RoundedBox args={[0.1, 2.4, 3.2]} radius={0.01} position={[-2, 1.25, 0]} castShadow>
        <meshStandardMaterial color="#f5f5f5" roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.1, 2.4, 3.2]} radius={0.01} position={[2, 1.25, 0]} castShadow>
        <meshStandardMaterial color="#f5f5f5" roughness={0.3} />
      </RoundedBox>

      {/* Dark wood ceiling beams */}
      {[-1.2, -0.4, 0.4, 1.2].map((x) => (
        <RoundedBox key={x} args={[0.14, 0.12, 3.1]} radius={0.02} position={[x, 2.35, 0]} castShadow>
          <meshStandardMaterial color="#3e2723" roughness={0.7} />
        </RoundedBox>
      ))}
      {/* Warm LED strip */}
      <RoundedBox args={[3.6, 0.03, 0.06]} radius={0.01} position={[0, 2.28, -1.4]}>
        <meshStandardMaterial color="#ffe082" emissive="#ffc107" emissiveIntensity={0.9} />
      </RoundedBox>

      {/* Floating vanity */}
      <RoundedBox args={[1.8, 0.45, 0.55]} radius={0.04} position={[-0.55, 0.85, -1.15]} castShadow>
        <meshStandardMaterial color="#263238" roughness={0.4} metalness={0.15} />
      </RoundedBox>
      {/* Vessel sink */}
      <Cylinder args={[0.28, 0.26, 0.14, 24]} position={[-0.55, 1.18, -1.1]} castShadow>
        <meshStandardMaterial color="#fafafa" roughness={0.15} metalness={0.25} />
      </Cylinder>
      {/* Faucet */}
      <Cylinder args={[0.025, 0.025, 0.35, 8]} position={[-0.55, 1.35, -1.28]} castShadow>
        <meshStandardMaterial color="#b0bec5" metalness={0.9} roughness={0.2} />
      </Cylinder>
      <RoundedBox args={[0.08, 0.03, 0.18]} radius={0.01} position={[-0.55, 1.5, -1.2]} castShadow>
        <meshStandardMaterial color="#b0bec5" metalness={0.9} roughness={0.2} />
      </RoundedBox>
      {/* Mirror */}
      <RoundedBox args={[1.4, 0.9, 0.04]} radius={0.02} position={[-0.55, 1.85, -1.48]} castShadow>
        <meshStandardMaterial
          color="#90caf9"
          metalness={0.65}
          roughness={0.08}
          transparent
          opacity={0.85}
          emissive="#e3f2fd"
          emissiveIntensity={0.15}
        />
      </RoundedBox>

      {/* Rainfall shower enclosure */}
      <group position={[1.15, 0, -0.35]}>
        <Glass position={[-0.55, 1.1, 0]} size={[0.04, 2, 1.6]} />
        <Glass position={[0.55, 1.1, 0]} size={[0.04, 2, 1.6]} />
        <Glass position={[0, 1.1, -0.8]} size={[1.1, 2, 0.04]} />
        {/* Shower tray */}
        <RoundedBox args={[1.15, 0.06, 1.55]} radius={0.02} position={[0, 0.1, 0]} receiveShadow>
          <meshStandardMaterial color="#cfd8dc" roughness={0.4} />
        </RoundedBox>
        {/* Rainfall head */}
        <Cylinder args={[0.22, 0.22, 0.04, 20]} position={[0, 2.05, 0]}>
          <meshStandardMaterial color="#90a4ae" metalness={0.85} roughness={0.25} />
        </Cylinder>
        <Cylinder args={[0.02, 0.02, 0.35, 6]} position={[0, 2.22, 0]}>
          <meshStandardMaterial color="#90a4ae" metalness={0.85} roughness={0.25} />
        </Cylinder>
      </group>

      {/* Freestanding tub accent */}
      <RoundedBox args={[1.5, 0.55, 0.7]} radius={0.12} position={[-0.3, 0.35, 0.85]} castShadow>
        <meshStandardMaterial color="#fafafa" roughness={0.25} metalness={0.1} />
      </RoundedBox>
      <RoundedBox args={[1.25, 0.08, 0.5]} radius={0.04} position={[-0.3, 0.58, 0.85]}>
        <meshStandardMaterial
          color="#4fc3f7"
          transparent
          opacity={0.55}
          emissive="#29b6f6"
          emissiveIntensity={0.2}
          roughness={0.15}
        />
      </RoundedBox>
    </group>
  );
}

export const PROJECT_PREVIEW_MODELS = {
  colombo_house: ColomboHouseModel,
  wild_culture: WildCultureModel,
  yala_leopard: YalaLeopardModel,
  gaga_bees: GagaBeesModel,
  sky_sea: SkySeaModel,
  bokundara: BokundaraModel,
  galle_estate: GalleEstateModel,
  dananjaya: DananjayaModel,
  kethaka_aga: KethakaAgaModel,
  kegalle_bathroom: KegalleBathroomModel,
};
