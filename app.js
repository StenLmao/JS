const STORAGE_KEY = 'planner_tasks_v2';

const seedTasks = [

];

const priorityLabels = { low: 'Madal', medium: 'Keskmine', high: 'Kõrge' };
const categoryLabels = { school: 'Kool', work: 'Töö', home: 'Kodu', personal: 'Isiklik', other: 'Muu' };
const statusLabels = { todo: 'Tegemata', doing: 'Tegemisel', done: 'Valmis' };

const els = {
  taskForm: document.getElementById('taskForm'),
  taskList: document.getElementById('taskList'),
  searchInput: document.getElementById('searchInput'),
  statusFilter: document.getElementById('statusFilter'),
  categoryFilter: document.getElementById('categoryFilter'),
  sortBy: document.getElementById('sortBy'),
  resetTasksBtn: document.getElementById('resetTasksBtn'),
  statTotal: document.getElementById('statTotal'),
  statTodo: document.getElementById('statTodo'),
  statDoing: document.getElementById('statDoing'),
  statDone: document.getElementById('statDone'),
};

let tasks = loadTasks();

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [...seedTasks];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [...seedTasks];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatDate(dateString) {
  if (!dateString) return 'Kuupäev puudub';
  return new Intl.DateTimeFormat('et-EE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(dateString));
}

function isOverdue(task) {
  if (!task.dueDate || task.status === 'done') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) < today;
}

function getFilteredTasks() {
  const query = els.searchInput.value.trim().toLowerCase();
  const statusFilter = els.statusFilter.value;
  const categoryFilter = els.categoryFilter.value;
  const sortBy = els.sortBy.value;

  return [...tasks]
    .filter((task) => {
      const matchesSearch = !query || task.title.toLowerCase().includes(query) || task.description.toLowerCase().includes(query);
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || task.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'priority') {
        const order = { high: 0, medium: 1, low: 2 };
        return order[a.priority] - order[b.priority];
      }
      if (sortBy === 'status') {
        const order = { todo: 0, doing: 1, done: 2 };
        return order[a.status] - order[b.status];
      }
      if (sortBy === 'createdAt') {
        return b.createdAt - a.createdAt;
      }
      const dateA = a.dueDate || '9999-12-31';
      const dateB = b.dueDate || '9999-12-31';
      return dateA.localeCompare(dateB);
    });
}

function renderStats() {
  els.statTotal.textContent = tasks.length;
  els.statTodo.textContent = tasks.filter((task) => task.status === 'todo').length;
  els.statDoing.textContent = tasks.filter((task) => task.status === 'doing').length;
  els.statDone.textContent = tasks.filter((task) => task.status === 'done').length;
}

function renderTasks() {
  const filteredTasks = getFilteredTasks();

  if (!filteredTasks.length) {
    els.taskList.innerHTML = `
      <div class="empty-state">
        <h3>Ühtegi sobivat ülesannet ei leitud</h3>
        <p>Muuda filtreid või lisa uus ülesanne.</p>
      </div>
    `;
    renderStats();
    return;
  }

  els.taskList.innerHTML = filteredTasks.map((task) => `
    <article class="task-card ${isOverdue(task) ? 'overdue' : ''}">
      <div>
        <div class="task-header">
          <div class="badge-row">
            <span class="badge priority-${task.priority}">${priorityLabels[task.priority]}</span>
            <span class="badge neutral">${categoryLabels[task.category]}</span>
            <span class="badge neutral">${statusLabels[task.status]}</span>
          </div>
          <span class="muted">${formatDate(task.dueDate)}</span>
        </div>
        <h3>${escapeHtml(task.title)}</h3>
        <p class="task-description">${escapeHtml(task.description || 'Kirjeldus puudub.')}</p>
        <div class="task-meta">
          <span>Loodud: ${new Intl.DateTimeFormat('et-EE').format(new Date(task.createdAt))}</span>
          ${isOverdue(task) ? '<span class="warning-text">Tähtaeg on möödas</span>' : ''}
        </div>
      </div>

      <div class="task-actions">
        <select data-action="status" data-id="${task.id}">
          <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>Tegemata</option>
          <option value="doing" ${task.status === 'doing' ? 'selected' : ''}>Tegemisel</option>
          <option value="done" ${task.status === 'done' ? 'selected' : ''}>Valmis</option>
        </select>
        <button class="danger-button" data-action="delete" data-id="${task.id}">Kustuta</button>
      </div>
    </article>
  `).join('');

  renderStats();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

els.taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(els.taskForm);
  const title = (formData.get('title') || '').toString().trim();
  if (!title) return;

  tasks.unshift({
    id: `task-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    description: (formData.get('description') || '').toString().trim(),
    dueDate: (formData.get('dueDate') || '').toString(),
    priority: (formData.get('priority') || 'medium').toString(),
    category: (formData.get('category') || 'other').toString(),
    status: (formData.get('status') || 'todo').toString(),
    createdAt: Date.now(),
  });

  saveTasks();
  els.taskForm.reset();
  els.taskForm.querySelector('[name="priority"]').value = 'medium';
  els.taskForm.querySelector('[name="category"]').value = 'other';
  els.taskForm.querySelector('[name="status"]').value = 'todo';
  renderTasks();
});

els.taskList.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement) || target.dataset.action !== 'status') return;
  const taskId = target.dataset.id;
  tasks = tasks.map((task) => task.id === taskId ? { ...task, status: target.value } : task);
  saveTasks();
  renderTasks();
});

els.taskList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.dataset.action !== 'delete') return;
  const taskId = target.dataset.id;
  tasks = tasks.filter((task) => task.id !== taskId);
  saveTasks();
  renderTasks();
});

[els.searchInput, els.statusFilter, els.categoryFilter, els.sortBy].forEach((element) => {
  element.addEventListener('input', renderTasks);
  element.addEventListener('change', renderTasks);
});

els.resetTasksBtn.addEventListener('click', () => {
  tasks = [...seedTasks];
  localStorage.removeItem(STORAGE_KEY);
  renderTasks();
});

renderTasks();
