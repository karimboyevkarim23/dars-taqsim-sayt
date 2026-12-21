// Dastur maketi: menyu, hisoblash, bildirishnoma, kechki rejim va qidirish ishlaydi, qolgan tugmalar izoh beradi.
const main = document.querySelector('main')
const menu = document.getElementById('main-menu')
const notice = document.getElementById('xabar')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const screens = new Map([...document.querySelectorAll('template[data-path]')].map((t) => [t.dataset.path, t]))
const ON = ['bg-primary', 'text-white']
const OFF = ['text-blue-100', 'hover:bg-sidebar-hover']

function closeMenus() {
  menu.classList.add('hidden')
  menu.classList.remove('block', 'menu-open')
  document.getElementById('notifications')?.remove()
}

function show(path) {
  main.replaceChildren(screens.get(path).content.cloneNode(true))
  scrollTo(0, 0)
  const section = path.replace(/#.*/, '')
  for (const link of menu.querySelectorAll('a')) {
    const to = link.getAttribute('href')
    const active = to === section || (to !== '/' && section.startsWith(`${to}/`))
    link.classList.remove(...(active ? OFF : ON))
    link.classList.add(...(active ? ON : OFF))
    link.toggleAttribute('aria-current', active)
  }
  closeMenus()
  parent.postMessage({ ekran: section }, '*')
}

let timer
function tell(text) {
  notice.textContent = text
  notice.classList.add('on')
  clearTimeout(timer)
  timer = setTimeout(() => notice.classList.remove('on'), 2600)
}

// Natija jadvali: qatorlar ketma-ket chiqadi, sonlar noldan sanaladi.
function count() {
  if (calm) return
  const rows = [...main.querySelectorAll('tbody tr')]
  rows.forEach((row, i) => row.animate(
    [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 260, delay: Math.min(i, 14) * 45, fill: 'backwards', easing: 'ease-out' },
  ))
  const cells = rows.flatMap((row) => [...row.cells])
    .filter((cell) => !cell.children.length && /^\d+$/.test(cell.textContent))
    .map((cell) => [cell, Number(cell.textContent)])
  const start = performance.now()
  const tick = (now) => {
    const part = Math.min((now - start) / 800, 1)
    for (const [cell, value] of cells) cell.textContent = Math.round(value * (1 - (1 - part) ** 3))
    if (part < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function calculate(button) {
  button.disabled = true
  button.textContent = 'Hisoblanmoqda...'
  setTimeout(() => {
    show('/umumiy-taqsimot#natija')
    count()
  }, calm ? 0 : 650)
}

function toggleTheme(button) {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  button.lastChild.textContent = dark ? 'Kunduzgi rejim' : 'Kechki rejim'
}

document.addEventListener('click', (event) => {
  // Oyna ichida aylantirish faqat bosilgandan keyin ishlaydi: sahifani aylantirish to'xtab qolmasin.
  document.documentElement.classList.add('faol')
  const bell = document.getElementById('notifications')
  const link = event.target.closest('a')
  const button = event.target.closest('button')
  if (link) {
    event.preventDefault()
    const path = link.getAttribute('href')
    if (screens.has(path)) show(path)
    else tell('Bu bo‘lim faqat dasturning o‘zida ochiladi')
    return
  }
  if (bell && !bell.contains(event.target)) bell.remove()
  if (!button) return
  const text = button.textContent
  if (button.ariaLabel === 'Menyu') {
    menu.classList.toggle('hidden')
    menu.classList.toggle('menu-open')
  } else if (button.getAttribute('aria-controls') === 'notifications') {
    if (!bell) button.after(document.getElementById('qongiroq').content.cloneNode(true))
  } else if (/rejim$/.test(text)) toggleTheme(button)
  else if (/bo‘yicha taqsimlash$/.test(text)) calculate(button)
  else if (/^Loyiha sifatida saqlash$/.test(text.trim())) show('/yakuniy-taqsimot/1')
  else {
    event.preventDefault()
    tell('Bu maket. Tugma dasturning o‘zida ishlaydi')
  }
})

document.addEventListener('submit', (event) => event.preventDefault())
document.documentElement.addEventListener('pointerleave', () => document.documentElement.classList.remove('faol'))

document.addEventListener('input', (event) => {
  if (!event.target.matches('main input[placeholder^="Ism"]')) return
  const words = event.target.value.toLowerCase()
  for (const row of main.querySelectorAll('tbody tr')) row.hidden = !row.textContent.toLowerCase().includes(words)
})

addEventListener('message', (event) => {
  if (event.source === parent && screens.has(event.data?.ochilsin)) show(event.data.ochilsin)
})
