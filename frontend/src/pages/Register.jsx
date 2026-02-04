import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); 
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nameTrimmed = name.trim();
    const emailTrimmed = email.trim();
    const passwordTrimmed = password.trim();

  
    if (!nameTrimmed || !emailTrimmed || !passwordTrimmed) {
      setMessage('Please fill in all fields');
      setMessageType('error');
      return;
    }

    if (passwordTrimmed.length < 6) {
      setMessage('Password must be at least 6 characters');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('Registering...');
    setMessageType('');

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nameTrimmed, email: emailTrimmed, password: passwordTrimmed })
      });

      const data = await res.json();
      console.log('Register response:', data);

      if (res.ok) {
        setMessage(data.message || 'Registration successful! Redirecting to login...');
        setMessageType('success');

        
        setName('');
        setEmail('');
        setPassword('');

        setTimeout(() => {
          navigate('/');
        }, 1200);
      } else {
        setMessage(data.message || 'Registration failed');
        setMessageType('error');
        setLoading(false);
      }
    } catch (err) {
      console.error('Registration error:', err);
      setMessage('Network error. Please try again.');
      setMessageType('error');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-800 p-8 rounded-xl shadow-xl">
        <h1 className="text-3xl font-bold text-center mb-2 text-white">
          Create an account
        </h1>
        <p className="text-center text-zinc-400 text-sm mb-8">
          Register to start using the task manager
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-white placeholder-zinc-400 disabled:opacity-60"
            required
            disabled={loading}
          />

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
            placeholder="Choose a password"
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
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        {message && (
          <p className={`mt-4 text-center text-sm ${
            messageType === 'success'
              ? 'text-emerald-400'
              : 'text-red-500'
          }`}>
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-zinc-400 text-sm">
          Already have an account?{' '}
          <button
            onClick={() => navigate('/')}
            className="text-emerald-400 hover:underline transition font-medium"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
