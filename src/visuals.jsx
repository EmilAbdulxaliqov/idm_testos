import React, { useEffect, useState, useRef } from 'react'
import {
  Activity,
  Archive,
  AudioLines,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  CircleArrowDown,
  CircleCheck,
  CirclePause,
  CircleX,
  Clock3,
  File,
  FileText,
  Folder,
  Gauge,
  HardDrive,
  Image,
  Inbox,
  Minus,
  Music2,
  PanelLeft,
  Play,
  Settings,
  Trash2,
  Video,
  X,
  Plus,
  Blocks,
} from 'lucide-react'
import logo from './flux.svg'
import alpine from './media/alpine.jpg'
import dawn from './media/dawn.jpg'
import night from './media/night.jpg'
import { states, types, size, percent, rateLabel } from './model'

export const categories = {
  Videos: Video,
  Audio: Music2,
  Images: Image,
  Documents: FileText,
  Archives: Archive,
  Programs: Blocks,
  Other: Folder,
}
const statusIcons = [Inbox, CircleArrowDown, CirclePause, Clock3, CircleCheck, CircleX]
export const all = 'All downloads'
export function Sidebar({
  jobs,
  view,
  go,
  extra,
  open,
  collapsed,
  setCollapsed,
  showNav,
  setShowNav,
}) {
  const [expand, setExpand] = useState(true)
  function nav(label, Icon, count = null, action = () => go(label)) {
    return (
      <button
        key={label}
        title={label}
        className={'nav-item ' + (view === label ? 'current' : '')}
        onClick={action}
      >
        <Icon size={18.5} />
        <span>{label}</span>
        {count != null && <span className="count">{count}</span>}
      </button>
    )
  }
  return (
    <>
      {showNav && <div className="nav-dimmer" onClick={() => setShowNav(false)} />}
      <aside className={showNav ? 'visible' : ''}>
        <div className="brand">
          <button
            className="wordmark"
            title={collapsed ? 'Expand sidebar' : 'Flux'}
            onClick={() => (collapsed ? setCollapsed(false) : go(all))}
          >
            <img width="34" alt="" src={logo} />
            <span>Flux</span>
          </button>
          <button
            className="icon collapse"
            title="Collapse sidebar"
            onClick={() => setCollapsed(true)}
          >
            <PanelLeft size={17} />
          </button>
          <button
            className="icon close-nav"
            title="Close sidebar"
            onClick={() => setShowNav(false)}
          >
            <X size={19} />
          </button>
        </div>
        <div className="nav-scroll">
          <nav className="status-list">
            {[all, ...states].map((label, i) =>
              nav(
                label,
                statusIcons[i],
                jobs.filter((j) => !j.trash && (i === 0 || j.status === label)).length,
              ),
            )}
          </nav>
          <div className="category-title">
            <button aria-expanded={expand} onClick={() => setExpand(!expand)}>
              Categories
              <ChevronDown size={13} style={{ transform: expand ? '' : 'rotate(-90deg)' }} />
            </button>
            <button className="icon" title="New category" onClick={() => open('newCategory')}>
              <Plus size={16} />
            </button>
          </div>
          <nav className="category-list">
            {(expand || collapsed) &&
              [...types, ...extra].map((label) => nav(label, categories[label] || Folder))}
          </nav>
        </div>
        <nav className="nav-bottom">
          {nav('Scheduler', CalendarClock, null, () => open('scheduler'))}
          {nav('Trash', Trash2, jobs.filter((j) => j.trash).length || null)}
          {nav('Settings', Settings, null, () => open('settings'))}
        </nav>
      </aside>
    </>
  )
}

