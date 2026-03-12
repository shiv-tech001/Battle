import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { Trophy, Swords, LogOut, User } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  return (
    <nav className="h-16 border-b border-[#2A2A2A] bg-[#0D0D0D] px-6 flex items-center justify-between sticky top-0 z-50">
      <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tighter">
        <Swords className="text-[#60A5FA]" />
        <span>CODE BATTLE</span>
      </Link>

      <div className="flex items-center gap-6">
        {user ? (
          <>
            <Link to="/dashboard" className="text-sm font-medium hover:text-[#60A5FA] transition-colors">Dashboard</Link>
            <Link to="/leaderboard" className="text-sm font-medium hover:text-[#60A5FA] transition-colors">Leaderboard</Link>
            <Link to="/history" className="text-sm font-medium hover:text-[#60A5FA] transition-colors">History</Link>
            <div className="h-8 w-[1px] bg-[#2A2A2A]" />
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-bold text-white uppercase">{user.name}</p>
                <p className="text-[10px] text-[#9CA3AF]">{user.rating} ELO • {user.coins} Coins</p>
              </div>
              <button onClick={logout} className="p-2 hover:bg-[#1A1A1A] rounded-full transition-colors">
                <LogOut size={18} className="text-[#EF4444]" />
              </button>
            </div>
          </>
        ) : (
          <>
            <Link to="/login" className="text-sm font-medium hover:text-[#60A5FA] transition-colors">Login</Link>
            <Link to="/register" className="px-4 py-2 bg-[#60A5FA] text-black text-sm font-bold rounded-md hover:bg-opacity-90 transition-colors">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
