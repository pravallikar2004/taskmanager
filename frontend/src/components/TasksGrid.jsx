import { useEffect } from 'react';
import TaskCard from './TaskCard';

export default function TasksGrid({ 
  tasks, 
  currentUser, 
  onViewTask, 
  onEditTask, 
  onDeleteTask, 
  onUpdateStatus,
  onOpenDeveloperUpdate
}) {

  // ✅ Handle empty tasks properly
  if (!tasks || tasks.length === 0) {
    return (
      <div className="p-10 text-center" style={{ opacity: 0.6 }}>
        No tasks yet.
      </div>
    );
  }

  // ✅ Filter tasks for developer
  const developerTasks = currentUser?.role === 'developer' 
    ? tasks.filter(task => {
        const assignee = task.assigneeEmail || task.assignee_email;
        return !assignee || assignee === currentUser.email;
      })
    : tasks;

  useEffect(() => {
    console.log('TASKS LOADED:', developerTasks);
  }, [developerTasks]);

  return (
    <div 
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-10"
      style={{
        backgroundColor: 'var(--bg)',
        color: 'var(--text)'
      }}
    >
      {developerTasks.map(task => (
        <TaskCard
          key={task.id || task._id || Math.random()}
          task={task}
          currentUser={currentUser}
          onView={onViewTask}
          onEdit={onEditTask}
          onDelete={onDeleteTask}
          onUpdateStatus={onUpdateStatus}
          onOpenDeveloperUpdate={onOpenDeveloperUpdate}
        />
      ))}
    </div>
  );
}