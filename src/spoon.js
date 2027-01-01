import * as THREE from 'three'

const tau = 2 * Math.PI
const ease = (t) => t * t * (3 - 2 * t)
const sat = (n) => Math.min(1, Math.max(0, n))
const makePoint = (x, y, z) => new THREE.Vector3(x, y, z)

// Surface of a sweep sampled along two parameters. Reuse its buffers when
// the stream stretches rather than allocating fresh geometry for each frame.
function sweep(steps, sides, material, fn) {
  const geom = new THREE.BufferGeometry()
  const position = new THREE.BufferAttribute(new Float32Array((steps + 1) * sides * 3), 3)
  geom.setAttribute('position', position)
  const indices = []
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  geom.setIndex(indices)
  function sample(point) {
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j < sides; j++) {
        const [x, y, z] = point(i / steps, (j / sides) * tau)
        position.setXYZ(i * sides + j, x, y, z)
      }
    }
    position.needsUpdate = true
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
  }
  if (fn) sample(fn)
  const mesh = new THREE.Mesh(geom, material)
  return { mesh, sample }
}

function bowlPoint(r, angle, height) {
  // Rounded nose at the low end, narrower neck towards the handle.
  const x = r * Math.cos(angle) * 0.49
  return [x, height, Math.sin(angle) * r * 0.321 * (1 - 0.41 * x)]
}
export function makeSpoon(steel, liquid) {
  const rig = new THREE.Group(),
    spoon = new THREE.Group()
  rig.add(spoon)
  const porcelain = liquid.clone()
  porcelain.uniforms.pool.value = 0
  const syrup = liquid.clone()
  syrup.uniforms.pool.value = -1
  const bowl = sweep(36, 80, steel, (t, a) => {
    const f = t * Math.PI,
      r = Math.sin(f)
    return bowlPoint(r, a, -0.146 * (1 - r * r) + 0.021 * Math.cos(f))
  })
  const edge = sweep(80, 10, steel, (t, a) =>
    bowlPoint(1 + Math.cos(a) * 0.021, t * tau, 0.008 * Math.sin(a))
  )
  const handle = sweep(86, 18, steel, (t, a) => {
    const w = 0.051 + 0.085 * Math.exp(-t * 18) + 0.035 * Math.exp(-Math.pow((t - 0.85) * 4.7, 2))
    const y = 0.017 + 0.155 * (1 - Math.exp(-4.3 * t))
    return [0.422 + t * 2.35, y + 0.024 * Math.cos(a) - 0.013 * Math.pow(Math.sin(a), 2), Math.sin(a) * w]
  })
  const syrupCap = sweep(40, 64, porcelain, (t, a) => {
    const r = t * 0.94
    return bowlPoint(
      r,
      a,
      0.106 * (1 - r * r) - 0.013 - 0.032 * Math.cos(a) * r + 0.006 * Math.cos(a * 3) * r
    )
  })
  spoon.add(bowl.mesh, edge.mesh, handle.mesh, syrupCap.mesh)
  const stream = sweep(50, 22, syrup)
  rig.add(stream.mesh)
  const tip = makePoint(-0.445, 0.024, 0.036)
  const start = makePoint(0, 0, 0)
  const shadow = liquid.uniforms.spoonPose.value
  function pose(t, time) {
    const lift = ease(sat((t - 0.14) / 0.86))
    const dip = Math.sin(sat(t / 0.48) * Math.PI)
    spoon.position.set(0.13 - 0.18 * dip, 1.009 + lift * 1.14 - dip * 0.114, 0.09 + lift * 0.1)
    spoon.rotation.set(0.04 + lift * 0.07, 0.51 - 0.78 * lift, 0.048 + lift * 0.169, 'YXZ')
    spoon.updateMatrix()
    shadow.set(spoon.position.x, spoon.position.z, spoon.rotation.y, lift)
    start.copy(tip).applyMatrix4(spoon.matrix)
    const length = start.y - 0.971
    stream.mesh.visible = length > 0.05
    if (stream.mesh.visible) {
      stream.sample((v, phi) => {
        const curve = 0.037 * Math.sin(time * 2.3 + v * 5) * v * (1 - v)
        const r = 0.043 + 0.043 * Math.exp(-v * 9) + 0.115 * Math.exp(-(1 - v) * 32) + curve * 0.4
        const x = start.x - 0.085 * (1 - Math.exp(-v * 18)) + 0.04 * v * v + curve
        const z = start.z + 0.07 * (1 - Math.exp(-v * 26)) + 0.035 * Math.sin(time * 1.8 - 4 * v) * v
        return [x + r * Math.cos(phi), start.y + 0.009 - v * (length + 0.018), z + r * Math.sin(phi)]
      })
    }
    porcelain.uniforms.clock.value = syrup.uniforms.clock.value = time
    liquid.uniforms.ripple.value = 0.8 * Math.sin(t * Math.PI) + 0.41 * lift
  }
  return { rig, pose }
}
