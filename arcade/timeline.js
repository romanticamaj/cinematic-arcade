import * as THREE from 'three'

const eras = [
  { landmark: 'Space Invaders', title: 'Starfall Meridian', description: '穿過小行星帶，迎戰四排逐步逼近的艦隊。用掩體擋住炮火，切換駕駛艙與追尾視角。', href: 'starfall.html' },
  { landmark: 'Pac-Man', title: '迷宮與追逐', description: '在迷宮裡找出路、吃下道具，抓準反擊時機。' },
  { landmark: 'Street Fighter II', title: '格鬥與對戰', description: '讀對手的動作，在攻擊、防守與走位之間做選擇。' },
  { landmark: 'Dance Dance Revolution EXTREME', title: '音樂與節奏', description: '跟著音樂踩準節拍，把旋律變成連續的動作。' }
]

const tabs = [...document.querySelectorAll('[role="tab"]')]
const panel = document.querySelector('#era-info')
const gameLink = document.querySelector('#era-play')
const future = document.querySelector('#future')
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
  gameLink.hidden = !era.href
  future.hidden = !!era.href
  if (era.href) gameLink.href = era.href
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
