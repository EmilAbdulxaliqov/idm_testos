import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronDown,
  Copy,
  Ellipsis,
  Folder,
  FolderOpen,
  Grid2X2,
  Info,
  List,
  Menu,
  Pause,
  PencilLine,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
  Inbox,
  CircleCheck,
} from 'lucide-react'
import {
  base,
  types,
  states,
  samples,
  load,
  save,
  initialCurve,
  speeds,
  step,
  arrange,
  rateLabel,
  remaining,
  dateLabel,
} from './model'
import { Sidebar, Overview, FileArt, CheckBox, all, Progress, Badge } from './visuals'
import { Dialogs } from './dialogs'
import './style.css'

const sortKeys = ['Date added', 'Name', 'File size', 'Progress', 'Speed', 'Time left', 'Status']
const timeLeft = (j, r) => (r ? (j.total - j.done) / r : Infinity)
function sortFn(key, rates) {
  switch (key) {
    case 'Date added':
      return (a, b) => a.added - b.added
    case 'Name':
      return (a, b) => a.name.localeCompare(b.name)
    case 'File size':
      return (a, b) => a.total - b.total
    case 'Progress':
      return (a, b) => a.done / a.total - b.done / b.total
    case 'Speed':
      return (a, b) => (rates[a.id] || 0) - (rates[b.id] || 0)
    case 'Time left':
      return (a, b) => timeLeft(a, rates[a.id]) - timeLeft(b, rates[b.id])
    case 'Status':
      return (a, b) => states.indexOf(a.status) - states.indexOf(b.status)
  }
}

function Download({ job: j, rate, act, open, showMenu, selected, toggle }) {
  const [Icon, title, command] = j.trash
    ? [Undo2, 'Restore', 'restore']
    : {
        Downloading: [Pause, 'Pause', 'pause'],
        Queued: [Play, 'Start now', 'start'],
        Paused: [Play, 'Resume', 'start'],
        Failed: [RotateCcw, 'Retry', 'start'],
        Completed: [FolderOpen, 'Show in folder', 'file'],
      }[j.status]
  const detail = () => open('details', j.id)
  const time = j.when
    ? new Date(j.when).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : rate
      ? remaining(timeLeft(j, rate))
      : '—'
  const menu = (e) => showMenu(e, 'file', j)
  return (
    <div
      role="row"
      className={'row download ' + (selected ? 'selected' : '')}
      onContextMenu={(e) => {
        e.preventDefault()
        menu(e)
      }}
    >
      <CheckBox label={'Select ' + j.name} value={selected} onChange={toggle} />
      <button className="file" title={j.name} onClick={detail}>
        <FileArt job={j} />
        <span className="meta">
          <strong>{j.name}</strong>
          <span>{j.source}</span>
        </span>
      </button>
      <Progress job={j} />
      <span className={'speed ' + (!rate ? 'muted' : '')}>{rate ? rateLabel(rate) : '—'}</span>
      <span className={'eta ' + (time === '—' ? 'muted' : '')}>{time}</span>
      <span className="status">
        <Badge job={j} />
      </span>
      <div className="actions">
        <button
          className="icon quick"
          title={title}
          aria-label={title + ' ' + j.name}
          onClick={() => (command === 'file' ? open('file', j.id) : act(command, [j.id]))}
        >
          <Icon
            size={17}
            strokeWidth={command === 'pause' ? 2.4 : 1.9}
            fill={['Pause', 'Resume', 'Start now'].includes(title) ? 'currentColor' : 'none'}
          />
        </button>
        <button
          className="icon more"
          title="More actions"
          aria-label={'More actions for ' + j.name}
          onClick={menu}
        >
          <Ellipsis size={20} />
        </button>
      </div>
    </div>
  )
}

