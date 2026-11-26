import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, Circle, ClipboardList, Plus, Sparkles, Trash2 } from 'lucide-react';

type Task = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
};

type Filter = 'all' | 'active' | 'completed';
const STORAGE_KEY = 'little-things.tasks.v1';

function readTasks(): Task[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((task): task is Task =>
      task && typeof task.id === 'string' && typeof task.text === 'string' &&
      typeof task.completed === 'boolean' && typeof task.createdAt === 'number',
    );
  } catch {
    return [];
  }
}

const dateLabel = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric',
}).format(new Date());

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(readTasks);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // The app remains usable if storage is unavailable or full.
    }
  }, [tasks]);

  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;
  const visibleTasks = useMemo(() => tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  }), [filter, tasks]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    setTasks((current) => [{
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      text: value,
      completed: false,
      createdAt: Date.now(),
    }, ...current]);
    setText('');
  }

  function toggleTask(id: string) {
    setTasks((current) => current.map((task) => task.id === id
      ? { ...task, completed: !task.completed }
      : task));
  }

  function deleteTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  function clearCompleted() {
    setTasks((current) => current.filter((task) => !task.completed));
  }

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'All tasks', count: tasks.length },
    { id: 'active', label: 'To do', count: remaining },
    { id: 'completed', label: 'Done', count: completed },
  ];

  return (
    <main className="page-shell">
      <div className="decor decor-one" aria-hidden="true" />
      <div className="decor decor-two" aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Little Things home">
          <span className="brand-icon"><CheckCheck size={19} /></span>
          <span>little things<span className="brand-period">.</span></span>
        </a>
        <span className="save-note"><span className="save-dot" /> Saved on this device</span>
      </header>

      <section className="todo-app" id="home" aria-labelledby="page-title">
        <div className="intro">
          <p className="date-label">{dateLabel}</p>
          <h1 id="page-title">Make room for<br /><span>what matters.</span></h1>
          <p className="intro-copy">One small step at a time. You’ve got this.</p>
        </div>

        <form className="add-form" onSubmit={addTask}>
          <label className="sr-only" htmlFor="new-task">Add a task</label>
          <Plus className="add-icon" size={20} aria-hidden="true" />
          <input
            id="new-task"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="What would you like to get done?"
            maxLength={180}
            autoComplete="off"
          />
          <button type="submit" disabled={!text.trim()} aria-label="Add task"><span>Add task</span><Plus size={18} /></button>
        </form>

        <div className="list-heading">
          <div className="list-title"><ClipboardList size={18} /><h2>Your list</h2><span className="task-count">{remaining} left</span></div>
          <div className="filters" role="tablist" aria-label="Filter tasks">
            {filters.map((item) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={filter === item.id}
                className={filter === item.id ? 'filter active-filter' : 'filter'}
                onClick={() => setFilter(item.id)}
                type="button"
              >
                {item.label}<span>{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        <section className="task-list" aria-label="Tasks" aria-live="polite">
          {visibleTasks.length > 0 ? visibleTasks.map((task) => (
            <article className={`task-row${task.completed ? ' is-complete' : ''}`} key={task.id}>
              <button
                type="button"
                className="toggle-task"
                onClick={() => toggleTask(task.id)}
                aria-label={`${task.completed ? 'Mark as not done' : 'Mark as done'}: ${task.text}`}
                aria-pressed={task.completed}
              >
                {task.completed ? <span className="checked-circle"><Check size={14} /></span> : <Circle size={21} />}
              </button>
              <span className="task-text">{task.text}</span>
              <button className="delete-task" type="button" onClick={() => deleteTask(task.id)} aria-label={`Delete ${task.text}`}>
                <Trash2 size={16} />
              </button>
            </article>
          )) : (
            <div className="empty-state">
              <span className="empty-icon">{filter === 'completed' ? <CheckCheck size={25} /> : <Sparkles size={25} />}</span>
              <h3>{filter === 'completed' ? 'Nothing checked off yet' : filter === 'active' ? 'You’re all caught up' : 'A fresh start'}</h3>
              <p>{filter === 'completed' ? 'Finished tasks will find a home here.' : filter === 'active' ? 'Take a breath. Enjoy the space.' : 'Add a task above and make today yours.'}</p>
            </div>
          )}
        </section>

        <footer className="list-footer">
          <p>{tasks.length === 0 ? 'Your next little thing starts here.' : `${completed} ${completed === 1 ? 'thing' : 'things'} done · ${remaining} to go`}</p>
          {completed > 0 && <button className="clear-button" type="button" onClick={clearCompleted}>Clear completed <Trash2 size={14} /></button>}
        </footer>
        <p className="privacy-note"><span /> Your tasks stay private and are saved in this browser.</p>
      </section>
    </main>
  );
}
