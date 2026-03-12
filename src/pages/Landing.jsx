import React from 'react';
import { Link } from 'react-router-dom';
import { Swords, Trophy, Zap, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

export default function Landing() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full py-24 px-6 flex flex-col items-center text-center bg-gradient-to-b from-[#1A1A1A] to-[#0D0D0D]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl"
        >
          <h1 className="text-6xl font-black tracking-tight mb-6 leading-tight">
            THE ULTIMATE <span className="text-[#60A5FA]">CODING BATTLE</span> ARENA
          </h1>
          <p className="text-xl text-[#9CA3AF] mb-10">
            Compete in real-time 1v1 coding matches. Solve problems, win coins, and climb the global leaderboard.
          </p>
          <div className="flex gap-4 justify-center">
            <Link to="/register" className="px-8 py-4 bg-[#60A5FA] text-black font-bold rounded-lg text-lg hover:scale-105 transition-transform">
              Start Battling Now
            </Link>
            <Link to="/leaderboard" className="px-8 py-4 border border-[#2A2A2A] font-bold rounded-lg text-lg hover:bg-[#1A1A1A] transition-colors">
              View Leaderboard
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="max-w-7xl w-full py-24 px-6 grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="p-8 bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A]">
          <div className="w-12 h-12 bg-[#60A5FA]/10 rounded-lg flex items-center justify-center mb-6">
            <Zap className="text-[#60A5FA]" />
          </div>
          <h3 className="text-xl font-bold mb-4">Real-time 1v1</h3>
          <p className="text-[#9CA3AF]">Battle against opponents in real-time. Every second counts in the race to solve.</p>
        </div>
        <div className="p-8 bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A]">
          <div className="w-12 h-12 bg-[#22C55E]/10 rounded-lg flex items-center justify-center mb-6">
            <Trophy className="text-[#22C55E]" />
          </div>
          <h3 className="text-xl font-bold mb-4">Win Coins & ELO</h3>
          <p className="text-[#9CA3AF]">Stake your coins, win the match, and take the prize pool. Climb the ELO ranks.</p>
        </div>
        <div className="p-8 bg-[#1A1A1A] rounded-2xl border border-[#2A2A2A]">
          <div className="w-12 h-12 bg-[#EF4444]/10 rounded-lg flex items-center justify-center mb-6">
            <ShieldCheck className="text-[#EF4444]" />
          </div>
          <h3 className="text-xl font-bold mb-4">Anti-Cheat System</h3>
          <p className="text-[#9CA3AF]">Advanced monitoring prevents tab switching, pasting, and external assistance.</p>
        </div>
      </section>
    </div>
  );
}
