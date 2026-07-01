import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Users, Shield, UserPlus, MapPin, Search,
    Activity, ChevronRight, X, UserCheck, RefreshCw, AlertCircle, ArrowUpRight
} from 'lucide-react';
import socket from '../socket';

const AdminSquad = () => {
    const { user } = useAuth();
    const [squads, setSquads] = useState([]);
    const [volunteers, setVolunteers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSquad, setSelectedSquad] = useState(null);
    const [assigningLead, setAssigningLead] = useState(false);
    const [viewingSquad, setViewingSquad] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [onlineUsers, setOnlineUsers] = useState(new Set());

    const fetchData = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const [squadsRes, volRes] = await Promise.all([
                axios.get('http://localhost:5000/api/squads', config),
                axios.get('http://localhost:5000/api/auth/volunteers', config)
            ]);
            setSquads(squadsRes.data);
            setVolunteers(volRes.data);

            // Refresh presence list
            socket.emit('get_online_users');
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Listen for real-time presence updates
        socket.on('online_users_list', (userIds) => {
            const strings = userIds.map(id => id.toString());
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

    const isOnline = (id) => id && onlineUsers.has(id.toString());

    const handleAssignLead = async (volunteerId) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            await axios.patch(`http://localhost:5000/api/squads/${selectedSquad._id}/assign-lead`, { userId: volunteerId }, config);
            setAssigningLead(false);
            setSelectedSquad(null);
            fetchData();
        } catch (error) {
            alert('Assignment failed');
        }
    };

    // Get IDs of Team Leads that are already commanding a squad
    const activeLeadIds = new Set(squads.filter(s => s.leader).map(s => s.leader._id));

    // Show only Team Leads that are not currently assigned to any squad
    const filteredVolunteers = volunteers.filter(v =>
        v.role === 'team_lead' &&
        !activeLeadIds.has(v._id) &&
        (v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            v.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const promotionRequests = volunteers.filter(v => v.promotionRequested === true);

    const quickPromote = async (volunteerId, zone) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            await axios.put(`http://localhost:5000/api/auth/users/${volunteerId}/promote`, { zone: zone || 'Unassigned' }, config);
            fetchData();
        } catch (error) {
            alert('Promotion failed');
        }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8]">
            <div className="h-10 w-10 border-4 border-[#1B3D1B] border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAF8] font-body flex flex-col relative overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="w-full px-2 lg:px-6 pb-12 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-14 mt-2 mb-4">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                Squad Control
                            </h1>
                            <div className="flex items-center gap-2 mt-1">
                                <p className="text-[#82B882] text-[10px] font-black uppercase tracking-wider">
                                    Welcome, <span className="text-[#1B3D1B]">{user?.name}</span>
                                </p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">
                                    System Admin
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="bg-white border border-[#C8DCC8] rounded-xl px-5 py-2 flex items-center gap-3 shadow-sm h-11">
                            <div className="p-1.5 px-2 bg-blue-50 text-blue-600 rounded-lg">
                                <Users size={16} />
                            </div>
                            <div>
                                <p className="text-[8px] font-black text-[#82B882] uppercase tracking-widest leading-none mb-0.5">Active Squads</p>
                                <p className="text-sm font-black text-[#1B3D1B] leading-none">{squads.length}</p>
                            </div>
                        </div>
                        <button onClick={fetchData} className="p-2.5 bg-white border border-[#C8DCC8] rounded-xl text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm h-11">
                            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {/* Compact Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 mt-6">
                    <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100 shadow-sm flex items-center gap-5">
                        <div className="p-3 rounded-xl bg-white text-blue-600 shadow-sm shrink-0">
                            <Users size={28} />
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase text-blue-600/60 tracking-widest mb-1">Total Squads</p>
                            <p className="text-2xl font-black text-[#1B3D1B] leading-none">{squads.length}</p>
                        </div>
                    </div>
                    <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-sm flex items-center gap-5">
                        <div className="p-3 rounded-xl bg-white text-emerald-600 shadow-sm shrink-0">
                            <Shield size={28} />
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase text-emerald-600/60 tracking-widest mb-1">Assigned Leads</p>
                            <p className="text-2xl font-black text-[#1B3D1B] leading-none">{squads.filter(s => s.leader).length}</p>
                        </div>
                    </div>
                    <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100 shadow-sm flex items-center gap-5">
                        <div className="p-3 rounded-xl bg-white text-amber-600 shadow-sm shrink-0">
                            <Activity size={28} />
                        </div>
                        <div>
                            <p className="text-[9px] font-black uppercase text-amber-600/60 tracking-widest mb-1">Pending Leads</p>
                            <p className="text-2xl font-black text-[#1B3D1B] leading-none">{squads.filter(s => !s.leader).length}</p>
                        </div>
                    </div>
                </div>

                {/* Promotion Requests Section */}
                {promotionRequests.length > 0 && (
                    <div className="mb-8">
                        <div className="flex items-center gap-2 mb-4">
                            <AlertCircle size={18} className="text-amber-500" />
                            <h2 className="text-sm font-black text-[#1B3D1B] uppercase tracking-widest">Promotion Requests</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {promotionRequests.map(vol => (
                                <div key={vol._id} className="bg-amber-50/50 border-2 border-amber-200/50 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between group hover:border-amber-400 transition-colors">
                                    {/* Content */}
                                    <div className="relative z-10 flex items-start justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white border-2 border-amber-200 rounded-xl flex items-center justify-center font-black text-amber-600 shadow-sm shrink-0">
                                                {vol.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h3 className="font-black text-[#1B3D1B] uppercase tracking-tight text-xs leading-none mb-1">{vol.name}</h3>
                                                <p className="font-bold text-amber-700/70 text-[9px] uppercase tracking-widest leading-none mb-1.5">{vol.zone}</p>
                                                <span className="bg-amber-100 text-amber-700 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md">100+ Rescues</span>
                                            </div>
                                        </div>
                                    </div>
                                    {/* Action */}
                                    <div className="mt-5 relative z-10">
                                        <button
                                            onClick={() => quickPromote(vol._id, vol.zone)}
                                            className="w-full bg-amber-500 hover:bg-amber-600 text-white shadow-lg shadow-amber-500/20 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                                        >
                                            Promote to Commander <ArrowUpRight size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Search Bar */}
                <div className="relative group mb-8">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="Search squads or commanders..."
                        className="w-full pl-12 pr-6 py-3.5 bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] transition-all font-bold text-[#1B3D1B] text-sm shadow-sm placeholder:text-[#82B882]/70 focus:ring-4 focus:ring-[#2D6B2D]/10"
                    />
                </div>

                {/* Team Leaders Section */}
                <div className="mb-4 flex items-center justify-between gap-3 mt-8">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <Shield size={16} />
                        </div>
                        <h2 className="text-sm font-black text-[#1B3D1B] uppercase tracking-widest">Active Team Leaders</h2>
                    </div>

                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                    {squads.filter(s => s.leader).length > 0 ? (
                        squads.filter(s => s.leader).map((squad) => (
                            <div key={squad._id} className="bg-white border-2 border-[#10B981]/40 rounded-2xl p-5 flex items-center justify-between gap-5 hover:border-[#10B981] hover:shadow-lg transition-all group relative animate-in slide-in-from-bottom-2 duration-300">
                                <div className="flex items-center gap-5 min-w-0 flex-1">
                                    <div className="relative shrink-0">
                                        <div className={`h-12 w-12 rounded-xl border-2 flex items-center justify-center font-black text-lg transition-all ${isOnline(squad.leader._id) ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-gray-50 border-gray-200 text-gray-400'}`}>
                                            {squad.leader.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${isOnline(squad.leader._id) ? 'bg-[#10B981]' : 'bg-gray-300'}`}></div>
                                    </div>
                                    <div className="truncate">
                                        <h3 className="text-base font-black text-[#1B3D1B] uppercase tracking-tight group-hover:text-[#2D6B2D] transition-colors truncate mb-0.5">
                                            {squad.leader.name}
                                        </h3>
                                        <p className="text-[10px] font-black uppercase text-[#82B882] tracking-widest mt-1">
                                            TEAM LEADER • {squad.name}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-5 shrink-0">
                                    <div className="hidden sm:flex flex-col items-end">
                                        <p className="text-[11px] font-black text-[#1B3D1B] uppercase tracking-tight truncate max-w-[100px] text-right">
                                            {squad.leader.email}
                                        </p>
                                        <p className="text-[8px] font-black uppercase text-[#82B882] tracking-widest mt-0.5">{squad.members.length} UNITS</p>
                                    </div>
                                    <button
                                        onClick={() => setViewingSquad(squad)}
                                        className="px-5 py-2.5 rounded-xl bg-[#1B3D1B] text-white text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-black transition-all active:scale-95 flex items-center gap-2"
                                    >
                                        <Users size={14} />
                                        VIEW SQUAD
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full bg-white border border-dashed border-[#C8DCC8] rounded-2xl p-10 text-center shadow-sm">
                            <p className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">No active Team Leaders found</p>
                        </div>
                    )}
                </div>


            </div>

            {
                assigningLead && selectedSquad && (
                    <div className="fixed inset-0 z-[100] bg-[#1B3D1B]/40 backdrop-blur-md flex items-center justify-center p-4">
                        <div className="bg-white rounded-[2rem] w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border-2 border-[#C8DCC8]">
                            <div className="p-6 border-b-2 border-[#F8FAF8] flex items-center justify-between">
                                <div>
                                    <h3 className="text-base font-black text-[#1B3D1B] uppercase tracking-tighter">Appoint Commander</h3>
                                    <p className="text-[10px] font-bold text-[#82B882] uppercase tracking-widest mt-0.5">Zone Unit Roster: {selectedSquad.zone}</p>
                                </div>
                                <button onClick={() => setAssigningLead(false)} className="p-2.5 bg-[#F8FAF8] rounded-xl hover:bg-rose-50 text-[#82B882] hover:text-rose-500 transition-all"><X size={18} /></button>
                            </div>

                            <div className="p-5 bg-[#F8FAF8] border-b-2 border-[#F8FAF8]">
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882]" size={16} />
                                    <input
                                        type="text"
                                        placeholder="SEARCH UNITS..."
                                        className="w-full bg-white border-2 border-[#C8DCC8] rounded-xl py-2.5 pl-11 pr-4 font-black text-xs text-[#1B3D1B] placeholder:text-gray-400 focus:outline-none focus:border-[#2D6B2D] transition-all uppercase tracking-widest shadow-sm focus:ring-4 focus:ring-[#2D6B2D]/10"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                                <div className="space-y-3">
                                    {filteredVolunteers.length > 0 ? (
                                        filteredVolunteers.map(vol => (
                                            <div
                                                key={vol._id}
                                                className="p-4 bg-white border-2 border-[#F8FAF8] hover:border-[#2D6B2D] rounded-2xl transition-all cursor-pointer flex items-center justify-between group shadow-sm hover:shadow-md"
                                                onClick={() => handleAssignLead(vol._id)}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="relative">
                                                        <div className={`w-10 h-10 border rounded-xl flex items-center justify-center font-black text-sm transition-all shadow-sm ${isOnline(vol._id) ? 'bg-[#F8FAF8] text-[#2D6B2D] border-[#C8DCC8]/50' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                                            {vol.name.charAt(0)}
                                                        </div>
                                                        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${isOnline(vol._id) ? 'bg-[#10B981]' : 'bg-gray-300'}`}></div>
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-[#1B3D1B] uppercase tracking-tight text-xs mb-0.5">{vol.name}</p>
                                                        <p className="text-[9px] font-bold text-[#82B882] uppercase tracking-widest line-clamp-1">{vol.email}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <div className="text-right">
                                                        <p className="text-[10px] font-black text-[#2D6B2D] leading-none mb-0.5">{vol.rescuesCount}</p>
                                                        <p className="text-[7px] font-black text-[#82B882] uppercase tracking-widest">SECURED</p>
                                                    </div>
                                                    <ChevronRight className="text-[#C8DCC8] group-hover:text-[#2D6B2D] transition-transform group-hover:translate-x-1" size={18} />
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-10 text-center opacity-40">
                                            <p className="font-black text-[8px] uppercase tracking-widest">No matching units found</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {
                viewingSquad && (
                    <div className="fixed inset-0 z-[100] bg-[#1B3D1B]/40 backdrop-blur-md flex items-center justify-center p-4">
                        <div className="bg-white rounded-[2rem] w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl border-2 border-[#C8DCC8] overflow-hidden">
                            <div className="p-6 border-b-2 border-[#F8FAF8] flex items-center justify-between bg-gradient-to-r from-white to-[#F5F8F5]/50">
                                <div>
                                    <h3 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tighter">{viewingSquad.name}</h3>
                                    <p className="text-[10px] font-black text-[#82B882] uppercase tracking-widest mt-1">Zone: {viewingSquad.zone}</p>
                                </div>
                                <button onClick={() => setViewingSquad(null)} className="p-2.5 bg-white border border-[#C8DCC8] rounded-xl hover:bg-rose-50 text-[#82B882] hover:text-rose-500 hover:border-rose-200 transition-all"><X size={18} /></button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-[#F8FAF8]">
                                <div className="mb-6">
                                    <h4 className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] mb-3">Squad Commander</h4>
                                    {viewingSquad.leader ? (
                                        <div className="p-5 bg-white border-2 border-emerald-100 rounded-2xl flex items-center justify-between shadow-sm relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-50 rounded-bl-full pointer-events-none -mr-4 -mt-4"></div>
                                            <div className="flex items-center gap-4 relative z-10">
                                                <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center font-black text-lg shadow-sm border border-emerald-200">
                                                    {viewingSquad.leader.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-black text-[#1B3D1B] uppercase tracking-tight mb-0.5 text-sm">{viewingSquad.leader.name}</p>
                                                        <Shield size={14} className="text-emerald-500" />
                                                    </div>
                                                    <p className="text-[10px] font-bold text-[#82B882] tracking-widest line-clamp-1">{viewingSquad.leader.email}</p>
                                                </div>
                                            </div>
                                            <div className="text-right relative z-10">
                                                <p className="text-sm font-black text-emerald-600 leading-none mb-1">{viewingSquad.leader.rescuesCount}</p>
                                                <p className="text-[8px] font-black text-emerald-600/60 uppercase tracking-widest">Rescues</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-5 bg-white border border-dashed border-[#C8DCC8] rounded-2xl text-center text-[#82B882] text-[10px] font-black uppercase tracking-widest">
                                            VACANT COMMANDER POSITION
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <h4 className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] mb-3">Unit Roster ({viewingSquad.members.length})</h4>
                                    <div className="space-y-3">
                                        {viewingSquad.members.length > 0 ? (
                                            viewingSquad.members.map(member => {
                                                const isLeader = viewingSquad.leader && viewingSquad.leader._id === member._id;
                                                return (
                                                    <div
                                                        key={member._id}
                                                        className="p-4 bg-white border border-[#C8DCC8]/50 rounded-2xl flex items-center justify-between shadow-sm"
                                                    >
                                                        <div className="flex items-center gap-4">
                                                            <div className="relative">
                                                                <div className={`w-10 h-10 border rounded-xl flex items-center justify-center font-black text-sm transition-all ${isOnline(member._id) ? 'bg-[#F5F8F5] text-[#2D6B2D] border-[#C8DCC8]/30' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                                                    {member.name.charAt(0)}
                                                                </div>
                                                                <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${isOnline(member._id) ? 'bg-[#10B981]' : 'bg-gray-300'}`}></div>
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <p className="font-black text-[#1B3D1B] uppercase tracking-tight text-xs mb-0.5">{member.name}</p>
                                                                    {isLeader && <span className="bg-emerald-100 text-emerald-700 text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-widest">LEAD</span>}
                                                                </div>
                                                                <p className="text-[9px] font-bold text-[#82B882] tracking-widest line-clamp-1">{member.email}</p>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-[11px] font-black text-[#1B3D1B] leading-none mb-0.5">{member.rescuesCount}</p>
                                                            <p className="text-[7px] font-black text-[#82B882] uppercase tracking-widest">RESCUES</p>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="p-5 bg-white border border-dashed border-[#C8DCC8] rounded-2xl text-center text-[#82B882] text-[10px] font-black uppercase tracking-widest">
                                                No active units in this squad
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default AdminSquad;
