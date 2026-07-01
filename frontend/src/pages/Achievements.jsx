import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';
import {
    Trophy, Heart, Target, Lock, AlertCircle, CheckCircle, Loader2, ArrowRight, BellRing, X
} from 'lucide-react';
import socket from '../socket';

const Achievements = () => {
    const { user } = useAuth();
    const { lang } = useLanguage();
    const t = translations[lang];

    const badgesData = [
        { key: 'Scout', label: 'FIRST RESPONDER', desc: 'Complete your first 5 rescues', emoji: '🐕', requirement: 5 },
        { key: 'Guardian', label: 'STREET GUARDIAN', desc: 'Complete 10 successful rescues', emoji: '🐕‍🦺', requirement: 10 },
        { key: 'Hero', label: 'RESCUE HERO', desc: 'Complete 20 successful rescues', emoji: '🏅', requirement: 20 },
        { key: 'Leader', label: 'PACK LEADER', desc: 'Complete 30 successful rescues', emoji: '🏆', requirement: 30 },
        { key: 'Legend', label: 'STREET LEGEND', desc: 'Complete 50 successful rescues', emoji: '👑', requirement: 50 },
        { key: 'Angel', label: 'GUARDIAN ANGEL', desc: 'Complete 100 successful rescues', emoji: '😇', requirement: 100 },
        { key: 'Specialist', label: 'SPECIAL CARE HERO', desc: 'Complete a critical Special Care mission', emoji: '🚨', requirement: 0 },
    ];

    const roadmapData = [
        { id: 1, title: 'FIRST RESPONDER', goal: 5 },
        { id: 2, title: 'STREET GUARDIAN', goal: 10 },
        { id: 3, title: 'RESCUE HERO', goal: 20 },
        { id: 4, title: 'PACK LEADER', goal: 30 },
        { id: 5, title: 'STREET LEGEND', goal: 50 },
        { id: 6, title: 'GUARDIAN ANGEL', goal: 100 },
    ];

    const currentRescues = user?.rescuesCount || 0;
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });
    const { refreshUser } = useAuth();

    // Auto-dismiss popup message
    useEffect(() => {
        if (message.text) {
            const timer = setTimeout(() => {
                setMessage({ type: '', text: '' });
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [message]);

    // Socket listeners for real-time updates
    useEffect(() => {
        if (!user?._id) return;

        const handleAchievement = (data) => {
            setMessage({ type: 'success', text: data.message });
            refreshUser();
        };

        const handleMissionAssigned = () => {
            // Just refresh to be safe if a mission is assigned/updated
            refreshUser();
        };

        socket.on('achievement_unlocked', handleAchievement);
        socket.on('mission_assigned', handleMissionAssigned);

        return () => {
            socket.off('achievement_unlocked', handleAchievement);
            socket.off('mission_assigned', handleMissionAssigned);
        };
    }, [user?._id, refreshUser]);

    const handleApplyTeamLead = async () => {
        try {
            setLoading(true);
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            await axios.put('http://localhost:5000/api/auth/request-promotion', {}, config);
            setMessage({ type: 'success', text: 'Application sent to Admin successfully!' });
            refreshUser();
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to submit application.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAF8] font-body flex flex-col relative overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="w-full px-4 lg:px-12 pb-12 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-16 mt-1 mb-8 pt-1.5">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-none">
                                Achievements
                            </h1>
                            <div className="flex items-center gap-1.5 mt-1">
                                <p className="text-[#82B882] text-[9px] font-black uppercase tracking-wider">
                                    Operator Status: <span className="text-[#1B3D1B]">{currentRescues} Rescues</span>
                                </p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">
                                    Rank Tracking
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {user?.role === 'volunteer' && currentRescues >= 100 && (
                            <button
                                onClick={handleApplyTeamLead}
                                disabled={user?.promotionRequested || loading}
                                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${user?.promotionRequested ? 'bg-[#E8F5E9] text-[#2D6B2D] border border-[#C8DCC8] opacity-80 cursor-not-allowed' : 'bg-[#1B3D1B] text-white hover:bg-black shadow-md hover:shadow-lg'}`}
                            >
                                {loading && <Loader2 size={14} className="animate-spin" />}
                                {!loading && user?.promotionRequested ? 'Application Under Review' : 'Apply for Team Lead Role'}
                                {!loading && !user?.promotionRequested && <ArrowRight size={14} />}
                            </button>
                        )}
                        <div className="text-[#2D6B2D] opacity-60">
                            <Trophy size={20} />
                        </div>
                    </div>
                </div>

                {/* Global Toast Message */}
                {message.text && (
                    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-md animate-in slide-in-from-top-4 duration-500">
                        <div className={`p-4 rounded-2xl shadow-2xl flex items-start gap-3 text-xs font-black uppercase tracking-widest border-2 bg-white ${message.type === 'success' ? 'text-[#2D6B2D] border-[#C8DCC8]' : 'text-rose-600 border-rose-200'}`}>
                            <div className={`p-2 rounded-xl h-10 w-10 flex items-center justify-center shrink-0 ${message.type === 'success' ? 'bg-[#F5F8F5] text-[#2D6B2D]' : 'bg-rose-50 text-rose-600'}`}>
                                {message.type === 'success' ? <Trophy className="" size={20} /> : <AlertCircle size={20} />}
                            </div>
                            <div className="flex-1 pt-1">
                                <p className="text-[10px] opacity-60 mb-0.5">{message.type === 'success' ? 'SYSTEM NOTIFICATION' : 'TRANSMISSION ERROR'}</p>
                                <p className="text-[11px] leading-tight text-[#1B3D1B]">{message.text}</p>
                            </div>
                            <button onClick={() => setMessage({ text: '', type: '' })} className="p-1 hover:bg-gray-100 rounded-lg transition-colors"><X size={14} /></button>
                        </div>
                    </div>
                )}

                {/* BADGES GRID */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
                    {badgesData.map((badge, i) => {
                        const isUnlocked = (badge.requirement > 0 && currentRescues >= badge.requirement) || user?.badges?.includes(badge.key);
                        return (
                            <div key={i} className={`relative bg-white rounded-xl p-4 border border-[#C8DCC8]/30 shadow-sm flex flex-col items-center text-center overflow-hidden transition-all duration-300 ${!isUnlocked ? 'bg-gray-50/50' : 'hover:border-[#2D6B2D] hover:shadow-md'}`}>
                                {!isUnlocked && (
                                    <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                                        <Lock size={14} className="text-[#82B882]" />
                                    </div>
                                )}
                                <div className={`text-3xl mb-3 transform transition-transform ${isUnlocked ? 'scale-110' : 'filter grayscale opacity-30 shadow-none'}`}>
                                    {badge.emoji}
                                </div>
                                <h3 className={`text-[8px] font-black text-[#1B3D1B] uppercase tracking-widest mb-1 ${!isUnlocked && 'opacity-30'}`}>
                                    {badge.label}
                                </h3>
                                <p className={`text-[7px] font-bold text-[#82B882] leading-tight ${!isUnlocked && 'opacity-30'}`}>
                                    {badge.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* ROADMAP SECTION */}
                <div className="bg-white rounded-2xl border border-[#C8DCC8]/30 p-6 shadow-sm overflow-hidden relative">
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-[#F5F8F5] rounded-xl flex items-center justify-center text-[#2D6B2D] border border-[#C8DCC8]/30 shrink-0">
                                <Target size={18} />
                            </div>
                            <div>
                                <h2 className="text-sm font-black text-[#1B3D1B] uppercase tracking-tight">Deployment Roadmap</h2>
                                <p className="text-[9px] font-bold text-[#82B882] uppercase tracking-widest">Operational Milestones</p>
                            </div>
                        </div>
                        <div className="bg-[#1B3D1B] px-4 py-2 rounded-xl text-white shadow-sm flex flex-col items-end">
                            <p className="text-[7px] font-black uppercase tracking-widest opacity-60">Success Rate</p>
                            <p className="text-xs font-black tracking-tight">{currentRescues} TOTAL</p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {roadmapData.map((milestone) => {
                            const isAchieved = currentRescues >= milestone.goal;
                            const progress = Math.min(100, (currentRescues / milestone.goal) * 100);

                            return (
                                <div key={milestone.id} className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-6 ${isAchieved ? 'bg-[#F8FAF8] border-[#E8F5E9]' : 'bg-white border-[#F5F5F5] border-dashed'}`}>
                                    <div className="flex items-center gap-3 w-48 shrink-0">
                                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-black shrink-0 text-[10px] ${isAchieved ? 'bg-[#2D6B2D] text-white shadow-sm' : 'bg-[#F1F5F1] text-[#A0B0A0]'}`}>
                                            {isAchieved ? <Heart size={14} fill="currentColor" /> : milestone.id}
                                        </div>
                                        <div className="min-w-0">
                                            <p className={`text-[10px] font-black uppercase tracking-tight truncate ${isAchieved ? 'text-[#1B3D1B]' : 'text-[#A0B0A0]'}`}>{milestone.title}</p>
                                            <p className="text-[8px] font-black text-[#82B882] uppercase tracking-tighter">Goal: {milestone.goal}</p>
                                        </div>
                                    </div>

                                    <div className="flex-1 h-3 bg-[#F1F5F1] rounded-full relative overflow-hidden p-0.5">
                                        <div
                                            className={`h-full transition-all duration-1000 ease-out rounded-full relative ${isAchieved ? 'bg-gradient-to-r from-[#2D6B2D] to-[#1B3D1B]' : 'bg-gradient-to-r from-amber-400 to-amber-600'}`}
                                            style={{ width: `${isAchieved ? 100 : progress}%` }}
                                        >
                                            {!isAchieved && progress > 10 && (
                                                <div className="absolute inset-0 bg-white/20 animate-shimmer" style={{ backgroundSize: '200% 100%' }}></div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="shrink-0 min-w-[80px] text-right">
                                        {isAchieved ? (
                                            <span className="text-[#2D6B2D] text-[8px] font-black uppercase tracking-widest">COMPLETE</span>
                                        ) : (
                                            <span className="text-[#82B882] text-[8px] font-black uppercase tracking-widest">
                                                -{milestone.goal - currentRescues} Unit
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Achievements;
