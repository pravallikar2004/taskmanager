import { useState, useEffect } from 'react';

export default function AdminAnalytics({ showToast, refreshAnalytics }) {
  const [loading, setLoading] = useState(true);
  const [overviewData, setOverviewData] = useState({ users: [], global: {} });
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [teamleadPerformance, setTeamleadPerformance] = useState({ teamleads: [] });
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'teamleads'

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

  const loadOverview = async () => {
    try {
      const res = await authenticatedFetch('/api/analytics/overview');
      if (!res.ok) throw new Error('Failed to load overview');
      const data = await res.json();
      setOverviewData(data);
    } catch (err) {
      console.error('Load overview error:', err);
      showToast('Failed to load analytics overview', 'error');
    }
  };

  const loadTeamleadPerformance = async () => {
    try {
      const res = await authenticatedFetch('/api/analytics/teamlead-performance');
      if (!res.ok) throw new Error('Failed to load teamlead performance');
      const data = await res.json();
      setTeamleadPerformance(data);
    } catch (err) {
      console.error('Load teamlead performance error:', err);
      showToast('Failed to load teamlead performance', 'error');
    }
  };

  const loadUserDetails = async (email) => {
    try {
      const res = await authenticatedFetch(`/api/analytics/user/${encodeURIComponent(email)}`);
      if (!res.ok) throw new Error('Failed to load user details');
      const data = await res.json();
      setUserDetails(data);
      setSelectedUser(email);
    } catch (err) {
      console.error('Load user details error:', err);
      showToast('Failed to load user details', 'error');
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadOverview(), loadTeamleadPerformance()]);
      setLoading(false);
    };
    init();
  }, []);

  
  const getPerfColor = (user) => {
    const onTimeRate = user.totalTasks > 0 ? (user.completedOnTime / user.totalTasks * 100) : 0;
    if (onTimeRate >= 80) return 'text-[var(--success)]';
    if (onTimeRate >= 60) return 'text-[var(--primary)]';
    if (onTimeRate >= 40) return 'text-[var(--warning)]';
    return 'text-[var(--error)]';
  };

  if (loading) {
    return (
      <div className="p-10 text-center" style={{ color: 'var(--text)' }}>
        <p className="opacity-50 text-sm" style={{ color: 'var(--text)' }}>Loading analytics...</p>
      </div>
    );
  }

  const statusLabels = {
    'todo': 'No Update Yet',
    'in-progress': 'Progress Updated',
    'awaiting-review': 'Awaiting Review',
    'rework-required': 'Rework Required',
    'done': 'Completed'
  };

  const statusColors = {
    'todo': 'bg-[var(--error)]/10 text-[var(--error)] border-[var(--error)]/30',
    'in-progress': 'bg-[var(--info)]/10 text-[var(--info)] border-[var(--info)]/30',
    'awaiting-review': 'bg-[var(--warning)]/10 text-[var(--warning)] border-[var(--warning)]/30',
    'rework-required': 'bg-orange/[.1] text-orange-500 border-orange/30',
    'done': 'bg-[var(--success)]/10 text-[var(--success)] border-[var(--success)]/30'
  };

  return (
    <div className="p-10 min-h-screen transition-colors duration-300"
         style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text)' }}>
          Performance Analytics Dashboard
        </h1>
        <p className="opacity-60 text-sm" style={{ color: 'var(--text)' }}>
          Monitor team performance, task completion, and deadline adherence
        </p>
      </div>

      <div className="flex gap-2 mb-8">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-6 py-3 rounded-xl font-bold transition-all shadow-sm flex-1 ${
            activeTab === 'overview' ? 'shadow-lg' : 'hover:shadow-md'
          }`}
          style={{ 
            backgroundColor: activeTab === 'overview' ? 'var(--primary)' : 'var(--card)',
            color: activeTab === 'overview' ? 'var(--text-inverse)' : 'var(--text)',
            borderColor: 'var(--border)'
          }}
        >
          Developer Performance
        </button>
        <button
          onClick={() => setActiveTab('teamleads')}
          className={`px-6 py-3 rounded-xl font-bold transition-all shadow-sm flex-1 ${
            activeTab === 'teamleads' ? 'shadow-lg' : 'hover:shadow-md'
          }`}
          style={{ 
            backgroundColor: activeTab === 'teamleads' ? 'var(--primary)' : 'var(--card)',
            color: activeTab === 'teamleads' ? 'var(--text-inverse)' : 'var(--text)',
            borderColor: 'var(--border)'
          }}
        >
          Team Lead Performance
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="p-6 rounded-2xl border shadow-lg transition-all hover:shadow-xl" 
                 style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
              <p className="opacity-60 text-sm font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Total Users
              </p>
              <p className="text-3xl font-black" style={{ color: 'var(--text)' }}>
                {overviewData.users.length}
              </p>
            </div>
            <div className="p-6 rounded-2xl border shadow-lg transition-all hover:shadow-xl" 
                 style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
              <p className="opacity-60 text-sm font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Total Tasks
              </p>
              <p className="text-3xl font-black" style={{ color: 'var(--primary)' }}>
                {overviewData.global?.total || overviewData.users.reduce((sum, u) => sum + u.totalTasks, 0)}
              </p>
            </div>
            <div className="p-6 rounded-2xl border shadow-lg transition-all hover:shadow-xl" 
                 style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
              <p className="opacity-60 text-sm font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                On-Time
              </p>
              <p className="text-3xl font-black" style={{ color: 'var(--success)' }}>
                {overviewData.global?.onTime || overviewData.users.reduce((sum, u) => sum + u.completedOnTime, 0)}
              </p>
            </div>
            <div className="p-6 rounded-2xl border shadow-lg transition-all hover:shadow-xl" 
                 style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}>
              <p className="opacity-60 text-sm font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Delayed
              </p>
              <p className="text-3xl font-black" style={{ color: 'var(--error)' }}>
                {overviewData.global?.delayed || overviewData.users.reduce((sum, u) => sum + u.completedDelayed, 0)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border shadow-lg transition-all" 
               style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
            <table className="min-w-full" style={{ color: 'var(--text)' }}>
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Name
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Email
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Role
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Total Tasks
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Completed
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    On-Time
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Delayed
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Pending
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Avg Delay
                  </th>
                  <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider opacity-60 text-left" style={{ color: 'var(--text-secondary)' }}>
                    Completion Rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {overviewData.users.map((user) => {
                  const completionRate = user.totalTasks > 0
                    ? ((user.completedOnTime + user.completedDelayed) / user.totalTasks * 100).toFixed(1)
                    : 0;
                  const onTimeRate = user.totalTasks > 0
                    ? (user.completedOnTime / user.totalTasks * 100).toFixed(1)
                    : 0;

                  return (
                    <tr
                      key={user.email}
                      className="border-b hover:bg-[var(--bg)]/50 transition-all cursor-pointer"
                      style={{ borderColor: 'var(--border)' }}
                      onClick={() => loadUserDetails(user.email)}
                    >
                      <td className="px-6 py-4 font-semibold" style={{ color: 'var(--text)' }}>{user.name}</td>
                      <td className="px-6 py-4 opacity-70 text-sm" style={{ color: 'var(--text-secondary)' }}>{user.email}</td>
                      <td className="px-6 py-4 capitalize opacity-80" style={{ color: 'var(--text)' }}>{user.role}</td>
                      <td className="px-6 py-4 font-mono" style={{ color: 'var(--text)' }}>{user.totalTasks}</td>
                      <td className="px-6 py-4 font-bold" style={{ color: 'var(--success)' }}>
                        {user.completedOnTime + user.completedDelayed}
                      </td>
                      <td className="px-6 py-4 font-bold" style={{ color: 'var(--success)' }}>{user.completedOnTime}</td>
                      <td className="px-6 py-4 font-bold" style={{ color: 'var(--error)' }}>{user.completedDelayed}</td>
                      <td className="px-6 py-4 font-bold" style={{ color: 'var(--warning)' }}>{user.pending}</td>
                      <td className="px-6 py-4" style={{ color: 'var(--error)' }}>
                        {parseFloat(user.averageDelay) > 0 ? user.averageDelay : '-'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div
                              className="h-2 rounded-full transition-all bg-gradient-to-r from-green-500 to-blue-500"
                              style={{ width: `${completionRate}%` }}
                            />
                          </div>
                          <span className="text-sm font-bold text-gray-800">
                            {completionRate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'teamleads' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {teamleadPerformance.teamleads.map((tl) => (
            <div
              key={tl.email}
              className="p-8 rounded-2xl border shadow-xl transition-all hover:shadow-2xl"
              style={{
                backgroundColor: 'var(--card)',
                borderColor: 'var(--border)',
                color: 'var(--text)'
              }}
            >
              <h3 className="font-bold text-2xl mb-2" style={{ color: 'var(--text)' }}>{tl.name}</h3>
              <p className="text-sm opacity-60 mb-6" style={{ color: 'var(--text-secondary)' }}>{tl.email}</p>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between py-3 border-b" style={{ borderColor: 'var(--border)' }}>
                  <span className="opacity-70" style={{ color: 'var(--text-secondary)' }}>Tasks Created:</span>
                  <span className="font-bold text-lg" style={{ color: 'var(--text)' }}>{tl.tasksCreated}</span>
                </div>
                <div className="flex justify-between py-3 border-b" style={{ borderColor: 'var(--border)' }}>
                  <span className="opacity-70" style={{ color: 'var(--text-secondary)' }}>Tasks Verified:</span>
                  <span className="font-bold text-lg" style={{ color: 'var(--success)' }}>{tl.tasksVerified}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="opacity-70" style={{ color: 'var(--text-secondary)' }}>Avg Verification Time:</span>
                  <span className="font-bold text-lg" style={{ color: 'var(--primary)' }}>{tl.avgVerificationTimeHours}h</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedUser && userDetails && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-sm transition-all"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
          onClick={() => {
            setSelectedUser(null);
            setUserDetails(null);
          }}
        >
          <div
            className="p-8 rounded-3xl w-full max-w-6xl max-h-[95vh] overflow-y-auto shadow-2xl border transition-all"
            style={{
              backgroundColor: 'var(--card)',
              borderColor: 'var(--border)',
              color: 'var(--text)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-3xl font-black mb-1" style={{ color: 'var(--text)' }}>{userDetails.user.name}</h2>
                <p className="text-lg opacity-70 mb-1" style={{ color: 'var(--text-secondary)' }}>{userDetails.user.email}</p>
                <p className="text-sm capitalize opacity-60" style={{ color: 'var(--text-secondary)' }}>{userDetails.user.role}</p>
              </div>
              <button
                onClick={() => {
                  setSelectedUser(null);
                  setUserDetails(null);
                }}
                className="px-6 py-3 rounded-xl font-bold opacity-70 hover:opacity-100 transition-all shadow-lg"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)'
                }}
              >
                Close
              </button>
            </div>

            <h3 className="text-2xl font-bold mb-8 uppercase tracking-widest opacity-50" style={{ color: 'var(--text-secondary)' }}>
              Task History
            </h3>
            
            {userDetails.tasks.length === 0 ? (
              <p className="text-center py-12 opacity-50 text-lg" style={{ color: 'var(--text)' }}>
                No tasks assigned yet
              </p>
            ) : (
              <div className="space-y-6">
                {userDetails.tasks.map((task) => {
                  const isDelayed = task.delayDays > 0;
                  const isCompleted = task.finalStatus === 'done';

                  return (
                    <div
                      key={task.id}
                      className="p-8 rounded-2xl border shadow-lg transition-all hover:shadow-xl"
                      style={{
                        backgroundColor: 'var(--bg)',
                        borderColor: 'var(--border)',
                        color: 'var(--text)'
                      }}
                    >
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex-1">
                          <h4 className="text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>{task.title}</h4>
                          <p className="text-sm opacity-70 leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                            {task.details}
                          </p>
                        </div>
                        <span className={`text-xs px-4 py-2 rounded-full border font-bold ${statusColors[task.status] || 'bg-[var(--bg)]/50 text-[var(--text-secondary)] border-[var(--border)]'}`}>
                          {statusLabels[task.status] || task.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm font-bold uppercase tracking-tight">
                        <div>
                          <p className="opacity-50 mb-1" style={{ color: 'var(--text-secondary)' }}>Priority</p>
                          <p className="capitalize" style={{ color: 'var(--text)' }}>{task.priority}</p>
                        </div>
                        <div>
                          <p className="opacity-50 mb-1" style={{ color: 'var(--text-secondary)' }}>Progress</p>
                          <p style={{ color: 'var(--primary)' }}>{task.progressPercentage}%</p>
                        </div>
                        <div>
                          <p className="opacity-50 mb-1" style={{ color: 'var(--text-secondary)' }}>Due Date</p>
                          <p style={{ color: 'var(--text)' }}>
                            {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                        {isCompleted && (
                          <div>
                            <p className="opacity-50 mb-1" style={{ color: 'var(--text-secondary)' }}>Completed</p>
                            <p style={{ color: 'var(--text)' }}>
                              {new Date(task.completionDate).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>

                      {isDelayed && (
                        <div className="mt-6 p-4 rounded-xl border" 
                             style={{
                               backgroundColor: 'rgba(var(--error-rgb), 0.1)',
                               borderColor: 'var(--error)',
                               color: 'var(--error)'
                             }}>
                          <p className="font-semibold text-sm flex items-center gap-2">
                            ⚠️ Delayed by {task.delayDays} day{task.delayDays > 1 ? 's' : ''}
                          </p>
                        </div>
                      )}

                      {task.submissionCount > 0 && (
                        <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
                          <p className="text-xs opacity-70" style={{ color: 'var(--text-secondary)' }}>
                            Submissions: {task.submissionCount}/3 | 
                            Developer: <span className="capitalize" style={{ color: 'var(--text)' }}>{task.developerStatus}</span> | 
                            Team Lead: <span className="capitalize" style={{ color: 'var(--text)' }}>{task.teamleadStatus}</span>
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
