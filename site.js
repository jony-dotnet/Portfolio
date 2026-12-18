const menu = document.querySelector('button')
function toggle(open) {
  menu.setAttribute('aria-expanded', open)
  document.querySelector('nav').classList.toggle('open', open)
}
document.addEventListener('click', event => toggle(menu.contains(event.target) && menu.getAttribute('aria-expanded') !== 'true'))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggle(false)
    menu.focus()
  }
})
const clock = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Dhaka', hour:'2-digit',minute:'2-digit'})
function tick() { document.querySelector('time').textContent = clock.format(new Date()) }
tick()
setInterval(tick, 1000)

const motion = matchMedia('(prefers-reduced-motion: no-preference)')

if ('IntersectionObserver' in window) {
  const titles = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .6) entry.target.classList.add('in-view')
      else if (!entry.isIntersecting) entry.target.classList.remove('in-view')
    }
  }, {threshold:[0, .6]})

  document.querySelectorAll('#projects article h3').forEach(title => {
    const name = title.textContent
    title.setAttribute('aria-label', name)
    title.replaceChildren(...Array.from(name, (char, index) => {
      if (char === ' ') return char
      const letter = document.createElement('span')
      letter.textContent = char
      letter.setAttribute('aria-hidden', 'true')
      letter.style.setProperty('--delay', index * 900 / (name.length - 1) + 'ms')
      return letter
    }))
    titles.observe(title)
  })
}

const workspace = document.querySelector('.workspace')
const visuals = [...document.querySelectorAll('.preview, .portrait')]
let frame = 0

function updateParallax() {
  frame = 0
  const height = innerHeight
  // Measure stationary containers so translations never feed back into the next frame.
  const hero = workspace.getBoundingClientRect()
  const scroll = Math.max(0, Math.min(scrollY, height * .55 - hero.top, hero.height))
  const drift = visuals.map(image => {
    const center = image.offsetTop + image.offsetHeight / 2 - scrollY
    return Math.max(-1, Math.min(1, (center - height / 2) / (height * .4)))
  })
  workspace.style.setProperty('--scroll', scroll + 'px')
  visuals.forEach((image, i) => image.style.setProperty('--drift', drift[i]))
}

function scheduleParallax() {
  if (!frame && motion.matches) frame = requestAnimationFrame(updateParallax)
}
window.addEventListener('scroll', scheduleParallax, {passive:true})
window.addEventListener('resize', scheduleParallax)
window.addEventListener('pageshow', scheduleParallax)
motion.addEventListener('change', scheduleParallax)
scheduleParallax()

const form = document.querySelector('#message-form')
const sendButton = form.querySelector('button')
const statusLine = form.querySelector('[role="status"]')
const message = form.elements.message
form.addEventListener('input', () => {
  if (!sendButton.disabled) statusLine.textContent = ''
})
message.addEventListener('input', () => message.setCustomValidity(''))

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (sendButton.disabled) return
  if (!message.value.trim()) {
    message.setCustomValidity('Please enter a message.')
    message.reportValidity()
    return
  }
  const data = new FormData(form)
  sendButton.disabled = true
  statusLine.textContent = 'Sending…'
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(form.action, {
      method:'POST', body:data, headers:{Accept:'application/json'}, signal:controller.signal
    })
    if (response.status === 429) {
      statusLine.textContent = 'Too many messages. Please wait a minute and try again.'
      return
    }
    if (response.ok) {
      // Preserve any edits made while the request was in flight.
      if ([...data].every(([key, value]) => form.elements[key].value === value)) form.reset()
      statusLine.textContent = 'Thanks! Your message was submitted.'
    } else {
      const result = await response.json().catch(() => null)
      statusLine.textContent = result?.errors?.[0]?.message || 'Message not sent. Please try again or email me directly.'
    }
  } catch {
    statusLine.textContent = 'Couldn’t confirm delivery. Check your connection or email me directly.'
  } finally {
    clearTimeout(timeout)
    sendButton.disabled = false
  }
})
