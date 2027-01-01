import * as THREE from 'three'
import { makeSpoon } from './spoon.js'
import { makeSugar } from './sugar.js'
import { vertex, metal, print, cream } from './shaders.js'

// All measurements use one tin radius as a unit. The paper is a developable
// surface: reducing its curvature preserves the length along every row.
const TAU = Math.PI * 2
const radius = 1.001
const halfH = 1.018
function makePaper(map) {
  const segments = 192
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 2 * halfH, segments, 1),
    new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: print,
      side: THREE.DoubleSide,
      uniforms: { paper: { value: map }, open: { value: 0 } }
    })
  )
  mesh.frustumCulled = false
  const { position, normal } = mesh.geometry.attributes
  let last = -1
  function bend(t) {
    if (last === t) return
    last = t
    const curvature = Math.max(0.00001, (1 - t) / radius)
    mesh.material.uniforms.open.value = t
    for (let i = 0; i <= segments; i++) {
      const a = TAU * (i / segments - 0.5) * curvature * radius
      const x = Math.sin(a) / curvature,
        z = radius + (Math.cos(a) - 1) / curvature
      for (const row of [0, 1]) {
        const v = i + row * (segments + 1)
        position.setXYZ(v, x, (row === 0 ? 1 : -1) * halfH, z)
        normal.setXYZ(v, Math.sin(a), 0, Math.cos(a))
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  bend(0)
  return { mesh, bend }
}

function lathe(points, material, steps = 144) {
  const shape = points.map(([r, y]) => new THREE.Vector2(r, y))
  return new THREE.Mesh(new THREE.LatheGeometry(shape, steps), material)
}

function makeLid(material) {
  const profile = [
    [0, 1.044],
    [0.1, 1.044]
  ]
  for (const r of [0.32, 0.5, 0.68, 0.839]) {
    profile.push(
      [r - 0.04, 1.044],
      [r - 0.027, 1.044],
      [r - 0.016, 1.039],
      [r - 0.009, 1.031],
      [r, 1.029],
      [r + 0.008, 1.031],
      [r + 0.019, 1.04],
      [r + 0.028, 1.044],
      [r + 0.038, 1.044]
    )
  }
  profile.push(
    [0.896, 1.044],
    [0.913, 1.046],
    [0.931, 1.055],
    [0.95, 1.059],
    [0.957, 1.056],
    [0.962, 1.044],
    [0.968, 1.032],
    [0.98, 1.029]
  )
  return lathe(profile.reverse(), material)
}

function makeTin(steel, disc) {
  const tin = new THREE.Group()
  const edge = [
    [0.992, 1.003],
    [0.997, 1.018],
    [1.007, 1.023],
    [1.024, 1.025],
    [1.033, 1.032],
    [1.035, 1.04],
    [1.035, 1.072],
    [1.031, 1.082],
    [1.02, 1.088],
    [0.999, 1.088],
    [0.989, 1.086],
    [0.981, 1.077],
    [0.981, 1.024],
    [0.983, 0.9]
  ]
  const rim = lathe(edge, steel)
  const baseRim = rim.clone()
  baseRim.rotation.x = Math.PI
  const wall = lathe(
    [
      [0.99, -1.023],
      [0.99, 1.023]
    ],
    steel
  )
  const top = makeLid(disc)
  const bottom = top.clone()
  bottom.rotation.x = Math.PI
  tin.add(wall, rim, baseRim, top, bottom)
  return { tin, top }
}

export class MilkScene {
  constructor(canvas) {
    this.canvas = canvas
    this.scene = new THREE.Scene()
    this.camera = new THREE.OrthographicCamera(-756, 756, 472.5, -472.5, 1, 7000)
    this.camera.position.z = 3400
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    })
    this.renderer.setClearColor(0, 0)
    this.renderer.setPixelRatio(Math.min(1.6, Math.max(1.33, devicePixelRatio)))
    this.renderer.setSize(1512, 945, false)
    this.steel = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: metal,
      side: THREE.DoubleSide,
      uniforms: { disk: { value: 0 } }
    })
    this.disc = this.steel.clone()
    this.disc.uniforms.disk.value = 1
    this.milk = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: cream,
      side: THREE.DoubleSide,
      uniforms: {
        clock: { value: 0 },
        pool: { value: 1 },
        ripple: { value: 0 },
        spoonPose: { value: new THREE.Vector4() }
      }
    })
    this.sugar = makeSugar(this.scene)
    this.root = new THREE.Group()
    this.scene.add(this.root)
    const { tin, top } = makeTin(this.steel, this.disc)
    this.top = top
    this.tin = tin
    this.root.add(tin)
    this.pool = lathe(
      [
        [0.99, 1.015],
        [0.975, 0.986],
        [0.956, 0.979],
        [0.9, 0.975],
        [0.73, 0.972],
        [0.61, 0.976],
        [0.51, 0.982],
        [0.475, 0.985],
        [0.42, 0.982],
        [0.3, 0.975],
        [0.15, 0.975],
        [0, 0.979]
      ],
      this.milk
    )
    this.spoon = makeSpoon(this.steel, this.milk)
    this.tin.add(this.pool, this.spoon.rig)
  }
  async load() {
    const map = await new THREE.TextureLoader().loadAsync('./images/label-final.webp')
    map.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    map.wrapS = THREE.RepeatWrapping
    // Textures contain print-ready sRGB values. The display shader uses this
    // space directly to preserve the paper's carefully matched ink colors.
    this.label = makePaper(map)
    this.root.add(this.label.mesh)
    this.renderer.initTexture(map)
    // A small first draw resolves program variants and uploads the remaining
    // vertex buffers before the first scroll. It never reaches the visible frame.
    this.renderer.setScissorTest(true)
    this.renderer.setScissor(0, 0, 2, 2)
    this.render({ x: 756, y: 470, scale: 162, tilt: 0.8, turn: 0, roll: 0, lid: 1, scoop: 1, sugar: 1 })
    this.renderer.setScissorTest(false)
    this.renderer.clear()
  }
  render(p) {
    const { x, y, scale, tilt, turn, roll, unfold = 0, lid = 0, time = 0 } = p
    this.sugar(p.sugar, time)
    this.root.visible = scale > 0
    this.root.position.set(x - 756, 472.5 - y, 0)
    this.root.rotation.set(tilt, turn, roll, 'ZXY')
    this.root.scale.setScalar(Math.max(scale, 0.01))
    this.label.bend(unfold)
    this.tin.visible = unfold < 0.999
    this.tin.position.y = -4.5 * unfold
    this.pool.visible = lid > 0.001
    this.spoon.rig.visible = lid > 0.79
    if (this.spoon.rig.visible) {
      this.spoon.rig.position.x = 3 * (1 - Math.min(1, (lid - 0.79) / 0.21))
      this.spoon.rig.position.y = this.spoon.rig.position.x * 0.5
      this.spoon.pose(p.scoop, time)
    }
    this.top.visible = lid < 1
    this.top.position.set(-lid * 1.04, lid * 2.95, -lid * 1.78)
    this.top.rotation.x = -lid * 0.9
    this.milk.uniforms.clock.value = time
    this.renderer.render(this.scene, this.camera)
  }
}
