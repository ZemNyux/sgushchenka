import * as THREE from 'three'
import { vertex } from './shaders.js'

// A small, irregular bevel and granular shading distinguish pressed sugar
// from perfectly square ice. The three instances share one geometry.
function granulatedCube() {
  const g = new THREE.BoxGeometry(1, 1, 1, 14, 14, 14)
  const { position, normal } = g.attributes
  const p = new THREE.Vector3(),
    base = p.clone(),
    n = p.clone()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    base.copy(p).clampScalar(-0.425, 0.425)
    n.copy(p).sub(base).normalize()
    const rough = Math.sin(p.x * 874 + p.y * 521 + p.z * 452)
    base.addScaledVector(n, 0.075 + rough * 0.012)
    position.setXYZ(i, base.x, base.y, base.z)
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}
const sugar = /* glsl */ `
  varying vec3 vNormal, vPoint;
  float dice(vec3 v){
    vec3 p=fract(floor(v)*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  void main(){
    vec3 n=normalize(vNormal);
    vec3 light=normalize(vec3(-.72,1.,.32));
    float diff=dot(light,n);
    float grain=dice(vPoint*66.);
    float crystal=dice(vPoint*37.);
    vec3 base=mix(vec3(.64,.74,.87),vec3(1.,.993,.965),smoothstep(-.96,.81,diff));
    base+=.14*(grain-.5)+.095*(crystal-.5);
    base+=.26*smoothstep(.92,1.,crystal);
    gl_FragColor=vec4(base,1.);
  }`

export function makeSugar(scene) {
  const geom = granulatedCube()
  const mat = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: sugar })
  const cubes = [
    [825, 210, 74, -0.55],
    [1357, 639, 99, 0.37],
    [809, 716, 57, 0.28]
  ].map(([x, y, size, twist], i) => {
    const mesh = new THREE.Mesh(geom, mat)
    scene.add(mesh)
    const phase = i * 1.976
    return (t, time) => {
      mesh.visible = t > 0
      if (!mesh.visible) return
      const k = Math.pow(1 - t, 2)
      const targetX = x - 756,
        targetY = 472.5 - y
      mesh.position.set(
        targetX + (i === 1 ? 305 : -340) * k,
        targetY + Math.sin(time * 1.63 + phase) * 12 - 290 * k,
        305
      )
      mesh.scale.setScalar(t * size)
      mesh.rotation.set(
        0.59 + Math.sin(time * 0.7 + phase) * 0.24,
        -0.67 + Math.cos(time * 0.64 + phase) * 0.29,
        twist + k * 3 + Math.cos(time + phase) * 0.15
      )
    }
  })
  return (t, time) => {
    for (const update of cubes) update(t, time)
  }
}
