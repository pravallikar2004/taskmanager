import { useState, useRef, useEffect } from 'react';

export default function TopBar({ userInfo, onLogout ,theme, setTheme}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
  <div
    className="flex items-center justify-between px-10 py-6 border-b"
    style={{
      backgroundColor: 'var(--bg)',
      borderColor: 'var(--border)',
      color: 'var(--text)'
    }}
  >
    <h1 className="text-2xl font-semibold">Task Manager</h1>

    <div className="flex items-center space-x-4 relative" ref={dropdownRef}>

      {/* Theme Toggle */}
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="px-3 py-1 rounded text-sm border transition"
        style={{
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
          color: 'var(--text)'
        }}
      >
        {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
      </button>

      {userInfo && (
        <>
          {/* Role Badge */}
          <span
            className="px-3 py-1 rounded text-sm font-medium text-white"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            {userInfo.role}
          </span>

          {/* Profile Button */}
          <button
            onClick={() => setIsProfileOpen(p => !p)}
            className="flex items-center gap-2 px-2 py-1 rounded-full transition"
            style={{ backgroundColor: 'var(--card)' }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {userInfo.name?.[0] || 'U'}
            </div>
            <span className="text-sm">{userInfo.name}</span>
          </button>

          {/* Dropdown */}
          {isProfileOpen && (
            <div
              className="absolute right-0 mt-12 w-48 border rounded shadow-lg z-50"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--border)',
                color: 'var(--text)'
              }}
            >
              <div
                className="px-4 py-3 border-b"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="font-semibold">{userInfo.name}</div>
                <div className="text-sm opacity-70">
                  {userInfo.email}
                </div>
              </div>

              <button
                onClick={onLogout}
                className="w-full text-left px-4 py-2 transition"
                style={{ color: '#ef4444' }}
              >
                Logout
              </button>
            </div>
          )}
        </>
      )}
    </div>
  </div>
);
}
