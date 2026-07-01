import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Activity, Shield, MapPin,
    CheckCircle, Radio, Clock, AlertCircle,
    User, HeartPulse
} from 'lucide-react';
import socket from '../socket';

const MissionMonitor = () => {
    const { user } = useAuth();
    const [monitoredMissions, setMonitoredMissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [onlineUsersCount, setOnlineUsersCount] = useState(0);

    const fetchData = async () => {
        try {
            setLoading(true);
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const res = await axios.get('http://localhost:5000/api/complaints/special-care', config);

            // For now, we mix both pending and in-progress special care missions for full situational awareness
            // Or filtered only for the current user's active missions if needed, but "Monitoring" implies broader oversight.
            setMonitoredMissions(res.data || []);

            // Refresh presence
            socket.emit('get_online_users');
        } catch (err) {
            console.error('Failed to sync monitor:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // 30s auto-sync

        // Presence Listeners
        socket.on('online_users_list', (userIds) => {
            setOnlineUsersCount(userIds.length);
        });

        socket.on('user_status_update', () => {
            // Re-request full list to be sure on count
            socket.emit('get_online_users');
        });

        return () => {
            clearInterval(interval);
            socket.off('online_users_list');
            socket.off('user_status_update');
        };
    }, []);

    if (loading && monitoredMissions.length === 0) return (
        <div className="flex flex-col justify-center items-center h-full min-h-[400px] bg-[#F8FAF8] font-body">
            <div className="h-10 w-10 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="text-[#2D6B2D] text-[10px] font-black uppercase tracking-[0.4em] flex items-center gap-2">
                <HeartPulse size={18} className="" />
                Initializing Pulse Sync...
            </p>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAF8] pb-12 px-0 font-body selection:bg-emerald-100">
            <div className="w-full px-5 lg:px-8 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-12 mt-1 mb-8">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#1B3D1B] text-white rounded-xl">
                            <Activity size={20} className="" />
                        </div>
                        <div className="flex flex-col">
                            <h1 className="text-xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                Complaint Monitoring
                            </h1>
                            <p className="text-[#82B882] text-[9px] font-black uppercase tracking-widest mt-0.5">
                                High-Priority Stream • Real-Time Pulse
                            </p>
                        </div>
                    </div>
                </div>

                {/* Tracking View */}
                <div className="w-full">

                    {/* Active Missions Log */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between px-2">
                            <h2 className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">Active Pulse Stream</h2>
                            <div className="flex items-center gap-1.5 opacity-60">
                                <div className="h-1 w-1 bg-green-500 rounded-full"></div>
                                <span className="text-[7px] font-black uppercase tracking-widest">Live Node Sync</span>
                            </div>
                        </div>

                        {monitoredMissions.length === 0 ? (
                            <div className="bg-white border border-dashed border-[#C8DCC8] rounded-[1.5rem] p-12 text-center">
                                <Shield className="mx-auto text-[#C8DCC8] mb-3 opacity-50" size={32} />
                                <p className="text-[9px] font-black text-[#1B3D1B] uppercase tracking-widest">Zero escalated threats detected</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {monitoredMissions.sort((a, b) => {
                                    const getWeight = (s) => (s === 'Pending' ? 0 : s === 'In Progress' ? 1 : 2);
                                    const weightA = getWeight(a.status);
                                    const weightB = getWeight(b.status);
                                    if (weightA !== weightB) return weightA - weightB;
                                    return new Date(b.createdAt) - new Date(a.createdAt);
                                }).map((mission) => (
                                    <div key={mission._id} className="bg-white border border-[#C8DCC8]/40 rounded-[1rem] p-4 hover:shadow-md hover:border-[#2D6B2D]/30 transition-all group overflow-hidden relative h-full">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 h-full">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className={`px-1.5 py-0.5 text-[7px] font-black rounded uppercase tracking-widest border ${mission.status === 'Pending' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                                                        {mission.status}
                                                    </span>
                                                    <span className="text-[9px] font-black text-[#82B882] uppercase tracking-widest">Sector: {mission.location}</span>
                                                </div>
                                                <h3 className="text-sm font-bold text-[#1B3D1B] mb-3 line-clamp-1 group-hover:text-[#2D6B2D] transition-colors uppercase tracking-tight">{mission.condition} Intervention</h3>

                                                <div className="flex items-center gap-6 mt-auto">
                                                    <div className="flex flex-col">
                                                        <span className="text-[6px] font-black text-[#82B882] uppercase tracking-widest mb-1">Jurisdiction</span>
                                                        <div className="flex items-center gap-1.5 text-[#1B3D1B] font-black text-[9px] tracking-tight">
                                                            <MapPin size={10} className="text-[#2D6B2D]" /> {mission.zone}
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[6px] font-black text-[#82B882] uppercase tracking-widest mb-1">Unit</span>
                                                        <div className="flex items-center gap-1.5 text-[#1B3D1B] font-black text-[9px] tracking-tight">
                                                            <User size={10} className="text-[#2D6B2D]" /> {mission.assignedTo?.name || 'UNASSIGNED'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MissionMonitor;
