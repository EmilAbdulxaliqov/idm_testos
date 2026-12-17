// All transfers in this interface are simulated locally. Sizes and rates use MB.
export const states = ['Downloading', 'Paused', 'Queued', 'Completed', 'Failed']
export const types = ['Videos', 'Audio', 'Images', 'Documents', 'Archives', 'Programs', 'Other']
export const base = {
  parallel: 3,
  limit: 0,
  theme: 'Dark',
  compact: false,
  layout: 'List',
  animate: true,
  folder: 'Downloads',
}
export const initialCurve = [
  7, 9, 8.5, 12, 13.2, 18.5, 17.3, 19.2, 15.3, 14.7, 10.5, 11.2, 14.4, 15.6, 15.1, 19, 23.6, 22.1,
  25.5, 21.7, 21.2, 17.1, 16, 17.6, 17, 18.7, 15.9, 14, 15.5, 20.4, 19.9, 23, 27.8, 26.2, 29.8,
  27.1, 25, 25.8, 22.4, 19.8, 21.2, 17.8, 16.7, 19.4, 22.4, 21.3, 23.6, 28.7, 29.5, 33, 31.5, 26,
  27.3, 24.1, 21.3, 22.6, 19.2, 20.6, 21.1, 25.7, 24.8,
]

export function categoryOf(name) {
  const ext = name.split('.').at(-1).toLowerCase()
  return (
    Object.entries({
      Videos: 'mp4 webm mkv avi mov flv m4v mpg wmv',
      Audio: 'mp3 wav aiff flac m4a ogg opus aac',
      Images: 'jpeg jpg gif png svg avif bmp ico webp tiff heic raw',
      Documents: 'docx doc ppt pptx xls xlsx txt csv odt rtf pdf epub md',
      Archives: 'zip rar tar 7z bz2 gz xz tgz zst',
      Programs: 'exe dmg deb apk iso msi pkg rpm appimage',
    }).find(([, exts]) => exts.split(' ').includes(ext))?.[0] || 'Other'
  )
}

export function samples() {
  return [
    ['ubuntu-24.04-desktop.iso', 'releases.ubuntu.com', 5990, 68, 12.4, 0, 'ubuntu'],
    ['The Alps — Cinematic 4K.mp4', 'vimeo.com', 3210, 42, 8.6, 0, 'alpine'],
    ['Creative Assets Bundle.zip', 'drive.google.com', 1840, 26, 3.8, 0, 'zip'],
    ['Midnight Sessions.flac', 'soundcloud.com', 428, 56, 4.5, 1, 'album'],
    ['Design Systems Handbook.pdf', 'assets.adobe.com', 24.8, 0, 3, 2, 'pdf'],
    ['FigmaSetup.exe', 'desktop.figma.com', 116, 100, 3, 3, 'figma'],
    ['Mountain Lake.jpg', 'images.unsplash.com', 8.6, 100, 5, 3, 'lake'],
    ['Blender-4.3.2-windows-x64.msi', 'download.blender.org', 351, 100, 3, 3, 'program'],
    ['Interface Sounds.zip', 'dropbox.com', 148, 100, 4, 3, 'zip'],
    ['Night Sky.jpg', 'images.unsplash.com', 12.6, 100, 3, 3, 'night'],
    ['Typography Essentials.pdf', 'books.google.com', 19.3, 100, 4, 3, 'pdf'],
    ['Documentary Trailer.mp4', 'videos.pexels.com', 623, 34, 7, 4, 'video'],
  ].map(([name, source, total, percent, rate, s, art], i) => ({
    id: String(i),
    name,
    url: 'https://' + source + '/' + encodeURIComponent(name),
    source,
    total,
    done: (total * percent) / 100,
    rate,
    art,
    category: categoryOf(name),
    status: states[s],
    added: Date.now() - ((i + 1) * 861000 + i * i * 2300000),
  }))
}

