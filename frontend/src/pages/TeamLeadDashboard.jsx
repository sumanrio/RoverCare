import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Users, AlertTriangle, Activity,
    CheckCircle, RefreshCw, ChevronDown, MapPin, BellRing,
    Filter, Clock, Radio, AlertCircle, Trophy, Camera, Download, X
} from 'lucide-react';
import socket from '../socket';

const TeamLeadDashboard = () => {
    const { user } = useAuth();
    const [complaints, setComplaints] = useState(() => {
        try {
            const cached = localStorage.getItem('_tl_complaints_cache');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [volunteers, setVolunteers] = useState(() => {
        try {
            const cached = localStorage.getItem('_tl_volunteers_cache');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [loading, setLoading] = useState(!localStorage.getItem('_tl_complaints_cache'));
    const [error, setError] = useState('');
    const [pagination, setPagination] = useState(() => {
        try {
            const cached = localStorage.getItem('_tl_pagination_cache');
            return cached ? JSON.parse(cached) : { page: 1, pages: 1, total: 0 };
        } catch { return { page: 1, pages: 1, total: 0 }; }
    });
    const [alertToast, setAlertToast] = useState(null);
    const [conditionFilter, setConditionFilter] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [openAssignId, setOpenAssignId] = useState(null);
    const [specialCareTasks, setSpecialCareTasks] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [squad, setSquad] = useState(null);
    const [openStatusId, setOpenStatusId] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const statusRef = useRef(null);
    const filterRef = useRef(null);
    const assignRef = useRef(null);

    const handleDownloadImage = async (imageUrl, e) => {
        if (e) e.stopPropagation();
        try {
            const isBase64 = imageUrl.startsWith('data:');
            let blobUrl;
            let extension = 'jpg';

            if (isBase64) {
                const parts = imageUrl.split(';base64,');
                const contentType = parts[0].split(':')[1];
                const raw = window.atob(parts[1]);
                const rawLength = raw.length;
                const uInt8Array = new Uint8Array(rawLength);
                for (let i = 0; i < rawLength; ++i) {
                    uInt8Array[i] = raw.charCodeAt(i);
                }
                const blob = new Blob([uInt8Array], { type: contentType });
                extension = contentType.split('/')[1] || 'jpg';
                blobUrl = window.URL.createObjectURL(blob);
            } else {
                const isHttp = imageUrl.startsWith('http');
                const url = isHttp ? imageUrl : `http://localhost:5000${imageUrl}`;
                const response = await fetch(url, { mode: 'cors' });
                const blob = await response.blob();
                extension = blob.type.split('/')[1] || 'jpg';
                blobUrl = window.URL.createObjectURL(blob);
            }

            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = blobUrl;
            a.download = `mission-data-${Date.now()}.${extension}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(blobUrl);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download tactical data.');
        }
    };
    const fetchData = async (currentPage = 1) => {
        if (complaints.length === 0) setLoading(true);
        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };

            const [complaintsRes, volunteersRes, specialRes, squadRes] = await Promise.all([
                axios.get(`http://localhost:5000/api/complaints/assigned?page=${currentPage}&limit=20`, config),
                axios.get('http://localhost:5000/api/auth/zone-volunteers', config),
                axios.get('http://localhost:5000/api/complaints/special-care', config),
                axios.get('http://localhost:5000/api/squads/my-squad', config)
            ]);

            const { complaints, page, pages, total, totalRescued } = complaintsRes.data;
            setComplaints(complaints);
            setPagination({ page, pages, total, totalRescued });
            setVolunteers(volunteersRes.data);
            setSpecialCareTasks(specialRes.data || []);
            setSquad(squadRes.data);

            // Refresh presence
            socket.emit('get_online_users');

            localStorage.setItem('_tl_complaints_cache', JSON.stringify(complaints));
            localStorage.setItem('_tl_volunteers_cache', JSON.stringify(volunteersRes.data));
            localStorage.setItem('_tl_pagination_cache', JSON.stringify({ page, pages, total, totalRescued }));
            setError('');
        } catch (err) {
            console.error(err);
            setError('Failed to sync with zone node');
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (id, newStatus) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            await axios.put(`http://localhost:5000/api/complaints/${id}`, { status: newStatus }, config);
            fetchData();
        } catch (error) { alert('Failed to update status'); }
    };

    useEffect(() => {
        if (user && user.role === 'team_lead') {
            fetchData();
        } else {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        const handleNewComplaint = (complaint) => {
            const isMatch = (
                complaint.district === user?.district &&
                complaint.localBody === user?.localBody &&
                (complaint.zone === user?.zone || complaint.ward === user?.ward || complaint.area === user?.area)
            );

            if (isMatch) {
                setAlertToast(complaint);
                fetchData();
                setTimeout(() => setAlertToast(null), 10000);
            }
        };

        socket.on('new_complaint', handleNewComplaint);

        // Presence Listeners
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

        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
            if (assignRef.current && !assignRef.current.contains(event.target)) setOpenAssignId(null);
            if (statusRef.current && !statusRef.current.contains(event.target)) setOpenStatusId(null);
        };
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            socket.off('new_complaint', handleNewComplaint);
            socket.off('online_users_list');
            socket.off('user_status_update');
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [user]);

    const isOnline = (id) => id && onlineUsers.has(id.toString());

    const assignVolunteer = async (complaintId, volunteerId) => {
        if (!volunteerId) return;
        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };
            await axios.put(`http://localhost:5000/api/complaints/${complaintId}/assign`, { volunteerId }, config);
            setOpenAssignId(null);
            fetchData();
        } catch (err) {
            console.error('Failed to assign complaint', err);
            setError('Failed to assign operative');
            alert('Assignment failed');
        }
    };

    const claimSpecialCare = async (id) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            // Assigning ourselves as the TL for this special care mission
            await axios.put(`http://localhost:5000/api/complaints/${id}`, { status: 'In Progress', assignedTo: user._id }, config);
            fetchData();
        } catch (error) {
            console.error('Failed to claim special care mission', error);
            alert('Failed to claim mission');
        }
    };

    if (loading && !complaints.length) return (
        <div className="flex flex-col justify-center items-center h-full min-h-[400px] bg-[#F8FAF8] font-body">
            <div className="h-10 w-10 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="text-[#2D6B2D] text-[10px] font-black uppercase tracking-[0.4em] flex items-center gap-2">
                <Activity size={12} className="" />
                Syncing Sector Node...
            </p>
        </div>
    );

    if (!user || user.role !== 'team_lead') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 pt-32 pb-20 font-sans text-center">
                <div>
                    <AlertTriangle className="mx-auto text-red-500 mb-4" size={48} />
                    <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
                    <p className="text-slate-500 mt-2">Team Lead clearance required for this node.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAF8] font-body flex flex-col relative overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="w-full px-5 lg:px-8 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-16 mt-4 mb-6">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                Operations Control
                            </h1>
                            <div className="flex items-center gap-2">
                                <p className="text-[#82B882] text-[10px] font-black uppercase tracking-wider">
                                    Welcome, <span className="text-[#1B3D1B]">{user?.name}</span>
                                </p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">
                                    Team Lead
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={() => socket.emit('get_online_users')}
                            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all h-9 border border-emerald-100"
                        >
                            <RefreshCw size={14} className="" />
                            Sync Status
                        </button>
                        <button onClick={() => fetchData()} className="p-1.5 bg-white border border-[#C8DCC8] rounded-lg text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm h-9" title="Refresh Intel">
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <div className="relative" ref={filterRef}>
                            <button
                                onClick={() => setIsFilterOpen(!isFilterOpen)}
                                className={`flex items-center gap-2 px-3 py-1.5 bg-white border rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shadow-sm ${isFilterOpen ? 'border-[#2D6B2D] ring-4 ring-[#2D6B2D]/5' : 'border-[#C8DCC8]'}`}
                            >
                                <Filter size={20} className={conditionFilter !== 'all' ? 'text-[#2D6B2D]' : 'text-[#82B882]'} />
                                <span className="text-[#1B3D1B]">
                                    {conditionFilter === 'all' ? 'ANY INCIDENT' : conditionFilter.toUpperCase()}
                                </span>
                                <ChevronDown size={16} className={`text-[#2D6B2D] transition-transform duration-300 ${isFilterOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isFilterOpen && (
                                <div className="absolute top-[calc(100%+4px)] right-0 w-40 bg-white border border-[#C8DCC8] rounded-xl shadow-lg z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                    {[
                                        { value: 'all', label: 'ANY INCIDENT' },
                                        { value: 'injured', label: 'INJURED' },
                                        { value: 'infected', label: 'SICK' },
                                        { value: 'abandoned', label: 'ABANDONED' },
                                        { value: 'other', label: 'OTHER' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            onClick={() => { setConditionFilter(opt.value); setIsFilterOpen(false); }}
                                            className={`w-full text-left px-4 py-2 text-[8px] font-black uppercase tracking-widest transition-colors border-b border-[#F5F8F5] last:border-0 ${conditionFilter === opt.value ? 'bg-[#2D6B2D] text-white' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {[
                        { label: 'Total Cases Recieved', value: pagination.total, icon: Radio, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100' },
                        { label: 'Total Rescued', value: pagination.totalRescued || 0, icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100' },
                        { label: 'Team Online', value: (squad?.members || volunteers).filter(v => isOnline(v._id)).length, icon: Users, color: 'bg-[#1B3D1B] text-[#82B882]', border: 'border-[#1B3D1B]' },
                    ].map((stat, i) => (
                        <div key={i} className={`bg-white p-5 rounded-2xl border ${stat.border} shadow-sm group hover:shadow-md transition-all`}>
                            <div className="flex items-center justify-between mb-3">
                                <div className={`p-2.5 rounded-lg ${stat.color}`}>
                                    <stat.icon size={32} />
                                </div>
                                <span className="text-[9px] font-black text-[#82B882] uppercase tracking-widest">Live Node</span>
                            </div>
                            <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.1em] mb-0.5">{stat.label}</p>
                            <p className="text-2xl font-black text-[#1B3D1B]">{stat.value}</p>
                        </div>
                    ))}
                </div>

                <div className="grid md:grid-cols-12 gap-8 mb-10">
                    {/* Operations Log */}
                    <div className="md:col-span-12 space-y-3">
                        <div className="flex items-center justify-between px-1">
                            <div>
                                <h2 className="text-base font-black text-[#1B3D1B] uppercase tracking-tighter">Tactical Stream</h2>
                                <p className="text-[8px] font-black text-[#82B882] uppercase tracking-widest leading-none mt-1">Complaints recieved to volunteers in team</p>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-green-500"></span>
                                <span className="text-[7px] font-black text-[#82B882] uppercase tracking-widest">Active</span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {complaints.filter(c => conditionFilter === 'all' || c.condition.toLowerCase() === conditionFilter).length === 0 ? (
                                <div className="bg-white border border-dashed border-[#C8DCC8] rounded-2xl p-10 text-center shadow-sm">
                                    <Radio className="mx-auto text-[#C8DCC8] mb-2" size={24} />
                                    <p className="text-[8px] font-black text-[#1B3D1B] uppercase tracking-widest">Sector Clear</p>
                                </div>
                            ) : (
                                complaints
                                    .filter(c => conditionFilter === 'all' || c.condition.toLowerCase() === conditionFilter)
                                    .sort((a, b) => {
                                        const getWeight = (s) => (s === 'Pending' ? 0 : s === 'In Progress' ? 1 : 2);
                                        const weightA = getWeight(a.status);
                                        const weightB = getWeight(b.status);
                                        if (weightA !== weightB) return weightA - weightB;
                                        return new Date(b.createdAt) - new Date(a.createdAt);
                                    })
                                    .map((c) => (
                                        <div key={c._id} className={`bg-white border border-[#C8DCC8]/40 rounded-xl p-4 hover:shadow-md transition-all group animate-in slide-in-from-bottom-2 duration-300 relative ${(openAssignId === c._id || openStatusId === c._id) ? 'z-[70]' : 'z-0'}`}>
                                            <div className="flex flex-col md:flex-row gap-4">
                                                {/* Left Side: Thumbnail */}
                                                <div
                                                    onClick={() => setPreviewImage(c.imageUrl)}
                                                    className="w-full md:w-24 h-24 bg-[#F5F8F5] rounded-lg overflow-hidden flex-shrink-0 relative group/img cursor-pointer border border-[#C8DCC8]/40"
                                                >
                                                    {c.imageUrl ? (
                                                        <>
                                                            <img
                                                                src={c.imageUrl.startsWith('http') || c.imageUrl.startsWith('data:') ? c.imageUrl : `http://localhost:5000${c.imageUrl}`}
                                                                className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-110"
                                                                crossOrigin="anonymous"
                                                            />
                                                            <div className="absolute inset-0 bg-[#1B3D1B]/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                                                                <Camera className="text-white" size={14} />
                                                            </div>
                                                            <button
                                                                onClick={(e) => handleDownloadImage(c.imageUrl, e)}
                                                                className="absolute bottom-1 right-1 p-1 bg-white/90 text-[#2D6B2D] rounded-md opacity-0 group-hover/img:opacity-100 transition-all hover:bg-white"
                                                            >
                                                                <Download size={10} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-[#C8DCC8]">
                                                            <Activity size={24} />
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <span className={`px-2.5 py-1 text-[8px] font-black rounded uppercase tracking-wider ${['injured', 'emergency', 'critical'].includes(c.condition.toLowerCase()) ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                                                            {c.condition?.toUpperCase() || 'GENERAL'}
                                                        </span>
                                                        <span className="text-[10px] font-black text-[#82B882] uppercase tracking-widest">ID-{c._id.slice(-4).toUpperCase()}</span>
                                                    </div>
                                                    <p className="text-sm font-bold text-[#1B3D1B]/80 mb-4 group-hover:text-[#1B3D1B] transition-colors italic leading-relaxed">
                                                        "{c.description}"
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[#82B882]">
                                                        <div className="flex items-center gap-2">
                                                            <MapPin size={10} className="text-[#2D6B2D]" />
                                                            <span className="text-[9px] font-black uppercase tracking-wider text-[#1B3D1B]">{c.location}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#F5F8F5] border border-[#C8DCC8]/40 rounded-md">
                                                            <span className="text-[7px] font-black uppercase text-[#82B882]">Sector:</span>
                                                            <span className="text-[8px] font-black uppercase text-[#2D6B2D]">{c.zone}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#F5F8F5] border border-[#C8DCC8]/40 rounded-md">
                                                            <span className="text-[7px] font-black uppercase text-[#82B882]">Division:</span>
                                                            <span className="text-[8px] font-black uppercase text-[#2D6B2D]">Ward {c.ward}</span>
                                                        </div>
                                                        {c.area && c.area !== 'Unassigned' && (
                                                            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#F5F8F5] border border-[#C8DCC8]/40 rounded-md">
                                                                <span className="text-[7px] font-black uppercase text-[#82B882]">Sub-Sect:</span>
                                                                <span className="text-[8px] font-black uppercase text-[#2D6B2D]">{c.area}</span>
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-2 border-l border-[#C8DCC8]/40 pl-4">
                                                            <Clock size={10} />
                                                            <span className="text-[9px] font-black uppercase">{new Date(c.createdAt).toLocaleDateString()}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-2 min-w-[180px]">
                                                    <div className="relative w-full" ref={openAssignId === c._id ? assignRef : null}>
                                                        {/* Assignment Button */}
                                                        <button
                                                            onClick={() => setOpenAssignId(openAssignId === c._id ? null : c._id)}
                                                            className={`w-full flex items-center justify-between px-3 py-1.5 bg-[#F8FAF8] border rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${openAssignId === c._id ? 'border-[#2D6B2D] bg-white' : 'border-[#C8DCC8]/40'}`}
                                                        >
                                                            <span className="truncate">{c.assignedTo?.name || 'ASSIGN OPERATIVE'}</span>
                                                            <ChevronDown size={8} className={`text-[#2D6B2D] transition-transform duration-300 ${openAssignId === c._id ? 'rotate-180' : ''}`} />
                                                        </button>
                                                        {openAssignId === c._id && (
                                                            <div className="absolute top-full left-0 w-full mt-1 bg-white border border-[#C8DCC8] rounded-xl shadow-lg z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                                                <div className="max-h-[140px] overflow-y-auto custom-scrollbar">
                                                                    {volunteers.map(v => (
                                                                        <button
                                                                            key={v._id}
                                                                            onClick={() => { assignVolunteer(c._id, v._id); setOpenAssignId(null); }}
                                                                            className={`w-full text-left px-3 py-2 text-[8px] font-black uppercase tracking-widest transition-colors border-b border-[#F5F8F5] last:border-0 ${c.assignedTo?._id === v._id ? 'bg-[#2D6B2D] text-white' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}
                                                                        >
                                                                            {v.name}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="relative w-full" ref={openStatusId === c._id ? statusRef : null}>
                                                        {/* Status Update Button */}
                                                        <button
                                                            onClick={() => setOpenStatusId(openStatusId === c._id ? null : c._id)}
                                                            className={`w-full flex items-center justify-between px-3 py-1.5 bg-[#1B3D1B] text-white rounded-lg text-[8px] font-black uppercase tracking-widest transition-all hover:bg-black shadow-sm`}
                                                        >
                                                            <span className="truncate">{c.status === 'Pending' ? 'MARK STATUS' : c.status.toUpperCase()}</span>
                                                            <ChevronDown size={8} className={`text-white transition-transform duration-300 ${openStatusId === c._id ? 'rotate-180' : ''}`} />
                                                        </button>
                                                        {openStatusId === c._id && (
                                                            <div className="absolute top-full left-0 w-full mt-1 bg-white border border-[#C8DCC8] rounded-xl shadow-lg z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                                                {['Pending', 'In Progress', 'Rescued', 'Resolved / Treated'].map(s => (
                                                                    <button
                                                                        key={s}
                                                                        onClick={() => { updateStatus(c._id, s); setOpenStatusId(null); }}
                                                                        className={`w-full text-left px-3 py-2 text-[8px] font-black uppercase tracking-widest transition-colors border-b border-[#F5F8F5] last:border-0 ${c.status === s ? 'bg-[#2D6B2D] text-white' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}
                                                                    >
                                                                        {s}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                            )}
                        </div>

                        {/* Pagination Section */}
                        {pagination.pages > 1 && (
                            <div className="mt-6 flex items-center justify-between px-1">
                                <button
                                    onClick={() => fetchData(pagination.page - 1)}
                                    disabled={pagination.page === 1}
                                    className="px-3 py-1.5 bg-white border border-[#C8DCC8] rounded-lg text-[8px] font-black uppercase tracking-widest disabled:opacity-30 hover:border-[#2D6B2D] transition-all shadow-sm"
                                >
                                    Prev Node
                                </button>
                                <div className="text-[8px] font-black text-[#1B3D1B] uppercase tracking-widest">
                                    {pagination.page} / {pagination.pages}
                                </div>
                                <button
                                    onClick={() => fetchData(pagination.page + 1)}
                                    disabled={pagination.page === pagination.pages}
                                    className="px-3 py-1.5 bg-[#1B3D1B] text-white rounded-lg text-[8px] font-black uppercase tracking-widest disabled:opacity-30 hover:bg-black transition-all shadow-sm"
                                >
                                    Next Node
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Notification Toast */}
                {alertToast && (
                    <div className="fixed bottom-6 right-6 z-[200] animate-in slide-in-from-right-10 duration-500">
                        <div className="bg-[#1B3D1B] text-white p-1.5 rounded-xl shadow-2xl flex items-center gap-3 border border-white/10 pr-4 group cursor-pointer" onClick={() => setAlertToast(null)}>
                            <div className="bg-[#2D6B2D] p-2 rounded-lg shadow-lg">
                                <BellRing className="text-white" size={14} />
                            </div>
                            <div>
                                <p className="text-[#82B882] font-black text-[7px] uppercase tracking-widest mb-0.5">Alert</p>
                                <h4 className="text-[10px] font-black tracking-tight uppercase truncate max-w-[120px]">{alertToast.condition}</h4>
                            </div>
                        </div>
                    </div>
                )}
                {/* Image Preview Modal */}
                {previewImage && (
                    <div className="fixed inset-0 z-[250] bg-[#0A1A0A]/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300">
                        <button onClick={() => setPreviewImage(null)} className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all backdrop-blur-md border border-white/20"><X size={24} /></button>
                        <div className="max-w-5xl max-h-full w-full flex items-center justify-center animate-in zoom-in-95 duration-300">
                            <img src={previewImage.startsWith('http') || previewImage.startsWith('data:') ? previewImage : `http://localhost:5000${previewImage}`} className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border-2 border-white/10" crossOrigin="anonymous" />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TeamLeadDashboard;