function Popup({ menu, children, close }) {
  const ref = useRef()
  useEffect(() => {
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) close()
    }
    window.addEventListener('pointerdown', outside, true)
    window.addEventListener('resize', close)
    document.addEventListener('scroll', outside, true)
    return () => {
      window.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('resize', close)
      document.removeEventListener('scroll', outside, true)
    }
  }, [])
  React.useLayoutEffect(() => {
    let el = ref.current,
      w = el.offsetWidth,
      h = el.offsetHeight
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, menu.x - w)) + 'px'
    el.style.top =
      Math.max(
        8,
        Math.min(innerHeight - h - 8, menu.y + h > innerHeight - 10 ? menu.top - h : menu.y),
      ) + 'px'
    el.focus({ preventScroll: true })
  }, [menu])
  return (
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      className="popup"
      onKeyDown={(e) => {
        const values = [...ref.current.querySelectorAll('button:not(:disabled)')],
          n = values.indexOf(document.activeElement)
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          values[(n + (e.key === 'ArrowDown' ? 1 : values.length - 1)) % values.length].focus()
        }
      }}
    >
      {children}
    </div>
  )
}
const emptyFilter = { category: '', status: '', size: '' }
function App() {
  const [prefs, setPrefs] = useState(() => ({ ...base, ...load('prefs', {}) }))
  const [jobs, setJobs] = useState(() => load('jobs', samples()))
  const [view, setView] = useState(all),
    [extra, setExtra] = useState(() => load('categories', []))
  const [collapsed, setCollapsed] = useState(() => load('collapsed', false)),
    [showNav, setShowNav] = useState(false)
  const [selected, setSelected] = useState([]),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState(emptyFilter)
  const [sort, setSort] = useState('Date added'),
    [desc, setDesc] = useState(true),
    [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null),
    [menu, setMenu] = useState(null)
  const [tick, setTick] = useState(0)
  const [history, setHistory] = useState(() => load('curve', initialCurve))
  const inputRef = useRef(),
    scroller = useRef(),
    notice = useRef()
  const rates = speeds(jobs, prefs, tick)
  const speed = Object.values(rates).reduce((a, b) => a + b, 0)
  const trash = view === 'Trash'
  const filtered = Object.values(filter).filter(Boolean).length
  const rows = jobs
    .filter(
      (j) =>
        Boolean(j.trash) === trash &&
        (view === all || trash || view === j.status || view === j.category) &&
        (j.name + ' ' + j.source).toLowerCase().includes(search.trim().toLowerCase()) &&
        (!filter.status || filter.status === j.status) &&
        (!filter.category || filter.category === j.category) &&
        (!filter.size ||
          (filter.size === 'large'
            ? j.total >= 1000
            : filter.size === 'medium'
              ? j.total < 1000 && j.total >= 100
              : j.total < 100)),
    )
    .sort((a, b) => sortFn(sort, rates)(a, b) * (desc ? -1 : 1))
  const picks = rows.filter((j) => selected.includes(j.id))
  const ids = picks.map((j) => j.id)
  const displayed = picks.length ? picks : rows
  const categoryList = [...types, ...extra]
  const selectedJob = jobs.find((j) => j.id === modal?.id)
  const menuJob = jobs.find((j) => j.id === menu?.id)
  const running = displayed.filter((j) => ['Downloading', 'Queued'].includes(j.status))
  const paused = displayed.filter((j) => j.status === 'Paused')
  const clock = useRef()
  clock.current = () => {
    if (!prefs.animate || document.hidden) return
    setTick((n) => n + 1)
    setJobs((old) => step(old, prefs, rates))
    setHistory((old) => [...old.slice(1), speed])
  }
  useEffect(() => {
    const timer = setInterval(() => clock.current(), 1000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => save('curve', history), [history])
  useEffect(() => save('jobs', jobs), [jobs])
  useEffect(() => {
    save('prefs', prefs)
    const scheme = matchMedia('(prefers-color-scheme: light)')
    const apply = () =>
      (document.documentElement.dataset.theme =
        prefs.theme === 'System' ? (scheme.matches ? 'Light' : 'Dark') : prefs.theme)
    apply()
    scheme.addEventListener('change', apply)
    return () => scheme.removeEventListener('change', apply)
  }, [prefs])
  useEffect(() => save('categories', extra), [extra])
  useEffect(() => save('collapsed', collapsed), [collapsed])
  useEffect(() => {
    const onKey = (e) => {
      const ctrl = e.metaKey || e.ctrlKey
      if (e.key === 'Escape') {
        if (modal) return
        if (menu) setMenu(null)
        else if (showNav) setShowNav(false)
        else if (search) setSearch('')
        else setSelected([])
        return
      }
      if (modal) return
      if (ctrl && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current.focus()
        inputRef.current.select()
        return
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (ctrl && e.key === 'a') {
        e.preventDefault()
        setSelected(rows.map((j) => j.id))
      }
      if (e.key === 'Delete' && ids.length) trash ? open('delete', null, ids) : act('trash', ids)
      if (e.key === '/' && !ctrl) {
        e.preventDefault()
        inputRef.current.focus()
      }
      if (e.key === 'n' && !ctrl) open('add')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  function go(label) {
    setView(label)
    setSearch('')
    setFilter(emptyFilter)
    setSelected([])
    setShowNav(false)
    setMenu(null)
    scroller.current?.scrollTo(0, 0)
  }
  function open(type, id = null, targets = []) {
    setMenu(null)
    setShowNav(false)
    setModal({ type, id, targets })
  }
  function close() {
    setModal(null)
  }
  function notify(text, action) {
    clearTimeout(notice.current)
    setToast({ text, action })
    notice.current = setTimeout(() => setToast(null), 3800)
  }
  function update(values) {
    const next = { ...prefs, ...values }
    setPrefs(next)
    setJobs((old) => arrange(old, next))
  }
  function changeSort(key) {
    if (sort === key) setDesc(!desc)
    else {
      setSort(key)
      setDesc(!['Name', 'Time left', 'Status'].includes(key))
    }
    setMenu(null)
  }
  function showMenu(e, type, job) {
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect(),
      context = e.type === 'contextmenu'
    setMenu({
      type,
      id: job?.id,
      x: context ? e.clientX + 180 : rect.right,
      top: context ? e.clientY : rect.top - 6,
      y: context ? e.clientY : rect.bottom + 6,
    })
  }
  function act(command, targets, value) {
    if (!targets.length) return
    const many = targets.length > 1
    let updated = jobs.map((j) => {
      if (!targets.includes(j.id)) return j
      switch (command) {
        case 'pause':
          return { ...j, status: 'Paused', when: 0 }
        case 'schedule':
          return { ...j, status: 'Queued', when: value }
        case 'start':
          return { ...j, status: 'Queued', when: 0, priority: Date.now() }
        case 'restore':
          return { ...j, trash: false }
        case 'trash':
          return {
            ...j,
            trash: true,
            status: ['Downloading', 'Queued'].includes(j.status) ? 'Paused' : j.status,
            when: 0,
          }
        case 'rename':
          return { ...j, name: value }
        case 'category':
          return { ...j, category: value }
        default:
          return j
      }
    })
    if (command === 'delete') updated = updated.filter((j) => !targets.includes(j.id))
    if (
      command === 'start' &&
      !many &&
      updated.filter((j) => !j.trash && j.status === 'Downloading').length >= prefs.parallel
    ) {
      const last = updated.findLast((j) => !j.trash && j.status === 'Downloading')
      updated = updated.map((j) => (j === last ? { ...j, status: 'Queued' } : j))
    }
    setJobs(arrange(updated, prefs))
    setMenu(null)
    setSelected([])
    close()
    if (command === 'trash')
      notify((many ? targets.length + ' downloads' : 'Download') + ' moved to Trash', () => {
        setJobs((old) =>
          arrange(
            old.map((j) => (targets.includes(j.id) ? jobs.find((k) => j.id === k.id) : j)),
            prefs,
          ),
        )
      })
    if (command === 'restore') notify(many ? 'Downloads restored' : 'Download restored')
    if (command === 'delete') notify('Removed permanently')
    if (command === 'schedule') notify('Scheduled for ' + dateLabel(value))
    if (command === 'category') notify('Moved to ' + value)
  }
  function add(items) {
    let next = jobs
    if (items[0].priority) {
      let slots = Math.max(0, prefs.parallel - items.length)
      next = next.map((j) =>
        j.status === 'Downloading' && slots-- <= 0 ? { ...j, status: 'Queued' } : j,
      )
    }
    setJobs(arrange([...items, ...next], prefs))
    go(all)
    setSort('Date added')
    setDesc(true)
    close()
    notify(items.length === 1 ? 'Download added' : items.length + ' downloads added')
  }
  async function copy(j) {
    setMenu(null)
    try {
      await navigator.clipboard.writeText(j.url)
      notify('Link copied')
    } catch {
      open('copy', j.id)
    }
  }
  function reset() {
    setJobs(samples())
    setHistory(initialCurve)
    setTick(0)
    setPrefs(base)
    setExtra([])
    setCollapsed(false)
    go(all)
    setSort('Date added')
    setDesc(true)
    close()
    notify('Sample library restored')
  }
  function fileOptions(j) {
    const run = (command) => act(command, [j.id])
    const choice = (title, I, cb, danger = false) => (
      <button role="menuitem" className={danger ? 'danger' : ''} onClick={cb}>
        <I size={16} />
        {title}
      </button>
    )
    if (j.trash)
      return (
        <>
          {choice('Restore', Undo2, () => run('restore'))}
          {choice('Delete forever', Trash2, () => open('delete', null, [j.id]), true)}
        </>
      )
    return (
      <>
        {choice('Details', Info, () => open('details', j.id))}
        {j.status === 'Completed'
          ? choice('Show in folder', FolderOpen, () => open('file', j.id))
          : j.status === 'Downloading'
            ? choice('Pause', Pause, () => run('pause'))
            : choice(
                j.status === 'Failed' ? 'Retry' : j.status === 'Queued' ? 'Start now' : 'Resume',
                Play,
                () => run('start'),
              )}
        {j.status !== 'Completed' &&
          choice('Schedule', CalendarClock, () => open('schedule', j.id, [j.id]))}
        <hr />
        {choice('Copy link', Copy, () => copy(j))}
        {choice('Rename', PencilLine, () => open('rename', j.id))}
        {choice('Change category', Folder, () => open('category', j.id, [j.id]))}
        <hr />
        {choice('Move to Trash', Trash2, () => run('trash'), true)}
      </>
    )
  }
  const arrow = desc ? <ArrowDown size={13} /> : <ArrowUp size={13} />
  const header = (label, cls) => (
    <button className={'col ' + (cls || '')} onClick={() => changeSort(label)}>
      {label}
      {sort === label && arrow}
    </button>
  )
  const selectAll = (
    <CheckBox
      label="Select all"
      value={rows.length > 0 && picks.length === rows.length}
      mixed={picks.length > 0 && picks.length < rows.length}
      onChange={() => setSelected(picks.length === rows.length ? [] : rows.map((j) => j.id))}
    />
  )
  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '') + (prefs.compact ? ' compact' : '')}>
      <Sidebar {...{ jobs, extra, view, go, open, collapsed, setCollapsed, showNav, setShowNav }} />
      <main ref={scroller}>
        <div className="inner">
          <header>
            <button
              className="icon mobile-menu"
              title="Open sidebar"
              onClick={() => setShowNav(true)}
            >
              <Menu size={22} />
            </button>
            <h1>{view}</h1>
            <div className="search">
              <Search size={17} />
              <input
                value={search}
                ref={inputRef}
                aria-label="Search downloads"
                placeholder="Search downloads..."
                onChange={(e) => {
                  setSearch(e.target.value)
                  setSelected([])
                }}
              />
              {search ? (
                <button className="icon" title="Clear search" onClick={() => setSearch('')}>
                  <X size={16} />
                </button>
              ) : (
                <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
              )}
            </div>
            <button className="primary new" onClick={() => open('add')}>
              <Plus size={19} strokeWidth={2.25} />
              New download
            </button>
          </header>
          <Overview speed={speed} limit={prefs.limit} {...{ jobs, open, history }} />
          <div className="toolbar">
            <div className="tools">
              {(picks.length > 0 || prefs.layout === 'Grid') && selectAll}
              {!!picks.length && <span className="selection">{picks.length} selected</span>}
              {trash ? (
                <>
                  <button
                    className="button"
                    disabled={!displayed.length}
                    onClick={() =>
                      act(
                        'restore',
                        displayed.map((j) => j.id),
                      )
                    }
                  >
                    <Undo2 />
                    Restore{!ids.length ? ' all' : ''}
                  </button>
                  <button
                    className="button danger"
                    disabled={!displayed.length}
                    onClick={() =>
                      open(
                        'delete',
                        null,
                        displayed.map((j) => j.id),
                      )
                    }
                  >
                    <Trash2 />
                    {ids.length ? 'Delete' : 'Empty Trash'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="button"
                    disabled={!running.length}
                    title={ids.length ? 'Pause selected' : 'Pause all'}
                    onClick={() =>
                      act(
                        'pause',
                        running.map((j) => j.id),
                      )
                    }
                  >
                    <Pause fill="currentColor" className="filled" />
                    <span>Pause{!ids.length ? ' all' : ''}</span>
                  </button>
                  <button
                    className="button"
                    disabled={!paused.length}
                    title={ids.length ? 'Resume selected' : 'Resume all'}
                    onClick={() =>
                      act(
                        'start',
                        paused.map((j) => j.id),
                      )
                    }
                  >
                    <Play fill="currentColor" className="filled" />
                    <span>Resume{!ids.length ? ' all' : ''}</span>
                  </button>
                  {ids.length > 0 && (
                    <>
                      <button
                        className="button"
                        title="Change category"
                        onClick={() => open('category', null, ids)}
                      >
                        <Folder />
                      </button>
                      <button
                        className="button danger"
                        title="Move to Trash"
                        onClick={() => act('trash', ids)}
                      >
                        <Trash2 />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="tools right">
              <button
                aria-label="Filter downloads"
                title="Filter downloads"
                className={'button filter ' + (filtered ? 'highlight' : '')}
                onClick={() => open('filters')}
              >
                <SlidersHorizontal />
                <span>Filter</span>
                {!!filtered && <b>{filtered}</b>}
              </button>
              <button className="button sort" title="Sort by" onClick={(e) => showMenu(e, 'sort')}>
                <ArrowDownWideNarrow className={desc ? '' : 'flip'} />
                <span>{sort}</span>
                <ChevronDown className="chev" />
              </button>
              <div className="switcher">
                {[List, Grid2X2].map((Icon, i) => {
                  const label = i ? 'Grid' : 'List'
                  return (
                    <button
                      title={label + ' view'}
                      key={label}
                      className={prefs.layout === label ? 'on' : ''}
                      aria-pressed={prefs.layout === label}
                      onClick={() => update({ layout: label })}
                    >
                      <Icon size={i ? 16 : 18} />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
          {(filtered > 0 || search) && (
            <div className="matches">
              {rows.length} {rows.length === 1 ? 'result' : 'results'}
              {Object.entries(filter)
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <button
                    key={k}
                    className="chip"
                    onClick={() => setFilter({ ...filter, [k]: '' })}
                  >
                    {{ small: 'Under 100 MB', medium: '100 MB – 1 GB', large: '1 GB and up' }[v] ||
                      v}
                    <X size={13} />
                  </button>
                ))}
              <button
                className="text-link"
                onClick={() => {
                  setFilter(emptyFilter)
                  setSearch('')
                }}
              >
                Clear all
              </button>
            </div>
          )}
          <div className={'downloads ' + prefs.layout} role="table" aria-label={view}>
            {prefs.layout === 'List' && (
              <div role="row" className="row headings">
                {selectAll}
                {header('Name', 'name')}
                {header('Progress')}
                {header('Speed', 'speed')}
                {header('Time left', 'eta')}
                {header('Status', 'status')}
              </div>
            )}
            {rows.map((job) => (
              <Download
                key={job.id}
                {...{ job, act, open, showMenu }}
                rate={rates[job.id]}
                selected={selected.includes(job.id)}
                toggle={() =>
                  setSelected((old) =>
                    old.includes(job.id) ? old.filter((id) => id !== job.id) : [...old, job.id],
                  )
                }
              />
            ))}
            {!rows.length && (
              <div className="empty">
                {filtered || search ? <Search /> : trash ? <Trash2 /> : <Inbox />}
                <h2>
                  {filtered || search
                    ? 'No matching downloads'
                    : trash
                      ? 'Trash is empty'
                      : 'No downloads here'}
                </h2>
                <p>
                  {filtered || search
                    ? 'Try a different search or clear the filters.'
                    : trash
                      ? 'Downloads you remove will appear here.'
                      : 'Add a new download or choose another view.'}
                </p>
                {filtered || search ? (
                  <button
                    className="button"
                    onClick={() => {
                      setSearch('')
                      setFilter(emptyFilter)
                    }}
                  >
                    Clear all
                  </button>
                ) : (
                  <button className="button" onClick={() => (view === all ? open('add') : go(all))}>
                    {view === all ? 'New download' : 'View all downloads'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
      {menu && (
        <Popup menu={menu} close={() => setMenu(null)}>
          {menu.type === 'sort' ? (
            <>
              <h4>Sort by</h4>
              {sortKeys.map((k) => (
                <button
                  key={k}
                  className={sort === k ? 'chosen' : ''}
                  onClick={() => changeSort(k)}
                >
                  {k}
                  {sort === k && <Check size={15} />}
                </button>
              ))}
              <hr />
              {['Ascending', 'Descending'].map((label, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setDesc(!!i)
                    setMenu(null)
                  }}
                >
                  {i ? <ArrowDown size={15} /> : <ArrowUp size={15} />}
                  {label}
                  {desc === !!i && <Check size={15} className="push" />}
                </button>
              ))}
            </>
          ) : (
            menuJob && fileOptions(menuJob)
          )}
        </Popup>
      )}
      {modal && (
        <Dialogs
          key={modal.type + modal.id}
          {...{
            open,
            close,
            modal,
            jobs,
            job: selectedJob,
            prefs,
            update,
            filter,
            categoryList,
            act,
            add,
            notify,
            rates,
            reset,
            copy,
            go,
          }}
          changeFilter={(value) => {
            setFilter(value)
            setSelected([])
            close()
          }}
          newCategory={(name) => {
            setExtra([...extra, name])
            go(name)
            close()
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          {toast.text}
          {toast.action && (
            <button
              onClick={() => {
                toast.action()
                setToast(null)
              }}
            >
              Undo
            </button>
          )}
          <button aria-label="Dismiss" onClick={() => setToast(null)}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
