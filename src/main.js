import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MilkScene } from './can.js'
import { chapters, interpolatePose } from './chapters.js'
import { setUpRecipes, setUpFacts } from './recipes.js'
import { postcard } from './postcard.js'
gsap.registerPlugin(ScrollTrigger)
const $ = (s) => document.querySelector(s)
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const motion = new EventTarget()
const pause = $('.pause')
function motionChanged() {
  motion.matches = preference.matches || pause.getAttribute('aria-pressed') === 'true'
  stage.toggleAttribute('data-still', motion.matches)
  motion.dispatchEvent(new Event('change'))
}
pause.onclick = () => {
  const pressed = pause.getAttribute('aria-pressed') === 'true'
  pause.title = pressed ? 'Приостановить анимацию' : 'Включить анимацию'
  pause.setAttribute('aria-label', pause.title)
  pause.setAttribute('aria-pressed', String(!pressed))
  motionChanged()
}
preference.addEventListener('change', motionChanged)
const stage = $('.stage'),
  area = $('.can-area')
const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t

function decoration() {
  for (const heading of document.querySelectorAll('h2:not(#recipe-title)')) {
    const pairs = ['СА', 'АХ', 'ХА', 'ЖЕ', 'КУ', 'У?', 'КА', 'СЛ', 'ТЕ']
    const letters = heading.innerHTML.split('')
    heading.innerHTML = letters
      .map((l, i) =>
        pairs.includes((letters[i - 1] + l).toUpperCase()) ? '<span class="gap">' + l + '</span>' : l
      )
      .join('')
  }
  const word = $('#title')
  word.setAttribute('aria-label', word.textContent)
  word.innerHTML = Array.from(word.textContent, (c) => '<span aria-hidden="true">' + c + '</span>').join('')
  const ring = []
  for (let i = 0; i < 480; i++) {
    const a = (TAU * i) / 480
    const r = 86.4 - 2.6 * Math.cos(24 * a)
    ring.push([90 + Math.sin(a) * r, 90 - Math.cos(a) * r].map((n) => n.toFixed(2)))
  }
  $('#ruffle').setAttribute('d', 'M' + ring.join('L') + 'Z')
  let diamonds = ''
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 4; i++) {
      const x = 150 + i * 285,
        y = 155 + row * 295
      diamonds +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><path d="M0 -139L123 0 0 139 -123 0Z" fill="#4895ec"/><path d="M0 -139L123 0 -123 0Z" fill="#a5daff"/><path d="M-123 0L0 0 0 139Z" fill="#75bcf7"/></g>'
    }
  $('.diamonds').innerHTML =
    '<svg viewBox="0 0 1020 1245" xmlns="http://www.w3.org/2000/svg">' + diamonds + '</svg>'
}

const state = { position: 0, from: 0, to: 1, t: 0, unfold: 0, yaw: 0, dx: 0, dy: 0, intro: 0, scoop: 0 }
const pointer = { x: 0, y: 0 }
const scene = new MilkScene($('#product'))
let time = 0,
  lastKey = ''
function refreshScene() {
  lastKey = ''
}
motion.addEventListener('change', refreshScene)
document.addEventListener('visibilitychange', refreshScene)
scene.canvas.addEventListener('webglcontextrestored', refreshScene)
function draw(_, ms) {
  if (document.hidden) return
  const still =
    motion.matches ||
    state.unfold === 1 ||
    state.position === 4 ||
    (state.position === 3 && state.scoop === 0)
  if (still) {
    const key = [state.position, state.yaw, state.scoop, state.unfold, state.intro].join('/')
    if (lastKey === key) return
    lastKey = key
  } else lastKey = ''
  if (!motion.matches) time += Math.min(ms, 60) / 1000
  const p = interpolatePose(state)
  const { unfold } = state
  const movement = motion.matches ? 0 : (1 - unfold) * Math.min(1, Math.abs(state.position - 3))
  const sway = 1 - Math.pow(0.002, ms / 1000)
  state.dx = mix(state.dx, pointer.x, sway)
  state.dy = mix(state.dy, pointer.y, sway)
  p.x = mix(p.x, 756, unfold)
  p.y = mix(p.y, 475, unfold) + movement * Math.sin(time * 1.52) * 7
  p.scale = mix(p.scale, 213, unfold)
  p.roll = (1 - unfold) * p.roll + movement * Math.sin(time * 1.17) * 0.016
  p.turn = (1 - unfold) * (p.turn + state.yaw) + movement * (Math.sin(time * 0.72) * 0.04 + state.dx * 0.115)
  p.tilt = (1 - unfold) * p.tilt + movement * (Math.sin(time * 0.87) * 0.018 + state.dy * 0.064)
  p.tilt -= state.scoop * 0.377
  p.scale -= state.scoop * 31
  p.y += state.scoop * 2
  p.roll += state.intro * 0.6
  p.y += state.intro * 380
  p.turn -= state.intro * 1.65
  scene.render({ ...p, unfold, time, scoop: state.scoop })
}
let drag = null,
  moved = false,
  rotationTarget = 0
