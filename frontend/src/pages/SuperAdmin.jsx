import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Users, ShieldAlert, Trash2,
    CheckCircle, Activity,
    ShieldCheck, RefreshCw,
    Globe, Lock, Mail, ChevronDown, BellRing, AlertCircle
} from 'lucide-react';
import socket from '../socket';

const SuperAdmin = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [usersList, setUsersList] = useState(() => {
        try {
            const cached = localStorage.getItem('_sa_users_cache');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [loading, setLoading] = useState(!localStorage.getItem('_sa_users_cache'));
    const [error, setError] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [pagination, setPagination] = useState(() => {
        try {
            const cached = localStorage.getItem('_sa_pagination_cache');
            return cached ? JSON.parse(cached) : { page: 1, pages: 1, total: 0 };
        } catch { return { page: 1, pages: 1, total: 0 }; }
    });
    const [specialCareTasks, setSpecialCareTasks] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [stats, setStats] = useState(null);

    const fetchData = async (currentPage = 1) => {
        if (usersList.length === 0) setLoading(true);
        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };
            const [usersRes, specialRes] = await Promise.all([
                axios.get(`http://localhost:5000/api/auth/users?page=${currentPage}&limit=20`, config),
                axios.get('http://localhost:5000/api/complaints/special-care', config)
            ]);

            const { users, page, pages, total } = usersRes.data;
            setUsersList(users);
            setPagination({ page, pages, total });
            setSpecialCareTasks(specialRes.data || []);

            localStorage.setItem('_sa_users_cache', JSON.stringify(users));
            localStorage.setItem('_sa_pagination_cache', JSON.stringify({ page, pages, total }));
        } catch (err) {
            console.error(err);
            setError('System synchronization failed');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user && user.role === 'superadmin') {
            fetchData();

            // Presence
            socket.on('online_users_list', (userIds) => {
                const strings = (userIds || []).map(id => id.toString());
                setOnlineUsers(new Set(strings));
            });

            socket.on('user_status_update', ({ userId, status }) => {
                setOnlineUsers(prev => {
                    const next = new Set(prev);
                    if (status === 'online') next.add(userId);
                    else next.delete(userId);
                    return next;
                });
            });

            socket.emit('get_online_users');
        } else {
            setLoading(false);
            if (!user) navigate('/super-admin-login');
        }

        return () => {
            socket.off('online_users_list');
            socket.off('user_status_update');
        };
    }, [user, navigate]);

    const isOnline = (id) => id && onlineUsers.has(id.toString());

    const handleApproveUser = async (id) => {
        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };
            await axios.put(`http://localhost:5000/api/auth/users/${id}/approve`, {}, config);
            setUsersList(usersList.map(u => u._id === id ? { ...u, approved: true } : u));
        } catch (err) {
            alert('Approval protocol failed');
        }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm('IRREVERSIBLE ACTION: Permanently delete this user profile?')) return;
        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };
            await axios.delete(`http://localhost:5000/api/auth/users/${id}`, config);
            setUsersList(usersList.filter(u => u._id !== id));
        } catch (err) {
            alert('Deletion protocol failed');
        }
    };

    if (loading && !usersList.length) return (
        <div className="flex flex-col justify-center items-center h-screen bg-[#F8FAF8] font-body text-[10px] text-[#2D6B2D] uppercase tracking-[0.4em] font-black">
            <div className="h-10 w-10 border-2 border-[#2D6B2D]/20 border-t-[#2D6B2D] rounded-full animate-spin mb-6"></div>
            Synchronizing Master Registry...
        </div>
    );

    if (!user || user.role !== 'superadmin') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] font-body text-center p-4">
                <div className="animate-in fade-in zoom-in-95 duration-500">
                    <ShieldAlert className="mx-auto text-rose-500 mb-6" size={56} />
                    <h1 className="text-2xl font-black text-[#1B3D1B] uppercase tracking-tight">Access Restricted</h1>
                    <p className="text-[#82B882] text-[10px] font-black uppercase tracking-[0.2em] mt-2 italic">Master Clearance Level Required</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAF8] font-body flex flex-col relative overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="w-full px-4 lg:px-6 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex flex-col lg:flex-row items-center justify-between gap-4 mb-10 mt-2">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                Master Registry
                            </h1>
                            <div className="flex items-center gap-2 mt-1">
                                <p className="text-[#82B882] text-[10px] font-black uppercase tracking-wider">
                                    Welcome, <span className="text-[#1B3D1B]">{user?.name}</span>
                                </p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">
                                    Super Admin
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <div className="relative">
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="bg-white border border-[#C8DCC8] text-[#1B3D1B] text-[11px] font-black uppercase tracking-widest px-5 py-2.5 rounded-xl outline-none focus:border-[#2D6B2D] transition-all cursor-pointer appearance-none shadow-sm pr-12"
                            >
                                <option value="all">ALL CLEARANCES</option>
                                <option value="volunteer">VOLUNTEERS</option>
                                <option value="admin">ADMINS</option>
                                <option value="team_lead">TEAM LEADS</option>
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#2D6B2D]">
                                <ChevronDown size={20} />
                            </div>
                        </div>
                        <button onClick={() => fetchData()} className="p-2.5 bg-white border border-[#C8DCC8] rounded-xl text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm">
                            <RefreshCw className={loading ? 'animate-spin' : ''} size={20} />
                        </button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
                    {[
                        { label: 'Total Personnel', value: pagination.total, icon: Users, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100' },
                        { label: 'Cleared Access', value: usersList.filter(u => u.approved).length, icon: ShieldCheck, color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100' },
                        { label: 'Pending Auth', value: usersList.filter(u => !u.approved).length, icon: Lock, color: 'bg-rose-50 text-rose-600', border: 'border-rose-100' }
                    ].map((stat, i) => (
                        <div key={i} className={`bg-white p-6 rounded-2xl border ${stat.border} shadow-sm group hover:shadow-md transition-all`}>
                            <div className="flex items-center justify-between mb-4">
                                <div className={`p-2.5 rounded-lg ${stat.color}`}>
                                    <stat.icon size={32} />
                                </div>
                                <span className="text-[9px] font-black text-[#82B882] uppercase tracking-widest">Master Node</span>
                            </div>
                            <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.1em] mb-0.5">{stat.label}</p>
                            <p className="text-3xl font-black text-[#1B3D1B]">{stat.value}</p>
                        </div>
                    ))}
                </div>



                {/* User List Section */}
                <div className="bg-white border border-[#C8DCC8] rounded-2xl shadow-sm overflow-hidden flex flex-col">
                    <div className="p-5 overflow-y-auto flex-1 custom-scrollbar w-full min-h-[400px]">
                        <div className="space-y-3">
                            {usersList
                                .filter(u => roleFilter === 'all' ? true : u.role === roleFilter)
                                .map((u) => (
                                    <div key={u._id} className="group bg-[#F8FAF8] border border-transparent rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center gap-4 hover:border-[#C8DCC8] hover:bg-white transition-all duration-300 mb-4">

                                        <div className="flex items-center gap-5 flex-1 min-w-0 w-full">
                                            <div className="h-12 w-12 bg-white border border-[#C8DCC8] rounded-lg flex items-center justify-center text-[#2D6B2D] text-base font-black shadow-sm shrink-0 group-hover:bg-[#2D6B2D] group-hover:text-white transition-all">
                                                {u.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="truncate flex-1">
                                                <div className="flex items-center gap-2.5 mb-0.5">
                                                    <p className="font-bold text-[#1B3D1B] text-base uppercase truncate">{u.name}</p>
                                                    <span className={`px-2.5 py-0.5 text-[8px] font-black rounded uppercase tracking-wider border shrink-0 ${u.role === 'superadmin' ? 'bg-black text-white border-black' :
                                                        u.role === 'admin' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                                                            u.role === 'team_lead' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                                'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                        }`}>
                                                        {u.role.replace('_', ' ')}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-[#82B882] font-black uppercase tracking-widest truncate">{u.email}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-8 w-full md:w-auto shrink-0 justify-between md:justify-end">
                                            <div className="flex flex-col">
                                                <p className="text-[8px] font-black text-[#82B882] uppercase tracking-tighter">Sector</p>
                                                <p className="text-[11px] font-bold text-[#1B3D1B] uppercase truncate max-w-[120px]">{u.zone || 'GLOBAL'}</p>
                                            </div>
                                            <div className="flex items-center justify-center gap-2.5 h-8 px-4 bg-white rounded-lg border border-[#C8DCC8] text-[9px] font-black uppercase tracking-widest min-w-[120px]">
                                                {u.approved ? (
                                                    <><CheckCircle size={16} className="text-[#2D6B2D]" /> AUTH</>
                                                ) : (
                                                    <button
                                                        onClick={() => handleApproveUser(u._id)}
                                                        className="flex items-center gap-2 text-rose-500 hover:text-emerald-500 transition-colors"
                                                    >
                                                        <Activity size={16} className="" /> PEND (APPROVE)
                                                    </button>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {u._id !== user._id && (
                                                    <>
                                                        <button
                                                            onClick={() => handleDeleteUser(u._id)}
                                                            className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100"
                                                            title="Revoke Protocol"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                        <button className="px-5 py-2.5 bg-[#1B3D1B] text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-sm">
                                                            INFO
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                        </div>

                        {pagination.pages > 1 && (
                            <div className="flex items-center justify-between mt-8 px-2 pb-2">
                                <button
                                    onClick={() => fetchData(pagination.page - 1)}
                                    disabled={pagination.page === 1}
                                    className="px-4 py-2 bg-white border border-[#C8DCC8] rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-30 hover:border-[#2D6B2D]"
                                >
                                    PREV
                                </button>
                                <span className="text-[9px] font-black text-[#1B3D1B] uppercase tracking-[0.2em]">
                                    {pagination.page} <span className="text-[#82B882]">/</span> {pagination.pages}
                                </span>
                                <button
                                    onClick={() => fetchData(pagination.page + 1)}
                                    disabled={pagination.page === pagination.pages}
                                    className="px-4 py-2 bg-[#1B3D1B] text-white rounded-xl text-[9px] font-black uppercase tracking-widest disabled:opacity-30"
                                >
                                    NEXT
                                </button>
                            </div>
                        )}

                        {usersList.length === 0 && (
                            <div className="py-20 text-center">
                                <Users className="mx-auto text-[#C8DCC8] mb-4 opacity-50" size={48} />
                                <p className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">Registry Empty</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperAdmin;
