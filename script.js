
(() => {
  const $ = id => document.getElementById(id);
  const uid = () => 'id-' + Math.random().toString(36).slice(2, 10);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const today = () => new Date().toISOString().slice(0, 10);

  let columns = [
    { id: 'col-todo', name: 'To do' },
    { id: 'col-inprogress', name: 'In progress' },
    { id: 'col-completed', name: 'Completed' }
  ];

  let tasks = [
    {
      id: uid(),
      title: 'Design the wireframe',
      description: 'Sketch the three-column layout and card structure.',
      priority: 'medium',
      dueDate: '',
      columnId: 'col-todo'
    },
    {
      id: uid(),
      title: 'Build task modal',
      description: 'Form with title, description, priority, and due date.',
      priority: 'high',
      dueDate: '',
      columnId: 'col-inprogress'
    },
    {
      id: uid(),
      title: 'Set up project repo',
      description: 'Initialize files and folder structure.',
      priority: 'low',
      dueDate: '',
      columnId: 'col-completed'
    }
  ];

  let editingTask = null;
  let draggedTask = null;
  let draggedColumn = null;

  const board = $('board');
  const taskModal = $('modalOverlay');
  const columnModal = $('columnModalOverlay');


  function formatDate(date) {
    if (!date) return '';
    return new Date(date + 'T00:00:00').toLocaleDateString(
      undefined,
      { month: 'short', day: 'numeric' }
    );
  }


  function render() {
    $('columnInput').innerHTML = columns
      .map(c => `<option value="${c.id}">${esc(c.name)}</option>`)
      .join('');

    board.innerHTML = columns.map(column => {
      const items = tasks.filter(t => t.columnId === column.id);

      return `
        <section class="column" data-id="${column.id}">
          <div class="column-head" draggable="true">
            <div class="column-head-left">
              <h2>${esc(column.name)}</h2>
              <span class="count">${items.length}</span>
            </div>
            <button class="column-delete">&times;</button>
          </div>

          <div class="card-list" data-column="${column.id}">
            ${
              items.length
                ? items.map(createCard).join('')
                : '<div class="empty-hint">No tasks here yet.</div>'
            }
          </div>

          <button class="add-task-link">+ Add task</button>
        </section>
      `;
    }).join('');

    setupDragAndDrop();
  }


  function createCard(task) {
    const overdue = task.dueDate && task.dueDate < today();

    return `
      <div class="task-card" draggable="true" data-id="${task.id}">
        <div class="task-card-top">
          <p class="task-title">${esc(task.title)}</p>
          <button class="delete-x">&times;</button>
        </div>

        ${task.description ? `<p class="task-desc">${esc(task.description)}</p>` : ''}

        <div class="task-meta">
          <span class="priority-pill priority-${task.priority}">
            ${task.priority[0].toUpperCase() + task.priority.slice(1)}
          </span>

          <span class="due-date ${overdue ? 'overdue' : ''}">
            ${task.dueDate ? formatDate(task.dueDate) : 'No date'}
          </span>
        </div>
      </div>
    `;
  }


  function setupDragAndDrop() {
    document.querySelectorAll('.task-card').forEach(card => {
      card.addEventListener('click', e => {
        if (!e.target.classList.contains('delete-x')) {
          const task = tasks.find(t => t.id === card.dataset.id);
          openTask(task);
        }
      });

      card.querySelector('.delete-x').onclick = e => {
        e.stopPropagation();
        tasks = tasks.filter(t => t.id !== card.dataset.id);
        render();
      };

      card.ondragstart = e => {
        e.stopPropagation();
        draggedTask = card.dataset.id;
        card.classList.add('dragging');
      };

      card.ondragend = () => {
        draggedTask = null;
        card.classList.remove('dragging');
      };
    });


    document.querySelectorAll('.card-list').forEach(list => {
      list.ondragover = e => {
        if (draggedTask) {
          e.preventDefault();
          list.classList.add('drag-over');
        }
      };

      list.ondragleave = () => list.classList.remove('drag-over');

      list.ondrop = e => {
        e.preventDefault();
        list.classList.remove('drag-over');

        const task = tasks.find(t => t.id === draggedTask);
        if (task) {
          task.columnId = list.dataset.column;
          render();
        }
      };
    });


    document.querySelectorAll('.column-head').forEach(head => {
      head.ondragstart = () => {
        draggedColumn = head.closest('.column').dataset.id;
        head.closest('.column').classList.add('column-dragging');
      };

      head.ondragend = () => {
        draggedColumn = null;
        head.closest('.column').classList.remove('column-dragging');
      };
    });


    document.querySelectorAll('.column').forEach(column => {
      const id = column.dataset.id;

      column.ondragover = e => {
        if (draggedColumn && draggedColumn !== id) {
          e.preventDefault();
          column.classList.add('column-drag-over');
        }
      };

      column.ondragleave = () => column.classList.remove('column-drag-over');

      column.ondrop = e => {
        e.preventDefault();
        column.classList.remove('column-drag-over');

        if (draggedColumn && draggedColumn !== id) {
          const from = columns.findIndex(c => c.id === draggedColumn);
          const to = columns.findIndex(c => c.id === id);

          const [moved] = columns.splice(from, 1);
          columns.splice(to, 0, moved);

          render();
        }
      };

      column.querySelector('.column-delete').onclick = () => deleteColumn(id);

      column.querySelector('.add-task-link').onclick = () => {
        openTask(null, id);
      };
    });
  }


  function openTask(task, columnId) {
    editingTask = task?.id || null;

    $('modalTitle').textContent = task ? 'Edit task' : 'New task';
    $('saveBtn').textContent = task ? 'Save changes' : 'Add task';
    $('deleteBtn').style.display = task ? 'inline-block' : 'none';

    $('titleInput').value = task?.title || '';
    $('descInput').value = task?.description || '';
    $('priorityInput').value = task?.priority || 'medium';
    $('dueInput').value = task?.dueDate || '';
    $('columnInput').value = task?.columnId || columnId || columns[0].id;
    $('titleError').textContent = '';

    taskModal.classList.add('open');
    $('titleInput').focus();
  }


  function closeTask() {
    taskModal.classList.remove('open');
    editingTask = null;
    $('taskForm').reset();
  }


  function deleteColumn(id) {
    if (columns.length === 1) {
      alert('You need at least one category on the board.');
      return;
    }

    const hasTasks = tasks.some(t => t.columnId === id);

    if (hasTasks && !confirm(
      'This category still has tasks in it. Delete the category and its tasks?'
    )) return;

    tasks = tasks.filter(t => t.columnId !== id);
    columns = columns.filter(c => c.id !== id);

    render();
  }


  $('taskForm').onsubmit = e => {
    e.preventDefault();

    const title = $('titleInput').value.trim();

    if (!title) {
      $('titleError').textContent = 'Enter a task title first.';
      return;
    }

    const data = {
      title,
      description: $('descInput').value.trim(),
      priority: $('priorityInput').value,
      dueDate: $('dueInput').value,
      columnId: $('columnInput').value
    };

    if (editingTask) {
      Object.assign(tasks.find(t => t.id === editingTask), data);
    } else {
      tasks.push({ id: uid(), ...data });
    }

    render();
    closeTask();
  };


  $('deleteBtn').onclick = () => {
    tasks = tasks.filter(t => t.id !== editingTask);
    render();
    closeTask();
  };


  $('openModalBtn').onclick = () => openTask();
  $('cancelBtn').onclick = closeTask;

  taskModal.onclick = e => {
    if (e.target === taskModal) closeTask();
  };


  $('addColumnBtn').onclick = () => {
    $('columnNameInput').value = '';
    $('columnNameError').textContent = '';
    columnModal.classList.add('open');
    $('columnNameInput').focus();
  };

  $('columnCancelBtn').onclick = () => {
    columnModal.classList.remove('open');
    $('columnForm').reset();
  };

  columnModal.onclick = e => {
    if (e.target === columnModal) {
      columnModal.classList.remove('open');
    }
  };


  $('columnForm').onsubmit = e => {
    e.preventDefault();

    const name = $('columnNameInput').value.trim();

    if (!name) {
      $('columnNameError').textContent =
        'Enter a category name first.';
      return;
    }

    columns.push({ id: uid(), name });

    render();
    columnModal.classList.remove('open');
    $('columnForm').reset();
  };


  render();
})();
