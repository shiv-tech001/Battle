import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { History as HistoryIcon, ChevronLeft, ChevronRight } from 'lucide-react';

export default function History() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get('/api/user/dashboard'); // Reusing dashboard for now, could be paginated
        setMatches(res.data.recentMatches);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-[#1A1A1A] rounded-xl border border-[#2A2A2A] flex items-center justify-center">
          <HistoryIcon className="text-[#60A5FA]" />
        </div>
        <div>
          <h1 className="text-3xl font-black italic tracking-tighter uppercase">Match History</h1>
          <p className="text-[#9CA3AF] text-sm">Review your past battles and performance.</p>
        </div>
      </div>

      <div className="bg-[#1A1A1A] rounded-3xl border border-[#2A2A2A] overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[#2A2A2A] bg-[#0D0D0D]">
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Match ID</th>
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Problem</th>
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Opponent</th>
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Result</th>
              <th className="px-8 py-4 text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2A2A]">
            {loading ? (
              <tr><td colSpan="5" className="px-8 py-12 text-center text-[#9CA3AF]">Loading history...</td></tr>
            ) : matches.length > 0 ? matches.map(match => {
              const opponent = match.player1_id === user.id ? match.p2_name : match.p1_name;
              const isWinner = match.winner_id === user.id;
              return (
                <tr key={match.id} className="hover:bg-[#252525] transition-colors cursor-pointer" onClick={() => navigate(`/result/${match.id}`)}>
                  <td className="px-8 py-6 font-mono text-xs text-[#60A5FA]">{match.id}</td>
                  <td className="px-8 py-6 font-bold">{match.title}</td>
                  <td className="px-8 py-6 text-[#9CA3AF]">{opponent}</td>
                  <td className="px-8 py-6">
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${isWinner ? 'bg-[#22C55E]/20 text-[#22C55E]' : 'bg-[#EF4444]/20 text-[#EF4444]'}`}>
                      {isWinner ? 'Victory' : 'Defeat'}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right text-xs text-[#9CA3AF]">
                    {new Date(match.created_at).toLocaleDateString()}
                  </td>
                </tr>
              );
            }) : (
              <tr><td colSpan="5" className="px-8 py-12 text-center text-[#9CA3AF]">No matches found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
