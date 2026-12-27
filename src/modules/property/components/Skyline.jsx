import React from 'react'
import { useNavigate } from 'react-router-dom'
import './skyline.css'

// x, width, height, wall colour, roof ('tank' | 'parapet' | 'pitched')
const BUILDINGS = [
  [-10, 96, 118, '#a5533a', 'tank'], [92, 78, 172, '#e6d6ba', 'parapet'], [176, 104, 134, '#2b7f77', 'pitched'],
  [286, 84, 196, '#b9603f', 'tank'], [376, 100, 146, '#d9c4a0', 'parapet'], [482, 74, 104, '#1f6a63', 'pitched'],
  [562, 98, 178, '#e6d6ba', 'tank'], [806, 92, 158, '#b9603f', 'parapet'], [904, 80, 206, '#2b7f77', 'tank'],
  [990, 106, 132, '#e6d6ba', 'pitched'], [1102, 82, 184, '#a5533a', 'parapet'], [1190, 98, 122, '#1f6a63', 'tank'],
  [1294, 76, 168, '#d9c4a0', 'parapet'], [1376, 90, 136, '#b9603f', 'tank'],
]
const FLOOR = 300
// Rooftops that carry a price, the ones near the middle first so phones see them too
const PIN_ROOFS = [6, 7, 3, 10, 1, 12]
const FLAGS = ['#3b82c4', 'var(--bg-elevated)', '#d9483b', '#3f9d63', '#f2c14e']

function Building({ index, x, w, h, colour, roof }) {
  const top = FLOOR - h
  const dark = colour === '#1f6a63' || colour === '#2b7f77' || colour === '#a5533a' || colour === '#b9603f'
  const columns = Math.floor((w - 14) / 22)
  const gap = (w - columns * 12) / (columns + 1)
  const windows = []
  for (let row = 0; top + 18 + row * 28 < FLOOR - 24; row++) {
    for (let col = 0; col < columns; col++) {
      const lit = (index * 5 + row * 3 + col * 7) % 4 !== 0
      windows.push(<rect key={`${row}-${col}`} x={x + gap + col * (12 + gap)} y={top + 18 + row * 28} width="12" height="16" rx="1.5"
        fill={lit ? (dark ? '#ffd98a' : '#e09a3e') : (dark ? '#0b3431' : '#8d7a5c')} />)
    }
  }
  return (
    <g>
      {roof === 'pitched' && <path d={`M${x - 6} ${top}L${x + w / 2} ${top - 26}L${x + w + 6} ${top}Z`} fill="#7c3a27" />}
      {roof === 'tank' && <><rect x={x + w - 34} y={top - 24} width="20" height="17" rx="4" fill="#0a2523" /><path d={`M${x + w - 31} ${top}v-8M${x + w - 17} ${top}v-8`} stroke="#0a2523" strokeWidth="2.5" /></>}
      {roof === 'parapet' && <rect x={x - 3} y={top - 6} width={w + 6} height="8" fill="#7c3a27" />}
      <rect x={x} y={top} width={w} height={h} fill={colour} />
      {windows}
    </g>
  )
}

function FlagLine({ from, to, sag, flags }) {
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag]
  const at = (t, i) => (1 - t) ** 2 * from[i] + 2 * t * (1 - t) * mid[i] + t * t * to[i]
  return (
    <g>
      <path d={`M${from}Q${mid} ${to}`} fill="none" stroke="#e8f3f1" strokeWidth="1.2" />
      {[...Array(flags)].map((_, i) => {
        const t = (i + 1) / (flags + 1)
        return <path key={i} d={`M${at(t, 0) - 5} ${at(t, 1)}h10v12l-5 -3l-5 3z`} fill={FLAGS[i % FLAGS.length]} />
      })}
    </g>
  )
}

function Pin({ listing, building }) {
  const navigate = useNavigate()
  const [x, w, h] = building
  const label = `Rs. ${Number(listing.pricePerMonth).toLocaleString()}`
  const width = label.length * 8.4 + 26
  const cx = x + w / 2
  const y = FLOOR - h - 64
  const to = `/properties/${listing.id}`
  return (
    <a href={to} className="skyline-pin" aria-label={`${listing.title}, ${label} a month`} onClick={e => { e.preventDefault(); navigate(to) }}>
      <title>{listing.title}</title>
      <path d={`M${cx - 7} ${y + 32}h14l-7 9z`} fill="#fff" />
      <rect x={cx - width / 2} y={y} width={width} height="34" rx="17" fill="#fff" />
      <text x={cx} y={y + 22.5} textAnchor="middle" fill="#0f2f2c">{label}</text>
    </a>
  )
}

/** Kathmandu rooftops in the evening. Each price tag is a real open listing. */
export default function Skyline({ listings = [] }) {
  return (
    <svg className="skyline" viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" {...(listings.length ? { role: 'group', 'aria-label': 'Homes available now' } : { 'aria-hidden': true })}>
      <g transform="translate(0 60)">
        <path d="M0 150L50 72L120 104L232 14L402 82L470 48L610 132L742 30L850 104L930 62L1060 138L1240 24L1330 98L1390 70L1440 110V300H0Z" fill="#1b5a54" />
        <path d="M232 14L204 37L220 47L234 36L254 52L278 32ZM742 30L706 58L730 62L746 48L764 64L784 59ZM1240 24L1201 49L1226 56L1242 42L1258 58L1277 54Z" fill="#e8f3f1" />
        <path d="M0 214Q180 130 380 188T760 172T1130 190T1440 160V300H0Z" fill="#144a45" />

        <FlagLine from={[733, 109]} to={[662, 122]} sag={26} flags={5} />
        <FlagLine from={[733, 109]} to={[804, 138]} sag={24} flags={5} />

        {/* Stupa */}
        <g>
          <path d="M668 262a65 62 0 0 1 130 0z" fill="#f5efe2" />
          <rect x="656" y="260" width="154" height="40" fill="#e6d6ba" />
          <rect x="713" y="176" width="40" height="28" fill="#e9b949" />
          <path d="M720 188q5 -5 10 0q-5 4 -10 0M736 188q5 -5 10 0q-5 4 -10 0" fill="#123f3b" />
          <path d="M715 176L733 112L751 176Z" fill="#d79a2b" />
          <path d="M718 165h30M721 154h24M724 143h18M727 132h12" stroke="#a86f14" strokeWidth="2" />
          <circle cx="733" cy="109" r="5" fill="#e9b949" />
          <path d="M672 274h122M672 286h122" stroke="#c4ab80" strokeWidth="2" />
        </g>

        {BUILDINGS.map(([x, w, h, colour, roof], i) => <Building key={x} index={i} x={x} w={w} h={h} colour={colour} roof={roof} />)}
        {listings.slice(0, PIN_ROOFS.length).map((p, i) => <Pin key={p.id} listing={p} building={BUILDINGS[PIN_ROOFS[i]]} />)}
      </g>
    </svg>
  )
}
