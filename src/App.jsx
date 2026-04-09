import { useEffect, useMemo, useState } from 'react'
import seedData from '../db.json'
import './App.css'

const STORAGE_KEY = 'planner_tasks_v1'

const emptyForm = {
  title: '',
  description: '',
  dueDate: '',
  priority: 'medium',
  category: 'other',
}

const priorityLabels = {
  low: 'Madal',
  medium: 'Keskmine',
  high: 'Kõrge',
}

const categoryLabels = {
  school: 'Kool',
  work: 'Töö',
  home: 'Kodu',
  personal: 'Isiklik',
  other: 'Muu',
}

const statusLabels = {
  todo: 'Tegemata',
  doing: 'Tegemisel',
  done: 'Valmis',
}

function normalizeTasks(tasks) {
  return tasks.map((task, index) => ({
    ...task,
    id: task.id || crypto.randomUUID(),
    description: task.description || '',
    dueDate: task.dueDate || '',
    priority: task.priority || 'medium',
    category: task.category || 'other',
    status: task.status || 'todo',
    createdAt: task.createdAt || Date.now() + index,
  }))
}

function getInitialTasks() {
  const storedTasks = localStorage.getItem(STORAGE_KEY)

  if (storedTasks) {
    try {
      return normalizeTasks(JSON.parse(storedTasks))
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  return normalizeTasks(seedData.tasks || [])
}

function formatDate(dateString) {
  if (!dateString) return 'Kuupäev puudub'

  return new Intl.DateTimeFormat('et-EE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(dateString))
}

function isOverdue(task) {
  if (!task.dueDate || task.status === 'done') return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return new Date(task.dueDate) < today
}

function App() {
  const [tasks, setTasks] = useState(getInitialTasks)
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState('dueDate')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return [...tasks]
      .filter((task) => {
        const matchesSearch =
          normalizedSearch.length === 0 ||
          task.title.toLowerCase().includes(normalizedSearch) ||
          task.description.toLowerCase().includes(normalizedSearch)

        const matchesStatus = statusFilter === 'all' || task.status === statusFilter
        const matchesCategory = categoryFilter === 'all' || task.category === categoryFilter

        return matchesSearch && matchesStatus && matchesCategory
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          const priorityOrder = { high: 0, medium: 1, low: 2 }
          return priorityOrder[a.priority] - priorityOrder[b.priority]
        }

        if (sortBy === 'status') {
          const statusOrder = { todo: 0, doing: 1, done: 2 }
          return statusOrder[a.status] - statusOrder[b.status]
        }

        if (sortBy === 'createdAt') {
          return b.createdAt - a.createdAt
        }

        const fallbackA = a.dueDate || '9999-12-31'
        const fallbackB = b.dueDate || '9999-12-31'
        return fallbackA.localeCompare(fallbackB)
      })
  }, [tasks, search, statusFilter, categoryFilter, sortBy])

  const stats = useMemo(() => ({
    total: tasks.length,
    todo: tasks.filter((task) => task.status === 'todo').length,
    doing: tasks.filter((task) => task.status === 'doing').length,
    done: tasks.filter((task) => task.status === 'done').length,
  }), [tasks])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!form.title.trim()) return

    const newTask = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate,
      priority: form.priority,
      category: form.category,
      status: 'todo',
      createdAt: Date.now(),
    }

    setTasks((current) => [newTask, ...current])
    setForm(emptyForm)
  }

  function updateTaskStatus(taskId, nextStatus) {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId ? { ...task, status: nextStatus } : task,
      ),
    )
  }

  function deleteTask(taskId) {
    setTasks((current) => current.filter((task) => task.id !== taskId))
  }

  function resetTasks() {
    setTasks(normalizeTasks(seedData.tasks || []))
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Õpilase planeerija</p>
          <h1>Halda oma ülesandeid otse veebilehel</h1>
          <p className="hero-copy">
            Lisa ülesandeid, sorteeri neid tähtaja või prioriteedi järgi ning märgi töö
            edenemist ühe klikiga.
          </p>
        </div>

        <div className="stats-grid">
          <article className="stat-card">
            <span>Kokku</span>
            <strong>{stats.total}</strong>
          </article>
          <article className="stat-card">
            <span>Tegemata</span>
            <strong>{stats.todo}</strong>
          </article>
          <article className="stat-card">
            <span>Tegemisel</span>
            <strong>{stats.doing}</strong>
          </article>
          <article className="stat-card">
            <span>Valmis</span>
            <strong>{stats.done}</strong>
          </article>
        </div>
      </section>

      <section className="content-grid">
        <article className="panel form-panel">
          <div className="panel-heading">
            <h2>Lisa uus ülesanne</h2>
            <p>Täida väljad ja salvesta uus kirje plannerisse.</p>
          </div>

          <form className="task-form" onSubmit={handleSubmit}>
            <label>
              Pealkiri
              <input
                name="title"
                type="text"
                placeholder="Nt Eesti keele essee"
                value={form.title}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Kirjeldus
              <textarea
                name="description"
                rows="4"
                placeholder="Lisa täpsemad juhised või märkmed"
                value={form.description}
                onChange={handleChange}
              />
            </label>

            <div className="form-row">
              <label>
                Tähtaeg
                <input
                  name="dueDate"
                  type="date"
                  value={form.dueDate}
                  onChange={handleChange}
                />
              </label>

              <label>
                Prioriteet
                <select name="priority" value={form.priority} onChange={handleChange}>
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Kategooria
              <select name="category" value={form.category} onChange={handleChange}>
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <button className="primary-button" type="submit">
              Salvesta ülesanne
            </button>
          </form>
        </article>

        <article className="panel list-panel">
          <div className="panel-heading with-actions">
            <div>
              <h2>Ülesannete nimekiri</h2>
              <p>Filtreeri ja halda olemasolevaid kirjeid.</p>
            </div>
            <button className="secondary-button" type="button" onClick={resetTasks}>
              Taasta algandmed
            </button>
          </div>

          <div className="toolbar">
            <input
              type="search"
              placeholder="Otsi pealkirja või kirjelduse järgi"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">Kõik staatused</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">Kõik kategooriad</option>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="dueDate">Sorteeri tähtaja järgi</option>
              <option value="priority">Sorteeri prioriteedi järgi</option>
              <option value="status">Sorteeri staatuse järgi</option>
              <option value="createdAt">Sorteeri lisamise järgi</option>
            </select>
          </div>

          <div className="task-list">
            {filteredTasks.length === 0 ? (
              <div className="empty-state">
                <h3>Ühtegi sobivat ülesannet ei leitud</h3>
                <p>Muuda filtreid või lisa uus ülesanne.</p>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <article
                  key={task.id}
                  className={`task-card ${task.status} ${isOverdue(task) ? 'overdue' : ''}`}
                >
                  <div className="task-main">
                    <div className="task-header">
                      <h3>{task.title}</h3>
                      <div className="badge-row">
                        <span className={`badge priority-${task.priority}`}>
                          {priorityLabels[task.priority]}
                        </span>
                        <span className="badge neutral">{categoryLabels[task.category]}</span>
                        <span className="badge neutral">{statusLabels[task.status]}</span>
                      </div>
                    </div>

                    <p>{task.description || 'Kirjeldus puudub.'}</p>

                    <div className="task-meta">
                      <span>Tähtaeg: {formatDate(task.dueDate)}</span>
                      {isOverdue(task) && <span className="warning-text">Tähtaeg on möödas</span>}
                    </div>
                  </div>

                  <div className="task-actions">
                    <select
                      aria-label={`Muuda staatust: ${task.title}`}
                      value={task.status}
                      onChange={(event) => updateTaskStatus(task.id, event.target.value)}
                    >
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>

                    <button
                      className="danger-button"
                      type="button"
                      onClick={() => deleteTask(task.id)}
                    >
                      Kustuta
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </main>
  )
}

export default App
