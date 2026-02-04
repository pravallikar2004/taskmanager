export default function TaskCard({ task, currentUser, onView, onEdit, onDelete, onUpdateStatus, onOpenDeveloperUpdate }) {
  const deadlineText = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No deadline';
  const priorityText = task.priority || 'medium';
  const isCompleted = task.finalStatus === 'done' || task.status === 'done';
  const statusText = isCompleted ? 'done' : (task.status || 'todo');
  const assigneeText = task.assigneeEmail || 'Unassigned';

  const statusColors = {
    'todo': 'bg-red-600',
    'in-progress': 'bg-blue-600',
    'awaiting-review': 'bg-yellow-600',
    'rework-required': 'bg-orange-600',
    'done': 'bg-emerald-600'
  };

  const statusLabels = {
    'todo': 'No Update Yet',
    'in-progress': 'Progress Updated',
    'awaiting-review': 'Awaiting Review',
    'rework-required': 'Rework Required',
    'done': 'Completed'
  };

  const isAssignedToUser = task.assigneeEmail === currentUser?.email;
  const isTeamLead = currentUser?.role === 'teamlead' || currentUser?.role === 'admin';
  const isDeveloper = currentUser?.role === 'developer';
  const remainingSubmissions = 3 - (task.submissionCount || 0);

  return (
    <div
      className="border rounded-lg shadow-sm p-4 transition-colors"
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--text)',
        borderColor: 'var(--border)'
      }}
    >
      <h3 className="font-semibold mb-1">{task.title}</h3>
      <p className="text-xs opacity-70 mb-1">Priority: <span className="capitalize">{priorityText}</span></p>
      <p className="text-xs opacity-70 mb-1">Status: <span className={`capitalize ${statusColors[statusText] || 'bg-zinc-600'} px-2 py-0.5 rounded text-white font-medium`}>{statusLabels[statusText] || statusText}</span></p>
      <p className="text-xs opacity-70 mb-1">Assigned to: {assigneeText}</p>
      <p className="text-xs opacity-70 mb-1">Deadline: {deadlineText}</p>
      
      {typeof task.progressPercentage === 'number' && (
        <div className="mb-2">
          <div className="flex justify-between text-xs opacity-70 mb-1">
            <span>Progress</span>
            <span>{task.progressPercentage}%</span>
          </div>
          <div 
            className="w-full rounded-full h-2"
            style={{ backgroundColor: 'var(--border)' }}
          >
            <div 
              className="bg-emerald-600 h-2 rounded-full transition-all"
              style={{ width: `${task.progressPercentage}%` }}
            ></div>
          </div>
        </div>
      )}

      {task.submissionCount > 0 && (
        <p className="text-xs opacity-70 mb-1">
          Submissions: {task.submissionCount}/3
        </p>
      )}

      {task.lastSubmissionAt && (
        <p className="text-xs opacity-70 mb-2">
          Last submitted: {new Date(task.lastSubmissionAt).toLocaleString()}
        </p>
      )}

      {task.reworkFeedback && (
        <div className="mb-2 p-2 bg-yellow-900/20 border border-yellow-700/50 rounded text-xs">
          <p className="text navy to-blue-950 font-semibold mb-1">Rework Required</p>
          <p className="text-navy via-blue-800 line-clamp-2">{task.reworkFeedback}</p>
        </div>
      )}

      <div className="mt-3 flex gap-2 flex-wrap">
        <button onClick={() => onView(task._id)} className="bg-emerald-600 px-3 py-1 rounded text-xs hover:bg-emerald-700">View</button>

        {isTeamLead && (
          <>
            <button onClick={() => onEdit(task._id)} className="bg-blue-600 px-3 py-1 rounded text-xs hover:bg-blue-700">Edit</button>
            <button onClick={() => onDelete(task._id)} className="bg-red-600 px-3 py-1 rounded text-xs hover:bg-red-700">Delete</button>
          </>
        )}

        {isDeveloper && isAssignedToUser && (
          <>
            {!task.developerStatus || task.developerStatus !== 'submitted' && remainingSubmissions > 0 && !isCompleted && (
              <button 
                onClick={() => onOpenDeveloperUpdate(task)} 
                className="bg-blue-600 px-3 py-1 rounded text-xs hover:bg-blue-700 font-semibold"
              >
                📝 Update Progress
              </button>
            )}
            {task.developerStatus === 'submitted' && !isCompleted && (
              <span className="text-xs text-blue-400 px-2 py-1 bg-yellow-900/20 rounded font-semibold">
                ⏳ Awaiting Review
              </span>
            )}
            {remainingSubmissions === 0 && task.developerStatus !== 'submitted' && !isCompleted && (
              <span className="text-xs text-red-400 px-2 py-1 bg-red-900/20 rounded">
                ❌ Max Submissions
              </span>
            )}
            {isCompleted && (
              <span className="text-xs text-emerald-800 px-2 py-1 bg-emerald-900/20 rounded font-semibold">
                ✅ Completed
              </span>
            )}
          </>
        )}

        {isDeveloper && !task.assigneeEmail && (
          <span className="text-xs text-blue-400 px-2 py-1 bg-blue-900/20 rounded">📢 Available to claim</span>
        )}

        {isDeveloper && task.assigneeEmail && task.assigneeEmail !== currentUser.email && (
          <span className="text-xs opacity-70">Assigned to {task.assigneeEmail}</span>
        )}
      </div>
    </div>
  );
}
