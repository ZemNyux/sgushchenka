import { gsap } from 'gsap'
const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]

const dishes = [
  {
    name: 'Тонкие блины',
    time: '30 минут',
    count: '12 блинов',
    detail: 'Сверните тёплые блины вчетверо, полейте сгущёнкой и добавьте горсть клубники.',
    ingredients: [
      '500 мл молока',
      '2 яйца',
      '180 г муки',
      'Щепотка соли',
      '2 ст. л. растительного масла',
      '80 г сгущённого молока',
      '100 г клубники'
    ],
    steps: [
      'Взбейте яйца с солью и половиной молока. Всыпьте муку и размешайте до гладкости.',
      'Влейте оставшееся молоко и масло. Оставьте тесто на 10 минут.',
      'Разогрейте сковороду. Распределите тесто тонким слоем и обжарьте блин с двух сторон. Повторите с остальным тестом.',
      'Сложите блины вчетверо, полейте сгущёнкой и украсьте ягодами.'
    ]
  },
  {
    name: 'Нежные сырники',
    time: '25 минут',
    count: '8 сырников',
    detail: 'Золотистая корочка, мягкая серединка и горсть прохладной голубики сверху.',
    ingredients: [
      '400 г сухого творога',
      '1 яйцо',
      '60 г муки',
      'Щепотка соли',
      '1 ст. л. растительного масла',
      '70 г сгущённого молока',
      '80 г голубики'
    ],
    steps: [
      'Разомните творог вилкой, вмешайте яйцо, соль и 40 г муки.',
      'Разделите массу на 8 частей. Сформируйте небольшие шайбы и обваляйте в оставшейся муке.',
      'На разогретой сковороде с маслом обжарьте сырники на среднем огне по 3–4 минуты с каждой стороны. Доведите до готовности под крышкой.',
      'Полейте сгущёнкой и добавьте голубику.'
    ]
  },
  {
    name: 'Ледяной кофе',
    time: '5 минут',
    count: '1 стакан',
    detail: 'Пара ложек сгущёнки смягчит горчинку кофе и оставит на стекле сливочные разводы.',
    ingredients: [
      '60 мл эспрессо',
      '2 ст. л. сгущённого молока',
      '100 мл холодного молока',
      '5–6 кубиков льда'
    ],
    steps: [
      'Приготовьте двойной эспрессо и дайте ему немного остыть.',
      'Налейте сгущёнку на дно высокого стакана и положите лёд.',
      'Добавьте молоко, затем тонкой струйкой влейте кофе. Перед первым глотком перемешайте длинной ложкой.'
    ]
  }
]

export function setUpRecipes(motion) {
  let idx = 0
  const photos = $$('.photos img'),
    text = $('.recipe-text'),
    modal = $('dialog')
  function display(next = 0) {
    const previous = idx
    idx = (next + dishes.length) % dishes.length
    const recipe = dishes[idx]
    $('#recipe-title').innerHTML = recipe.name.replace(' ', '<br>')
    $('.recipe-info span').textContent = recipe.time + ' · ' + recipe.count
    $('.recipe-text p').textContent = recipe.detail
    $('.recipe-nav span').textContent = '0' + (idx + 1) + ' / 03'
    const animate = !motion.matches && previous !== idx
    for (const [i, p] of photos.entries()) {
      gsap.killTweensOf(p)
      p.hidden = i !== idx && !(animate && i === previous)
      p.style.zIndex = '0'
      gsap.set(p, { clipPath: 'none', scale: 1 })
    }
    gsap.killTweensOf(text)
    if (!animate) {
      gsap.set(text, { x: 0, opacity: 1 })
      return
    }
    const dir = next > previous ? 1 : -1
    const photo = photos[idx]
    photo.style.zIndex = '1'
    gsap.fromTo(
      photo,
      { scale: 1.13, clipPath: dir > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        scale: 1,
        ease: 'power3.out',
        duration: 0.83,
        onComplete: () => (photos[previous].hidden = true)
      }
    )
    gsap.fromTo(text, { x: dir * 44, opacity: 0 }, { x: 0, opacity: 1, duration: 0.54, ease: 'power2.out' })
  }
  $$('.recipe-nav button').forEach((el, i) => (el.onclick = () => display(idx + (i ? 1 : -1))))
  window.addEventListener('keydown', (e) => {
    if ($('#recipes').inert || modal.open || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      display(idx + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  $('#read').onclick = () => {
    const recipe = dishes[idx]
    $('#dish').textContent = recipe.name
    $('.cooking-time').textContent = recipe.time + ' · ' + recipe.count
    const list = (arr) => arr.map((line) => '<li>' + line + '</li>').join('')
    $('.method ul').innerHTML = list(recipe.ingredients)
    $('.method ol').innerHTML = list(recipe.steps)
    modal.showModal()
    if (!motion.matches)
      gsap.fromTo(modal, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.33, ease: 'power2.out' })
  }
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const bounds = modal.getBoundingClientRect()
    if (
      e.clientX < bounds.left ||
      e.clientX > bounds.right ||
      e.clientY < bounds.top ||
      e.clientY > bounds.bottom
    )
      modal.close()
  })
  display()
}

export function setUpFacts(motion) {
  const buttons = $$('.portions button')
  const fields = $$('.facts dd')
  const data = [7.2, 8.5, 56, 320]
  const amount = { scale: 1 }
  buttons.forEach(
    (el) =>
      (el.onclick = () => {
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === el)))
        const show = () =>
          fields.forEach((f, i) => {
            const value = Number((data[i] * amount.scale).toFixed(i === 3 ? 0 : 1))
            f.textContent = String(value).replace('.', ',') + (i === 3 ? ' ккал' : ' г')
          })
        $('.facts').setAttribute('aria-busy', 'true')
        gsap.to(amount, {
          scale: Number(el.dataset.mass) / 100,
          overwrite: true,
          duration: motion.matches ? 0 : 0.44,
          ease: 'power2.out',
          onUpdate: show,
          onComplete: () => $('.facts').removeAttribute('aria-busy')
        })
      })
  )
}