function Chart({ history }) {
  const [hover, setHover] = useState(null)
  const [width, setWidth] = useState(400)
  const ref = useRef()
  useEffect(() => {
    const obs = new ResizeObserver(([entry]) => setWidth(Math.max(20, entry.contentRect.width)))
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  const top = Math.max(1, ...history) * 1.12
  const points = history.map((v, i) => [
    ((width - 10) * i) / (history.length - 1) + 5,
    94 - 87 * (v / top),
  ])
  let line = 'M' + points[0]
  for (let i = 1; i < points.length; i++) {
    let [x, y] = points[i],
      [px, py] = points[i - 1],
      dx = (x - px) * 0.45
    line += ' C' + [px + dx, py, x - dx, y, x, y]
  }
  const [endX, endY] = points.at(-1)
  const idx =
    hover === null
      ? history.length - 1
      : Math.max(0, Math.min(history.length - 1, Math.round(hover * (history.length - 1))))
  const [x, y] = points[idx]
  return (
    <div
      className="chart"
      ref={ref}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        setHover((e.clientX - box.x - 5) / (box.width - 10))
      }}
      onPointerLeave={() => setHover(null)}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={'0 0 ' + width + ' 98'}
        preserveAspectRatio="none"
        aria-label="Download speed over the last minute"
      >
        <defs>
          <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#9762ff" stopOpacity=".47" />
            <stop offset="1" stopColor="#8950ff" stopOpacity=".014" />
          </linearGradient>
          <linearGradient id="stroke">
            <stop stopColor="#845aff" />
            <stop offset=".62" stopColor="#a680ff" />
            <stop offset="1" stopColor="#b295ff" />
          </linearGradient>
        </defs>
        {[14, 41, 68, 95].map((h) => (
          <path
            key={h}
            d={'M5 ' + h + ' H' + endX}
            stroke="var(--chart-grid)"
            strokeDasharray="3 5"
          />
        ))}
        <path d={line + ' V98 H5 Z'} fill="url(#fill)" />
        <path
          d={line}
          stroke="url(#stroke)"
          fill="none"
          strokeWidth="2.4"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
        />
        {hover != null && (
          <line x1={x} x2={x} y1={0} y2={96} stroke="#ae88ff99" strokeDasharray="4 4" />
        )}
        <circle cx={endX} cy={endY} r="9" fill="#a885ff30" />
        <circle
          cx={endX}
          cy={endY}
          r="4.3"
          fill="#b99aff"
          stroke="var(--surface)"
          strokeWidth="1.2"
        />
        {hover != null && (
          <circle cx={x} cy={y} r={4} fill="var(--text)" stroke="#9467ff" strokeWidth="2" />
        )}
      </svg>
      <div className="axis">
        <span>60s ago</span>
        <span>45s</span>
        <span>30s</span>
        <span>15s</span>
        <span>Now</span>
      </div>
      {hover != null && (
        <span
          className="tooltip"
          style={{ left: Math.max(56, Math.min(width - 56, x)), bottom: 100 - y + '%' }}
        >
          {rateLabel(history[idx])}
        </span>
      )}
    </div>
  )
}

export const space = (jobs) => [
  ['Applications', 135.2, '#9368fb'],
  ['Media', 86.1, '#6397ff'],
  ['Downloads', jobs.reduce((sum, j) => sum + j.done / 1000, 46.6), '#48d1b2'],
  ['Other', 34.7, '#f8b658'],
]
export function Storage({ jobs, open, details }) {
  const entries = space(jobs)
  const used = entries.reduce((s, row) => s + row[1], 0)
  const capacity = Math.max(1, Math.ceil(used / 512)) * 512
  const Wrapper = details ? 'div' : 'button'
  return (
    <Wrapper className="storage" onClick={() => !details && open('storage')}>
      {!details && (
        <div className="metric-title">
          <HardDrive size={17} />
          Storage
          <ChevronRight size={16} className="push" />
        </div>
      )}
      <div className="storage-amount">
        <b>{used.toFixed(1)} GB</b> <span>of {capacity} GB used</span>
      </div>
      <div className="storage-bar">
        {entries.map(([label, n, color]) => (
          <i key={label} style={{ width: (100 * n) / capacity + '%', background: color }} />
        ))}
      </div>
      <div className="storage-free">{(capacity - used).toFixed(1)} GB free</div>
      {details && (
        <div className="storage-details">
          {entries.map(([label, n, color]) => (
            <div className="line" key={label}>
              <i className="dot" style={{ background: color }} />
              {label}
              <span className="push">{n.toFixed(1)} GB</span>
            </div>
          ))}
        </div>
      )}
    </Wrapper>
  )
}
export function Overview({ speed, limit, jobs, open, history }) {
  const [number, unit] = rateLabel(speed).split(' ')
  return (
    <section className="overview">
      <div className="metric">
        <div className="metric-title">
          <Activity size={18} />
          Download speed
        </div>
        <div className="big-speed">
          {number}
          <span>{unit}</span>
        </div>
        <button className="limit" onClick={() => open('limit')} title="Set speed limit">
          <Gauge size={15} />
          {limit ? rateLabel(limit) : 'Unlimited'}
          <ChevronDown size={14} />
        </button>
      </div>
      <Chart history={history} />
      <Storage jobs={jobs} open={open} />
    </section>
  )
}

