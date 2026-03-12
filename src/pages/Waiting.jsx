import React, { useState, useEffect, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { SocketContext } from '../context/SocketContext';
import { motion } from 'motion/react';
import { Loader2, X } from 'lucide-react';

export default function Waiting() {
  const location = useLocation();
  const navigate = useNavigate();
  const socket = useContext(SocketContext);
  const { difficulty, entryCoins } = location.state || { difficulty: 'easy', entryCoins: 100 };
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!socket) return;

    const timer = setInterval(() => setSeconds(s => s + 1), 1000);

    const handleMatchFound = ({ matchId }) => {
      clearInterval(timer);
      navigate(`/match/${matchId}`);
    };

    socket.on('match_found', handleMatchFound);

    return () => {
      clearInterval(timer);
      socket.off('match_found', handleMatchFound);
    };
  }, [socket, navigate]);

  const handleCancel = async () => {
    try {
      await axios.post('/api/match/cancel');
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-[#1A1A1A] p-12 rounded-3xl border border-[#2A2A2A] text-center space-y-8"
      >
        <div className="relative flex items-center justify-center">
          <Loader2 size={80} className="text-[#60A5FA] animate-spin" />
          <span className="absolute text-xl font-black">{seconds}s</span>
        </div>

        <div>
          <h2 className="text-3xl font-black italic tracking-tighter mb-2 uppercase">Finding Opponent</h2>
          <p className="text-[#9CA3AF] text-sm">
            Searching for a match in <span className="text-white font-bold uppercase">{difficulty}</span> with <span className="text-white font-bold">{entryCoins}</span> coins stake.
          </p>
        </div>

        <div className="pt-4">
          <button
            onClick={handleCancel}
            className="flex items-center gap-2 mx-auto px-6 py-3 bg-[#EF4444]/10 text-[#EF4444] font-bold rounded-lg hover:bg-[#EF4444]/20 transition-colors"
          >
            <X size={18} />
            Cancel Search
          </button>
        </div>
      </motion.div>
    </div>
  );
}
