import { useState, useMemo, useRef } from 'react';

export default function DeveloperSearch({ developers, value, onChange, disabled, placeholder = "Search developer...", taskId, authToken }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const dropdownRef = useRef(null);

  const filteredDevelopers = useMemo(() => {
    
    const presentDevs = developers.filter(dev => 
      dev.punchStatus === 'present' 
    );
    
    if (!searchTerm.trim()) return presentDevs;
    const term = searchTerm.toLowerCase();
    return presentDevs.filter(dev => 
      dev.name.toLowerCase().includes(term) || 
      dev.email.toLowerCase().includes(term)
    );
  }, [developers, searchTerm]);

  const selectedDev = developers.find(d => d.email === value);

  return (
    <div className="relative">
      <input
        type="text"
        value={isOpen ? searchTerm : (selectedDev?.name || '')}
        onChange={(e) => {
          setSearchTerm(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        
        onBlur={(e) => {
          
          setTimeout(() => {
            if (dropdownRef.current && !dropdownRef.current.contains(document.activeElement)) {
              console.log('Closing dropdown - focus moved outside');
              setIsOpen(false);
              setSearchTerm('');
            } else {
              console.log('Keeping dropdown open - focus still inside');
            }
          }, 10);
        }}
        placeholder={placeholder}
        className="w-full px-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all placeholder:opacity-50"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)',
          color: 'var(--text)'
        }}
        disabled={disabled}
        autoComplete="off"
      />
      
      {isOpen && (
        <div 
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 rounded-xl border shadow-2xl max-h-60 overflow-y-auto transition-all"
          style={{ 
            backgroundColor: 'var(--card)', 
            borderColor: 'var(--border)',
            color: 'var(--text)'
          }}
        >
          <button
            type="button"
            onMouseDown={async (e) => {
              e.preventDefault();
              console.log('✅ EVERYONE SELECTED!');
              console.log('Task ID:', taskId);
              
              if (taskId && authToken) {
               
                setUpdating(true);
                try {
                  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
                  const res = await fetch(`${API_URL}/api/tasks/${taskId}/assign-to-all-present`, {
                    method: 'PUT',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${authToken}`
                    }
                  });
                  
                  if (res.ok) {
                    console.log(' Task made available to all present developers successfully');
                    onChange(''); 
                    setIsOpen(false);
                    setSearchTerm('');
                  } else {
                    const data = await res.json();
                    console.error(' Failed to make task available to all present developers:', data.message);
                    
                    onChange('');
                    setIsOpen(false);
                    setSearchTerm('');
                  }
                } catch (err) {
                  console.error(' Error making task available to all present developers:', err);
                  
                  onChange('');
                  setIsOpen(false);
                  setSearchTerm('');
                } finally {
                  setUpdating(false);
                }
              } else {
                
                onChange('');
                setIsOpen(false);
                setSearchTerm('');
              }
            }}
            className={`w-full text-left px-4 py-2 hover:opacity-80 border-b last:border-0 transition-all cursor-pointer relative active:opacity-90 ${updating ? 'opacity-75' : ''}`}
            style={{ 
              borderColor: 'var(--border)',
              color: 'var(--primary)',
              backgroundColor: value === '' ? 'rgba(var(--bg-rgb), 0.5)' : 'transparent'
            }}
          >
            {updating ? 'Updating...' : ' Everyone (Available to All)'}
          </button>

          {filteredDevelopers.length === 0 ? (
            <div className="px-4 py-3 text-sm opacity-50 italic" style={{ color: 'var(--text-secondary)' }}>
              No present developers found
            </div>
          ) : (
            filteredDevelopers.map(dev => (
              <button
                key={dev.email}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(dev.email);
                  setIsOpen(false);
                  setSearchTerm('');
                }}
                className={`w-full text-left px-4 py-3 border-b last:border-0 transition-all hover:opacity-90`}
                style={{ 
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                  backgroundColor: value === dev.email ? 'rgba(var(--primary-rgb), 0.1)' : 'transparent'
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold" style={{ color: 'var(--text)' }}>{dev.name}</div>
                    <div className="text-xs opacity-70" style={{ color: 'var(--text-secondary)' }}>{dev.email}</div>
                  </div>
                  <div className={`w-2 h-2 rounded-full shadow-sm ${dev.punchStatus === 'present' ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
