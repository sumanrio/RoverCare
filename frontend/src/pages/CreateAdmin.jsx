import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UserPlus, Mail, Lock, ShieldCheck, ArrowRight, ShieldAlert, Cpu, Fingerprint, Activity, CheckCircle } from 'lucide-react';

const CreateAdmin = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setIsError(false);

        try {
            const config = {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            };

            await axios.post('http://localhost:5000/api/auth/register', {
                ...formData,
                role: 'admin'
            }, config);

            setMessage('Administrative node initialization complete. Unit deployed.');
            setFormData({ name: '', email: '', password: '' });

            setTimeout(() => navigate('/super-admin'), 3000);
        } catch (err) {
            setIsError(true);
            setMessage(err.response?.data?.message || 'Deployment protocol breached. Entity already exists.');
        } finally {
            setLoading(false);
        }
    };

    const inputCls = "w-full pl-11 pr-4 py-3.5 bg-white/5 border-2 border-white/10 rounded-2xl focus:outline-none focus:border-white focus:ring-4 focus:ring-white/5 transition-all font-bold text-white text-sm placeholder-white/30 shadow-sm";

    return (
        <div className="h-screen overflow-hidden relative font-body bg-[#F5F8F5]">

            {/* ── Background Diagonal (Ref: Report Page) ── */}
            <div className="hidden lg:block absolute inset-0 bg-[#1B3D1B] z-0" style={{ clipPath: 'polygon(55% 0, 100% 0, 100% 100%, 45% 100%)' }}>
                <div className="absolute top-[-50px] right-[-50px] w-[500px] h-[500px] rounded-full bg-[#2D6B2D]/40 blur-[100px] pointer-events-none"></div>
                <div className="absolute bottom-[-100px] right-[10%] w-[400px] h-[400px] rounded-full bg-[#499167]/20 blur-[100px] pointer-events-none"></div>

                {/* Tactical Grid */}
                <div
                    className="absolute inset-0 pointer-events-none opacity-[0.05]"
                    style={{
                        backgroundImage: 'linear-gradient(rgba(145, 249, 229, 0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(145, 249, 229, 0.2) 1px, transparent 1px)',
                        backgroundSize: '48px 48px'
                    }}
                />
            </div>

            {/* Mobile dark bg fallback */}
            <div className="lg:hidden absolute top-0 left-0 right-0 h-[35vh] bg-[#F5F8F5] z-0"></div>

            <div className="relative z-10 flex flex-col lg:flex-row h-full">

                {/* ── Left Panel (Now Light) ── */}
                <div className="w-full lg:w-[45%] flex flex-col justify-between pt-28 lg:pt-32 pb-12 pl-8 lg:pl-16 xl:pl-24 pr-8">
                    <div className="flex flex-col justify-center h-full -mt-10 lg:-mt-16">
                        <h1 className="text-5xl lg:text-7xl font-black text-[#1B3D1B] leading-[0.95] tracking-tighter font-heading mb-8">
                            Unit<br />
                            <span className="text-[#2D6B2D]">Deployment.</span>
                        </h1>

                        <p className="text-[#1B3D1B]/60 font-semibold text-sm leading-relaxed max-w-sm mb-12">
                            Initialize a new administrative node within the RoverCare Master Registry. This action grants Level 2 system clearance.
                        </p>

                    </div>

                </div>

                {/* ── Right Panel — Green Form ── */}
                <div className="w-full lg:w-[50%] lg:ml-auto h-full pt-10 lg:pt-32 pb-6 px-6 lg:pl-16 lg:pr-24 flex flex-col justify-center overflow-y-auto z-10">
                    <div className="w-full max-w-sm xl:max-w-md mx-auto flex flex-col justify-center min-h-full pb-10">

                        {/* Status message */}
                        {message && (
                            <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl mb-8 text-xs font-black uppercase tracking-wider border-2 ${isError
                                ? 'bg-red-500/20 border-red-500/30 text-red-200'
                                : 'bg-white/10 border-white/20 text-white'
                                }`}>
                                {isError ? <ShieldAlert size={18} /> : <CheckCircle size={18} />}
                                {message}
                            </div>
                        )}

                        <div className="mb-10">
                            <h2 className="text-3xl font-black text-white tracking-tight uppercase mb-2">Initialize Node</h2>
                            <p className="text-white/60 font-bold text-[10px] uppercase tracking-widest">Enter Admin Credentials</p>
                        </div>

                        <form onSubmit={handleSubmit} className="flex flex-col gap-6">

                            {/* Name */}
                            <div className="flex flex-col gap-2">
                                <label className="text-[9px] font-black text-white/50 uppercase tracking-[0.3em] pl-1">Personnel Name</label>
                                <div className="relative group">
                                    <UserPlus className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-white transition-colors pointer-events-none" size={18} />
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        required
                                        placeholder="Full legal name"
                                        className={inputCls}
                                    />
                                </div>
                            </div>

                            {/* Email */}
                            <div className="flex flex-col gap-2">
                                <label className="text-[9px] font-black text-white/50 uppercase tracking-[0.3em] pl-1">Official Comm Link</label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-white transition-colors pointer-events-none" size={18} />
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                        placeholder="admin@rovercare.ops"
                                        className={inputCls}
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div className="flex flex-col gap-2">
                                <label className="text-[9px] font-black text-white/50 uppercase tracking-[0.3em] pl-1">Access Passphrase</label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-white transition-colors pointer-events-none" size={18} />
                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        required
                                        placeholder="••••••••••••"
                                        className={inputCls}
                                    />
                                </div>
                            </div>

                            {/* Submit */}
                            <div className="mt-4">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={`w-full h-16 rounded-2xl font-black text-sm uppercase tracking-[0.25em] flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl ${loading
                                        ? 'bg-white/20 text-white/50 cursor-not-allowed shadow-none'
                                        : 'bg-white text-[#1B3D1B] hover:bg-[#F5F8F5] hover:-translate-y-0.5 shadow-black/20'
                                        }`}
                                >
                                    {loading ? (
                                        <div className="flex items-center gap-3">
                                            <div className="h-5 w-5 border-2 border-[#1B3D1B]/30 border-t-[#1B3D1B] rounded-full animate-spin" />
                                            <span>Deploying...</span>
                                        </div>
                                    ) : (
                                        <><span>Authorize Unit</span> <ArrowRight size={20} /></>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreateAdmin;
