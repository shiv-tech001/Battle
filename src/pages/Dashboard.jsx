import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';
import { Trophy, Coins, Swords, History as HistoryIcon, Zap } from 'lucide-react';

export default function Dashboard() {
  const { user, setUser } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  const [stats, setStats] = useState(null);
  const [recentMatches, setRecentMatches] = useState([]);
  const [difficulty, setDifficulty] = useState('easy');
  const [entryCoins, setEntryCoins] = useState(100);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get('/api/user/dashboard');
        setStats(res.data.stats);
        setRecentMatches(res.data.recentMatches);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleFindMatch = async () => {
    if (user.coins < entryCoins) {
      alert('Insufficient coins');
      return;
    }
    try {
      const res = await axios.post('/api/match/find', {
        difficulty,
        entryCoins,
        socketId: socket.id
      });
      if (res.data.status === 'waiting') {
        navigate('/waiting', { state: { difficulty, entryCoins } });
      } else if (res.data.status === 'already_in_match') {
        navigate(`/match/${res.data.matchId}`);
      }
      // Update local user coins
      setUser(prev => ({ ...prev, coins: prev.coins - entryCoins }));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to find match');
    }
  };

  if (loading) return <div className="p-12 text-center">Loading dashboard...</div>;

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Stats Section */}
      <div className="lg:col-span-2 space-y-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={<Zap className="text-[#60A5FA]" />} label="ELO Rating" value={stats?.rating} />
          <StatCard icon={<Coins className="text-[#F59E0B]" />} label="Coins" value={stats?.coins} />
          <StatCard icon={<Swords className="text-[#22C55E]" />} label="Matches" value={stats?.total_matches} />
          <StatCard icon={<Trophy className="text-[#EF4444]" />} label="Wins" value={stats?.wins} />
        </div>

        <div className="bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A] overflow-hidden">
          <div className="p-6 border-b border-[#2A2A2A] flex justify-between items-center">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <HistoryIcon size={20} className="text-[#9CA3AF]" />
              Recent Matches
            </h3>
            <button onClick={() => navigate('/history')} className="text-sm text-[#60A5FA] hover:underline">View All</button>
          </div>
          <div className="divide-y divide-[#2A2A2A]">
            {recentMatches.length > 0 ? recentMatches.map(match => (
              <div key={match.id} className="p-6 flex items-center justify-between hover:bg-[#252525] transition-colors cursor-pointer" onClick={() => navigate(`/result/${match.id}`)}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${match.winner_id === user.id ? 'bg-[#22C55E]/20 text-[#22C55E]' : 'bg-[#EF4444]/20 text-[#EF4444]'}`}>
                    {match.winner_id === user.id ? 'W' : 'L'}
                  </div>
                  <div>
                    <p className="font-bold">{match.title}</p>
                    <p className="text-xs text-[#9CA3AF] uppercase tracking-wider">{match.difficulty} • {match.p1_name} vs {match.p2_name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${match.winner_id === user.id ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                    {match.winner_id === user.id ? `+${Math.floor(match.entry_coins * 1.8)}` : `-${match.entry_coins}`}
                  </p>
                  <p className="text-[10px] text-[#9CA3AF]">{new Date(match.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            )) : (
              <div className="p-12 text-center text-[#9CA3AF]">No matches played yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Find Match Panel */}
      <div className="space-y-8">
        <div className="bg-[#1A1A1A] p-8 rounded-2xl border border-[#2A2A2A] space-y-8">
          <h3 className="text-2xl font-black italic tracking-tighter">FIND MATCH</h3>
          
          <div className="space-y-4">
            <label className="block text-xs font-bold text-[#9CA3AF] uppercase tracking-widest">Difficulty</label>
            <div className="grid grid-cols-3 gap-2">
              {['easy', 'medium', 'hard'].map(d => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`py-3 rounded-lg text-xs font-bold uppercase transition-all ${difficulty === d ? 'bg-[#60A5FA] text-black' : 'bg-[#0D0D0D] border border-[#2A2A2A] text-[#9CA3AF]'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-xs font-bold text-[#9CA3AF] uppercase tracking-widest">Entry Fee</label>
            <div className="grid grid-cols-3 gap-2">
              {[100, 500, 1000].map(c => (
                <button
                  key={c}
                  onClick={() => setEntryCoins(c)}
                  className={`py-3 rounded-lg text-xs font-bold uppercase transition-all ${entryCoins === c ? 'bg-[#F59E0B] text-black' : 'bg-[#0D0D0D] border border-[#2A2A2A] text-[#9CA3AF]'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleFindMatch}
            className="w-full py-5 bg-[#60A5FA] text-black font-black text-lg rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-[#60A5FA]/20"
          >
            BATTLE NOW
          </button>
        </div>

        <div className="bg-[#1A1A1A] p-6 rounded-2xl border border-[#2A2A2A]">
          <h4 className="text-sm font-bold mb-4 flex items-center gap-2">
            <Zap size={16} className="text-[#60A5FA]" />
            Quick Tip
          </h4>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            Higher difficulty matches reward more ELO points. Make sure to test your code against sample inputs before final submission!
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-[#1A1A1A] p-6 rounded-2xl border border-[#2A2A2A]">
      <div className="mb-4">{icon}</div>
      <p className="text-xs text-[#9CA3AF] uppercase font-bold tracking-wider mb-1">{label}</p>
      <p className="text-2xl font-black">{value}</p>
    </div>
  );
}
