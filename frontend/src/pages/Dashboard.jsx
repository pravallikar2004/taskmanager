import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import TopBar from '../components/TopBar';
import AdminSection from '../components/AdminSection';
import AdminAnalytics from '../components/AdminAnalytics';
import DeveloperSection from '../components/DeveloperSection';
import TasksGrid from '../components/TasksGrid';
import ViewModal from '../components/ViewModal';
import EditModal from '../components/EditModal';
import DeveloperUpdateModal from '../components/DeveloperUpdateModal';
import Toast from '../components/Toast';


export default function Dashboard() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [currentUser, setCurrentUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [viewingTask, setViewingTask] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [developerUpdateTask, setDeveloperUpdateTask] = useState(null);
  const [currentEditingTaskId, setCurrentEditingTaskId] = useState(null);
  const [attendanceStatus, setAttendanceStatus] = useState('absent');
  const [punchInTime, setPunchInTime] = useState(null);
  const [punchOutTime, setPunchOutTime] = useState(null);
  const [hoursWorkedToday, setHoursWorkedToday] = useState(0);
  const socketRef = useRef(null);
  const getToken = () => localStorage.getItem('token');

  const authenticatedFetch = (url, options = {}) => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    return fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`,
        ...options.headers
      }
    });
    };

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  const loadDevelopers = async () => {
    try {
      const res = await authenticatedFetch('/api/attendance/developers');
      if (!res.ok) return;
      const devs = await res.json();
      if (Array.isArray(devs)) setDevelopers(devs);
    } catch (err) {
      console.error('Error loading developers:', err);
    }
  };


  const loadDeveloperAttendance = async () => {
    try {
      const res = await authenticatedFetch('/api/attendance/my-attendance');
      if (res.ok) {
        const data = await res.json();
      
        setAttendanceStatus(data.punchStatus || 'absent');
      
        setCurrentUser(prev => ({ ...prev, 
          punchStatus: data.punchStatus || 'absent',
          hoursWorkedToday: data.hoursWorkedToday || 0,
          punchInTime: data.punchInTime,
          punchOutTime: data.punchOutTime
        }));
      }
    } catch (err) {
      console.error('Error loading attendance:', err);
    }
  };


  const loadTasks = async () => {
    try {
      const res = await authenticatedFetch('/api/tasks');
      if (!res.ok) {
        if (res.status === 401) {
          alert('Session expired. Please login again.');
          localStorage.removeItem('token');
          navigate('/');
          return;
        }
        throw new Error(`Failed to fetch tasks`);
      }
      let loadedTasks = await res.json();
      if (!Array.isArray(loadedTasks)) loadedTasks = [];

      const priorityRank = { high: 0, medium: 1, low: 2 };
      loadedTasks.sort((a, b) => {
        const pa = priorityRank[a.priority] ?? 1;
        const pb = priorityRank[b.priority] ?? 1;
        if (pa !== pb) return pa - pb;

        const ad = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
        const bd = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
        if (ad !== bd) return ad - bd;

        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      setTasks(loadedTasks);
     
    } catch (err) {
      console.error('Error loading tasks:', err);
      setLoading(false);
      showToast('Failed to load tasks', 'error');
    }
  };

 const initPage = async () => {
  try {
    const token = getToken();
    if (!token) {
      navigate('/');
      return;
    }
    
    const payload = JSON.parse(atob(token.split('.')[1]));
    setCurrentUser(payload);
    
    
    if (payload.role === 'developer') await loadDeveloperAttendance();
    if (payload.role === 'teamlead' || payload.role === 'admin') await loadDevelopers();
    await loadTasks();
    setLoading(false);
  } catch (err) {
    console.error('Init error:', err);
    localStorage.removeItem('token');
    navigate('/');
  }
};

  const viewTask = async (taskId) => {
    try {
      const res = await authenticatedFetch(`/api/tasks/${taskId}`);
      const task = await res.json();
      setViewingTask(task);
    } catch (err) {
      console.error('Failed to load task:', err);
      showToast('Failed to load task', 'error');
    }
  };

  const editTask = async (taskId) => {
    try {
      const res = await authenticatedFetch(`/api/tasks/${taskId}`);
      const task = await res.json();
      setEditingTask(task);
      setCurrentEditingTaskId(task.id || task._id);
    } catch (err) {
      console.error('Error loading task for edit:', err);
      showToast('Failed to load task', 'error');
    }
  };

  const saveEdit = async (updatedData) => {
    try {
      const res = await authenticatedFetch(`/api/tasks/${currentEditingTaskId}`, {
        method: 'PUT',
        body: JSON.stringify(updatedData)
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || 'Failed to update task', 'error');
        return;
      }

      showToast('Task updated successfully', 'success');
      setEditingTask(null);
      setCurrentEditingTaskId(null);
      loadTasks();
    } catch (err) {
      console.error('Update error:', err);
      showToast('Failed to update task', 'error');
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      const res = await authenticatedFetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || 'Delete failed', 'error');
        return;
      }

      showToast('Task deleted successfully', 'success');
      loadTasks();
    } catch (err) {
      console.error('Delete failed:', err);
      showToast('Failed to delete task', 'error');
    }
  };
  
  const createTask = async () => {
  if (!newTaskTitle.trim()) {
    showToast("Enter task title", "error");
    return;
  }

  try {
    console.log("👉 Sending task:", newTaskTitle);

    const res = await authenticatedFetch("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: newTaskTitle,
        description: ""
      })
    });

    const data = await res.json();
    console.log("👉 Response:", data);

    if (!res.ok) {
      showToast(data.message || "Failed to create task", "error");
      return;
    }

    showToast("Task created successfully", "success");

    setNewTaskTitle("");

    // 🔥 IMPORTANT: reload tasks
    await loadTasks();

  } catch (err) {
    console.error("❌ ERROR:", err);
    showToast("Error creating task", "error");
  }
};
  const updateTaskStatus = async (taskId, status) => {
    try {
      const res = await authenticatedFetch(`/api/tasks/${taskId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });

      if (!res.ok) {
        const data = await res.json();
        showToast(data.message || 'Failed to update task status', 'error');
        return;
      }

      showToast(`Task status updated to ${status}`, 'success');
      loadTasks();
    } catch (err) {
      console.error('Error updating task status:', err);
      showToast('Failed to update task status', 'error');
    }
  };


  const markAttendance = async (action) => {
   
  console.log("🔥 PUNCH:", action, "BEFORE:", attendanceStatus);
  try {
    const res = await authenticatedFetch('/api/attendance', {
      method: 'POST',
      body: JSON.stringify({ action })  
    });

    const data = await res.json();

    if (res.ok) {
      setAttendanceStatus(data.punchStatus || 'absent');
      setPunchInTime(data.punchInTime);
      setPunchOutTime(data.punchOutTime);
      setHoursWorkedToday(data.hoursWorkedToday || 0);
      
      setCurrentUser(prev => ({ 
        ...prev, 
        punchStatus: data.punchStatus || 'absent',
        hoursWorkedToday: data.hoursWorkedToday || 0,
        punchInTime: data.punchInTime,
        punchOutTime: data.punchOutTime
      }));
      
      showToast(data.message, 'success');
    } else {
      showToast(data.message || 'Failed to punch', 'error');
    }
  } catch (err) {
    console.error('Punch failed:', err);
    showToast('Punch failed', 'error');
  }
};




  
  const openDeveloperUpdate = async (taskId) => {
    try {
      const res = await authenticatedFetch(`/api/tasks/${taskId}`);
      const task = await res.json();
      setDeveloperUpdateTask(task);
    } catch (err) {
      console.error('Failed to load task for developer update:', err);
      showToast('Failed to load task', 'error');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/');
  };
  useEffect(() => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem('theme', theme);
}, [theme]);

  
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const socket = io(API_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    let userRole = null;
    let userEmail = null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      userRole = payload.role;
      userEmail = payload.email;
    } catch (err) {
      console.error('Error parsing token:', err);
    }

    const handleTaskCreated = (task) => {
      if (!getToken()) return;
      showToast(` New task created: ${task.title}`, 'success');
      initPage(); 
      
      
      window.dispatchEvent(new CustomEvent('taskCreated', { detail: task }));
    };

    const handleTaskUpdated = (task) => {
      if (!getToken()) return;
      showToast(` Task updated: ${task.title}`, 'info');
      initPage(); 
      
     
      window.dispatchEvent(new CustomEvent('taskUpdated', { detail: task }));
    };

    const handleTaskDeleted = () => {
      if (!getToken()) return;
      showToast(' Task deleted', 'warning');
      initPage();
     
      window.dispatchEvent(new CustomEvent('taskDeleted', { detail: {} }));
    };

    const handleAttendanceUpdated = (data) => {
    console.log('🔥 SOCKET:', data); 
    if (userRole === 'teamlead' || userRole === 'admin') {
      loadDevelopers();
    } else if (userRole === 'developer' && userEmail === data.email) {
      
     setAttendanceStatus(data.punchStatus);  
     setCurrentUser(prev => ({ 
       ...prev, 
      punchStatus: data.punchStatus,       
      hoursWorkedToday: data.hoursWorkedToday || 0
    }));
    console.log('✅ SOCKET STATE UPDATED:', data.punchStatus);
  }
};


    socket.on('taskCreated', handleTaskCreated);
    socket.on('taskUpdated', handleTaskUpdated);
    socket.on('taskDeleted', handleTaskDeleted);
    socket.on('attendanceUpdated', handleAttendanceUpdated);

    return () => {
      socket.off('taskCreated', handleTaskCreated);
      socket.off('taskUpdated', handleTaskUpdated);
      socket.off('taskDeleted', handleTaskDeleted);
      socket.off('attendanceUpdated', handleAttendanceUpdated);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    initPage();
  }, []);

  if (loading) {
    return (
      <div
       className="min-h-screen flex items-center justify-center"
       style={{
       backgroundColor: 'var(--bg)',
       color: 'var(--text)'
  }}
      >
        <p style={{ opacity: 0.6 }}>Loading tasks...</p>
      </div>

    );
  }

  return (
    <div className="min-h-screen transition-colors"
    data-role={currentUser?.role}
    style={{
     backgroundColor: 'var(--bg)',
     color: 'var(--text)'
    }}>
      <TopBar userInfo={currentUser} onLogout={logout} theme={theme} setTheme={setTheme} />
      <main className="w-full">

  {/* ADMIN */}
  {currentUser?.role === 'admin' && (
    <AdminAnalytics showToast={showToast} refreshAnalytics={initPage} />
  )}

  {/* TEAMLEAD */}
  {currentUser?.role === 'teamlead' && (
    <AdminSection
      developers={developers}
      onTaskCreated={loadTasks}
      showToast={showToast}
    />
  )}

  {/* DEVELOPER ATTENDANCE */}
  {currentUser?.role === 'developer' && (
    <DeveloperSection
      attendanceStatus={attendanceStatus}
      hoursWorkedToday={hoursWorkedToday || currentUser?.hoursWorkedToday || 0}
      punchInTime={punchInTime || currentUser?.punchInTime}
      punchOutTime={punchOutTime || currentUser?.punchOutTime}
      onMarkAttendance={markAttendance}
    />
  )}

  {/* 🔥 ADD TASK INPUT (THIS WAS MISSING) */}
  {currentUser?.role === 'developer' && (
    <div style={{ padding: "20px", textAlign: "center" }}>
      
      <input
        type="text"
        placeholder="Enter task..."
        value={newTaskTitle}
        onChange={(e) => setNewTaskTitle(e.target.value)}
        style={{
          padding: "10px",
          marginRight: "10px",
          borderRadius: "8px"
        }}
      />

      <button onClick={createTask}>
        Add Task
      </button>

    </div>
  )}

  {/* TASK GRID */}
  {currentUser?.role !== 'admin' && (
    <TasksGrid
      tasks={tasks}
      currentUser={currentUser}
      onViewTask={viewTask}
      onEditTask={editTask}
      onDeleteTask={deleteTask}
      onUpdateStatus={updateTaskStatus}
      onOpenDeveloperUpdate={(task) => setDeveloperUpdateTask(task)}
    />
  )}

  {/* EMPTY MESSAGE */}
  {tasks.length === 0 && currentUser?.role !== 'admin' && (
    <div className="p-10 text-center" style={{ opacity: 0.6 }}>
      No tasks yet.
    </div>
  )}

</main>
            {viewingTask && (
        <ViewModal
          task={viewingTask}
          currentUser={currentUser}
          onClose={() => setViewingTask(null)}
          onVerified={initPage}
        />
      )}

      {editingTask && (
        <EditModal
          task={editingTask}
          developers={developers}
          isAdmin={currentUser?.role === 'teamlead'|| currentUser?.role === 'admin'}
          onSave={saveEdit}
          onClose={() => {
            setEditingTask(null);
            setCurrentEditingTaskId(null);
          }}
          showToast={showToast}
          taskId={currentEditingTaskId}
          authToken={getToken()}
        />
      )}

      {developerUpdateTask && (
        <DeveloperUpdateModal
          task={developerUpdateTask}
          onClose={() => setDeveloperUpdateTask(null)}
          onUpdated={loadTasks}
          showToast={showToast}
        />
      )}

      <div className="fixed top-5 right-5 z-50 space-y-3">
        {toasts.map(toast => (
          <Toast key={toast.id} message={toast.message} type={toast.type} />
        ))}
      </div>
    </div>
  );
}