function spin(amount) {
  if (gsap.isTweening(state) === false) rotationTarget = state.yaw
  rotationTarget += amount
  gsap.to(state, {
    duration: motion.matches ? 0 : amount === TAU ? 1.04 : 0.56,
    yaw: rotationTarget,
    ease: amount === TAU ? 'power1.inOut' : 'power3.out',
    overwrite: 'auto'
  })
}
function resetInteraction() {
  drag = null
  rotationTarget = 0
  gsap.killTweensOf(state, 'yaw,scoop')
  state.scoop = 0
  $('#scoop span').textContent = 'Зачерпнуть'
  if (state.yaw === 0) return
  state.yaw %= TAU
  if (Math.abs(state.yaw) > Math.PI) state.yaw -= Math.sign(state.yaw) * TAU
  gsap.to(state, { yaw: 0, ease: 'power2.out', duration: motion.matches ? 0 : 0.29 })
}
function canInteraction() {
  const atTaste = () => stage.dataset.chapter === '3'
  area.addEventListener('pointerdown', (e) => {
    if (atTaste() || e.button !== 0) return
    gsap.killTweensOf(state, 'yaw')
    drag = { x: e.clientX, angle: state.yaw }
    moved = false
    area.setPointerCapture(e.pointerId)
  })
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / 756 - 1
    pointer.y = e.clientY / 472.5 - 1
    if (!drag) return
    const distance = e.clientX - drag.x
    if (Math.abs(distance) > 4) moved = true
    state.yaw = drag.angle + distance * 0.013
  })
  document.documentElement.addEventListener('pointerleave', () => (pointer.x = pointer.y = 0))
  area.addEventListener('lostpointercapture', () => (drag = null))
  area.addEventListener('click', (e) => {
    if (atTaste()) {
      $('#scoop').click()
      return
    }
    if (e.detail && moved) return
    spin(motion.matches ? Math.PI / 2 : TAU)
  })
  area.addEventListener('keydown', (e) => {
    if (atTaste()) return
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      spin(e.key === 'ArrowRight' ? Math.PI / 4 : -Math.PI / 4)
    }
  })
  $('#scoop').onclick = () => {
    if (state.scoop > 0 && state.scoop < 1) return
    const up = state.scoop === 0
    $('#scoop span').textContent = up ? 'Опустить ложку' : 'Зачерпнуть'
    area.setAttribute('aria-label', up ? 'Опустить ложку в банку' : 'Зачерпнуть ложку сгущёнки')
    gsap.to(state, {
      scoop: up ? 1 : 0,
      duration: motion.matches ? 0 : 1.55,
      ease: 'power2.inOut',
      overwrite: 'auto'
    })
  }
}
function enter() {
  if (motion.matches || state.position !== 0) return
  const tl = gsap.timeline()
  state.intro = 1
  tl.from('.hero-title span', { y: 90, opacity: 0, duration: 0.64, stagger: 0.042, ease: 'power4.out' }, 0)
    .to(state, { intro: 0, duration: 1.12, ease: 'power4.out' }, 0.075)
    .from('.seal', { scale: 0.25, opacity: 0, rotation: 40, duration: 0.61, ease: 'back.out(1.7)' }, 0.41)
    .from('.note', { opacity: 0, duration: 0.48 }, 0.47)
    .from(
      '.note svg path',
      { strokeDasharray: 260, strokeDashoffset: 260, duration: 0.55, ease: 'power2.inOut' },
      0.58
    )
    .from('.ground-shadow', { opacity: 0, scale: 0.6, duration: 0.77 }, 0.19)
  function finish() {
    if (tl.isActive()) tl.progress(1)
  }
  for (const name of ['keydown', 'pointerdown', 'wheel', 'scroll'])
    window.addEventListener(name, finish, { once: true, passive: true })
  motion.addEventListener('change', finish, { once: true })
}

decoration()
async function init() {
  motionChanged()
  setUpFacts(motion)
  postcard(scene)
  setUpRecipes(motion)
  await Promise.all([scene.load(), document.fonts.ready])
  chapters({ state, motion, area, onChapter: resetInteraction })
  canInteraction()
  enter()
  gsap.ticker.fps(120)
  gsap.ticker.add(draw)
  stage.dataset.ready = 'true'
  // Decode the photographs outside the interaction path.
  const prepare = async () => {
    const table = new Image()
    table.src = './images/table.webp'
    for (const img of [table, ...document.images]) await img.decode().catch(() => {})
  }
  if ('requestIdleCallback' in window) requestIdleCallback(prepare, { timeout: 1400 })
  else setTimeout(prepare, 1200)
}
init()
