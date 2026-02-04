import { useState, useEffect } from 'react';
import DeveloperSearch from './DeveloperSearch';

export default function EditModal({ task, developers, isAdmin, onSave, onClose, showToast, taskId, authToken }) {
  const [title, setTitle] = useState(task.title);
  const [details, setDetails] = useState(task.details);
  const [priority, setPriority] = useState(task.priority || 'medium');
  const [dueDate, setDueDate] = useState('');
  const [assigneeEmail, setAssigneeEmail] = useState(task.assigneeEmail || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (task.dueDate) {
      const d = new Date(task.dueDate);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      setDueDate(`${yyyy}-${mm}-${dd}`);
    }
  }, [task]);

  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const handleSave = async () => {
    if (!title.trim() || !details.trim()) {
      showToast('Title and details required', 'error');
      return;
    }

    if (dueDate) {
      const deadlineDate = new Date(dueDate + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      deadlineDate.setHours(0, 0, 0, 0);
      if (deadlineDate < today) {
        showToast('Cannot set past deadline', 'error');
        return;
      }
    }

    setLoading(true);
    const updateData = { 
      title: title.trim(), 
      details: details.trim(), 
      priority, 
      dueDate: dueDate || null,
      assigneeEmail: assigneeEmail || null
    };
    await onSave(updateData);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => { if (e.target === e.currentTarget && !loading) onClose(); }}>
      <div className="bg-white dark:bg-zinc-800 p-6 rounded w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-semibold mb-4 text-black dark:text-white">Edit Task</h2>

        <input 
          type="text" 
          value={title} 
          onChange={(e) => setTitle(e.target.value)} 
          className="w-full bg-zinc-100 dark:bg-zinc-700 px-4 py-2 rounded mb-3 text-black dark:text-white"
          disabled={loading} 
        />
        <textarea 
          value={details} 
          onChange={(e) => setDetails(e.target.value)} 
          className="w-full bg-zinc-100 dark:bg-zinc-700 px-4 py-2 h-32 rounded mb-3 text-black dark:text-white"
          disabled={loading} 
        />

        <div className="flex gap-4 flex-wrap mb-3">
          <select 
            value={priority} 
            onChange={(e) => setPriority(e.target.value)} 
            className="flex-1 bg-zinc-100 dark:bg-zinc-700 px-4 py-2 rounded text-black dark:text-white" 
            disabled={loading}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input 
            type="date" 
            value={dueDate} 
            onChange={(e) => setDueDate(e.target.value)} 
            min={getTodayDate()} 
            className="flex-1 bg-zinc-100 dark:bg-zinc-700 px-4 py-2 rounded text-black dark:text-white"
            disabled={loading} 
          />
          {isAdmin && (
            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm text-zinc-600 dark:text-zinc-300 mb-1">Assignee</label>
              <DeveloperSearch
                developers={developers}
                value={assigneeEmail}
                onChange={setAssigneeEmail}
                disabled={loading}
                taskId={taskId || task.id || task._id}
                authToken={authToken}
              />
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button 
            onClick={handleSave} 
            disabled={loading} 
            className="flex-1 bg-emerald-600 px-4 py-2 rounded hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
          <button 
            onClick={onClose} 
            disabled={loading} 
            className="flex-1 bg-red-500 px-4 py-2 rounded hover:bg-red-600"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