export function CheckBox({ value, mixed, onChange, label }) {
  return (
    <button
      type="button"
      className={'checkbox ' + (value || mixed ? 'checked' : '')}
      onClick={onChange}
      role="checkbox"
      aria-checked={mixed ? 'mixed' : value}
      aria-label={label}
    >
      {mixed ? (
        <Minus size={12} strokeWidth={3} />
      ) : value ? (
        <Check size={12} strokeWidth={3} />
      ) : null}
    </button>
  )
}

export function FileArt({ job: j }) {
  const cat = j.category,
    art = j.art
  let el
  if (art === 'ubuntu')
    el = (
      <svg viewBox="0 0 40 40" fill="white">
        <g transform="rotate(-30 20 20)">
          <circle cx="20" cy="20" r="10.4" stroke="white" strokeWidth="3.5" fill="none" />
          {[0, 120, 240].map((a) => (
            <g key={a} transform={'rotate(' + a + ' 20 20)'}>
              <path d="M20 27v8" stroke="#f65318" strokeWidth="1.6" />
              <circle cx="20" cy="7" r="3.75" stroke="#f65318" strokeWidth="1.6" />
            </g>
          ))}
        </g>
      </svg>
    )
  else if (art === 'figma')
    el = (
      <svg viewBox="0 0 40 40">
        <path d="M20 6h-5a4.7 4.7 0 0 0 0 9.4h5" fill="#ff542a" />
        <path d="M20 6h4.7a4.7 4.7 0 0 1 0 9.4H20" fill="#ff8579" />
        <path d="M20 15.4h-5a4.7 4.7 0 0 0 0 9.4h5" fill="#ad6aff" />
        <circle cx="24.7" cy="20.1" r="4.7" fill="#18c1ff" />
        <path d="M20 24.8h-4.7a4.7 4.7 0 1 0 4.7 4.7" fill="#10d099" />
      </svg>
    )
  else if (['alpine', 'lake', 'album', 'night'].includes(art))
    el = (
      <>
        <img alt="" src={art === 'night' ? night : art === 'album' ? dawn : alpine} />
        {art === 'alpine' && (
          <i className="mini-play">
            <Play size={10} fill="white" strokeWidth={0} />
          </i>
        )}
        {art === 'album' && <AudioLines size={23} color="white" />}
      </>
    )
  else if (art === 'zip' || cat === 'Archives')
    el = (
      <svg viewBox="0 0 40 40">
        <g fill="#fff">
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={i % 2 ? 19 : 15} y={i * 3.6} width={6} height={2.6} rx={0.6} />
          ))}
        </g>
        <path d="M16 23h8l1.9 7.9c.3 1.5-.2 2.1-1.8 2.1H16c-1.6 0-2.1-1-1.9-2.2z" fill="white" />
        <rect x="17" y="29" width="6" height="2" rx="1" fill="#a36613" />
      </svg>
    )
  else if (art === 'pdf' || /\.pdf$/i.test(j.name))
    el = (
      <svg viewBox="0 0 40 40">
        <path
          d="M12 28C17 23 24 7 19 7C15 7 22 24 29 24C35 24 30 17 14 24C6 27 8 33 12 28Z"
          stroke="white"
          fill="none"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    )
  else {
    let I = categories[cat] || File
    el = <I size={21} />
  }
  return (
    <span
      aria-hidden="true"
      className={
        'file-art ' +
        (art || (/\.pdf$/i.test(j.name) ? 'pdf' : types.includes(cat) ? cat : 'Other'))
      }
    >
      {el}
    </span>
  )
}

export function Progress({ job: j }) {
  return (
    <div className={'progress ' + j.status}>
      <div className="track" role="progressbar" aria-label={j.name} aria-valuenow={percent(j)}>
        <span style={{ width: percent(j) + '%' }} />
      </div>
      <div className="progress-label">
        <span>
          {j.status === 'Completed' ? size(j.total) : size(j.done) + ' / ' + size(j.total)}
        </span>
        <b>{percent(j)}%</b>
      </div>
    </div>
  )
}

export function Badge({ job: j }) {
  return (
    <span className={'badge ' + j.status}>
      <i />
      {j.when ? 'Scheduled' : j.status}
    </span>
  )
}
