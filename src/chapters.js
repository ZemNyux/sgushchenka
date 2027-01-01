import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.max(0, Math.min(1, t))
const smooth = (t) => t * t * (3 - 2 * t)
const number = (n) => String(1 + n).padStart(2, '0')
const names = ['Сгущёнка', 'Состав', 'История этикетки', 'Первая ложка', 'Рецепты', 'До последней капли']
const poses = [
  { x: 756, y: 548, scale: 200, tilt: 0.167, turn: -0.045, roll: -0.215, lid: 0 },
  { x: 1090, y: 477, scale: 215, tilt: 0.29, turn: 0.115, roll: 0.25, lid: 0 },
  { x: 397, y: 485, scale: 235, tilt: 0.16, turn: -0.088, roll: -0.165, lid: 0 },
  { x: 1085, y: 507, scale: 245, tilt: 1.04, turn: 0, roll: 0, lid: 1 },
  { x: 1123, y: 1480, scale: 173, tilt: 0.15, turn: 0, roll: 0.43, lid: 0 },
  { x: 1120, y: 427, scale: 182, tilt: 0.22, turn: -0.08, roll: -0.264, lid: 0 }
]
// A direct link between non-adjacent chapters gets its own short route,
// so the reader never has to fly past a series of intermediate screens.
export function interpolatePose({ from, to, t }) {
  const p = {}
  const opening = to === 3,
    closing = from === 3
  const travel = opening ? smooth(clamp(t * 1.41)) : closing ? smooth(clamp((t - 0.18) * 1.22)) : t
  for (const key of Object.keys(poses[from])) p[key] = mix(poses[from][key], poses[to][key], travel)
  const arc = Math.sin(travel * Math.PI)
  p.turn += TAU * travel
  p.roll += arc * (from % 2 === 0 ? -0.22 : 0.22)
  p.tilt += arc * 0.35
  p.scale += arc * (from === 1 ? 75 : 24)
  p.y -= arc * 54
  if (opening) p.lid = smooth(clamp((t - 0.59) / 0.41))
  if (closing) p.lid = smooth(clamp(1 - t / 0.33))
  p.sugar = from === 1 ? clamp(1 - t * 2.7) : to === 1 ? clamp((t - 0.61) / 0.39) : 0
  return p
}

