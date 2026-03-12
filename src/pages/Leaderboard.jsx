import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trophy, Coins, Zap } from 'lucide-react';

export default function Leaderboard() {
  const [type, setType] = useState('rating');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`/api/leaderboard/${type}`);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [type]);

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-black italic tracking-tighter uppercase">Global Leaderboard</h1>
        <p className="text-[#9CA3AF]">The top 50 players in the arena.</p>
      </div>

      <div className="flex justify-center gap-4">
        <button
          onClick={() => setType('rating')}
          className={`px-8 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${type === 'rating' ? 'bg-[#60A5FA] text-black shadow-lg shadow-[#60A5FA]/20' : 'bg-[#1A1A1A] border border-[#2A2A2A] text-[#9CA3AF]'}`}
        >
          <Zap size={18} />
          By Rating
        </button>
        <button
          onClick={() => setType('coins')}
          className={`px-8 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${type === 'coins' ? 'bg-[#F59E0B] text-black shadow-lg shadow-[#F59E0B]/20' : 'bg-[#1A1A1A] border border-[#2A2A2A] text-[#9CA3AF]'}`}
        >
          <Coins size={18} />
          By Coins
        </button>
      </div>

      <div className="bg-[#1A1A1A] rounded-3xl border border-[#2A2A2A] overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[#2A2A2A] bg-[#0D0D0D]">
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Rank</th>
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Player</th>
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest text-right">
                {type === 'rating' ? 'ELO Rating' : 'Coins'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2A2A]">
            {loading ? (
              <tr><td colSpan="3" className="px-8 py-12 text-center text-[#9CA3AF]">Loading leaderboard...</td></tr>
            ) : data.length > 0 ? data.map((player, index) => (
              <tr key={player.id} className="hover:bg-[#252525] transition-colors">
                <td className="px-8 py-6">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${index === 0 ? 'bg-[#F59E0B] text-black' : index === 1 ? 'bg-[#9CA3AF] text-black' : index === 2 ? 'bg-[#B45309] text-black' : 'bg-[#2A2A2A] text-white'}`}>
                    {index + 1}
                  </span>
                </td>
                <td className="px-8 py-6 font-bold">{player.name}</td>
                <td className="px-8 py-6 text-right font-black text-lg">
                  {type === 'rating' ? player.rating : player.coins}
                </td>
              </tr>
            )) : (
              <tr><td colSpan="3" className="px-8 py-12 text-center text-[#9CA3AF]">No players found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
