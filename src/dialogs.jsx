import React, { useRef, useEffect, useState } from 'react'
import {
  X,
  Clipboard,
  ChevronRight,
  Folder,
  Copy,
  RotateCcw,
  Check,
  Plus,
  ChevronDown,
  FolderOpen,
} from 'lucide-react'
import { makeJobs, states, size, rateLabel, dateLabel } from './model'
import { Storage, FileArt, all, Badge, Progress } from './visuals'

const titles = {
  add: 'New download',
  settings: 'Settings',
  scheduler: 'Scheduler',
  schedule: 'Schedule download',
  storage: 'Storage',
  limit: 'Speed limit',
  rename: 'Rename file',
  category: 'Change category',
  filters: 'Filter downloads',
  newCategory: 'New category',
  details: 'Download details',
  delete: 'Delete permanently?',
  reset: 'Restore sample library?',
  file: 'Downloads',
  copy: 'Copy download link',
}
const optionList = (options) =>
  options.map((o) => (
    <option key={o} value={o}>
      {o}
    </option>
  ))
function dateValue(when) {
  const d = new Date(when || Date.now() + 3600000)
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function Select({ label, children, value, onChange, ...props }) {
  return (
    <label className="field">
      {label}
      <div className="select">
        <select value={value} onChange={(e) => onChange(e.target.value)} {...props}>
          {children}
        </select>
        <ChevronDown size={16} />
      </div>
    </label>
  )
}

function Toggle({ label, info, value, set }) {
  return (
    <button
      className="toggle-row"
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => set(!value)}
    >
      <span>
        {label}
        <small>{info}</small>
      </span>
      <span className={'toggle ' + (value ? 'enabled' : '')}>
        <i />
      </span>
    </button>
  )
}

