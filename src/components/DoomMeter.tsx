import React from 'react';
import { useTasks } from '../context/TaskContext';
import { calculateDoomScore } from '../lib/taskEngine';
import { Shield, ShieldAlert, Award, Clock } from 'lucide-react';

export default function DoomMeter() {
  const { state } = useTasks();
  const activeTasks = state.tasks.filter(t => t.status !== 'completed' && t.status !== 'overdue');

  if (activeTasks.length === 0) {
    return (
      <div className="bg-[#12121A] border border-[#2A2A3A] p-6 rounded-2xl flex flex-col items-center justify-center text-center space-y-3">
        <div className="p-3 bg-emerald-500/10 rounded-full text-emerald-400">
          <Award className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-lg font-semibold font-display">All Cleared! No Impending Doom</h3>
          <p className="text-gray-400 text-sm max-w-sm mt-1">Ready to tackle more challenges? Add a task below to let LifeSaver AI customize a sprint playbook for you.</p>
        </div>
      </div>
    );
  }

  // Calculate sum of doom scores
  const totalDoom = activeTasks.reduce((acc, t) => acc + calculateDoomScore(t), 0);
  const rawAvgDoom = Math.round(totalDoom / activeTasks.length);
  // Ensure we display nicely between 0 and 100
  const avgDoom = Math.min(100, Math.max(0, rawAvgDoom));

  const rescueCount = activeTasks.filter(t => t.mode === 'rescue').length;
  const watchCount = activeTasks.filter(t => t.mode === 'watch').length;
  const plannerCount = activeTasks.filter(t => t.mode === 'planner').length;

  // Visual Styling for Doom Level
  let ratingLabel = "🟢 SYSTEM NOMINAL";
  let barColor = "bg-emerald-500";
  let alertBg = "from-emerald-950/20 to-transparent border-emerald-500/30 text-emerald-400";
  let statusIcon = <Shield className="w-5 h-5" />;

  if (avgDoom > 75) {
    ratingLabel = "🚨 CRITICAL BREACH RISK";
    barColor = "bg-red-500 animate-pulse";
    alertBg = "from-red-950/40 via-[#1A0C0C]/40 to-transparent border-red-500/30 text-red-400";
    statusIcon = <ShieldAlert className="w-5 h-5 animate-bounce" />;
  } else if (avgDoom > 40) {
    ratingLabel = "🟡 DISTURBED WARNING STATE";
    barColor = "bg-amber-500";
    alertBg = "from-amber-950/20 to-transparent border-amber-500/30 text-amber-400";
    statusIcon = <Clock className="w-5 h-5" />;
  }

  return (
    <div className={`p-6 rounded-2xl bg-gradient-to-r ${alertBg} border backdrop-blur-md transition-all duration-300 relative overflow-hidden`} id="lifesaver-doom-section">
      {avgDoom > 75 && (
        <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none" />
      )}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-2">
        <div className="flex items-center gap-2">
          {statusIcon}
          <span className="text-xs font-mono font-bold tracking-widest uppercase">{ratingLabel}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-display font-bold font-mono text-white">{avgDoom}%</span>
          <span className="text-xs text-gray-400 uppercase font-mono">DOOM METER</span>
        </div>
      </div>

      {/* Bar container */}
      <div className="w-full h-3 bg-[#1C1C28] rounded-full overflow-hidden border border-[#2A2A3A]">
        <div 
          className={`h-full ${barColor} transition-all duration-1000 ease-out`}
          style={{ width: `${avgDoom}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4 text-center">
        <div className="bg-[#12121A]/80 border border-emerald-500/10 p-2.5 rounded-xl">
          <span className="block text-xl font-bold font-mono text-emerald-400">{plannerCount}</span>
          <span className="text-[10px] text-gray-400 uppercase tracking-widest">Planner Mode</span>
        </div>
        <div className="bg-[#12121A]/80 border border-amber-500/10 p-2.5 rounded-xl">
          <span className="block text-xl font-bold font-mono text-amber-400">{watchCount}</span>
          <span className="text-[10px] text-gray-400 uppercase tracking-widest">Watch Mode</span>
        </div>
        <div className="bg-[#12121A]/80 border border-red-500/10 p-2.5 rounded-xl">
          <span className="block text-xl font-bold font-mono text-red-400">{rescueCount}</span>
          <span className="text-[10px] text-gray-400 uppercase tracking-widest">Rescue Mode</span>
        </div>
      </div>
    </div>
  );
}
