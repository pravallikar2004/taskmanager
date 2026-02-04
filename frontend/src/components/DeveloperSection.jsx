import { useState, useEffect } from 'react';

export default function DeveloperSection({ 
  attendanceStatus, 
  hoursWorkedToday = 0,
  punchInTime,
  punchOutTime,
  onMarkAttendance 
}) {
  const [loading, setLoading] = useState({ punchIn: false, punchOut: false });
  const [realTimeHours, setRealTimeHours] = useState(0);
  
  const canPunchIn = attendanceStatus === 'absent';
  const canPunchOut = attendanceStatus === 'present';
  const isCompleted = attendanceStatus === 'completed';

  
  useEffect(() => {
    if (punchInTime && !punchOutTime && attendanceStatus === 'present') {
      const updateHours = () => {
        const now = new Date();
        const hours = (now - new Date(punchInTime)) / (1000 * 60 * 60);
        setRealTimeHours(Math.round(hours * 10) / 10);
      };
      updateHours();
      const interval = setInterval(updateHours, 60000); // Update every minute
      return () => clearInterval(interval);
    } else {
      setRealTimeHours(hoursWorkedToday);
    }
  }, [punchInTime, punchOutTime, attendanceStatus, hoursWorkedToday]);

  const handlePunch = async (action) => {
    const key = action === 'punch-in' ? 'punchIn' : 'punchOut';
    setLoading(prev => ({ ...prev, [key]: true }));
    try {
      await onMarkAttendance(action);
    } finally {
      setLoading(prev => ({ ...prev, [key]: false }));
    }
  };

  const displayHours = punchInTime && !punchOutTime ? realTimeHours : hoursWorkedToday;

return (
  <div className="p-10">
    <div
      className="p-8 rounded-2xl max-w-2xl mx-auto shadow-xl border transition-colors duration-300"
      style={{
        backgroundColor: 'var(--card)',
        borderColor: 'var(--border)',
        color: 'var(--text)'
      }}
    >
      {/* Header */}
      <div className="text-center mb-6">
        <h2
          className="text-2xl font-bold mb-2"
          style={{ color: 'var(--primary)' }}
        >
          Daily Attendance
        </h2>
        <p className="text-sm opacity-70">Track your work hours</p>
      </div>

      {/* Working Hours */}
      <div
        className="rounded-xl p-6 mb-6 text-center border"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)'
        }}
      >
        <p className="text-sm opacity-70 mb-2">Working Hours Today</p>
        <p className="text-4xl font-bold" style={{ color: 'var(--primary)' }}>
          {Number(displayHours || 0).toFixed(1)}
          <span className="text-xl opacity-60">h</span>
        </p>
        {punchInTime && !punchOutTime && (
          <p className="text-xs opacity-50 mt-2 animate-pulse">Live tracking...</p>
        )}
      </div>

      {/* Buttons */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <button
          onClick={() => handlePunch('punch-in')}
          disabled={loading.punchIn || !canPunchIn || isCompleted}
          className="px-6 py-4 rounded-xl font-semibold text-white shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--primary)'
          }}
        >
          {loading.punchIn ? 'Processing...' : 'Punch In'}
        </button>

        <button
          onClick={() => handlePunch('punch-out')}
          disabled={loading.punchOut || !canPunchOut || isCompleted}
          className="px-6 py-4 rounded-xl font-semibold text-white shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: '#ef4444'
          }}
        >
          {loading.punchOut ? 'Processing...' : 'Punch Out'}
        </button>
      </div>

      {/* Status */}
      <div
        className="rounded-xl p-4 space-y-2 border"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)'
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm opacity-70">Status:</span>
          <span
            className="font-semibold capitalize px-3 py-1 rounded text-white"
            style={{
              backgroundColor:
                attendanceStatus === 'present'
                  ? 'var(--primary)'
                  : attendanceStatus === 'completed'
                  ? '#3b82f6'
                  : '#6b7280'
            }}
          >
            {attendanceStatus}
          </span>
        </div>

        {punchInTime && (
          <div className="flex items-center justify-between text-xs opacity-70">
            <span>Punched In:</span>
            <span>{new Date(punchInTime).toLocaleTimeString()}</span>
          </div>
        )}

        {punchOutTime && (
          <div className="flex items-center justify-between text-xs opacity-70">
            <span>Punched Out:</span>
            <span>{new Date(punchOutTime).toLocaleTimeString()}</span>
          </div>
        )}
      </div>
    </div>
  </div>
);
}