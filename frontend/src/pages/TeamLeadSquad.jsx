import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Shield, Users, Activity, Target, MessageCircle,
    MapPin, Star, BadgeCheck, Zap, ArrowUpRight, ArrowLeft, Search, User, CheckCircle, Clock, RefreshCw
} from 'lucide-react';
import socket from '../socket';

const TeamLeadSquad = () => {
    const { user } = useAuth();
    const [squad, setSquad] = useState(null);
    const [zoneVolunteers, setZoneVolunteers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [searchTerm, setSearchTerm] = useState('');

    const fetchData = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const [squadRes, volunteersRes] = await Promise.all([
                axios.get('http://localhost:5000/api/squads/my-squad', config),
                axios.get('http://localhost:5000/api/auth/zone-volunteers', config)
            ]);
            setSquad(squadRes.data);
            setZoneVolunteers(volunteersRes.data);
            socket.emit('get_online_users');
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        socket.on('online_users_list', (userIds) => {
            const strings = (userIds || []).map(id => id.toString());
            setOnlineUsers(new Set(strings));
        });

        socket.on('user_status_update', ({ userId, status }) => {
            if (!userId) return;
            const strId = userId.toString();
            setOnlineUsers(prev => {
                const next = new Set(prev);
                if (status === 'online') next.add(strId);
                else next.delete(strId);
                return next;
            });
        });

        return () => {
            socket.off('online_users_list');
            socket.off('user_status_update');
        };
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center h-screen bg-[#F8FAF8]">
            <div className="h-8 w-8 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    const isOnline = (id) => id && onlineUsers.has(id.toString());

    const membersList = (() => {
        let list = [...(squad?.members || zoneVolunteers)];
        // Ensure Commander is in the list
        if (squad?.leader && !list.find(m => m._id.toString() === squad.leader._id.toString())) {
            list.unshift(squad.leader);
        } else if (user && !list.find(m => m._id.toString() === user._id.toString())) {
            list.unshift({ ...user, role: 'team_lead' });
        }

        // Sort: Online first
        list.sort((a, b) => {
            const aOnline = isOnline(a._id);
            const bOnline = isOnline(b._id);
            if (aOnline && !bOnline) return -1;
            if (!aOnline && bOnline) return 1;
            return 0;
        });

        if (!searchTerm) return list;
        return list.filter(m =>
            m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (m.zone || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
    })();

    const stats = {
        total: membersList.length,
        online: membersList.filter(m => isOnline(m._id)).length,
        offline: membersList.filter(m => !isOnline(m._id)).length
    };

    return (
        <div className="min-h-screen bg-[#F8FAF8] font-body flex flex-col relative overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="w-full px-2 lg:px-6 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-14 mt-2 mb-4">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                My Squad
                            </h1>
                            <div className="flex items-center gap-1.5">
                                <p className="text-[#82B882] text-[8px] font-black uppercase tracking-wider">
                                    Sector Monitoring: <span className="text-[#1B3D1B]">{user.zone || 'Alfa'}</span>
                                </p>
                                <span className="px-1.5 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[8px] font-black uppercase rounded-md tracking-wider">
                                    Active
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={() => socket.emit('get_online_users')}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all h-10 border border-emerald-100"
                        >
                            <RefreshCw size={14} className="" />
                            Sync Status
                        </button>
                        <button onClick={fetchData} className="p-2 bg-white border border-[#C8DCC8] rounded-xl text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm h-10">
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {/* Compact Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm flex items-center gap-4 group hover:shadow-md transition-all">
                        <div className="p-2 rounded-lg bg-white text-blue-600 shadow-sm shrink-0">
                            <Users size={22} />
                        </div>
                        <div>
                            <p className="text-[7px] font-black uppercase text-blue-600/60 tracking-widest mb-0.5">Total Members</p>
                            <p className="text-lg font-black text-[#1B3D1B] leading-none">{stats.total}</p>
                        </div>
                    </div>
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 shadow-sm flex items-center gap-4 group hover:shadow-md transition-all">
                        <div className="p-2 rounded-lg bg-white text-emerald-600 shadow-sm shrink-0">
                            <Activity size={22} />
                        </div>
                        <div>
                            <p className="text-[7px] font-black uppercase text-emerald-600/60 tracking-widest mb-0.5">Online</p>
                            <p className="text-lg font-black text-[#1B3D1B] leading-none">{stats.online}</p>
                        </div>
                    </div>
                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 shadow-sm flex items-center gap-4 group hover:shadow-md transition-all">
                        <div className="p-2 rounded-lg bg-white text-amber-600 shadow-sm shrink-0">
                            <Clock size={22} />
                        </div>
                        <div>
                            <p className="text-[7px] font-black uppercase text-amber-600/60 tracking-widest mb-0.5">Offline</p>
                            <p className="text-lg font-black text-[#1B3D1B] leading-none">{stats.offline}</p>
                        </div>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="relative group mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={14} />
                    <input
                        type="text"
                        placeholder="Search members..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-6 py-3 bg-white border border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] transition-all font-bold text-[#1B3D1B] text-xs shadow-sm placeholder:text-[#C8DCC8]"
                    />
                </div>

                {/* Squad List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {membersList.length > 0 ? (
                        membersList.map((member) => (
                            <div key={member._id} className="bg-white border border-[#C8DCC8]/40 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-[#2D6B2D] hover:shadow-md transition-all group relative animate-in slide-in-from-bottom-2 duration-300">
                                <div className="flex items-center gap-4 min-w-0 flex-1">
                                    <div className="relative shrink-0">
                                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center font-black text-xs border ${isOnline(member._id) ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-gray-50 border-gray-100 text-gray-400'}`}>
                                            {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                        </div>
                                        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${isOnline(member._id) ? 'bg-[#10B981]' : 'bg-gray-300'}`}></div>
                                    </div>
                                    <div className="truncate">
                                        <h3 className="text-sm font-black text-[#1B3D1B] uppercase tracking-tight group-hover:text-[#2D6B2D] transition-colors truncate">
                                            {member.name}
                                        </h3>
                                        <p className="text-[8px] font-black uppercase text-[#82B882] tracking-widest mt-0.5">
                                            {member.role === 'team_lead' ? 'Team Lead' : 'Field Operative'} • {member.zone || 'Alfa'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 shrink-0">
                                    <div className="hidden sm:flex flex-col items-end">
                                        <p className="text-xs font-black text-[#1B3D1B] tracking-tighter leading-none">{member.rescuesCount || 0}</p>
                                        <p className="text-[6px] font-black uppercase text-[#82B882] tracking-widest">Missions</p>
                                    </div>
                                    <span className={`px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest border ${isOnline(member._id)
                                        ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                                        : 'bg-gray-50 border-gray-100 text-gray-400'
                                        }`}>
                                        {isOnline(member._id) ? 'Online' : 'Offline'}
                                    </span>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full bg-white border border-dashed border-[#C8DCC8] rounded-2xl p-20 text-center shadow-sm">
                            <Shield className="mx-auto text-[#C8DCC8] mb-4 opacity-40" size={40} />
                            <p className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">No sector personnel indexed...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TeamLeadSquad;
