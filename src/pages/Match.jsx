import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import CodeEditor from '../components/match/CodeEditor';
import { initAntiCheat } from '../utils/antiCheat';
import { syncFromServer, startClientTimer, stopClientTimer } from '../utils/timerSync';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Play, Send, Clock, User, Zap } from 'lucide-react';

export default function Match() {
  const { matchId } = useParams();
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [code, setCode] = useState('// Write your code here\n');
  const [languageId, setLanguageId] = useState(63); // JS
  const [languageName, setLanguageName] = useState('javascript');
  const [displayTime, setDisplayTime] = useState(0);
  const [warningCount, setWarningCount] = useState(0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [lastWarningType, setLastWarningType] = useState('');
  const [opponentStatus, setOpponentStatus] = useState('online');
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const matchActiveRef = useRef(true);

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const res = await axios.get(`/api/match/${matchId}`);
        setMatch(res.data);
      } catch (err) {
        navigate('/dashboard');
      }
    };
    fetchMatch();

    if (socket) {
      socket.emit('join_match', { matchId, userId: user.id });

      socket.on('match_state_sync', (state) => {
        const amIPlayer1 = match?.player1_id === user.id;
        const myWarnings = amIPlayer1 ? state.player1Warnings : state.player2Warnings;
        setWarningCount(myWarnings);
        syncFromServer(state.remainingSeconds);
        startClientTimer(setDisplayTime);
      });

      socket.on('timer_update', ({ remaining }) => {
        syncFromServer(remaining);
      });

      socket.on('opponent_status', ({ status }) => {
        setOpponentStatus(status);
      });

      socket.on('match_result', (result) => {
        matchActiveRef.current = false;
        stopClientTimer();
        navigate(`/result/${matchId}`, { state: { result } });
      });
    }

    const cleanupAntiCheat = initAntiCheat((type) => {
      if (!matchActiveRef.current) return;
      handleWarning(type);
    }, () => matchActiveRef.current);

    return () => {
      matchActiveRef.current = false;
      stopClientTimer();
      cleanupAntiCheat();
      if (socket) {
        socket.off('match_state_sync');
        socket.off('timer_update');
        socket.off('opponent_status');
        socket.off('match_result');
      }
    };
  }, [matchId, socket, user.id, navigate]);

  const handleWarning = (type) => {
    const newCount = warningCount + 1;
    setWarningCount(newCount);
    setLastWarningType(type);
    setShowWarningModal(true);
    socket.emit('warning', { matchId, userId: user.id, warningType: type, warningNumber: newCount });
    
    if (newCount >= 3) {
      matchActiveRef.current = false;
      stopClientTimer();
      // Disqualification handled by server match_result event
    }
  };

  const handleRun = async () => {
    setIsRunning(true);
    try {
      const res = await axios.post('/api/submit/run', {
        code,
        languageId,
        stdin: customInput || match.sample_input
      });
      setOutput(res.data);
    } catch (err) {
      setOutput({ error: err.response?.data?.error || 'Execution failed' });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm('Are you sure you want to submit? This will be your final attempt for this match.')) return;
    setIsSubmitting(true);
    try {
      const res = await axios.post('/api/submit/final', {
        matchId,
        code,
        languageId,
        languageName
      });
      if (res.data.result === 'accepted') {
        // Success handled by socket match_result
      } else if (res.data.result === 'wrong_answer') {
        alert('Wrong Answer! Check your logic and try again.');
        setOutput({ result: 'wrong_answer', testResults: res.data.testResults });
      } else {
        alert(res.data.message || 'Submission failed');
      }
    } catch (err) {
      alert('Submission error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!match) return <div className="p-12 text-center">Loading match...</div>;

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col">
      {/* Top Bar */}
      <div className="h-14 border-b border-[#2A2A2A] bg-[#1A1A1A] px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold text-[#9CA3AF] uppercase tracking-widest">Match {matchId}</span>
          <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${match.prob_diff === 'easy' ? 'bg-[#22C55E]/20 text-[#22C55E]' : match.prob_diff === 'medium' ? 'bg-[#F59E0B]/20 text-[#F59E0B]' : 'bg-[#EF4444]/20 text-[#EF4444]'}`}>
            {match.prob_diff}
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 text-[#EF4444] font-black text-xl">
            <Clock size={20} />
            {formatTime(displayTime)}
          </div>
          <div className="h-6 w-[1px] bg-[#2A2A2A]" />
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-[#9CA3AF]">Opponent</p>
              <p className="text-xs font-bold">{opponentStatus === 'online' ? 'ONLINE' : 'OFFLINE'}</p>
            </div>
            <div className={`w-2 h-2 rounded-full ${opponentStatus === 'online' ? 'bg-[#22C55E]' : 'bg-[#EF4444]'}`} />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-[#F59E0B]">
            <AlertTriangle size={16} />
            <span className="text-xs font-bold uppercase">Warnings: {warningCount}/3</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Problem */}
        <div className="w-[40%] border-r border-[#2A2A2A] overflow-y-auto p-8 space-y-8 bg-[#0D0D0D]">
          <div>
            <h1 className="text-3xl font-black mb-2">{match.title}</h1>
            <p className="text-xs text-[#9CA3AF] uppercase font-bold tracking-widest">{match.topic}</p>
          </div>

          <div className="prose prose-invert max-w-none text-[#D1D5DB] leading-relaxed">
            <p>{match.description}</p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#60A5FA]">Input Format</h3>
            <pre className="p-4 bg-[#1A1A1A] rounded-lg text-xs border border-[#2A2A2A]">{match.input_format}</pre>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#60A5FA]">Output Format</h3>
            <pre className="p-4 bg-[#1A1A1A] rounded-lg text-xs border border-[#2A2A2A]">{match.output_format}</pre>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#60A5FA]">Constraints</h3>
            <pre className="p-4 bg-[#1A1A1A] rounded-lg text-xs border border-[#2A2A2A]">{match.constraints}</pre>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#9CA3AF]">Sample Input</h3>
              <pre className="p-4 bg-[#1A1A1A] rounded-lg text-xs border border-[#2A2A2A]">{match.sample_input}</pre>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#9CA3AF]">Sample Output</h3>
              <pre className="p-4 bg-[#1A1A1A] rounded-lg text-xs border border-[#2A2A2A]">{match.sample_output}</pre>
            </div>
          </div>
        </div>

        {/* Right: Editor & Output */}
        <div className="flex-1 flex flex-col bg-[#1A1A1A]">
          <div className="flex-1 p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <select
                value={languageId}
                onChange={(e) => {
                  setLanguageId(Number(e.target.value));
                  setLanguageName(e.target.options[e.target.selectedIndex].text.toLowerCase());
                }}
                className="bg-[#0D0D0D] border border-[#2A2A2A] text-xs font-bold px-3 py-1.5 rounded-md outline-none focus:border-[#60A5FA]"
              >
                <option value={63}>JavaScript</option>
                <option value={71}>Python 3</option>
                <option value={62}>Java</option>
                <option value={54}>C++</option>
              </select>

              <div className="flex gap-2">
                <button
                  onClick={handleRun}
                  disabled={isRunning}
                  className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] border border-[#2A2A2A] text-xs font-bold rounded-md hover:bg-[#252525] disabled:opacity-50 transition-colors"
                >
                  <Play size={14} />
                  {isRunning ? 'Running...' : 'Run Code'}
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-4 py-2 bg-[#60A5FA] text-black text-xs font-bold rounded-md hover:bg-opacity-90 disabled:opacity-50 transition-colors"
                >
                  <Send size={14} />
                  {isSubmitting ? 'Submitting...' : 'Final Submit'}
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={languageName}
                onWarning={handleWarning}
              />
            </div>
          </div>

          {/* Output Panel */}
          <div className="h-48 border-t border-[#2A2A2A] bg-[#0D0D0D] flex flex-col">
            <div className="px-4 py-2 border-b border-[#2A2A2A] flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-[#9CA3AF] tracking-widest">Output / Console</span>
              <button onClick={() => setOutput(null)} className="text-[10px] text-[#9CA3AF] hover:text-white">Clear</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
              {output ? (
                <div className="space-y-2">
                  {output.statusId === 3 ? (
                    <div className="text-[#22C55E]">✓ SUCCESS</div>
                  ) : output.statusId ? (
                    <div className="text-[#EF4444]">✗ {output.statusDesc}</div>
                  ) : null}
                  
                  {output.stdout && (
                    <div className="space-y-1">
                      <p className="text-[#9CA3AF]">STDOUT:</p>
                      <pre className="whitespace-pre-wrap">{output.stdout}</pre>
                    </div>
                  )}
                  {output.stderr && (
                    <div className="space-y-1">
                      <p className="text-[#EF4444]">STDERR:</p>
                      <pre className="text-[#EF4444] whitespace-pre-wrap">{output.stderr}</pre>
                    </div>
                  )}
                  {output.testResults && (
                    <div className="space-y-1">
                      <p className="text-[#9CA3AF]">Test Results:</p>
                      {output.testResults.map((r, i) => (
                        <div key={i} className={r.passed ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                          Test Case {r.testCase}: {r.passed ? 'Passed' : `Failed (${r.status})`}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[#4B5563] italic">Run your code to see output here...</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Warning Modal */}
      <AnimatePresence>
        {showWarningModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="max-w-md w-full bg-[#1A1A1A] p-8 rounded-3xl border-2 border-[#EF4444] text-center space-y-6"
            >
              <div className="w-16 h-16 bg-[#EF4444]/20 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle size={32} className="text-[#EF4444]" />
              </div>
              <div>
                <h2 className="text-2xl font-black uppercase tracking-tighter text-[#EF4444] mb-2">Anti-Cheat Warning</h2>
                <p className="text-[#9CA3AF]">
                  {lastWarningType === 'tab_switch' ? 'Tab switching detected.' : 
                   lastWarningType === 'paste_attempt' ? 'Pasting code is strictly prohibited.' :
                   lastWarningType === 'window_blur' ? 'Window focus lost.' :
                   'DevTools attempt detected.'}
                </p>
                <p className="mt-4 text-sm font-bold">Warning {warningCount} of 3</p>
                {warningCount === 2 && <p className="text-[#F59E0B] mt-2">Timer frozen for 30 seconds.</p>}
                {warningCount >= 3 && <p className="text-[#EF4444] mt-2 font-black">DISQUALIFIED</p>}
              </div>
              {warningCount < 3 && (
                <button
                  onClick={() => setShowWarningModal(false)}
                  className="w-full py-3 bg-[#EF4444] text-white font-bold rounded-lg hover:bg-opacity-90 transition-colors"
                >
                  I Understand
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
