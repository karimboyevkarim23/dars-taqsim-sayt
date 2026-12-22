// Sayt harakatlari. JavaScript bo'lmasa ham hamma matn o'qiladi: kartalar oddiy ro'yxat bo'lib ochiladi.
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (selector, box = document) => box.querySelector(selector)
const $$ = (selector, box = document) => [...box.querySelectorAll(selector)]

/* ---------- Sahifadan sahifaga o'tish ---------- */
const nav = $('.top nav')
const order = [...$$('a', nav), $('.top-get')].map((link) => link.pathname)
const current = $('a[aria-current]', nav)
// Telefonda menyu yonga suriladi: joriy bo'lim ko'rinib tursin.
if (current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2

const native = 'onpagereveal' in window && /^https?:/.test(location.protocol)
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]')
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (link.origin !== location.origin || !link.pathname.endsWith('.html') || link.pathname === location.pathname) return
  const from = order.indexOf(location.pathname)
  const to = order.indexOf(link.pathname)
  try {
    sessionStorage.setItem('yon', to < from ? 'orqa' : 'old')
  } catch {
    return
  }
  root.dataset.yon = to < from ? 'orqa' : 'old'
  if (native || calm) return
  event.preventDefault()
  root.classList.add('chiqish')
  setTimeout(() => { location.href = link.href }, 170)
})
addEventListener('pageshow', () => root.classList.remove('chiqish'))

/* ---------- Bosilgan karta oynaga aylanadi ---------- */
const view = document.createElement('dialog')
view.className = 'window'
view.setAttribute('aria-labelledby', 'oyna-t')
view.innerHTML = `<div class="inner"><h2 id="oyna-t"></h2><div class="content"></div></div>
<div class="turn"><button type="button" data-turn="-1">Oldingisi</button><button type="button" data-turn="1">Keyingisi</button></div>
<button type="button" class="close" data-close>Yopish</button>`
document.body.append(view)
let card

function change(update) {
  if (calm || !document.startViewTransition) {
    update()
    return Promise.resolve()
  }
  const move = document.startViewTransition(update)
  move.ready.catch(() => {}) // harakat uzilsa ham oyna ochiladi
  return move.finished
}

function fill(next) {
  card = next
  const summary = $('summary', card)
  const number = $('b', summary)
  $('#oyna-t').textContent = $('span', summary).textContent
  if (number) $('#oyna-t').prepend(Object.assign(document.createElement('b'), { textContent: number.textContent }))
  $('.content', view).replaceChildren(...$('.body', card).cloneNode(true).childNodes)
  const all = $$('.card', card.parentElement)
  $('.turn', view).hidden = all.length < 2
  $('.inner', view).scrollTop = 0
}

function openCard(next) {
  next.style.viewTransitionName = 'oyna'
  change(() => {
    next.style.viewTransitionName = ''
    view.style.viewTransitionName = 'oyna'
    fill(next)
    view.showModal()
  }).finally(() => { view.style.viewTransitionName = '' })
}

function closeCard() {
  const last = card
  view.style.viewTransitionName = 'oyna'
  change(() => {
    view.style.viewTransitionName = ''
    last.style.viewTransitionName = 'oyna'
    view.close()
  }).finally(() => { last.style.viewTransitionName = '' })
}

