import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { QrCode, UploadCloud, CheckCircle, AlertTriangle, ShieldAlert, Laptop, Globe, Cpu, MoreHorizontal, ArrowLeft, BellRing, MapPin, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QrUpload = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [upiId, setUpiId] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);

    useEffect(() => {
        if (user && user.role === 'superadmin') {
            axios.get('http://localhost:5000/api/settings/qr')
                .then(res => {
                    if (res.data.upiId) setUpiId(res.data.upiId);
                })
                .catch(err => console.error(err));
        }
    }, [user]);

    // Strict UI restriction (super admin only)
    if (!user || user.role !== 'superadmin') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] font-body text-center p-4">
                <div className="animate-in fade-in zoom-in-95 duration-500">
                    <ShieldAlert className="mx-auto text-rose-500 mb-6" size={56} />
                    <h1 className="text-2xl font-black text-[#1B3D1B] uppercase tracking-tight">Access Restricted</h1>
                    <p className="text-[#82B882] text-[10px] font-black uppercase tracking-[0.2em] mt-2 italic">Master Clearance Level Required</p>
                    <button
                        onClick={() => navigate('/super-admin')}
                        className="mt-8 px-8 py-3 bg-[#1B3D1B] text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-black transition-all shadow-xl active:scale-95"
                    >
                        RETURN TO COMMAND CENTER
                    </button>
                </div>
            </div>
        );
    }

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setSuccess('');
            setError('');
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result);
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file && !upiId.trim()) {
            setError('System Alert: Asset or UPI ID missing. Please provide at least one.');
            return;
        }

        setLoading(true);
        setError('');
        setSuccess('');

        const formData = new FormData();
        if (file) formData.append('qrImage', file);
        if (upiId.trim()) formData.append('upiId', upiId.trim());

        try {
            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }
            };
            const res = await axios.post('http://localhost:5000/api/settings/qr', formData, config);
            if (res.data.success) {
                setSuccess('SYNCHRONIZATION COMPLETE: QR signature broadcasted to global nodes.');
                setFile(null);
                setPreview(null);
            }
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'PROTOCOL ERROR: Synchronization failed. Check secure channel status.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAF8] font-body flex flex-col relative overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[50%] aspect-square rounded-full bg-[#2D6B2D]/5 blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] aspect-square rounded-full bg-[#1B3D1B]/5 blur-[120px] pointer-events-none"></div>

            <div className="max-w-full mx-auto px-4 lg:px-6 w-full relative z-10 py-6 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Compact Header */}
                <div className="flex items-center justify-between h-8 mb-10">
                    <div className="flex items-center gap-4">
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black text-[#1B3D1B] tracking-tight uppercase leading-tight">Asset Routing</h1>
                            <div className="flex items-center gap-2 mt-1">
                                <p className="text-[#82B882] text-[10px] font-black uppercase tracking-widest leading-none italic">System Config</p>
                                <span className="px-2 py-0.5 bg-[#2D6B2D]/10 text-[#2D6B2D] text-[9px] font-black uppercase rounded-md tracking-wider">Master Control</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button className="p-1.5 bg-white border border-[#C8DCC8] rounded-lg text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm" title="Sector Alerts">
                            <BellRing size={20} />
                        </button>
                        <button className="p-1.5 bg-white border border-[#C8DCC8] rounded-lg text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm" title="Network Map">
                            <MapPin size={20} />
                        </button>
                        <button className="p-1.5 bg-white border border-[#C8DCC8] rounded-lg text-[#2D6B2D] hover:bg-[#F5F8F5] transition-all shadow-sm" title="Sync Status">
                            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left Panel: Upload System */}
                    <div className="lg:col-span-12">
                        <div className="bg-white border border-[#C8DCC8] rounded-[2rem] shadow-sm overflow-hidden flex flex-col">
                            {/* Card Header Strip */}
                            <div className="px-6 py-4 border-b border-[#F8FAF8] flex items-center justify-between bg-gradient-to-r from-white to-[#F5F8F5]/50">
                                <div className="flex items-center gap-3">
                                    <div className="p-1.5 bg-[#2D6B2D]/10 text-[#2D6B2D] rounded-lg">
                                        <Globe size={18} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-black text-[#1B3D1B] uppercase tracking-tight">Global QR Registry</h3>
                                        <p className="text-[7px] font-black text-[#82B882] uppercase tracking-[0.1em]">Protocol: Philanthropy Layer v2.1</p>
                                    </div>
                                </div>
                                <MoreHorizontal size={18} className="text-[#C8DCC8]" />
                            </div>

                            <div className="p-6">
                                {success && (
                                    <div className="mb-4 p-4 bg-[#2D6B2D]/5 border border-[#2D6B2D]/10 text-[#2D6B2D] rounded-[1rem] flex items-center gap-4 animate-in fade-in slide-in-from-top-2">
                                        <div className="h-7 w-7 bg-[#2D6B2D] text-white rounded-full flex items-center justify-center shadow-lg shadow-[#2D6B2D]/20">
                                            <CheckCircle size={16} />
                                        </div>
                                        <p className="text-[9px] font-black uppercase tracking-wider">{success}</p>
                                    </div>
                                )}

                                {error && (
                                    <div className="mb-4 p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-[1rem] flex items-center gap-4 animate-in fade-in slide-in-from-top-2">
                                        <div className="h-7 w-7 bg-rose-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-rose-500/20">
                                            <AlertTriangle size={16} />
                                        </div>
                                        <p className="text-[9px] font-black uppercase tracking-wider">{error}</p>
                                    </div>
                                )}

                                <form onSubmit={handleUpload} className="space-y-6">
                                    <div className="flex flex-col gap-2">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] pl-2">System UPI ID Config</label>
                                        <input
                                            type="text"
                                            value={upiId}
                                            onChange={(e) => setUpiId(e.target.value)}
                                            placeholder="rovercare@upi"
                                            className="w-full px-6 py-4 bg-[#F8FAF8] border border-[#C8DCC8] rounded-[1rem] focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-bold text-[#1B3D1B] text-sm"
                                        />
                                    </div>

                                    <div className="pt-2">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] pl-2 block mb-3">Global QR Asset Config</label>
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className={`relative border-2 border-dashed rounded-[2rem] p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-500 group overflow-hidden ${preview ? 'border-[#2D6B2D] bg-[#2D6B2D]/5' : 'border-[#C8DCC8] bg-[#F8FAF8] hover:bg-white hover:border-[#2D6B2D]'
                                                }`}
                                        >
                                            <input
                                                type="file"
                                                accept="image/png, image/jpeg, image/jpg"
                                                className="hidden"
                                                ref={fileInputRef}
                                                onChange={handleFileChange}
                                            />

                                            {/* Animated Background Decoration */}
                                            <div className="absolute top-0 left-0 w-full h-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                <div className="absolute -top-10 -left-10 w-32 h-32 bg-[#2D6B2D]/10 rounded-full blur-2xl"></div>
                                                <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-[#1B3D1B]/10 rounded-full blur-2xl"></div>
                                            </div>

                                            {preview ? (
                                                <div className="relative z-10 flex flex-col items-center gap-6 animate-in zoom-in-95 duration-300">
                                                    <div className="relative">
                                                        <div className="absolute inset-0 bg-[#2D6B2D] blur-2xl opacity-10 rounded-3xl"></div>
                                                        <div className="w-64 h-64 bg-white p-3 rounded-[2rem] shadow-2xl border border-[#2D6B2D]/20 transform group-hover:scale-105 transition-transform">
                                                            <img src={preview} alt="QR Preview" className="w-full h-full object-contain rounded-[1.5rem]" />
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-col items-center gap-1">
                                                        <p className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-[0.2em] group-hover:text-[#2D6B2D] transition-colors">Asset Staged</p>
                                                        <p className="text-[7px] font-black text-[#82B882] uppercase tracking-[0.1em]">Ready for global broadcast</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="relative z-10 space-y-6 flex flex-col items-center group-hover:-translate-y-1 transition-transform">
                                                    <div className="w-24 h-24 bg-white rounded-[1.5rem] shadow-xl border border-[#C8DCC8] flex items-center justify-center text-[#2D6B2D] transform group-hover:rotate-12 group-hover:scale-110 transition-all duration-500">
                                                        <QrCode size={42} strokeWidth={1.5} />
                                                    </div>
                                                    <div className="space-y-1.5 px-8">
                                                        <h3 className="text-lg font-black text-[#1B3D1B] uppercase tracking-tight">Stage New Asset</h3>
                                                        <p className="text-[8px] font-black text-[#82B882] uppercase tracking-[0.2em] max-w-[200px] leading-relaxed mx-auto">
                                                            Select high-resolution QR signal (PNG/JPG Max 5MB)
                                                        </p>
                                                    </div>
                                                    <div className="px-6 py-2 bg-white border border-[#C8DCC8] rounded-full text-[7px] font-black text-[#2D6B2D] uppercase tracking-widest shadow-sm group-hover:border-[#2D6B2D] group-hover:bg-[#2D6B2D] group-hover:text-white transition-all">
                                                        Browse Local Storage
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-6">
                                        <div className="flex items-center gap-4 text-[#82B882]">
                                            <div className="flex items-center gap-2">
                                                <Cpu size={14} className="opacity-50" />
                                                <span className="text-[7px] font-black uppercase tracking-widest">Master Auth Encrypted</span>
                                            </div>
                                            <div className="w-1 h-1 bg-[#C8DCC8] rounded-full"></div>
                                            <div className="flex items-center gap-2">
                                                <Laptop size={14} className="opacity-50" />
                                                <span className="text-[7px] font-black uppercase tracking-widest">TLS 1.3 Active</span>
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={loading || (!file && !upiId.trim())}
                                            className="w-full md:w-auto flex items-center justify-center gap-3 px-10 py-5 bg-[#1B3D1B] text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-[1.5rem] shadow-2xl shadow-[#1B3D1B]/30 hover:bg-black disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 relative overflow-hidden group"
                                        >
                                            {loading ? (
                                                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <>
                                                    <UploadCloud size={20} className="group-hover:-translate-y-1 transition-transform" />
                                                    <span>Broadcasting Signal</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>

                    {/* Footer Info Hub */}
                    <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { label: 'Asset Format', val: 'VECTOR / RASTER', icon: Globe },
                            { label: 'Transmission', val: 'GLOBAL CDN', icon: Globe },
                            { label: 'Security Level', val: 'L3 CLEARANCE', icon: ShieldAlert },
                        ].map((info, i) => (
                            <div key={i} className="bg-white border border-[#C8DCC8]/50 p-5 rounded-3xl flex items-center gap-4 shadow-sm">
                                <div className="p-2.5 bg-[#F8FAF8] text-[#2D6B2D] rounded-xl border border-[#C8DCC8]/30">
                                    <info.icon size={16} />
                                </div>
                                <div className="flex flex-col">
                                    <p className="text-[7px] font-black text-[#82B882] uppercase tracking-widest">{info.label}</p>
                                    <p className="text-[9px] font-black text-[#1B3D1B] uppercase tracking-wider">{info.val}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QrUpload;