export function chapters({ state, motion, area, onChapter }) {
  const stage = $('.stage'),
    sections = $$('section')
  const last = sections.length - 1
  const getHeight = () => document.documentElement.clientHeight
  const reduced = () => motion.matches
  let active = -1,
    target = 0,
    route = null,
    scrollTween,
    wheelStamp = 0,
    accumulated = 0,
    wheelLock = false
  let modal = $('dialog')
  const counter = $('.current'),
    track = gsap.quickSetter('.track div', 'scaleX')
  const next = $('.scroll'),
    cta = $('.top-cta')
  const select = (n) => {
    if (n === active) return
    active = n
    stage.dataset.chapter = n
    sections.forEach((s, i) => (s.inert = n !== i))
    counter.textContent = number(n)
    $$('nav a').forEach((a) => {
      if (+a.dataset.go === n) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    })
    next.dataset.go = n === last ? 0 : n + 1
    $('.scroll-text').textContent = n === last ? 'В начало' : 'Листайте вниз'
    next.querySelector('svg').classList.value = 'icon ' + (n === last ? 'up' : 'down')
    cta.dataset.go = n === 3 ? 4 : 3
    cta.querySelector('span').textContent = n === 3 ? 'К рецептам' : 'Открыть банку'
    $('#announce').textContent = 'Глава ' + (n + 1) + ' из 6. ' + names[n]
    const { x, y, scale } = poses[n]
    gsap.set(area, { x: x - scale * 1.04, y: y - scale * 1.17, width: scale * 2.08, height: scale * 2.34 })
    area.hidden = n === 4
    area.classList.toggle('taste-area', n === 3)
    area.setAttribute(
      'aria-label',
      n === 3
        ? 'Зачерпнуть ложку сгущёнки'
        : 'Повернуть банку. Используйте стрелки влево и вправо или перетаскивайте мышью'
    )
    onChapter(n)
  }
  const transforms = sections.map((s, i) => {
    const elements =
      i === 0
        ? [...s.querySelectorAll('.hero-title span,.note,.seal')]
        : [...s.querySelectorAll('.copy > *, .splash, .diamonds, .photos')]
    return elements.map((el, j) => {
      const setY = gsap.quickSetter(el, 'y', 'px')
      const opacity = gsap.quickSetter(el, 'opacity')
      return (progress) => {
        const advance = Math.abs(progress)
        const delayFactor = (j % 6) * 0.045
        const local = clamp(advance * (1 + delayFactor))
        setY(Math.sign(progress) * local * (i === 0 ? 101 : 120) * (1 + delayFactor * 3))
        opacity(clamp(1.18 - 1.86 * local))
      }
    })
  })

  let visible = []
  function sync(progress) {
    const value = clamp(progress) * last
    const from = route?.from ?? Math.floor(value)
    const to = route?.to ?? Math.min(last, from + 1)
    let t = from === to ? 0 : clamp((value - from) / (to - from))
    if (reduced()) t = Math.round(t)
    state.position = mix(from, to, t)
    state.from = from
    state.to = to
    state.t = t
    const current = t < 0.5 ? from : to
    if (!route && !scrollTween?.isActive()) target = current
    select(current)
    track((1 + state.position) / sections.length)
    const nextVisible = t === 0 ? [from] : t === 1 ? [to] : [from, to]
    for (const i of visible) if (!nextVisible.includes(i)) sections[i].style.visibility = 'hidden'
    visible = nextVisible
    for (const i of visible) {
      const style = sections[i].style
      style.visibility = 'visible'
      const incoming = i === to && from !== to
      style.zIndex = incoming ? '1' : '0'
      if (incoming && t > 0 && t < 1) {
        // A wide, curved wipe or a diamond cut echoing the label.
        const h = 1100 * (1 - t) - 155 * t
        if (to === 2) {
          const r = 2040 * t
          style.clipPath =
            'polygon(' + -r + 'px 472px,0 ' + (472 - r) + 'px,' + r + 'px 472px,0 ' + (472 + r) + 'px)'
        } else if (to === 4) {
          style.clipPath =
            'polygon(' + (1540 - 1800 * t) + 'px 0,100% 0,100% 100%,' + (1770 - 1800 * t) + 'px 100%)'
        } else if (to === 3) {
          style.clipPath = 'circle(' + t * 1260 + 'px at 1080px 445px)'
        } else {
          style.clipPath =
            'path("M0 ' +
            h +
            ' Q380 ' +
            (h - 200) +
            ' 756 ' +
            (h - 30) +
            ' T1512 ' +
            (h - 10) +
            ' L1512 945 L0 945 Z")'
        }
      } else style.clipPath = 'none'
      for (const set of transforms[i]) set(incoming ? 1 - t : -t)
    }
    area.style.pointerEvents = t > 0.005 && t < 0.995 ? 'none' : ''
  }

  history.scrollRestoration = 'manual'
  const requested = sections.findIndex((s) => location.hash === '#' + s.id)
  if (requested >= 0) window.scrollTo(0, requested * getHeight())
  const trigger = ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => sync(self.progress),
    onRefresh: (self) => sync(self.progress)
  })
  sync(trigger.progress)

  function go(index, { direct = false } = {}) {
    const n = Math.max(0, Math.min(last, index))
    if (modal.open) return
    if (state.expanded && n !== active) setFlat(false, true)
    if (n !== active && active === 3 && state.scoop > 0) {
      gsap.to(state, { scoop: 0, duration: reduced() ? 0 : 0.34, ease: 'sine.inOut', overwrite: 'auto' })
    }
    if (scrollTween?.isActive() && n === target && !direct) return
    if (scrollTween?.isActive() && route) {
      scrollTween.progress(1)
    }
    scrollTween?.kill()
    const pos = scrollY / getHeight()
    route =
      Math.abs(n - pos) > 1.01 && Math.abs(pos - Math.round(pos)) < 0.01
        ? { from: Math.min(n, Math.round(pos)), to: Math.max(n, Math.round(pos)) }
        : null
    target = n
    const snap = () => {
      window.scrollTo(0, n * getHeight())
      route = null
      trigger.update()
      sync(n / last)
    }
    if (reduced() || direct || Math.abs(n - pos) < 0.001) {
      snap()
      return
    }
    const progress = { y: scrollY }
    scrollTween = gsap.to(progress, {
      y: n * getHeight(),
      duration: n === 3 || active === 3 ? 1.52 : route ? 1.15 : 1.06,
      ease: 'sine.inOut',
      onUpdate: () => {
        window.scrollTo(0, progress.y)
        trigger.update()
      },
      onComplete: snap
    })
  }
  $$('[data-go]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault()
      go(+el.dataset.go)
    })
  )

  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || modal.open || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
      e.preventDefault()
      const now = performance.now()
      const gap = now - wheelStamp
      wheelStamp = now
      if (gap > 150) {
        accumulated = 0
        wheelLock = false
      }
      if (wheelLock && Math.abs(e.deltaY) < 32) return
      if (scrollTween?.isActive()) return
      accumulated += e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 945 : 1)
      if (Math.abs(accumulated) < 15) return
      go(active + Math.sign(accumulated))
      wheelLock = true
      accumulated = 0
    },
    { passive: false }
  )

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || modal.open || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape' && state.expanded) {
      setFlat(false)
      return
    }
    const keys = {
      ArrowUp: active - 1,
      PageUp: active - 1,
      ArrowDown: active + 1,
      PageDown: active + 1,
      Home: 0,
      End: last
    }
    if (!e.target.closest?.('button,a')) keys[' '] = active + (e.shiftKey ? -1 : 1)
    if (!(e.key in keys)) return
    e.preventDefault()
    go(keys[e.key])
  })
  let start
  window.addEventListener('touchstart', (e) => (start = e.touches[0]?.clientY), { passive: true })
  window.addEventListener(
    'touchend',
    (e) => {
      const distance = start - e.changedTouches[0].clientY
      if (Math.abs(distance) > 75 && !modal.open) go(active + Math.sign(distance))
    },
    { passive: true }
  )

  const controls = $('#history .copy'),
    flat = $('.flat-heading')
  function setFlat(value, immediate = false) {
    state.expanded = value
    area.hidden = value
    controls.inert = value
    flat.hidden = !value
    $('#unroll').setAttribute('aria-expanded', String(value))
    gsap.killTweensOf(state, 'yaw,unfold')
    state.yaw = state.yaw % TAU
    if (Math.abs(state.yaw) > Math.PI) state.yaw -= Math.sign(state.yaw) * TAU
    const duration = reduced() || immediate ? 0 : 0.88
    gsap.to(state, { duration, ease: 'power3.inOut', unfold: value ? 1 : 0, yaw: 0, overwrite: 'auto' })
    gsap.to(controls, {
      duration: duration * 0.33,
      opacity: value ? 0 : 1,
      delay: value ? 0 : duration * 0.65,
      overwrite: true
    })
    gsap.to($('.diamonds'), { duration: duration * 0.76, opacity: value ? 0.18 : 1, overwrite: true })
    if (value)
      gsap.fromTo(
        flat,
        { opacity: 0 },
        { opacity: 1, duration: duration * 0.44, delay: duration * 0.56, overwrite: true }
      )
    if (!immediate) $(value ? '#reroll' : '#unroll').focus({ preventScroll: true })
  }
  $('#unroll').onclick = () => setFlat(true)
  $('#reroll').onclick = () => setFlat(false)
  motion.addEventListener('change', () => {
    if (reduced()) gsap.getTweensOf(state).forEach((tween) => tween.progress(1))
    go(target, { direct: true })
  })
  return { go }
}