function turnCard(step) {
  const all = $$('.card', card.parentElement)
  const next = all[(all.indexOf(card) + step + all.length) % all.length]
  fill(next)
  if (!calm) {
    $('.inner', view).animate(
      [{ opacity: 0, transform: `translateX(${step * 40}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' },
    )
  }
}

document.addEventListener('click', (event) => {
  const summary = event.target.closest('.card > summary')
  if (summary) {
    event.preventDefault()
    openCard(summary.parentElement)
    return
  }
  const turn = event.target.closest('[data-turn]')
  if (turn) turnCard(Number(turn.dataset.turn))
  const dialog = event.target.closest('dialog')
  if (!dialog) return
  const outside = event.target === dialog
  if (outside || event.target.closest('[data-close]')) dialog === view ? closeCard() : dialog.close()
})
view.addEventListener('cancel', (event) => {
  event.preventDefault()
  closeCard()
})
view.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') turnCard(1)
  if (event.key === 'ArrowLeft') turnCard(-1)
})

/* ---------- Yuklab olish ---------- */
$$('[data-download]').forEach((link) => link.addEventListener('click', () => {
  setTimeout(() => $('#yuklandi').showModal(), 250)
}))

$$('[data-setup]').forEach((setup) => {
  const button = $('[data-next]', setup)
  const stage = (name) => $$('[data-stage]', setup).forEach((el) => { el.hidden = el.dataset.stage !== name })
  button.addEventListener('click', () => {
    if (button.textContent === 'Tayyor') {
      stage('start')
      button.textContent = 'O‘rnatish'
      return
    }
    stage('work')
    button.disabled = true
    setTimeout(() => {
      stage('done')
      button.disabled = false
      button.textContent = 'Tayyor'
    }, calm ? 300 : 2300)
  })
})

/* ---------- Dastur maketi ---------- */
const frame = $('.frame iframe')
if (frame) {
  const buttons = $$('[data-screen]')
  // Keng ekranda dastur 1280 pikselda chiziladi va kichraytiriladi, telefonda o'z kengligida turadi.
  frame.parentElement.style.aspectRatio = 'auto'
  new ResizeObserver(([{ contentRect: { width } }]) => {
    const scale = width < 620 ? 1 : width / 1280
    frame.style.width = `${width / scale}px`
    frame.style.height = `${(width < 620 ? 560 : 800)}px`
    frame.style.transform = `scale(${scale})`
    frame.parentElement.style.height = `${(width < 620 ? 560 : 800) * scale}px`
  }).observe(frame.parentElement)
  const mark = (path) => buttons.forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.screen === path)
  })
  let chosen
  buttons.forEach((button) => button.addEventListener('click', () => {
    chosen = button
    frame.contentWindow.postMessage({ ochilsin: button.dataset.screen }, '*')
  }))
  addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow || typeof event.data?.ekran !== 'string') return
    mark(null)
    // Bitta sahifa ikki qadamga tegishli bo'lishi mumkin: bosilgan qadam belgilanadi.
    const path = event.data.ekran.replace(/^(\/yakuniy-taqsimot)\/.*/, '$1')
    const button = chosen?.dataset.screen === path ? chosen : buttons.find((b) => b.dataset.screen === path)
    button?.setAttribute('aria-pressed', 'true')
    chosen = undefined
  })
}

/* ---------- Nizom: qidirish va joriy band ---------- */
const search = $('#qidiruv')
if (search) {
  const only = $('#faqat')
  const bands = $$('.band')
  const links = new Map($$('.index a').map((link) => [link.hash.slice(1), link]))
  // Klaviaturadagi har xil apostrof va katta-kichik harf farq qilmasin.
  const plain = (text) => text.toLowerCase().replace(/[ʻʼ‘’`´']/g, '')
  const texts = new Map(bands.map((band) => [band, plain(band.textContent)]))
  $('.tools').hidden = false

  const filter = () => {
    const word = plain(search.value.trim())
    const focus = only.getAttribute('aria-pressed') === 'true'
    let found = 0
    for (const band of bands) {
      const visible = texts.get(band).includes(word) && (!focus || band.classList.contains('focus'))
      band.hidden = !visible
      links.get(band.id).hidden = !visible
      found += visible
    }
    $$('.chapter').forEach((chapter) => { chapter.hidden = !$('.band:not([hidden])', chapter) })
    $$('.index div').forEach((group) => { group.hidden = !$('a:not([hidden])', group) })
    $('#topildi').textContent = word ? (found ? `${found} ta band topildi` : 'Hech narsa topilmadi') : ''
    CSS.highlights?.clear()
    if (word.length > 1 && CSS.highlights) CSS.highlights.set('topilgan', new Highlight(...ranges(word)))
  }
  const ranges = (word) => {
    const out = []
    for (const band of bands.filter((b) => !b.hidden)) {
      const walker = document.createTreeWalker(band, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode
        const at = [...node.data].flatMap((char, i) => (plain(char) ? [i] : []))
        const text = plain(node.data)
        for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
          const range = new Range()
          range.setStart(node, at[i])
          range.setEnd(node, at[i + word.length - 1] + 1)
          out.push(range)
        }
      }
    }
    return out
  }
  search.addEventListener('input', filter)
  only.addEventListener('click', () => {
    only.setAttribute('aria-pressed', only.getAttribute('aria-pressed') !== 'true')
    filter()
  })

  const index = $('.index')
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      $('[aria-current]', index)?.removeAttribute('aria-current')
      const link = links.get(entry.target.id)
      link.setAttribute('aria-current', 'true')
      index.scrollTo({
        left: link.offsetLeft - (index.clientWidth - link.offsetWidth) / 2,
        top: link.offsetTop - index.clientHeight / 2,
        behavior: calm ? 'auto' : 'smooth',
      })
    }
  }, { rootMargin: '-25% 0px -70%' })
  bands.forEach((band) => spy.observe(band))
}

/* ---------- Namuna jadval: tanlangan qoidaga mos darslar ajraladi ---------- */
const marks = $$('[data-mark]')
marks.forEach((button) => button.addEventListener('click', () => {
  const on = button.getAttribute('aria-pressed') !== 'true'
  marks.forEach((other) => other.setAttribute('aria-pressed', String(on && other === button)))
  const week = $('.week')
  if (on) week.dataset.mark = button.dataset.mark
  else delete week.dataset.mark
}))

/* ---------- Ko'ringanda chiqish ---------- */
if (!calm) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      target.classList.add('korindi')
      seen.unobserve(target)
    }
  }, { rootMargin: '0px 0px -8%' })
  $$('[data-reveal]').forEach((element) => seen.observe(element))
}
