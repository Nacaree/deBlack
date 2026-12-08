// Slices in clockwise order, starting just right of the pointer.
const SLICES = [10, 40, 15, 10, 60, 10, 30, 15, 80, 10, 50, 15, 10, 30, 70, 10];

// Chance of each discount, in percent (totals 100). Averages about 17% off.
const ODDS = { 10: 50, 15: 30, 30: 12, 40: 4, 50: 2, 60: 1, 70: 0.7, 80: 0.3 };

const STORAGE_KEY = 'deblack.spin';
const CLOSING_TIME = '22:00';
const SPIN_MS = 4500;
const SLICE_ANGLE = 360 / SLICES.length;

const wheel = document.querySelector('.wheel-face');
const button = document.querySelector('.spin-button');
const message = document.querySelector('.spin-message');
const ticket = document.querySelector('.spin-ticket');

// The café's own date and time, whatever the phone's time zone is set to.
const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Phnom_Penh',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
  hourCycle: 'h23'
});

function now() {
  const parts = Object.fromEntries(clock.formatToParts(new Date()).map(part => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` };
}

let saved = null;
let spinning = false;

function loadSpin() {
  try {
    const spin = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (spin && SLICES[spin.slice] !== undefined) return spin;
  } catch {
    // Storage is unavailable or unreadable; fall back to this page view.
  }
  return saved;
}

function saveSpin(spin) {
  saved = spin;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(spin));
  } catch {
    // The result still shows for this page view.
  }
}

function point(angle, radius) {
  const radians = angle * Math.PI / 180;
  return `${(Math.sin(radians) * radius).toFixed(3)} ${(-Math.cos(radians) * radius).toFixed(3)}`;
}

function drawWheel() {
  const slices = SLICES.map((value, index) => {
    const start = index * SLICE_ANGLE;
    return `<g class="wheel-slice" data-value="${value}">
      <path d="M0 0 L${point(start, 96)} A96 96 0 0 1 ${point(start + SLICE_ANGLE, 96)} Z"/>
      <text y="-74" transform="rotate(${start + SLICE_ANGLE / 2})">${value}%</text>
    </g>`;
  });
  wheel.innerHTML = `${slices.join('')}<circle class="wheel-rim" r="96"/><circle class="wheel-hub" r="16"/>`;
}

function pickSlice() {
  let roll = Math.random() * 100;
  const value = Number(Object.keys(ODDS).find(key => (roll -= ODDS[key]) < 0) ?? 10);
  const matches = SLICES.map((slice, index) => slice === value ? index : -1).filter(index => index >= 0);
  return matches[Math.floor(Math.random() * matches.length)];
}

function turnTo(slice, turns) {
  wheel.style.transform = `rotate(${turns * 360 - (slice + 0.5) * SLICE_ANGLE}deg)`;
}

function render() {
  if (spinning) return;
  const { date, time } = now();
  const spin = loadSpin();
  const today = spin?.date === date ? spin : null;
  const closed = time >= CLOSING_TIME;

  wheel.querySelectorAll('.wheel-slice').forEach((slice, index) => {
    slice.classList.toggle('is-winner', !closed && today?.slice === index);
  });
  button.hidden = closed || Boolean(today);
  ticket.hidden = closed || !today;

  const text = closed ? 'We’re closed for today. Come back from 7:00 AM to spin.'
    : today ? 'You’ve had today’s spin. Come back tomorrow.' : '';
  if (message.textContent !== text) message.textContent = text;

  if (!ticket.hidden) {
    turnTo(today.slice, 0);
    ticket.querySelector('h2').textContent = `${SLICES[today.slice]}% off one drink`;
    ticket.querySelector('.spin-validity').textContent = `Valid ${today.date} until 10:00 PM`;
    ticket.querySelector('.spin-clock').textContent = time;
  }
}

button.addEventListener('click', () => {
  const { date, time } = now();
  if (time >= CLOSING_TIME || loadSpin()?.date === date) return render();

  // Saved before the animation so reloading mid-spin cannot re-roll.
  const slice = pickSlice();
  saveSpin({ date, slice });
  spinning = true;
  button.disabled = true;

  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (animate) wheel.style.transition = `transform ${SPIN_MS}ms cubic-bezier(.15, .65, .1, 1)`;
  turnTo(slice, 6);

  setTimeout(() => {
    spinning = false;
    wheel.style.transition = '';
    render();
    if (!ticket.hidden) ticket.focus();
  }, animate ? SPIN_MS : 0);
});

drawWheel();
render();
setInterval(render, 1000);
