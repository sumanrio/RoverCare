import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';
import {
    MapPin, BellRing, PawPrint, Shield, ChevronDown, Camera, UploadCloud, X,
    Activity, Trophy, LogOut, Clock, RefreshCw, Download, AlertCircle
} from 'lucide-react';
import socket from '../socket';

const VolunteerDashboard = () => {
    const { user, logout, refreshUser } = useAuth();
    const { lang } = useLanguage();
    const t = translations[lang];

    const [tasks, setTasks] = useState(() => {
        try {
            const cached = localStorage.getItem('_mission_cache');
            return cached ? JSON.parse(cached) : [];
        } catch { return []; }
    });
    const [loading, setLoading] = useState(!localStorage.getItem('_mission_cache'));
    const [evidenceModal, setEvidenceModal] = useState(null);
    const [evidencePreview, setEvidencePreview] = useState(null);
    const [alertToast, setAlertToast] = useState(null);
    const [achievementAlert, setAchievementAlert] = useState(null);
    const [error, setError] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [priorityFilter, setPriorityFilter] = useState('All');
    const [isStatusOpen, setIsStatusOpen] = useState(false);
    const [isPriorityOpen, setIsPriorityOpen] = useState(false);
    const [openUpdateId, setOpenUpdateId] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [specialCareTasks, setSpecialCareTasks] = useState([]);
    const [squad, setSquad] = useState(null);

    const handleDownloadImage = async (imageUrl, e) => {
        if (e) e.stopPropagation();
        try {
            const isBase64 = imageUrl.startsWith('data:');

            let blobUrl;
            let extension = 'jpg';

            if (isBase64) {
                // Direct Base64 to Blob conversion for maximum robustness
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
                if (!response.ok) throw new Error('Network response was not ok');
                const blob = await response.blob();
                extension = blob.type.split('/')[1] || 'jpg';
                blobUrl = window.URL.createObjectURL(blob);
            }

            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = blobUrl;
            a.download = `complaint-${Date.now()}.${extension}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(blobUrl);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download image.');
        }
    };

    const statusRef = useRef(null);
    const priorityRef = useRef(null);
    const updateRef = useRef(null);
    const fileInputRef = useRef(null);
    const handleImageUploadClick = () => fileInputRef.current?.click();

    const fetchData = async () => {
        if (!user) return;
        if (tasks.length === 0) setLoading(true);
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const [tasksRes, specialRes, squadRes] = await Promise.all([
                axios.get('http://localhost:5000/api/complaints/assigned', config),
                axios.get('http://localhost:5000/api/complaints/special-care', config),
                axios.get('http://localhost:5000/api/squads/my-squad', config).catch(() => ({ data: null }))
            ]);

            refreshUser();
            const tasksData = tasksRes.data.complaints || tasksRes.data;
            const finalTasks = Array.isArray(tasksData) ? tasksData : [];
            setTasks(finalTasks);
            setSpecialCareTasks(specialRes.data || []);
            setSquad(squadRes.data);
            localStorage.setItem('_mission_cache', JSON.stringify(finalTasks));
            setError('');
        } catch (err) {
            console.error('Nodal synchronization failure:', err);
            setError('System synchronization failed');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        const handleClickOutside = (e) => {
            if (statusRef.current && !statusRef.current.contains(e.target)) setIsStatusOpen(false);
            if (priorityRef.current && !priorityRef.current.contains(e.target)) setIsPriorityOpen(false);
            if (updateRef.current && !updateRef.current.contains(e.target)) setOpenUpdateId(null);
        };
        document.addEventListener('mousedown', handleClickOutside);

        const handleMissionAssigned = (data) => {
            setAlertToast(data.complaint);
            setTimeout(() => setAlertToast(null), 10000);
            fetchData();
        };

        const handleAchievement = (data) => {
            setAchievementAlert(data.message);
            setTimeout(() => setAchievementAlert(null), 10000);
            fetchData();
        };

        const handleNewComplaint = (complaint) => {
            // Always sync the latest state with the backend's flexible matching
            fetchData();
            
            // Show toast only if it seems somewhat relevant to their district
            const isDistrictMatch = complaint.district && user?.district && 
                complaint.district.toLowerCase() === user.district.toLowerCase();

            if (isDistrictMatch) {
                setAlertToast(complaint);
                setTimeout(() => setAlertToast(null), 10000);
            }
        };

        socket.on('new_complaint', handleNewComplaint);
        socket.on('mission_assigned', handleMissionAssigned);
        socket.on('achievement_unlocked', handleAchievement);

        return () => {
            socket.off('new_complaint', handleNewComplaint);
            socket.off('mission_assigned', handleMissionAssigned);
            socket.off('achievement_unlocked', handleAchievement);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [user?._id]);

    const updateStatus = async (id, newStatus) => {
        if (newStatus === 'Rescued' || newStatus === 'Treated' || newStatus === 'Resolved / Treated') {
            setEvidenceModal({ id, newStatus });
            return;
        }
        await processStatusUpdate(id, newStatus, null);
    };

    const processStatusUpdate = async (id, newStatus, evidenceBase64) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const payload = { status: newStatus };
            if (evidenceBase64) payload.evidenceImageUrl = evidenceBase64;
            await axios.put(`http://localhost:5000/api/complaints/${id}`, payload, config);
            setEvidenceModal(null);
            setEvidencePreview(null);
            fetchData();
        } catch (error) { 
            const errorMsg = error.response?.data?.message || 'System synchronization failed';
            alert(`Failed: ${errorMsg}`); 
        }
    };

    const handleEvidenceChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setEvidencePreview(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const claimSpecialCare = async (id) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            await axios.put(`http://localhost:5000/api/complaints/${id}`, { status: 'In Progress' }, config);
            fetchData();
        } catch (error) { alert('Failed to claim mission'); }
    };

    const filteredTasks = tasks
        .filter(task => {
            const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
            const matchesPriority = priorityFilter === 'All' || (priorityFilter === 'High' && (task.condition === 'injured' || task.condition === 'infected')) || (priorityFilter === 'Medium' && (task.condition === 'abandoned' || task.condition === 'other'));
            return matchesStatus && matchesPriority;
        })
        .sort((a, b) => {
            // Weight status: Pending (0) > In Progress (1) > Done (2)
            const getWeight = (s) => (s === 'Pending' ? 0 : s === 'In Progress' ? 1 : 2);
            const weightA = getWeight(a.status);
            const weightB = getWeight(b.status);

            if (weightA !== weightB) return weightA - weightB;
            // Within same status, newest first
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

    if (loading && tasks.length === 0 && user) return (
        <div className="flex flex-col justify-center items-center h-full min-h-[400px] bg-[#F8FAF8] font-body">
            <div className="h-10 w-10 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="text-[#2D6B2D] text-[10px] font-black uppercase tracking-[0.4em] flex items-center gap-2">
                <Activity size={18} className="" />
                Scanning Sector Node...
            </p>
        </div>
    );

    if (!user || (user.role !== 'volunteer' && user.role !== 'team_lead')) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] font-body text-center p-4">
                <div className="animate-in fade-in zoom-in-95 duration-500">
                    <Shield className="mx-auto text-rose-500 mb-6" size={48} />
                    <h1 className="text-2xl font-black text-[#1B3D1B] uppercase tracking-tight">Access Restricted</h1>
                    <p className="text-[#82B882] text-[10px] font-black uppercase tracking-[0.2em] mt-2 italic">Volunteer Clearance Level Required</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAF8] pb-12 px-0 font-body selection:bg-[#C8DCC8]">
            <div className="w-full px-5 lg:px-8 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">
                <div className="flex flex-col md:flex-row md:items-center justify-between h-16 mt-1 mb-8">
                    <div className="flex items-center">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight ">Volunteer Dashboard</h1>
                            <div className="flex items-center gap-2">
                                <p className="text-[#82B882] text-[10px] font-black uppercase tracking-wider">Welcome, <span className="text-[#1B3D1B]">{user?.name}</span></p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">Volunteer</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button onClick={fetchData} className="p-2.5 bg-white border border-[#C8DCC8] rounded-xl text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm">
                            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                <div className="grid md:grid-cols-12 gap-6">
                    {/* Card 1: TOTAL MISSIONS */}
                    <div className="md:col-span-4 bg-gradient-to-br from-[#1B3D1B] to-[#0A1A0A] rounded-[2rem] p-6 text-white relative overflow-hidden shadow-2xl shadow-[#1B3D1B]/20 group flex flex-col justify-between h-40 transition-all hover:-translate-y-1">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/10 transition-colors"></div>
                        <div className="relative z-10 flex items-center justify-between">
                            <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.25em]">{t.volunteer_rescues}</p>
                            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md border border-white/10">
                                <Trophy size={18} className="text-[#82B882]" />
                            </div>
                        </div>
                        <div className="relative z-10">
                            <h3 className="text-5xl font-black tracking-tighter mb-2 font-heading">{user?.rescuesCount || 0}</h3>
                            <div className="flex items-center gap-2">
                                <div className="h-1.5 w-1.5 bg-green-400 rounded-full shadow-[0_0_10px_#4ade80]"></div>
                                <span className="text-[9px] font-black uppercase tracking-widest text-[#82B882]/80">Sector Active</span>
                            </div>
                        </div>
                    </div>

                    {/* Card 2: BADGES EARNED */}
                    <div className="md:col-span-4 bg-white border-2 border-[#C8DCC8]/30 rounded-[2rem] p-6 relative overflow-hidden shadow-xl shadow-gray-200/50 group flex flex-col justify-between h-40 transition-all hover:border-[#2D6B2D]/40">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#F5F8F5] rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
                        <div className="relative z-10 flex items-center justify-between">
                            <p className="text-[10px] font-black text-[#2D6B2D] uppercase tracking-[0.25em]">{t.volunteer_badges}</p>
                            <div className="p-2 bg-[#F5F8F5] rounded-xl border border-[#C8DCC8]/50">
                                <Shield size={18} className="text-[#2D6B2D]" />
                            </div>
                        </div>
                        <div className="relative z-10 flex flex-wrap gap-2 mb-1">
                            {user?.badges?.length > 0 ? (
                                user.badges.map((badge, idx) => (
                                    <span key={idx} className="px-3 py-1.5 bg-[#F5F8F5] border border-[#C8DCC8] text-[#1B3D1B] text-[9px] font-black uppercase rounded-xl tracking-wider flex items-center gap-2 shadow-sm hover:shadow-md hover:border-[#2D6B2D]/40 transition-all">
                                        <div className="w-2 h-2 bg-amber-400 rounded-full shadow-[0_0_8px_rgba(251,191,36,0.6)]"></div> {badge}
                                    </span>
                                ))
                            ) : (
                                <div className="flex flex-col gap-1">
                                    <p className="text-[10px] font-bold text-[#82B882] italic uppercase tracking-widest">No badges earned yet</p>
                                    <p className="text-[8px] font-medium text-[#c8dcc8] uppercase tracking-wider">Complete missions to unlock</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Card 3: DEPLOYMENT INFO */}
                    <div className="md:col-span-4 bg-gradient-to-br from-[#F5F8F5] to-white border-2 border-dashed border-[#C8DCC8] rounded-[2rem] p-6 flex flex-col justify-between h-40 hover:border-[#2D6B2D]/40 hover:bg-white transition-all shadow-lg shadow-gray-100 shadow-inner group">
                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-black text-[#2D6B2D] uppercase tracking-[0.25em]">{t.deployment_info}</p>
                            <div className="p-2 bg-white rounded-xl shadow-sm border border-[#C8DCC8]/30 group-hover:rotate-12 transition-transform">
                                <MapPin size={18} className="text-[#2D6B2D]" />
                            </div>
                        </div>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[#2D6B2D]/10 flex items-center justify-center text-[#2D6B2D] font-black text-[10px]">T</div>
                                <div>
                                    <span className="text-[7px] font-black text-[#82B882] uppercase tracking-[0.2em] block mb-0.5">{t.team_label}</span>
                                    <h4 className="text-[11px] font-black text-[#1B3D1B] uppercase tracking-tight line-clamp-1">{squad?.name || 'Assigned to General Node'}</h4>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[#82B882]/10 flex items-center justify-center text-[#82B882] font-black text-[10px]">L</div>
                                <div>
                                    <span className="text-[7px] font-black text-[#82B882] uppercase tracking-[0.2em] block mb-0.5">{t.leader_label}</span>
                                    <p className="text-[10px] font-bold text-[#1B3D1B] uppercase tracking-widest">{squad?.leader?.name || 'Sector Controller'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mt-10 mb-6" ref={statusRef}>
                    <div className="relative flex-1 sm:flex-none">
                        <button onClick={() => setIsStatusOpen(!isStatusOpen)} className="w-full sm:w-44 px-5 h-12 bg-white border-2 border-[#C8DCC8] rounded-xl flex items-center justify-between group hover:border-[#2D6B2D] transition-all shadow-sm">
                            <div className="flex items-center gap-3 text-[#1B3D1B]">
                                <Activity size={16} className="text-[#82B882] group-hover:text-[#2D6B2D]" />
                                <span className="text-[10px] font-black uppercase tracking-widest">{statusFilter}</span>
                            </div>
                            <ChevronDown size={14} className={`text-[#C8DCC8] transition-transform duration-300 ${isStatusOpen ? 'rotate-180 text-[#2D6B2D]' : ''}`} />
                        </button>
                        {isStatusOpen && (
                            <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white border-2 border-[#C8DCC8] rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                {['All', 'Pending', 'In Progress', 'Rescued', 'Resolved / Treated'].map(item => (
                                    <div key={item} onClick={() => { setStatusFilter(item); setIsStatusOpen(false); }} className={`px-5 py-3 text-[10px] font-black uppercase tracking-widest cursor-pointer transition-colors ${statusFilter === item ? 'bg-[#2D6B2D] text-white' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}>{item}</div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Task List */}
                <div className="grid grid-cols-1 gap-4">
                    {filteredTasks.length === 0 ? (
                        <div className="bg-white border-2 border-dashed border-[#C8DCC8] rounded-[2rem] p-16 text-center animate-in fade-in zoom-in-95 duration-700">
                            <div className="w-20 h-20 bg-[#F5F8F5] rounded-full flex items-center justify-center mx-auto mb-6"><Activity size={40} className="text-[#C8DCC8]" /></div>
                            <h3 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight mb-2">No Missions Found</h3>
                            <p className="text-[10px] font-bold text-[#82B882] uppercase tracking-widest">Sector clear. Stand by for updates.</p>
                        </div>
                    ) : (
                        filteredTasks.map((task) => (
                            <div key={task._id} className={`group bg-white border-2 border-[#C8DCC8] rounded-[2rem] hover:border-[#2D6B2D] hover:shadow-xl hover:shadow-[#2D6B2D]/5 transition-all duration-300 relative ${openUpdateId === task._id ? 'z-[70]' : 'z-0'}`}>
                                <div className="p-6 sm:p-8 flex flex-col md:flex-row gap-8">
                                    <div onClick={() => task.imageUrl && setPreviewImage(task.imageUrl)} className="w-full md:w-48 aspect-square bg-[#F5F8F5] rounded-[1.5rem] overflow-hidden flex-shrink-0 relative group/img cursor-pointer shadow-inner border border-[#C8DCC8]/40 flex items-center justify-center">
                                        {task.imageUrl ? (
                                            <>
                                                <img
                                                    src={task.imageUrl.startsWith('http') || task.imageUrl.startsWith('data:') ? task.imageUrl : `http://localhost:5000${task.imageUrl}`}
                                                    className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                                    crossOrigin="anonymous"
                                                />
                                                <div className="absolute inset-0 bg-[#1B3D1B]/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]"><Camera className="text-white" size={24} /></div>
                                                <button onClick={(e) => handleDownloadImage(task.imageUrl, e)} className="absolute bottom-3 right-3 p-2 bg-white/90 text-[#2D6B2D] rounded-lg opacity-0 group-hover/img:opacity-100 transition-all hover:bg-white"><Download size={14} /></button>
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center gap-2 opacity-30">
                                                <PawPrint size={32} className="text-[#2D6B2D]" />
                                                <span className="text-[8px] font-black uppercase tracking-widest">No Intel Photo</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-4">
                                            <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 ${task.status === 'Pending' ? 'bg-amber-50 text-amber-600 border-amber-200 shadow-sm shadow-amber-100' : task.status === 'In Progress' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-green-50 text-green-600 border-green-200'}`}>{task.status}</span>
                                            {task.assignedTo && (
                                                <span className="px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border-2 bg-purple-50 text-purple-600 border-purple-200 shadow-sm flex items-center gap-2">
                                                    <Shield size={10} />
                                                    Operative: {task.assignedTo.name}
                                                </span>
                                            )}
                                            <span className="px-3 py-1 bg-[#F5F8F5] border border-[#C8DCC8] text-[#1B3D1B] text-[9px] font-black uppercase rounded-lg tracking-wider flex items-center gap-1.5"><MapPin size={10} className="text-[#82B882]" /> {task.location}</span>
                                            <span className="px-3 py-1 bg-white border border-[#C8DCC8]/60 text-[#2D6B2D] text-[9px] font-black uppercase rounded-lg tracking-wider">Sector: {task.zone}</span>
                                            <span className="px-3 py-1 bg-white border border-[#C8DCC8]/60 text-[#2D6B2D] text-[9px] font-black uppercase rounded-lg tracking-wider">Division: Ward {task.ward}</span>
                                        </div>
                                        <h3 className="text-xl font-black text-[#1B3D1B] tracking-tight mb-3 uppercase flex items-center gap-2 group-hover:text-[#2D6B2D] transition-colors">{task.condition} Report</h3>
                                        <p className="text-sm font-bold text-gray-500 italic leading-relaxed mb-6 group-hover:text-gray-600">"{task.description}"</p>
                                        <div className="flex flex-wrap items-center justify-between gap-6 pt-6 border-t border-[#F5F8F5]">
                                            <div className="flex items-center gap-4 text-[#82B882]">
                                                <div className="flex flex-col"><span className="text-[8px] font-black uppercase tracking-widest mb-0.5">Reported At</span><div className="flex items-center gap-1.5 text-[#1B3D1B] font-bold text-xs"><Clock size={12} className="text-[#2D6B2D]" /> {new Date(task.createdAt).toLocaleString()}</div></div>
                                            </div>
                                            <div className="relative" ref={openUpdateId === task._id ? updateRef : null}>
                                                <button onClick={() => setOpenUpdateId(openUpdateId === task._id ? null : task._id)} className="px-6 py-3.5 bg-[#1B3D1B] text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-3 hover:bg-black transition-all shadow-lg active:scale-95 group-hover:bg-[#2D6B2D]">
                                                    Update Status
                                                    <ChevronDown size={14} className={`transition-transform duration-300 ${openUpdateId === task._id ? 'rotate-180' : ''}`} />
                                                </button>
                                                {openUpdateId === task._id && (
                                                    <div className="absolute bottom-[calc(100%+12px)] right-0 w-48 bg-white border-2 border-[#C8DCC8] rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                                                        {['Pending', 'In Progress', 'Rescued', 'Resolved / Treated'].map((status) => (
                                                            <div key={status} onClick={() => { updateStatus(task._id, status); setOpenUpdateId(null); }} className={`px-5 py-4 text-[10px] font-black uppercase tracking-widest flex items-center justify-between cursor-pointer transition-colors ${task.status === status ? 'bg-[#F5F8F5] text-[#2D6B2D]' : 'text-[#1B3D1B] hover:bg-[#F5F8F5]'}`}>
                                                                {status} {task.status === status && <Shield size={12} />}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {evidenceModal && (
                <div className="fixed inset-0 z-[100] bg-[#1B3D1B]/40 backdrop-blur-md flex items-center justify-center p-6">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-10 shadow-2xl border-2 border-[#C8DCC8] text-center">
                        <Camera className="text-[#2D6B2D] mx-auto mb-4" size={32} />
                        <h3 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight mb-2">Show Proof</h3>
                        <p className="text-[10px] font-bold text-[#82B882] uppercase tracking-widest mb-8">Show a photo to complete this mission.</p>
                        <div onClick={() => fileInputRef.current.click()} className="w-full aspect-square bg-[#F5F8F5] border-2 border-dashed border-[#C8DCC8] rounded-[2rem] flex flex-col items-center justify-center overflow-hidden cursor-pointer group hover:border-[#2D6B2D] transition-all mb-8 shadow-inner">
                            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleEvidenceChange} capture="environment" />
                            {evidencePreview ? <img src={evidencePreview} className="w-full h-full object-cover" /> : <div className="flex flex-col items-center"><UploadCloud className="text-[#82B882] mb-3 group-hover:scale-110 transition-transform" size={40} /><span className="text-[9px] font-black text-[#82B882]/60 uppercase tracking-widest">Snap or Upload</span></div>}
                        </div>
                        <div className="flex gap-4">
                            <button onClick={() => { setEvidenceModal(null); setEvidencePreview(null); }} className="flex-1 py-4 border-2 border-[#C8DCC8] rounded-2xl font-black text-[9px] uppercase tracking-widest text-[#82B882] active:scale-95 transition-transform">Cancel</button>
                            <button onClick={() => processStatusUpdate(evidenceModal.id, evidenceModal.newStatus, evidencePreview)} disabled={!evidencePreview} className="flex-1 py-4 bg-[#1B3D1B] text-white rounded-2xl font-black text-[9px] uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-transform">Finish Task</button>
                        </div>
                    </div>
                </div>
            )}

            {previewImage && (
                <div className="fixed inset-0 z-[200] bg-[#1B3D1B]/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
                    <button onClick={() => setPreviewImage(null)} className="absolute top-6 right-6 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-colors"><X size={24} /></button>
                    <div className="relative max-w-4xl w-full max-h-[75vh] flex items-center justify-center rounded-2xl overflow-hidden shadow-2xl">
                        <img src={previewImage.startsWith('http') || previewImage.startsWith('data:') ? previewImage : `http://localhost:5000${previewImage}`} alt="Preview" className="max-w-full max-h-[75vh] object-contain" crossOrigin="anonymous" />
                    </div>
                    <button onClick={() => handleDownloadImage(previewImage)} className="mt-8 px-8 py-3.5 bg-[#2D6B2D] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#1B3D1B] transition-all flex items-center gap-2 shadow-lg hover:scale-105 active:scale-95"><Download size={16} /> Download Full Image</button>
                </div>
            )}

            {achievementAlert && (
                <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[200] bg-[#1B3D1B] text-white px-10 py-6 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.3)] border-b-4 border-amber-500 animate-in slide-in-from-top-12 duration-700 flex flex-col items-center text-center">
                    <Trophy className="text-amber-400 mb-2" size={40} fill="currentColor" />
                    <p className="text-[8px] font-black uppercase tracking-[0.5em] text-amber-500/80 mb-1">{t.reward_notification}</p>
                    <p className="text-xl font-black tracking-tight">{achievementAlert}</p>
                </div>
            )}

            {alertToast && (
                <div className="fixed bottom-8 right-8 z-[150] bg-white border-2 border-[#1B3D1B] rounded-[2rem] p-6 shadow-2xl flex items-center gap-6 animate-in slide-in-from-right-12 duration-500 max-w-sm">
                    <div className="h-12 w-12 bg-[#2D6B2D] rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-[#2D6B2D]/20"><BellRing size={22} /></div>
                    <div className="min-w-0 pr-4">
                        <p className="text-[8px] font-black text-[#2D6B2D] uppercase tracking-[0.4em] mb-1">New Report Location</p>
                        <p className="text-sm font-black text-[#1B3D1B] truncate uppercase tracking-tight">{alertToast.location}</p>
                    </div>
                    <button onClick={() => setAlertToast(null)} className="p-2 hover:bg-[#F5F8F5] rounded-xl transition-colors"><X size={16} className="text-[#1B3D1B]/30" /></button>
                </div>
            )}
        </div>
    );
};

export default VolunteerDashboard;
