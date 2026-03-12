import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { motion } from 'motion/react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-[#1A1A1A] p-8 rounded-2xl border border-[#2A2A2A]"
      >
        <h2 className="text-3xl font-bold mb-2">Create Account</h2>
        <p className="text-[#9CA3AF] mb-8">Join the arena and start your journey.</p>

        {error && (
          <div className="mb-6 p-4 bg-[#EF4444]/10 border border-[#EF4444] text-[#EF4444] rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[#9CA3AF] mb-2">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-[#0D0D0D] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#60A5FA] transition-colors"
              placeholder="John Doe"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#9CA3AF] mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-[#0D0D0D] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#60A5FA] transition-colors"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#9CA3AF] mb-2">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-[#0D0D0D] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#60A5FA] transition-colors"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full py-4 bg-[#60A5FA] text-black font-bold rounded-lg hover:bg-opacity-90 transition-colors"
          >
            Create Account
          </button>
        </form>

        <p className="mt-8 text-center text-[#9CA3AF] text-sm">
          Already have an account? <Link to="/login" className="text-[#60A5FA] hover:underline">Login here</Link>
        </p>
      </motion.div>
    </div>
  );
}
