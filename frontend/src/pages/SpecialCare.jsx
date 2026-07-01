import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    BellRing, AlertCircle, Trophy, MapPin,
    Clock, Radio, ShieldAlert
} from 'lucide-react';

const SpecialCare = () => {
    const { user } = useAuth();
    const [specialCareTasks, setSpecialCareTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchData = async () => {
        try {
            setLoading(true);
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const res = await axios.get('http://localhost:5000/api/complaints/special-care', config);
            setSpecialCareTasks(res.data || []);
            setError('');
        } catch (err) {
            console.error('Failed to fetch special care tasks:', err);
            setError('Synchronization failure');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const claimMission = async (id) => {
        try {
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            await axios.put(`http://localhost:5000/api/complaints/${id}`, { status: 'In Progress' }, config);
            fetchData();
        } catch (error) {
            alert('Claim failed. Mission might have been secured by another unit.');
        }
    };

    if (loading && specialCareTasks.length === 0) return (
        <div className="flex flex-col justify-center items-center h-full min-h-[400px] bg-[#F8FAF8] font-body">
            <div className="h-10 w-10 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="text-rose-500 text-[10px] font-black uppercase tracking-[0.4em] flex items-center gap-2">
                <ShieldAlert size={18} className="" />
                Scanning Priority Nodes...
            </p>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAF8] pb-12 px-0 font-body selection:bg-rose-100">
            <div className="w-full px-5 lg:px-8 pb-10 relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between h-12 mt-1 mb-8">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-200">
                            <ShieldAlert size={20} />
                        </div>
                        <div className="flex flex-col">
                            <h1 className="text-xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">
                                Special Care Unit
                            </h1>
                            <p className="text-[#82B882] text-[9px] font-black uppercase tracking-widest mt-0.5">
                                Critical Sector Gaps Found • Deployment Ready
                            </p>
                        </div>
                    </div>
                </div>

                {/* Info Card */}
                <div className="bg-[#1B3D1B] rounded-[1.5rem] p-6 text-white mb-8 relative overflow-hidden shadow-xl">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 rounded-full blur-[60px] -mr-24 -mt-24"></div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-3">
                        </div>
                        <h2 className="text-xl font-black tracking-tight uppercase mb-2 max-w-2xl leading-tight">
                            NEED HELP.
                        </h2>
                        <p className="text-[#82B882] text-sm font-bold leading-relaxed opacity-90">
                            These reports are from areas with no local Team Lead and volunteers. Completing these tasks will earn you <span className="text-white italic">"Specialist Badge"</span> in achievements.
                        </p>
                    </div>
                </div>

                {/* Mission Grid */}
                {specialCareTasks.length === 0 ? (
                    <div className="bg-white border-2 border-dashed border-[#C8DCC8] rounded-[1.5rem] p-12 text-center">
                        <div className="w-16 h-16 bg-[#F8FAF8] rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                            <ShieldAlert size={32} className="text-[#C8DCC8]" />
                        </div>
                        <h3 className="text-lg font-black text-[#1B3D1B] uppercase tracking-tight mb-1">No Gaps Detected</h3>
                        <p className="text-[9px] font-bold text-[#82B882] uppercase tracking-widest">Command structure is currently stable.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {specialCareTasks.map(task => (
                            <div key={task._id} className="group bg-white border-2 border-rose-100 rounded-[1.5rem] p-6 shadow-lg shadow-rose-500/5 hover:border-rose-300 transition-all relative overflow-hidden flex flex-col h-full">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50 rounded-bl-full -mr-8 -mt-8 group-hover:bg-rose-100 transition-colors pointer-events-none"></div>

                                <div className="flex items-start justify-between relative z-10 mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 border border-rose-100 group-hover:bg-rose-500 group-hover:text-white transition-all shadow-sm">
                                            <AlertCircle size={20} />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-black text-[#1B3D1B] uppercase tracking-tight line-clamp-1">{task.location}</h3>
                                            <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest leading-none mt-1">Lacks Command Officer</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-[#F8FAF8] rounded-[1rem] p-4 mb-4 relative z-10 border border-rose-50 flex-grow">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Clock size={10} className="text-rose-400" />
                                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-widest">Elapsed: {Math.floor((new Date() - new Date(task.createdAt)) / 60000)}m</span>
                                    </div>
                                    <p className="text-[11px] font-bold text-gray-500 italic leading-relaxed line-clamp-3">"{task.description}"</p>
                                </div>

                                <div className="flex items-center justify-between mt-auto relative z-10">
                                    <div className="flex -space-x-2">
                                        <div className="w-7 h-7 rounded-full border-2 border-white bg-rose-100 flex items-center justify-center text-rose-600 font-black text-[9px] z-20 shadow-sm">+50</div>
                                        <div className="w-7 h-7 rounded-full border-2 border-white bg-amber-100 flex items-center justify-center text-amber-600 transition-transform group-hover:scale-110 z-10 shadow-sm" title="Specialist Badge Eligible">
                                            <Trophy size={14} />
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => claimMission(task._id)}
                                        className="px-6 py-2.5 bg-rose-600 text-white text-[9px] font-black uppercase tracking-[0.2em] rounded-xl shadow-lg shadow-rose-200 hover:bg-rose-700 hover:-translate-y-1 transition-all active:scale-95"
                                    >
                                        ENLIST NOW
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SpecialCare;
