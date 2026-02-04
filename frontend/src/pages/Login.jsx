import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const emailTrimmed = email.trim();
    const passwordTrimmed = password.trim();

    if (!emailTrimmed || !passwordTrimmed) {
      setMessage('Please fill in all fields');
      return;
    }

    setLoading(true);
    setMessage('Logging in...');

    try {
      const res = await fetch(`${API_URL}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailTrimmed, password: passwordTrimmed })
      });

      const data = await res.json();
      console.log('Login response:', data);

      if (res.ok && data.token) {
       
        localStorage.setItem('token', data.token);
        
        
        try {
          const payload = JSON.parse(atob(data.token.split('.')[1]));
          localStorage.setItem('role', payload.role);
          console.log('Token saved, role:', payload.role);
        } catch (decodeErr) {
          console.error('Error decoding token:', decodeErr);
        }

        
        setMessage('Login successful! Redirecting...');
        setTimeout(() => {
          navigate('/home');
        }, 800);
      } else {
        setMessage(data.message || 'Login failed');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login error:', err);
      setMessage('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-800 p-8 rounded-xl shadow-xl">
        <h1 className="text-3xl font-bold text-center mb-8 text-white">
          Task Manager
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-white placeholder-zinc-400 disabled:opacity-60"
            required
            disabled={loading}
          />

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-white placeholder-zinc-400 disabled:opacity-60"
            required
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 disabled:opacity-50 rounded-lg font-medium transition-all duration-200"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {message && (
          <p className={`mt-4 text-center text-sm ${
            message.includes('success') || message.includes('Logging in')
              ? 'text-emerald-400'
              : 'text-red-500'
          }`}>
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-zinc-400 text-sm">
          No account?{' '}
          <button
            onClick={() => navigate('/register')}
            className="text-emerald-400 hover:underline transition font-medium"
          >
            Register
          </button>
        </p>

        <p className="mt-2 text-center text-zinc-400 text-sm">
          Forgot password?{' '}
          <button
            onClick={() => navigate('/forgot')}
            className="text-emerald-400 hover:underline transition font-medium"
          >
            Reset here
          </button>
        </p>
      </div>
    </div>
  );
}