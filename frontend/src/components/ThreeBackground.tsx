import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PARTICLE_COUNT = 72;
const MAX_CONNECTIONS = PARTICLE_COUNT * 8;
const CONNECTION_DISTANCE = 1.6;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Particles({ mouseRef }: { mouseRef: React.RefObject<{ normalizedX: number; normalizedY: number } | null> }) {
  const pointsRef = useRef<THREE.Points>(null);
  const linesRef = useRef<THREE.LineSegments>(null);
  const frameRef = useRef(0);

  const { positions, velocities, colors } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);
    const col = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 20;
      pos[i3 + 1] = (Math.random() - 0.5) * 12;
      pos[i3 + 2] = (Math.random() - 0.5) * 8;

      vel[i3] = (Math.random() - 0.5) * 0.003;
      vel[i3 + 1] = (Math.random() - 0.5) * 0.003;
      vel[i3 + 2] = (Math.random() - 0.5) * 0.001;

      const colorChoice = Math.random();
      if (colorChoice < 0.3) {
        col[i3] = 0.4;
        col[i3 + 1] = 0.8;
        col[i3 + 2] = 1.0;
      } else if (colorChoice < 0.6) {
        col[i3] = 0.8;
        col[i3 + 1] = 1.0;
        col[i3 + 2] = 0.9;
      } else {
        col[i3] = 1.0;
        col[i3 + 1] = 1.0;
        col[i3 + 2] = 1.0;
      }
    }

    return { positions: pos, velocities: vel, colors: col };
  }, []);

  const linePositions = useMemo(() => new Float32Array(MAX_CONNECTIONS * 2 * 3), []);

  useFrame((state) => {
    if (!pointsRef.current) return;

    const posArray = pointsRef.current.geometry.attributes.position.array as Float32Array;
    const time = state.clock.elapsedTime;
    const mouseX = mouseRef.current?.normalizedX || 0;
    const mouseY = mouseRef.current?.normalizedY || 0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;

      posArray[i3] += velocities[i3] + Math.sin(time * 0.5 + i) * 0.0005;
      posArray[i3 + 1] += velocities[i3 + 1] + Math.cos(time * 0.3 + i) * 0.0005;
      posArray[i3 + 2] += velocities[i3 + 2];

      const dx = posArray[i3] - mouseX * 5;
      const dy = posArray[i3 + 1] - mouseY * 3;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 3 && dist > 0.1) {
        const force = (3 - dist) * 0.0003;
        posArray[i3] += (dx / dist) * force;
        posArray[i3 + 1] += (dy / dist) * force;
      }

      if (posArray[i3] > 10) posArray[i3] = -10;
      if (posArray[i3] < -10) posArray[i3] = 10;
      if (posArray[i3 + 1] > 6) posArray[i3 + 1] = -6;
      if (posArray[i3 + 1] < -6) posArray[i3 + 1] = 6;
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
    frameRef.current += 1;

    if (!linesRef.current || frameRef.current % 3 !== 0) return;

    const linePos = linesRef.current.geometry.attributes.position.array as Float32Array;
    const maxLineValues = linePos.length - 6;
    const connectionDistanceSq = CONNECTION_DISTANCE * CONNECTION_DISTANCE;
    let lineIdx = 0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      for (let j = i + 1; j < PARTICLE_COUNT; j++) {
        const dx = posArray[i * 3] - posArray[j * 3];
        const dy = posArray[i * 3 + 1] - posArray[j * 3 + 1];
        const dz = posArray[i * 3 + 2] - posArray[j * 3 + 2];
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < connectionDistanceSq && lineIdx < maxLineValues) {
          linePos[lineIdx++] = posArray[i * 3];
          linePos[lineIdx++] = posArray[i * 3 + 1];
          linePos[lineIdx++] = posArray[i * 3 + 2];
          linePos[lineIdx++] = posArray[j * 3];
          linePos[lineIdx++] = posArray[j * 3 + 1];
          linePos[lineIdx++] = posArray[j * 3 + 2];
        }
      }
    }

    linesRef.current.geometry.setDrawRange(0, lineIdx / 3);
    linesRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.06}
          vertexColors
          transparent
          opacity={0.75}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      <lineSegments ref={linesRef}>
        <bufferGeometry drawRange={{ start: 0, count: 0 }}>
          <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          color="#88ccff"
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </>
  );
}