export function Dialogs({
  open,
  close,
  modal,
  jobs,
  job: j,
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
  changeFilter,
  newCategory,
}) {
  const { type, id, targets } = modal
  const ref = useRef(),
    urlRef = useRef()
  const [links, setLinks] = useState(''),
    [name, setName] = useState(j?.name || ''),
    [category, setCategory] = useState(j?.category || '')
  const [time, setTime] = useState(dateValue(j?.when)),
    [mode, setMode] = useState('Start now'),
    [values, setValues] = useState(prefs)
  const [limits, setLimits] = useState(prefs.limit),
    [error, setError] = useState(''),
    [filters, setFilters] = useState(filter)
  const [folder, setFolder] = useState(prefs.folder)
  const [scheduledId, setScheduledId] = useState('')
  const [custom, setCustom] = useState(![0, 1, 5, 10, 20, 50].includes(prefs.limit))
  useEffect(() => {
    const el = ref.current
    el.showModal()
    el.querySelector('[data-focus]')?.focus()
    return () => el.close()
  }, [])
  const change = (key, val) => setValues((prev) => ({ ...prev, [key]: val }))
  const plenty = links.trim().split(/\s+/).length > 1
  const dateField = (
    <label className="field">
      Start date and time
      <input
        required
        type="datetime-local"
        value={time}
        onChange={(e) => setTime(e.target.value)}
      />
    </label>
  )
  const folderField = (
    <label className="field">
      Save to
      <div className="adorn">
        <Folder size={17} />
        <input
          maxLength={80}
          required
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          placeholder="Downloads"
        />
      </div>
    </label>
  )
  const waiting = jobs.filter((j) => !j.trash && j.when)
  const available = jobs.filter((j) => !j.trash && j.status !== 'Completed')
  const originFolder = j?.folder || prefs.folder
  const group = jobs.filter(
    (job) =>
      job.status === 'Completed' && !job.trash && (job.folder || prefs.folder) === originFolder,
  )
  const timeMs = +new Date(time)
  let body,
    submit,
    primary = 'Save',
    secondary = 'Cancel',
    left
  switch (type) {
    case 'add':
      primary =
        mode === 'Start now'
          ? 'Start download'
          : mode === 'Queue'
            ? 'Add to queue'
            : mode === 'Paused'
              ? 'Add paused'
              : 'Schedule'
      if (plenty && mode === 'Start now') primary = 'Start downloads'
      submit = () =>
        add(makeJobs(links, name, category, mode, timeMs, folder.trim() || 'Downloads'))
      body = (
        <>
          <label className="field">
            Download URL{plenty ? 's' : ''}
            <div className="url-input">
              <textarea
                data-focus
                ref={urlRef}
                rows={3}
                value={links}
                required
                placeholder="Paste one or more links, one per line"
                onChange={(e) => setLinks(e.target.value)}
              />
              <button
                type="button"
                title="Paste from clipboard"
                className="icon"
                onClick={async () => {
                  try {
                    setLinks(await navigator.clipboard.readText())
                    setError('')
                  } catch {
                    urlRef.current.focus()
                    setError('Paste the link directly into the URL field.')
                  }
                }}
              >
                <Clipboard size={16} />
              </button>
            </div>
          </label>
          {!plenty && (
            <label className="field">
              File name
              <input
                placeholder="Use name from link"
                value={name}
                maxLength={160}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          <div className="pair">
            <Select label="Category" value={category} onChange={setCategory}>
              <option value="">Automatic</option>
              {optionList(categoryList)}
            </Select>
            <Select label="Start" value={mode} onChange={setMode}>
              {optionList(['Start now', 'Queue', 'Paused', 'Schedule'])}
            </Select>
          </div>
          {mode === 'Schedule' && dateField}
          {folderField}
          <p className="helper">
            UI preview only. Links stay in this browser and transfers are simulated.
          </p>
        </>
      )
      break
    case 'filters':
      primary = 'Apply filters'
      submit = () => changeFilter(filters)
      left = (
        <button
          className="text-link"
          type="button"
          onClick={() => changeFilter({ category: '', status: '', size: '' })}
        >
          Clear all
        </button>
      )
      body = (
        <>
          <Select
            label="Status"
            value={filters.status}
            onChange={(v) => setFilters({ ...filters, status: v })}
          >
            <option value="">All statuses</option>
            {optionList(states)}
          </Select>
          <Select
            label="Category"
            value={filters.category}
            onChange={(v) => setFilters({ ...filters, category: v })}
          >
            <option value="">All categories</option>
            {optionList(categoryList)}
          </Select>
          <Select
            label="File size"
            value={filters.size}
            onChange={(v) => setFilters({ ...filters, size: v })}
          >
            <option value="">Any size</option>
            <option value="small">Under 100 MB</option>
            <option value="medium">100 MB – 1 GB</option>
            <option value="large">1 GB and up</option>
          </Select>
        </>
      )
      break
    case 'storage':
      primary = null
      secondary = 'Done'
      body = (
        <>
          <Storage details jobs={jobs} />
          <p className="helper">Simulated disk usage includes files in Trash.</p>
        </>
      )
      break
    case 'settings':
      primary = 'Save changes'
      submit = () => {
        update({ ...values, folder: folder.trim() || 'Downloads' })
        close()
        notify('Settings saved')
      }
      body = (
        <>
          <div className="pair">
            <Select label="Appearance" value={values.theme} onChange={(v) => change('theme', v)}>
              {optionList(['Dark', 'Light', 'System'])}
            </Select>
            <Select
              label="Parallel downloads"
              value={values.parallel}
              onChange={(v) => change('parallel', +v)}
            >
              {optionList([1, 2, 3, 4, 5, 6, 7, 8])}
            </Select>
          </div>
          {folderField}
          <Toggle
            label="Compact list"
            info="Show more files on each screen"
            value={values.compact}
            set={(v) => change('compact', v)}
          />
          <Toggle
            label="Simulate transfers"
            info="Update progress and speed while this tab is visible"
            value={values.animate}
            set={(v) => change('animate', v)}
          />
          <button type="button" className="text-link" onClick={() => open('reset')}>
            <RotateCcw size={14} />
            Restore sample library
          </button>
        </>
      )
      break
    case 'limit':
      primary = 'Apply limit'
      submit = () => {
        if (custom && !(+limits > 0)) throw Error('Enter a positive speed.')
        update({ limit: +limits })
        close()
        notify(+limits ? 'Speed limited to ' + rateLabel(+limits) : 'Speed limit removed')
      }
      body = (
        <>
          <p className="helper">Choose the combined speed for all simulated transfers.</p>
          <div className="options">
            {[0, 1, 5, 10, 20, 50, -1].map((n) => (
              <button
                type="button"
                key={n}
                className={(custom ? n === -1 : n === limits) ? 'option chosen' : 'option'}
                onClick={() => {
                  setCustom(n === -1)
                  setLimits(n < 0 ? '' : n)
                }}
              >
                {n === 0 ? 'Unlimited' : n === -1 ? 'Custom' : n + ' MB/s'}
                {(custom ? n === -1 : n === limits) && <Check size={16} />}
              </button>
            ))}
          </div>
          {custom && (
            <label className="field">
              Limit in MB/s
              <input
                type="number"
                min=".01"
                step=".01"
                max="1000"
                required
                value={limits}
                onChange={(e) => setLimits(e.target.value)}
              />
            </label>
          )}
        </>
      )
      break
    case 'scheduler':
    case 'schedule':
      primary = type === 'scheduler' && !scheduledId ? null : 'Schedule'
      secondary = primary ? 'Cancel' : 'Done'
      submit = () => {
        if (!(timeMs > Date.now())) throw Error('Choose a future date and time.')
        act('schedule', id ? targets : [scheduledId], timeMs)
      }
      body = (
        <>
          {type === 'scheduler' ? (
            <>
              {!!waiting.length && (
                <div className="scheduled-list">
                  {waiting.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="line"
                      onClick={() => open('schedule', item.id, [item.id])}
                    >
                      <FileArt job={item} />
                      <span className="meta">
                        <strong>{item.name}</strong>
                        <span>{dateLabel(item.when)}</span>
                      </span>
                      <ChevronRight className="push" size={16} />
                    </button>
                  ))}
                </div>
              )}
              {!waiting.length && (
                <p className="helper">
                  No scheduled downloads. Choose an unfinished file to set a start time.
                </p>
              )}
              <Select label="Download" value={scheduledId} onChange={setScheduledId}>
                <option value="">Select a file</option>
                {available.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </>
          ) : (
            <div className="line">
              <FileArt job={j} />
              <strong className="truncate">{j.name}</strong>
            </div>
          )}
          {!!primary && dateField}
          {!primary && (
            <button className="button" type="button" onClick={() => open('add')}>
              <Plus />
              New download
            </button>
          )}
          <p className="helper">Schedules run when the preview is open with simulation enabled.</p>
        </>
      )
      if (j?.when)
        left = (
          <button className="text-link" type="button" onClick={() => act('pause', [j.id])}>
            Cancel schedule
          </button>
        )
      break
    case 'rename':
    case 'newCategory':
      primary = type === 'rename' ? 'Rename' : 'Create category'
      submit = () => {
        let val = name.trim()
        if (!val) throw Error('Enter a name.')
        if (type === 'rename') act('rename', [id], val)
        else {
          if (
            [
              ...categoryList,
              ...states,
              all,
              'Trash',
              'Settings',
              'Scheduler',
              '__proto__',
              'Constructor',
              'Prototype',
            ].some((k) => k.toLowerCase() === val.toLowerCase()) ||
            val in Object.prototype
          )
            throw Error('Choose a different category name.')
          newCategory(val)
        }
      }
      body = (
        <label className="field">
          {type === 'rename' ? 'File' : 'Category'} name
          <input
            data-focus
            required
            maxLength={type === 'rename' ? 160 : 30}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      )
      break
    case 'category':
      primary = 'Move'
      body = (
        <Select label="Category" value={category} onChange={setCategory} required>
          <option value="">Choose a category</option>
          {optionList(categoryList)}
        </Select>
      )
      submit = () => act('category', targets, category)
      break
    case 'delete':
    case 'reset':
      primary = type === 'delete' ? 'Delete forever' : 'Restore library'
      body = (
        <p>
          {type === 'delete'
            ? 'Permanently remove ' +
              (targets.length === 1 ? 'this download' : targets.length + ' downloads') +
              ' from Trash?'
            : 'This replaces your preview downloads, custom categories and preferences with the original samples.'}{' '}
          This cannot be undone.
        </p>
      )
      submit = () => (type === 'reset' ? reset() : act('delete', targets))
      break
    case 'copy':
      primary = null
      secondary = 'Done'
      body = (
        <label className="field">
          Select and copy this link
          <input data-focus readOnly onFocus={(e) => e.target.select()} value={j.url} />
        </label>
      )
      break
    case 'file':
      primary = null
      secondary = 'Done'
      body = (
        <>
          <div className="line">
            <FolderOpen size={19} />
            <span className="truncate">{originFolder}</span>
            <span className="push muted">{group.length} files</span>
          </div>
          <div className="scheduled-list">
            {[j, ...group.filter((el) => el !== j)].map((item) => (
              <button
                type="button"
                key={item.id}
                className={'line ' + (item === j ? 'chosen' : '')}
                onClick={() => open('details', item.id)}
              >
                <FileArt job={item} />
                <span className="truncate">{item.name}</span>
                <span className="push">{size(item.total)}</span>
              </button>
            ))}
          </div>
        </>
      )
      break
    case 'details':
      primary = j.trash
        ? 'Restore'
        : j.status === 'Completed'
          ? 'Show in folder'
          : j.status === 'Downloading'
            ? 'Pause'
            : j.status === 'Failed'
              ? 'Retry'
              : j.status === 'Queued'
                ? 'Start now'
                : 'Resume'
      secondary = 'Close'
      submit = () =>
        j.trash
          ? act('restore', [j.id])
          : j.status === 'Completed'
            ? open('file', j.id)
            : act(j.status === 'Downloading' ? 'pause' : 'start', [j.id])
      body = (
        <>
          <div className="line">
            <FileArt job={j} />
            <span className="break">{j.name}</span>
          </div>
          <Progress job={j} />
          <div className="details">
            <div>
              Status
              <Badge job={j} />
            </div>
            {!!j.when && (
              <div>
                Scheduled for<span>{dateLabel(j.when)}</span>
              </div>
            )}
            {!!rates[j.id] && (
              <div>
                Speed<span>{rateLabel(rates[j.id])}</span>
              </div>
            )}
            {j.status === 'Failed' && (
              <div>
                Reason<span>Connection timed out</span>
              </div>
            )}
            <div>
              Category<span>{j.category}</span>
            </div>
            <div>
              Folder<span>{originFolder}</span>
            </div>
            <div>
              Added<span>{dateLabel(j.added)}</span>
            </div>
          </div>
          <div className="line">
            <input
              readOnly
              value={j.url}
              aria-label="Source URL"
              onFocus={(e) => e.target.select()}
            />
            <button title="Copy link" className="icon" type="button" onClick={() => copy(j)}>
              <Copy size={17} />
            </button>
          </div>
        </>
      )
      break
  }
  return (
    <dialog
      aria-label={titles[type]}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          try {
            submit?.()
          } catch (err) {
            setError(err.message)
          }
        }}
      >
        <div className="modal-title">
          <h2>{titles[type]}</h2>
          <button className="icon" type="button" onClick={close} title="Close">
            <X size={20} />
          </button>
        </div>
        <div className="modal-content">
          {body}
          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}
        </div>
        <footer>
          {left}
          <button className="button" type="button" onClick={close}>
            {secondary}
          </button>
          {primary && (
            <button
              className={'primary ' + (['reset', 'delete'].includes(type) ? 'destructive' : '')}
              type="submit"
            >
              {primary}
            </button>
          )}
        </footer>
      </form>
    </dialog>
  )
}
