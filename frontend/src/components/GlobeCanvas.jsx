import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sphere, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

const hotspots = [
  [0.5, 0.8, 0.3], [-0.6, 0.5, 0.6], [0.8, -0.3, 0.5],
  [-0.4, -0.7, 0.6], [0.2, 0.9, -0.4], [0.7, 0.4, -0.6],
  [-0.8, 0.2, -0.5], [0.3, -0.8, -0.5], [-0.5, 0.6, -0.6],
  [0.9, -0.1, -0.4], [-0.3, -0.5, 0.8], [0.6, 0.7, 0.4],
  [-0.7, -0.4, -0.6], [0.1, 0.5, 0.9], [-0.9, 0.3, 0.3],
]

function GlobeDots() {
  const ref = useRef()
  const positions = useMemo(() => {
    const arr = new Float32Array(hotspots.length * 3)
    hotspots.forEach(([x, y, z], i) => {
      const v = new THREE.Vector3(x, y, z).normalize().multiplyScalar(1.02)
      arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z
    })
    return arr
  }, [])

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.material.opacity = 0.6 + Math.sin(clock.elapsedTime * 2) * 0.4
    }
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ef4444" size={0.06} transparent opacity={0.9} sizeAttenuation />
    </points>
  )
}

function Globe() {
  const meshRef = useRef()
  useFrame((_, delta) => {
    if (meshRef.current) meshRef.current.rotation.y += delta * 0.15
  })

  return (
    <group ref={meshRef}>
      <Sphere args={[1, 64, 64]}>
        <MeshDistortMaterial
          color="#c4b5fd"
          wireframe
          distort={0.1}
          speed={1}
          transparent
          opacity={0.25}
        />
      </Sphere>
      <Sphere args={[0.99, 64, 64]}>
        <meshStandardMaterial
          color="#ede9fe"
          transparent
          opacity={0.15}
        />
      </Sphere>
      <GlobeDots />
    </group>
  )
}

export default function GlobeCanvas() {
  return (
    <Canvas camera={{ position: [0, 0, 2.8], fov: 45 }} style={{ background: 'transparent' }}>
      <ambientLight intensity={0.8} />
      <pointLight position={[5, 5, 5]} intensity={1.5} color="#a78bfa" />
      <pointLight position={[-5, -5, 5]} intensity={0.8} color="#38bdf8" />
      <Globe />
    </Canvas>
  )
}
