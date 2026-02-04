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
  if (!tasks || tasks.length === 0) return null;

  
  const developerTasks = currentUser?.role === 'developer' 
    ? tasks.filter(task => !task.assigneeEmail || task.assigneeEmail === currentUser.email)
    : tasks;

  
  useEffect(() => {
    console.log('TASK IDS:', developerTasks.map(t => t._id));
  }, [developerTasks]);

  const uniqueTasks = Array.from(
    new Map(developerTasks.map(task => [task._id, task])).values()
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-10"
    style={{
      backgroundColor: 'var(--bg)',
      color: 'var(--text)'
    }}
    >
      {uniqueTasks.map(task => (
        <TaskCard
          key={task._id || `${task.title}-${task.createdAt}`}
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
