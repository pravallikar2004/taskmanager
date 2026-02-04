import { useState } from 'react';
import { verifyTask } from '../services/taskService';

export default function ViewModal({ task, onClose, currentUser, onVerified }) {
  const [verifying, setVerifying] = useState(false);
  const [showReworkForm, setShowReworkForm] = useState(false);
  const [newDeadline, setNewDeadline] = useState('');
  const [reworkFeedback, setReworkFeedback] = useState('');

  const isTeamLead = currentUser?.role === 'teamlead' || currentUser?.role === 'admin';
  const canVerify = isTeamLead && (task.status === 'awaiting-review' || task.developerStatus === 'submitted') && task.teamleadStatus !== 'approved';

  const statusLabels = {
    'todo': 'No Update Yet',
    'in-progress': 'Progress Updated',
    'awaiting-review': 'Awaiting Review',
    'rework-required': 'Rework Required',
    'done': 'Completed'
  };

  const handleVerify = async (action) => {
    if (action === 'rework' && !showReworkForm) {
      setShowReworkForm(true);
      return;
    }

    setVerifying(true);
    try {
      const payload = { action };
      if (action === 'rework') {
        if (newDeadline) payload.newDueDate = newDeadline;
        if (reworkFeedback.trim()) payload.reworkFeedback = reworkFeedback.trim();
      }
      const taskId = task.id || task._id;
      await verifyTask(taskId, payload);
      if (onVerified) onVerified();
      onClose();
    } catch (err) {
      console.error('Verification failed:', err);
    } finally {
      setVerifying(false);
      setShowReworkForm(false);
      setNewDeadline('');
      setReworkFeedback('');
    }
  };

  const getTodayDate = () => new Date().toISOString().split('T')[0];

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-sm transition-all" 
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div 
        className="p-6 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl transition-all duration-300 border" 
        onClick={(e) => e.stopPropagation()}
        style={{ 
          backgroundColor: 'var(--card)', 
          borderColor: 'var(--border)', 
          color: 'var(--text)' 
        }}
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{task.title}</h2>
          <button 
            onClick={onClose} 
            className="opacity-50 hover:opacity-100 transition text-xl font-bold p-2 rounded-lg hover:bg-[var(--bg)]"
            style={{ color: 'var(--text)' }}
          >
            ×
          </button>
        </div>

        {/* Task Description */}
        <p 
          className="text-sm opacity-90 break-words whitespace-pre-wrap mb-8 leading-relaxed" 
          style={{ color: 'var(--text)' }}
        >
          {task.details}
        </p>

        {/* Task Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-sm">
          <div className="space-y-3">
            <p style={{ color: 'var(--text)' }}>
              <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Priority:</span>{' '}
              <span className="capitalize font-semibold" style={{ color: 'var(--text)' }}>{task.priority}</span>
            </p>
            <p style={{ color: 'var(--text)' }}>
              <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Status:</span>{' '}
              <span className="font-semibold" style={{ color: 'var(--text)' }}>{statusLabels[task.status] || task.status}</span>
            </p>
            <p style={{ color: 'var(--text)' }}>
              <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Assigned:</span>{' '}
              <span style={{ color: 'var(--text)' }}>{task.assigneeEmail || 'Unassigned'}</span>
            </p>
          </div>
          <div className="space-y-3">
            {task.dueDate && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Deadline:</span>{' '}
                {new Date(task.dueDate).toLocaleDateString()}
              </p>
            )}
            <p style={{ color: 'var(--text)' }}>
              <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Created:</span>{' '}
              {new Date(task.createdAt).toLocaleDateString()}
            </p>
            {typeof task.progressPercentage === 'number' && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Progress:</span>{' '}
                <span className="font-bold" style={{ color: 'var(--primary)' }}>{task.progressPercentage}%</span>
              </p>
            )}
            {task.developerStatus && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Developer Status:</span>{' '}
                <span style={{ color: 'var(--text)' }}>{task.developerStatus}</span>
              </p>
            )}
            {task.teamleadStatus && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>TeamLead Status:</span>{' '}
                <span style={{ color: 'var(--text)' }}>{task.teamleadStatus}</span>
              </p>
            )}
            {task.finalStatus && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Final Status:</span>{' '}
                <span style={{ color: 'var(--text)' }}>{task.finalStatus}</span>
              </p>
            )}
            {task.completionDate && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Completion Date:</span>{' '}
                {new Date(task.completionDate).toLocaleDateString()}
              </p>
            )}
            {typeof task.delayDays === 'number' && task.delayDays > 0 && (
              <p style={{ color: 'var(--text)' }}>
                <span className="font-bold opacity-70" style={{ color: 'var(--text-secondary)' }}>Delay:</span>{' '}
                <span style={{ color: 'var(--error)' }}>{task.delayDays} day(s)</span>
              </p>
            )}
          </div>
        </div>

        {/* Submission History */}
        {task.lastSubmissionAt && (
          <div 
            className="mb-6 p-4 rounded-xl border transition-all" 
            style={{ 
              backgroundColor: 'var(--bg)', 
              borderColor: 'var(--border)' 
            }}
          >
            <p className="text-xs font-bold opacity-70 mb-2 uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Last Submission
            </p>
            <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>
              {new Date(task.lastSubmissionAt).toLocaleString()}
            </p>
            {task.submissionCount > 0 && (
              <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                Submission #{task.submissionCount} of 3
              </p>
            )}
          </div>
        )}

        {/* Developer Submission Content */}
        {(task.developerUpdate || task.imageUrl || task.externalLink) && (
          <div 
            className="space-y-4 mb-8 p-5 rounded-xl border transition-all" 
            style={{ 
              backgroundColor: 'var(--bg)', 
              borderColor: 'var(--primary)', 
              color: 'var(--text)' 
            }}
          >
            <p className="font-bold text-sm uppercase tracking-wider mb-4" style={{ color: 'var(--primary)' }}>
              📝 Developer Submission
            </p>
            
            {task.developerUpdate && (
              <div>
                <p className="text-xs font-bold opacity-70 mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Update Description:
                </p>
                <div 
                  className="p-4 rounded-xl whitespace-pre-wrap break-words text-sm" 
                  style={{ backgroundColor: 'var(--card)', color: 'var(--text)' }}
                >
                  {task.developerUpdate}
                </div>
              </div>
            )}
            
            {task.imageUrl && (
              <div>
                <p className="text-xs font-bold opacity-70 mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Image Proof:
                </p>
                <div 
                  className="p-4 rounded-xl border transition-all" 
                  style={{ 
                    backgroundColor: 'var(--card)', 
                    borderColor: 'var(--border)' 
                  }}
                >
                  <a
                    href={task.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold underline hover:opacity-80 transition block mb-2"
                    style={{ color: 'var(--primary)' }}
                  >
                    View Full Image ↗
                  </a>
                  <img 
                    src={task.imageUrl} 
                    alt="Task proof" 
                    className="max-w-full h-auto rounded-xl border shadow-sm transition-all"
                    style={{ borderColor: 'var(--border)' }}
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                </div>
              </div>
            )}
            
            {task.externalLink && (
              <div>
                <p className="text-xs font-bold opacity-70 mb-2" style={{ color: 'var(--text-secondary)' }}>
                  External Link:
                </p>
                <div 
                  className="p-4 rounded-xl border transition-all" 
                  style={{ 
                    backgroundColor: 'var(--card)', 
                    borderColor: 'var(--border)' 
                  }}
                >
                  <a
                    href={task.externalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold underline hover:opacity-80 transition flex items-center gap-2"
                    style={{ color: 'var(--primary)' }}
                  >
                    🔗 Open Link
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Rework Feedback */}
        {task.reworkFeedback && (
          <div 
            className="mb-8 p-5 rounded-xl border transition-all" 
            style={{ 
              backgroundColor: 'rgba(var(--warning-rgb), 0.1)', 
              borderColor: 'var(--warning)', 
              color: 'var(--text)' 
            }}
          >
            <p className="font-bold text-sm uppercase tracking-wider mb-3" style={{ color: 'var(--warning)' }}>
              Rework Feedback from Team Lead
            </p>
            <p className="text-sm whitespace-pre-wrap break-words" style={{ color: 'var(--text)' }}>
              {task.reworkFeedback}
            </p>
          </div>
        )}

        {/* TeamLead Verification Controls */}
        {canVerify && (
          <div 
            className="mb-8 p-5 rounded-xl border transition-all" 
            style={{ 
              backgroundColor: 'rgba(var(--info-rgb), 0.1)', 
              borderColor: 'var(--info)', 
              color: 'var(--text)' 
            }}
          >
            <p className="text-sm font-bold uppercase tracking-wider mb-4" style={{ color: 'var(--info)' }}>
              ✅ Verification Actions
            </p>
            {showReworkForm ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold mb-2 opacity-90" style={{ color: 'var(--text)' }}>
                    Rework Feedback (Required)
                  </label>
                  <textarea
                    value={reworkFeedback}
                    onChange={(e) => setReworkFeedback(e.target.value)}
                    placeholder="Describe required changes, improvements, or additions..."
                    className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 resize-vertical min-h-[100px] transition-all"
                    style={{ 
                      backgroundColor: 'var(--bg)', 
                      borderColor: 'var(--border)', 
                      color: 'var(--text)',
                      '--tw-ring-color': 'var(--warning)'
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-2 opacity-90" style={{ color: 'var(--text)' }}>
                    New Deadline (Optional)
                  </label>
                  <input
                    type="date"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    min={getTodayDate()}
                    className="w-full px-4 py-3 rounded-xl border outline-none focus:ring-2 transition-all"
                    style={{ 
                      backgroundColor: 'var(--bg)', 
                      borderColor: 'var(--border)', 
                      color: 'var(--text)' 
                    }}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleVerify('rework')}
                    disabled={verifying || !reworkFeedback.trim()}
                    className="flex-1 px-6 py-3 rounded-xl font-bold shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                    style={{ 
                      backgroundColor: 'var(--warning)', 
                      color: 'var(--text-inverse)' 
                    }}
                  >
                    {verifying ? 'Processing...' : '🔄 Request Rework'}
                  </button>
                  <button
                    onClick={() => {
                      setShowReworkForm(false);
                      setNewDeadline('');
                      setReworkFeedback('');
                    }}
                    disabled={verifying}
                    className="px-6 py-3 rounded-xl font-bold opacity-70 hover:opacity-90 transition-all border"
                    style={{ 
                      backgroundColor: 'var(--bg)', 
                      borderColor: 'var(--border)',
                      color: 'var(--text)' 
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => handleVerify('approve')}
                  disabled={verifying}
                  className="flex-1 px-6 py-3 rounded-xl font-bold shadow-lg text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                  style={{ backgroundColor: 'var(--success)' }}
                >
                  {verifying ? 'Processing...' : '✅ Approve Work'}
                </button>
                <button
                  onClick={() => setShowReworkForm(true)}
                  disabled={verifying}
                  className="flex-1 px-6 py-3 rounded-xl font-bold shadow-lg text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                  style={{ backgroundColor: 'var(--warning)' }}
                >
                  🔄 Request Rework
                </button>
              </div>
            )}
          </div>
        )}

        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="w-full px-6 py-3 rounded-xl font-bold opacity-70 hover:opacity-100 border transition-all"
          style={{ 
            backgroundColor: 'var(--bg)', 
            borderColor: 'var(--border)',
            color: 'var(--text)' 
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
}
