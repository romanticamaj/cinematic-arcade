import * as T from 'three'
export {T}
export const clamp = T.MathUtils.clamp

export function material(color, emission = 0) {
  return new T.MeshStandardMaterial({color, emissive: color, emissiveIntensity: emission, roughness: .46, metalness: .32})
}
const cube = new T.BoxGeometry(1, 1, 1)
export function mesh(parent, geometry, surface, x, y, z) {
  const object = new T.Mesh(geometry, surface)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
export function box(parent, surface, x, y, z, w, h, d) {
  const object = mesh(parent, cube, surface, x, y, z)
  object.scale.set(w,h,d)
  return object
}
export function ring(parent, surface, radius, thickness, x, y, z) {
  return mesh(parent, new T.TorusGeometry(radius, thickness, 10, 80), surface, x, y, z)
}
export function illuminate(scene, tint) {
  scene.add(new T.HemisphereLight(0xe9f5ff, tint, 2.5))
  const key = new T.DirectionalLight(0xffe6cd, 3)
  key.position.set(-4,9,6)
  scene.add(key)
  const rim = new T.DirectionalLight(tint, 3)
  rim.position.set(6,2,-9)
  scene.add(rim)
}
export function random(seed) {
  return () => ((seed = seed * 16807 % 2147483647) / 2147483647)
}
