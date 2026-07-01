import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Activity, Users, MapPin, BellRing,
    RefreshCw, Filter, ChevronDown, CheckCircle,
    Layers, Search, AlertCircle, Clock, ShieldAlert,
    Shield
} from 'lucide-react';
import socket from '../socket';

const AdminDashboard = () => {
    const { user } = useAuth();
    const [reports, setReports] = useState(() => {
        try {
            const cached = localStorage.getItem('_admin_reports_cache');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [volunteers, setVolunteers] = useState(() => {
        try {
            const cached = localStorage.getItem('_admin_volunteers_cache');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [loading, setLoading] = useState(!localStorage.getItem('_admin_reports_cache'));
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [pagination, setPagination] = useState(() => {
        try {
            const cached = localStorage.getItem('_admin_pagination_cache');
            return cached ? JSON.parse(cached) : { page: 1, pages: 1, total: 0 };
        } catch { return { page: 1, pages: 1, total: 0 }; }
    });
    const [statsReports, setStatsReports] = useState([]);
    const [teamLeads, setTeamLeads] = useState([]);
    const [timeRange, setTimeRange] = useState('all');
    const [teamLeadSearch, setTeamLeadSearch] = useState('');
    const [teamLeadSort, setTeamLeadSort] = useState('a-z');
    const [alertToast, setAlertToast] = useState(null);
    const [conditionFilter, setConditionFilter] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isSortOpen, setIsSortOpen] = useState(false);
    const filterRef = useRef(null);
    const sortRef = useRef(null);
    const toastTimerRef = useRef(null);
    const [specialCareTasks, setSpecialCareTasks] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState(new Set());

    const fetchData = async (currentPage = 1) => {
        if (reports.length === 0) setLoading(true);
        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };
            const [reportsRes, statsRes, usersRes, specialRes] = await Promise.all([
                axios.get(`http://localhost:5000/api/complaints?page=${currentPage}&limit=20`, config),
                axios.get(`http://localhost:5000/api/complaints?limit=2000`, config),
                axios.get('http://localhost:5000/api/auth/volunteers', config),
                axios.get('http://localhost:5000/api/complaints/special-care', config)
            ]);

            // Handle paginated response
            const { complaints, page, pages, total } = reportsRes.data;
            setReports(complaints);
            setPagination({ page, pages, total });

            setStatsReports(statsRes.data.complaints || []);

            const finalVolunteers = usersRes.data.filter(u => u.role === 'volunteer');
            const finalTeamLeads = usersRes.data.filter(u => u.role === 'team_lead');

            setVolunteers(finalVolunteers);
            setTeamLeads(finalTeamLeads);
            setSpecialCareTasks(specialRes.data || []);

            // Refresh presence list
            socket.emit('get_online_users');

            // Cache results
            localStorage.setItem('_admin_reports_cache', JSON.stringify(complaints));
            localStorage.setItem('_admin_volunteers_cache', JSON.stringify(finalVolunteers));
            localStorage.setItem('_admin_pagination_cache', JSON.stringify({ page, pages, total }));
        } catch (error) {
            console.error('Data synchronization failed', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        const handleNewReport = (report) => {
            setAlertToast(report);
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
            toastTimerRef.current = setTimeout(() => setAlertToast(null), 10000);
            fetchData();
        };

        socket.on('new_complaint', handleNewReport);

        // Presence Listeners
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

        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) {
                setIsFilterOpen(false);
            }
            if (sortRef.current && !sortRef.current.contains(event.target)) {
                setIsSortOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            socket.off('new_complaint', handleNewReport);
            socket.off('online_users_list');
            socket.off('user_status_update');
            document.removeEventListener('mousedown', handleClickOutside);
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        };
    }, []);

    const isOnline = (id) => id && onlineUsers.has(id.toString());

    const filteredReports = reports
        .filter(r => filter === 'all' ? true : r.status === filter)
        .filter(r => r.location.toLowerCase().includes(searchQuery.toLowerCase()) || r.condition.toLowerCase().includes(searchQuery.toLowerCase()));

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8]">
            <div className="flex flex-col items-center gap-4">
                <div className="h-10 w-10 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin"></div>
                <p className="text-[#2D6B2D] font-black text-[10px] uppercase tracking-widest">Accessing Command Grid...</p>
            </div>
        </div>
    );

    const dashboardStats = [
        { label: 'Total Missions', value: reports.length, icon: Layers, color: 'text-[#1B3D1B]' },
        { label: 'Active Rescuers', value: volunteers.length, icon: Users, color: 'text-[#2D6B2D]' }
    ];

    const getFilteredStatsReports = () => {
        const now = new Date();
        return statsReports.filter(r => {
            const d = new Date(r.createdAt);
            if (timeRange === 'this_month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            if (timeRange === 'past_3_months') return d >= new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
            if (timeRange === '6_months') return d >= new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
            if (timeRange === '1_year') return d >= new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
            return true;
        });
    };

    const filteredStats = getFilteredStatsReports();
    const stats = {
        total: filteredStats.length,
        finished: filteredStats.filter(r => ['resolved', 'rescued', 'treated'].includes(r.status?.toLowerCase())).length,
        pending: filteredStats.filter(r => !['resolved', 'rescued', 'treated'].includes(r.status?.toLowerCase())).length,
    };

    const complaints = reports.filter(r => conditionFilter === 'all' || r.condition.toLowerCase() === conditionFilter);

    // Filter and Sort Team Leads
    const filteredTeamLeads = [...teamLeads]
        .filter(lead => {
            const query = teamLeadSearch.toLowerCase();
            return lead.name.toLowerCase().includes(query) || (lead.zone || '').toLowerCase().includes(query);
        })
        .sort((a, b) => {
            if (teamLeadSort === 'a-z') {
                return a.name.localeCompare(b.name);
            } else if (teamLeadSort === 'zone') {
                const zoneA = a.zone || 'ZZZ Unassigned';
                const zoneB = b.zone || 'ZZZ Unassigned';
                const zoneCompare = zoneA.localeCompare(zoneB, undefined, { numeric: true, sensitivity: 'base' });
                // If the zones are the exact same, sort them alphabetically by name
                if (zoneCompare === 0) {
                    return a.name.localeCompare(b.name);
                }
                return zoneCompare;
            }
            return 0;
        });

    return (
        <div className="h-full bg-[#F8FAF8] font-body relative overflow-x-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="w-full px-2 lg:px-6 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-16 mt-1 mb-6">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                System Control
                            </h1>
                            <div className="flex items-center gap-2 mt-1">
                                <p className="text-[#82B882] text-[10px] font-black uppercase tracking-wider">
                                    Welcome, <span className="text-[#1B3D1B]">{user?.name}</span>
                                </p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">
                                    Admin
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative" ref={filterRef}>
                            <button
                                onClick={() => setIsFilterOpen(!isFilterOpen)}
                                className={`flex items-center gap-2 px-4 py-2 bg-white border rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${isFilterOpen ? 'border-[#2D6B2D] ring-4 ring-[#2D6B2D]/5' : 'border-[#C8DCC8]'}`}
                            >
                                <Clock size={14} className="text-[#2D6B2D]" />
                                <span className="text-[#2D6B2D]">
                                    {timeRange === 'all' ? 'All Time' :
                                        timeRange === 'this_month' ? 'This Month' :
                                            timeRange === 'past_3_months' ? 'Past 3 Months' :
                                                timeRange === '6_months' ? '6 Months' : '1 Year'}
                                </span>
                                <ChevronDown size={14} className={`text-[#2D6B2D] transition-transform duration-300 ${isFilterOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isFilterOpen && (
                                <div className="absolute top-[calc(100%+8px)] right-0 w-48 bg-white border border-[#C8DCC8] rounded-xl shadow-lg z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                    {[
                                        { value: 'all', label: 'ALL TIME' },
                                        { value: 'this_month', label: 'THIS MONTH' },
                                        { value: 'past_3_months', label: 'PAST 3 MONTHS' },
                                        { value: '6_months', label: '6 MONTHS' },
                                        { value: '1_year', label: '1 YEAR' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            onClick={() => { setTimeRange(opt.value); setIsFilterOpen(false); }}
                                            className={`w-full text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest transition-colors border-b border-[#F5F8F5] last:border-0 ${timeRange === opt.value ? 'bg-[#2D6B2D] text-white' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <button
                            onClick={() => socket.emit('get_online_users')}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-emerald-100 shadow-sm"
                        >
                            <RefreshCw size={14} className={onlineUsers.size > 0 ? "" : ""} />
                            Sync Status
                        </button>

                        <button
                            onClick={fetchData}
                            className="p-2 bg-white border border-[#C8DCC8] rounded-xl text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm"
                            title="Refresh Intel"
                        >
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>



                {/* Stats Stacked List */}
                <div className="flex flex-col gap-4 mb-8">
                    {[
                        { label: 'Total Case Applied', value: stats.total, icon: BellRing, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
                        { label: 'Total Finished Case', value: stats.finished, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                        { label: 'Pending Cases', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' }
                    ].map((stat, i) => (
                        <div key={i} className={`bg-white p-5 rounded-2xl border flex items-center justify-between ${stat.border} shadow-sm group hover:shadow-md transition-all`}>
                            <div className="flex items-center gap-5">
                                <div className={`p-4 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color} shadow-sm shrink-0`}>
                                    <stat.icon size={26} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.15em] mb-1">{stat.label}</p>
                                    <p className="text-3xl font-black text-[#1B3D1B] leading-none tracking-tight">{stat.value}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Team Leads List */}
                <div className="mb-12">
                    <h2 className="text-sm font-black text-[#1B3D1B] uppercase tracking-widest mb-4 flex items-center justify-between">
                        <span>Commanders Overview</span>
                        <span className="text-[#82B882] text-[9px] bg-white px-2 py-1 rounded-md border border-[#C8DCC8] shadow-sm">{filteredTeamLeads.length} Total</span>
                    </h2>

                    {/* Commanders Filters */}
                    <div className="flex flex-col md:flex-row items-center gap-3 mb-6">
                        <div className="relative w-full md:w-auto flex-1 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={16} />
                            <input
                                type="text"
                                placeholder="SEARCH COMMANDER BY NAME, AREA OR ZONE..."
                                value={teamLeadSearch}
                                onChange={(e) => setTeamLeadSearch(e.target.value)}
                                className="w-full bg-white border-2 border-[#C8DCC8] rounded-xl pl-11 pr-5 py-3 text-[10px] font-black uppercase tracking-widest text-[#1B3D1B] placeholder:text-[#82B882] focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/5 transition-all outline-none shadow-sm"
                            />
                        </div>
                        <div className="relative w-full md:w-48 shrink-0" ref={sortRef}>
                            <button
                                onClick={() => setIsSortOpen(!isSortOpen)}
                                className={`w-full flex items-center gap-2 px-10 py-3 bg-white border-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${isSortOpen ? 'border-[#2D6B2D] ring-4 ring-[#2D6B2D]/5' : 'border-[#C8DCC8]'}`}
                            >
                                <Filter size={14} className="text-[#82B882]" />
                                <span className="text-[#1B3D1B]">
                                    {teamLeadSort === 'a-z' ? 'SORT BY: A-Z' : 'SORT BY: ZONE'}
                                </span>
                                <ChevronDown size={14} className={`text-[#2D6B2D] ml-auto transition-transform duration-300 ${isSortOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isSortOpen && (
                                <div className="absolute top-[calc(100%+8px)] right-0 w-full bg-white border border-[#C8DCC8] rounded-xl shadow-lg z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                    {[
                                        { value: 'a-z', label: 'SORT BY: A-Z' },
                                        { value: 'zone', label: 'SORT BY: ZONE' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            onClick={() => { setTeamLeadSort(opt.value); setIsSortOpen(false); }}
                                            className={`w-full text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest transition-colors border-b border-[#F5F8F5] last:border-0 ${teamLeadSort === opt.value ? 'bg-[#2D6B2D] text-white' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        {filteredTeamLeads.length > 0 ? filteredTeamLeads.map((lead, i) => (
                            <div key={i} className="bg-white p-5 border border-[#C8DCC8] rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm hover:border-[#2D6B2D] hover:shadow-md transition-all group relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-[#2D6B2D] rounded-full blur-[60px] opacity-0 group-hover:opacity-10 pointer-events-none transition-opacity"></div>

                                <div className="flex items-center gap-4 relative z-10">
                                    <div className="relative">
                                        <div className={`w-12 h-12 border rounded-xl flex items-center justify-center font-black text-lg shadow-sm transition-all ${isOnline(lead._id) ? 'bg-[#F5F8F5] text-[#2D6B2D] border-[#C8DCC8]/50' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                            {lead.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${isOnline(lead._id) ? 'bg-[#10B981]' : 'bg-gray-300'}`}></div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-[#1B3D1B] uppercase tracking-tight leading-none mb-1.5">{lead.name}</p>
                                        <p className="text-[9px] font-black text-[#82B882] uppercase tracking-widest leading-none bg-emerald-50 px-2 py-0.5 inline-block rounded border border-emerald-100/50">
                                            {lead.zone || 'Unassigned Zone'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-x-8 gap-y-4 relative z-10 border-t md:border-t-0 border-dashed border-[#C8DCC8]/60 pt-4 md:pt-0">
                                    <div className="text-left md:text-right">
                                        <p className="text-[8px] font-black text-[#82B882] uppercase tracking-[0.15em] mb-1">Missions Secured</p>
                                        <div className="flex items-center md:justify-end gap-2">
                                            <p className="text-2xl font-black text-[#2D6B2D] leading-none">{lead.rescuesCount || 0}</p>
                                            <span className="text-[10px] text-[#A0B0A0]">completed</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="bg-white border-2 border-dashed border-[#C8DCC8] rounded-2xl p-10 text-center shadow-sm">
                                <Users size={24} className="mx-auto text-[#C8DCC8] mb-3" />
                                <p className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">No Commanders Appointed Yet</p>
                            </div>
                        )}
                    </div>
                </div >
            </div >

            {/* Alert Toast */}
            {
                alertToast && (
                    <div className="fixed bottom-10 right-10 z-[200] animate-in slide-in-from-right-10 duration-500">
                        <div className="bg-[#1B3D1B] text-white p-3 rounded-[2.5rem] shadow-2xl flex items-center gap-6 border-2 border-white/10 pr-10 hover:scale-105 transition-transform cursor-pointer" onClick={() => setAlertToast(null)}>
                            <div className="bg-[#2D6B2D] p-6 rounded-[2rem] shadow-lg shadow-[#2D6B2D]/40">
                                <BellRing className="text-white" size={24} />
                            </div>
                            <div>
                                <p className="text-[#82B882] font-black text-[10px] uppercase tracking-[0.3em] mb-1">New Report</p>
                                <h4 className="text-lg font-black tracking-tight uppercase italic truncate max-w-[200px]">{alertToast.condition}</h4>
                                <p className="text-white/50 text-[10px] font-black uppercase truncate max-w-[200px]">{alertToast.location}</p>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default AdminDashboard;
