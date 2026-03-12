import React, { useEffect, useState, useContext } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Trophy, Frown, Coins, Zap, ArrowRight } from 'lucide-react';

export default function Result() {
  const { matchId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useContext(AuthContext);
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  const resultData = location.state?.result;

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const res = await axios.get(`/api/match/${matchId}`);
        setMatch(res.data);
        // Refresh user data to get updated coins/rating
        const userRes = await axios.get('/api/auth/me');
        setUser(userRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMatch();
  }, [matchId, setUser]);

  if (loading) return <div className="p-12 text-center">Loading result...</div>;
  if (!match) return <div className="p-12 text-center">Match not found</div>;

  const isWinner = match.winner_id === user.id;
  const isDraw = match.status === 'completed' && !match.winner_id;
  const isDisqualified = resultData?.type === 'disqualification' && resultData.loserId === user.id;

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full bg-[#1A1A1A] rounded-3xl border border-[#2A2A2A] overflow-hidden shadow-2xl"
      >
        <div className={`p-12 text-center space-y-6 ${isWinner ? 'bg-gradient-to-b from-[#22C55E]/10 to-transparent' : 'bg-gradient-to-b from-[#EF4444]/10 to-transparent'}`}>
          <div className="w-24 h-24 mx-auto rounded-full flex items-center justify-center bg-[#0D0D0D] border-4 border-[#2A2A2A]">
            {isWinner ? (
              <Trophy size={48} className="text-[#F59E0B]" />
            ) : (
              <Frown size={48} className="text-[#EF4444]" />
            )}
          </div>

          <div>
            <h2 className="text-5xl font-black italic tracking-tighter uppercase mb-2">
              {isWinner ? 'Victory' : isDraw ? 'Draw' : 'Defeat'}
            </h2>
            <p className="text-[#9CA3AF] font-medium">
              {isWinner ? 'You solved the problem first!' : 
               isDraw ? 'Time ran out for both players.' : 
               isDisqualified ? 'You were disqualified for cheating.' :
               'Your opponent solved it first.'}
            </p>
          </div>
        </div>

        <div className="p-12 grid grid-cols-2 gap-8 border-t border-[#2A2A2A]">
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Coins Change</p>
            <div className="flex items-center gap-2">
              <Coins className={isWinner ? 'text-[#22C55E]' : 'text-[#EF4444]'} size={20} />
              <span className={`text-2xl font-black ${isWinner ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                {isWinner ? `+${Math.floor(match.entry_coins * 1.8)}` : `-${match.entry_coins}`}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Rating Change</p>
            <div className="flex items-center gap-2">
              <Zap className={isWinner ? 'text-[#60A5FA]' : 'text-[#EF4444]'} size={20} />
              <span className={`text-2xl font-black ${isWinner ? 'text-[#60A5FA]' : 'text-[#EF4444]'}`}>
                {isWinner ? '+ELO' : '-ELO'}
              </span>
            </div>
          </div>
        </div>

        <div className="px-12 pb-12 flex flex-col gap-4">
          <Link
            to="/dashboard"
            className="w-full py-4 bg-[#60A5FA] text-black font-black text-center rounded-xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
          >
            Back to Dashboard
            <ArrowRight size={18} />
          </Link>
          <Link
            to="/history"
            className="w-full py-4 border border-[#2A2A2A] text-white font-black text-center rounded-xl hover:bg-[#252525] transition-colors"
          >
            View Match History
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
