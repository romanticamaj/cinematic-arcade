import * as THREE from 'three'

const eras = [
  { landmark: 'Space Invaders', title: 'Starfall Meridian', description: '穿過小行星帶，迎戰四排逐步逼近的艦隊。用掩體擋住炮火，切換駕駛艙與追尾視角。', href: 'starfall.html' },
  { landmark: 'Pac-Man', title: 'Night Shift', description: '在夜間封鎖區回收七枚資料核心。旋轉迷宮視角，切換俯瞰規劃路線，用脈衝躲過追兵。', href: 'cabinet.html?game=night-shift', art: 'courier' },
  { landmark: 'Street Fighter II', title: 'Redline Orbit', description: '近身追尾視角下繞行圓形擂台。抓準格擋、側閃拉開距離，再趁破綻出拳。', href: 'cabinet.html?game=redline-orbit', art: 'orbit' },
  { landmark: 'Dance Dance Revolution EXTREME', title: 'Cloudline', description: '在雲端切換三條光軌，聽著原創電子曲通過節拍門。精準命中可延續連擊。', href: 'cabinet.html?game=cloudline', art: 'rhythm' }
]

const tabs = [...document.querySelectorAll('[role="tab"]')]
const panel = document.querySelector('#era-info')
const gameLink = document.querySelector('#era-play')
let active = 0
let redraw = () => {}

function select(index) {
  active = index
  const era = eras[index]
  tabs.forEach((tab, position) => {
    tab.tabIndex = position === index ? 0 : -1
    tab.setAttribute('aria-selected', String(position === index))
  })
  panel.setAttribute('aria-labelledby', tabs[index].id)
  document.querySelector('#era-note').textContent = (1970 + index * 10) + ' 年代 · 代表作 ' + era.landmark
  document.querySelector('#game-title').textContent = era.title
  document.querySelector('#game-description').textContent = era.description
  gameLink.href = era.href
  panel.dataset.art = era.art || "starfall"
  redraw()
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => select(index))
  tab.addEventListener('keydown', event => {
    const next = { ArrowLeft: (index + 3) % 4, ArrowRight: (index + 1) % 4, Home: 0, End: 3 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    select(next)
    tabs[next].focus()
  })
})

function renderTimeline() {
  const canvas = document.querySelector('#orbit')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera()
  camera.position.z = 200
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const wire = new THREE.MeshBasicMaterial({ color: 0xa0fff2, wireframe: true, transparent: true, opacity: .74 })
  const line = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x467993 }))
  scene.add(line)
  const nodes = eras.map(() => {
    const group = new THREE.Group()
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(14, 1), wire)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(24, 1.45, 8, 48), new THREE.MeshBasicMaterial({ color: 0x487690 }))
    const disc = new THREE.Mesh(new THREE.SphereGeometry(13, 14, 10), new THREE.MeshNormalMaterial({ flatShading: true }))
    group.add(gem, ring, disc)
    scene.add(group)
    return { group, gem, ring, disc }
  })
  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    line.position.y = height / 2 - 41
    line.scale.x = width * .75
    nodes.forEach(({ group }, index) => group.position.set(width * ((index + .5) / 4 - .5), line.position.y, 0))
  }
  function draw(time) {
    nodes.forEach(({ gem, ring, disc }, index) => {
      const focused = index === active
      disc.visible = focused
      gem.rotation.set(.3 + index * .3, time * .0009 + index, .18)
      disc.rotation.copy(gem.rotation)
      ring.rotation.set(.52, .25 + Math.sin(time * .0008 + index) * .34, index * .4)
      ring.material.color.setHex(focused ? 0x8efff2 : 0x466580)
    })
    renderer.render(scene, camera)
  }
  redraw = () => draw(0)
  new ResizeObserver(() => { resize(); redraw() }).observe(canvas.parentElement)
  function updateMotion() {
    renderer.setAnimationLoop(motion.matches ? null : draw)
    redraw()
  }
  motion.addEventListener('change', updateMotion)
  resize()
  updateMotion()
}
try { renderTimeline() } catch { document.querySelector('#orbit').hidden = true }

