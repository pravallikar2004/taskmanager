import { useState } from 'react';
import DeveloperSearch from './DeveloperSearch';

export default function AdminSection({ developers, onTaskCreated, showToast }) {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const getToken = () => localStorage.getItem('token');

  const authenticatedFetch = (url, options = {}) => {
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`,
        ...options.headers
      }
    });
  };

  const getTodayDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const titleTrimmed = title.trim();
    const detailsTrimmed = details.trim();

    if (!titleTrimmed || !detailsTrimmed) {
      setMessage('Title and details are required');
      return;
    }

    if (dueDate) {
      const deadlineDate = new Date(dueDate + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      deadlineDate.setHours(0, 0, 0, 0);

      if (deadlineDate < today) {
        setMessage('Cannot create task with a deadline in the past');
        return;
      }
    }

    setLoading(true);
    setMessage('Creating task...');

    try {
      const res = await authenticatedFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: titleTrimmed,
          details: detailsTrimmed,
          priority,
          dueDate: dueDate || undefined,
          assigneeEmail: assigneeEmail || undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || 'Failed to create task');
        setLoading(false);
        return;
      }

      setTitle('');
      setDetails('');
      setPriority('medium');
      setDueDate('');
      setAssigneeEmail('');
      setMessage('');
      setLoading(false);

      showToast('Task created successfully!', 'success');
      onTaskCreated();
    } catch (err) {
      console.error('Error creating task:', err);
      setMessage('Error creating task');
      setLoading(false);
    }
  };

  const presentDevelopers = developers.filter(dev => 
    dev.punchStatus === 'present' || dev.punchStatus === 'completed'
  );

  const formatTime = (time) => time ? new Date(time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : 'N/A';

  return (
    <div className="p-10 transition-colors duration-300">
      <div className="mb-8">
        <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--text)' }}>Developers Status</h2>
        {developers.length === 0 ? (
          <p className="opacity-60 text-sm" style={{ color: 'var(--text)' }}>No developers found.</p>
        ) : (
          <div className="flex flex-wrap gap-4">
            {developers.map(dev => {
              const punchStatusColor = 
                dev.punchStatus === 'present' ? 'bg-emerald-500' :
                dev.punchStatus === 'completed' ? 'bg-blue-500' :
                'bg-red-500';
              
              return (
                <div key={dev._id || dev.email} 
                  className="p-5 rounded-xl w-72 border transition-all shadow-sm hover:shadow-md"
                  style={{ 
                    backgroundColor: 'var(--card)', 
                    borderColor: 'var(--border)', 
                    color: 'var(--text)' 
                  }}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`${punchStatusColor} w-3 h-3 rounded-full shadow-sm`}></span>
                    <span className="font-bold" style={{ color: 'var(--text)' }}>{dev.name}</span>
                  </div>
                  <p className="text-xs opacity-60 mb-3" style={{ color: 'var(--text-secondary)' }}>{dev.email}</p>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="opacity-50" style={{ color: 'var(--text-secondary)' }}>Status:</span>
                      <span className="capitalize font-medium" style={{ color: 'var(--text)' }}>{dev.punchStatus || 'absent'}</span>
                    </div>
                    {dev.punchInTime && (
                      <div className="flex justify-between">
                        <span className="opacity-50" style={{ color: 'var(--text-secondary)' }}>Punch In:</span>
                        <span style={{ color: 'var(--text)' }}>{formatTime(dev.punchInTime)}</span>
                      </div>
                    )}
                    {dev.punchOutTime && (
                      <div className="flex justify-between">
                        <span className="opacity-50" style={{ color: 'var(--text-secondary)' }}>Punch Out:</span>
                        <span style={{ color: 'var(--text)' }}>{formatTime(dev.punchOutTime)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="opacity-50" style={{ color: 'var(--text-secondary)' }}>Hours Today:</span>
                      <span className="font-bold" style={{ color: 'var(--primary)' }}>{dev.hoursWorkedToday || 0}h</span>
                    </div>
                    {dev.loginTime && (
                      <div className="flex justify-between">
                        <span className="opacity-50" style={{ color: 'var(--text-secondary)' }}>Login:</span>
                        <span style={{ color: 'var(--text)' }}>{new Date(dev.loginTime).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-8 rounded-2xl border shadow-lg transition-all hover:shadow-xl" 
        style={{ 
          backgroundColor: 'var(--card)', 
          borderColor: 'var(--border)', 
          color: 'var(--text)' 
        }}>
        <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text)' }}>Create New Task</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <input 
            type="text" 
            placeholder="Task title" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all placeholder:opacity-50" 
            style={{ 
              backgroundColor: 'var(--bg)', 
              borderColor: 'var(--border)', 
              color: 'var(--text)'
            }} 
            required 
            disabled={loading} 
          />
          <textarea 
            placeholder="Task details" 
            value={details} 
            onChange={(e) => setDetails(e.target.value)} 
            className="w-full px-4 py-3 rounded-xl border h-32 outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all resize-vertical placeholder:opacity-50" 
            style={{ 
              backgroundColor: 'var(--bg)', 
              borderColor: 'var(--border)', 
              color: 'var(--text)'
            }} 
            required 
            disabled={loading} 
          />
          
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[140px]">
              <label className="block text-xs font-bold uppercase opacity-60 mb-2" style={{ color: 'var(--text-secondary)' }}>Priority</label>
              <select 
                value={priority} 
                onChange={(e) => setPriority(e.target.value)} 
                className="w-full px-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all" 
                style={{ 
                  backgroundColor: 'var(--bg)', 
                  borderColor: 'var(--border)', 
                  color: 'var(--text)'
                }}
                disabled={loading}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            
            <div className="flex-1 min-w-[140px]">
              <label className="block text-xs font-bold uppercase opacity-60 mb-2" style={{ color: 'var(--text-secondary)' }}>Deadline</label>
              <input 
                type="date" 
                value={dueDate} 
                onChange={(e) => setDueDate(e.target.value)} 
                min={getTodayDate()} 
                className="w-full px-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all" 
                style={{ 
                  backgroundColor: 'var(--bg)', 
                  borderColor: 'var(--border)', 
                  color: 'var(--text)'
                }}
                disabled={loading} 
              />
            </div>
            
            <div className="flex-1 min-w-[140px]">
              <label className="block text-xs font-bold uppercase opacity-60 mb-2" style={{ color: 'var(--text-secondary)' }}>Assign To</label>
              <DeveloperSearch
                developers={presentDevelopers}
                value={assigneeEmail}
                onChange={setAssigneeEmail}
                disabled={loading}
              />
            </div>
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button 
              type="submit" 
              disabled={loading} 
              className="px-8 py-3 rounded-xl font-bold text-[var(--text-inverse)] shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 flex-1"
              style={{ 
                backgroundColor: 'var(--primary)',
                borderColor: 'var(--primary)'
              }}
            >
              {loading ? 'Creating...' : 'Create Task'}
            </button>
            {message && (
              <div className="text-sm font-medium p-3 rounded-xl transition-all flex-1 text-center" 
                style={{ 
                  color: message.includes('success') || message.includes('Task created') ? 'var(--success)' : 'var(--error)',
                  backgroundColor: message.includes('success') || message.includes('Task created') ? 
                    'rgba(var(--success-rgb), 0.1)' : 'rgba(var(--error-rgb), 0.1)',
                  borderColor: message.includes('success') || message.includes('Task created') ? 
                    'var(--success)' : 'var(--error)',
                  borderWidth: '1px'
                }}>
                {message}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