function FloatingObjects({ mouseRef }: { mouseRef: React.RefObject<{ normalizedX: number; normalizedY: number } | null> }) {
  const groupRef = useRef<THREE.Group>(null);
  const sphere1Ref = useRef<THREE.Mesh>(null);
  const sphere2Ref = useRef<THREE.Mesh>(null);
  const icoRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const mouseX = mouseRef.current?.normalizedX || 0;
    const mouseY = mouseRef.current?.normalizedY || 0;

    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.05 + mouseX * 0.1;
      groupRef.current.rotation.x = mouseY * 0.05;
    }

    if (sphere1Ref.current) {
      sphere1Ref.current.position.y = Math.sin(t * 0.4) * 0.3;
      sphere1Ref.current.rotation.y = t * 0.2;
    }

    if (sphere2Ref.current) {
      sphere2Ref.current.position.y = Math.cos(t * 0.3) * 0.4;
      sphere2Ref.current.rotation.x = t * 0.15;
    }

    if (icoRef.current) {
      icoRef.current.rotation.x = t * 0.1;
      icoRef.current.rotation.y = t * 0.15;
      icoRef.current.position.y = Math.sin(t * 0.5 + 1) * 0.2;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={sphere1Ref} position={[-4, 0, -3]}>
        <sphereGeometry args={[1.2, 20, 20]} />
        <meshStandardMaterial color="#88ccff" transparent opacity={0.15} roughness={0.25} metalness={0.1} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={sphere2Ref} position={[5, -1, -4]}>
        <sphereGeometry args={[0.8, 20, 20]} />
        <meshStandardMaterial color="#aaffdd" transparent opacity={0.12} roughness={0.25} metalness={0.1} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={icoRef} position={[2, 2, -5]}>
        <icosahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.08} roughness={0.2} metalness={0.3} wireframe side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function AuroraEffect() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor1: { value: new THREE.Color('#4488ff') },
      uColor2: { value: new THREE.Color('#44ffaa') },
      uColor3: { value: new THREE.Color('#ff44aa') },
    }),
    []
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime * 0.15;
    }
  });

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform vec3 uColor1;
    uniform vec3 uColor2;
    uniform vec3 uColor3;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      float n1 = sin(uv.x * 3.0 + uTime) * 0.5 + 0.5;
      float n2 = sin(uv.y * 2.0 - uTime * 0.7) * 0.5 + 0.5;
      float n3 = sin((uv.x + uv.y) * 2.0 + uTime * 0.5) * 0.5 + 0.5;
      vec3 color = mix(uColor1, uColor2, n1);
      color = mix(color, uColor3, n2 * 0.3);
      color = mix(color, vec3(1.0, 1.0, 1.0), n3 * 0.2);
      float alpha = smoothstep(0.0, 0.3, uv.y) * smoothstep(1.0, 0.7, uv.y);
      gl_FragColor = vec4(color, alpha * 0.06);
    }
  `;

  return (
    <mesh position={[0, 0, -8]}>
      <planeGeometry args={[25, 15, 1, 1]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

interface ThreeBackgroundProps {
  mouseRef: React.RefObject<{ normalizedX: number; normalizedY: number } | null>;
}

export default function ThreeBackground({ mouseRef }: ThreeBackgroundProps) {
  if (prefersReducedMotion()) {
    return null;
  }

  return (
    <div className="absolute inset-0 -z-10">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 60, near: 0.1, far: 100 }}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        dpr={1}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.4} />
        <pointLight position={[5, 5, 5]} intensity={0.5} />
        <pointLight position={[-5, -3, 3]} intensity={0.3} color="#88ccff" />

        <Particles mouseRef={mouseRef} />
        <FloatingObjects mouseRef={mouseRef} />
        <AuroraEffect />
      </Canvas>
    </div>
  );
}