export function makeJobs(text, name, category, mode, when, folder) {
  const links = text.trim().split(/\s+/)
  if (!text.trim()) throw Error('Paste a link to continue.')
  if (links.length > 100) throw Error('Add up to 100 links at a time.')
  if (mode === 'Schedule' && !(when > Date.now())) throw Error('Choose a future date and time.')
  return links.map((str, i) => {
    let url
    try {
      url = new URL(str)
    } catch {
      throw Error('Check the URL on line ' + (i + 1) + '.')
    }
    if (!['http:', 'https:'].includes(url.protocol))
      throw Error('Use a link starting with http:// or https://.')
    let path = url.pathname.split('/').pop()
    try {
      path = decodeURIComponent(path)
    } catch {}
    const title = (links.length === 1 && name.trim()) || path || url.hostname
    const total = [524, 280, 1250, 96, 2000][title.length % 5]
    return {
      id: Date.now() + '-' + i,
      name: title,
      source: url.hostname,
      url: url.href,
      folder,
      total,
      rate: 6.4 + (i % 6),
      done: 0,
      status: mode === 'Paused' ? 'Paused' : 'Queued',
      category: category || categoryOf(title),
      when: mode === 'Schedule' ? when : 0,
      added: Date.now() - i,
      priority: mode === 'Start now' ? Date.now() : 0,
    }
  })
}

export function arrange(jobs, prefs) {
  const active = jobs.filter((j) => !j.trash && j.status === 'Downloading')
  const ready = jobs
    .filter((j) => !j.trash && j.status === 'Queued' && (!j.when || j.when <= Date.now()))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0))
  const running = new Set([...active, ...ready].slice(0, prefs.parallel).map((j) => j.id))
  return jobs.map((j) => {
    if (running.has(j.id) && j.status === 'Queued')
      return { ...j, status: 'Downloading', when: 0, priority: 0 }
    if (!running.has(j.id) && j.status === 'Downloading') return { ...j, status: 'Queued' }
    return j
  })
}

export function speeds(jobs, prefs, t) {
  const active = jobs.filter((j) => !j.trash && j.status === 'Downloading')
  const rates = active.map((j, i) => {
    const variation =
      0.13 * Math.sin(t * 0.48 + i * 0.35) +
      0.055 * Math.sin(1.71 * t) +
      0.082 * Math.sin(0.23 * t) +
      0.045 * Math.sin(t * 2.85 + i)
    return j.rate * (1 + variation)
  })
  const sum = rates.reduce((s, r) => s + r, 0)
  const factor = prefs.limit && sum > prefs.limit ? prefs.limit / sum : 1
  return Object.fromEntries(active.map((j, i) => [j.id, rates[i] * factor]))
}

export function step(jobs, prefs, rates) {
  if (!prefs.animate) return jobs
  return arrange(
    jobs.map((j) => {
      if (!rates[j.id]) return j
      const done = Math.min(j.done + rates[j.id], j.total)
      return { ...j, done, status: done >= j.total ? 'Completed' : 'Downloading' }
    }),
    prefs,
  )
}
export const size = (n) =>
  n >= 1000
    ? Number((n / 1000).toFixed(2)) + ' GB'
    : n > 0 && n < 1
      ? Math.round(n * 1000) + ' KB'
      : Number(n.toFixed(1)) + ' MB'
export const rateLabel = (n) =>
  n > 0 && n < 1 ? Math.round(n * 1000) + ' KB/s' : n.toFixed(1) + ' MB/s'
export function remaining(n) {
  const s = Math.max(1, Math.round(n))
  if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm'
  return (s >= 60 ? Math.floor(s / 60) + 'm ' : '') + (s % 60) + 's'
}
export const dateLabel = (n) =>
  new Date(n).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export const percent = (j) =>
  j.status === 'Completed' ? 100 : Math.min(99, Math.round((j.done / j.total) * 100))
export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('flux.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('flux.' + key, JSON.stringify(value))
  } catch {}
}
