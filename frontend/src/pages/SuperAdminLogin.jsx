import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, ArrowRight, ShieldAlert } from 'lucide-react';

const SuperAdminLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [focused, setFocused] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const result = await login(email, password);
        setLoading(false);
        if (result.success) {
            const userData = JSON.parse(localStorage.getItem('user') || '{}');
            if (userData.role === 'superadmin') {
                navigate('/super-admin');
            } else {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setError('Access denied. This portal is restricted to Super Admins only.');
            }
        } else {
            setError(result.message || 'Invalid credentials. Access rejected.');
        }
    };

    return (
        <div className="min-h-screen flex font-body overflow-hidden">

            {/* ── Left Panel — Deep Dark ── */}
            <div className="hidden lg:flex lg:w-1/2 bg-[#0A0A0A] flex-col justify-between p-14 relative overflow-hidden">

                {/* Animated background orbs */}
                <div className="absolute top-[-120px] left-[-120px] w-[500px] h-[500px] rounded-full bg-[#3F4531]/40 blur-[120px] pointer-events-none" />
                <div className="absolute bottom-[-80px] right-[-80px] w-[400px] h-[400px] rounded-full bg-[#5FDD9D]/10 blur-[100px] pointer-events-none" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[#499167]/10 blur-[130px] pointer-events-none" />

                {/* Grid overlay */}
                <div
                    className="absolute inset-0 pointer-events-none opacity-[0.04]"
                    style={{
                        backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
                        backgroundSize: '48px 48px'
                    }}
                />

                {/* Back button */}
                <button
                    onClick={() => navigate('/')}
                    className="relative z-10 text-white/40 hover:text-white/80 transition-colors text-xs font-black uppercase tracking-widest flex items-center gap-1.5 w-fit"
                >
                    ← Return to Base
                </button>

                {/* Main content */}
                <div className="relative z-10">
                    {/* Badge */}
                    <div className="inline-flex items-center gap-2.5 bg-[#3F4531]/60 border border-[#91F9E5]/20 rounded-full px-5 py-2 mb-8 backdrop-blur-sm">
                        <div className="h-1.5 w-1.5 rounded-full bg-[#91F9E5]" />
                        <span className="text-[#91F9E5] text-[9px] font-black uppercase tracking-[0.4em]">Master Control</span>
                    </div>

                    <h2 className="text-6xl font-black text-white leading-[0.95] tracking-tighter font-heading mb-6">
                        Superuser<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#91F9E5] via-[#76F7BF] to-[#5FDD9D]">
                            Command.
                        </span>
                    </h2>
                    <p className="text-white/30 font-semibold text-sm leading-relaxed max-w-xs">
                        The highest level of authority. This portal is exclusively for verified super administrators.
                    </p>

                    {/* Privilege tiers */}
                    <div className="mt-12 space-y-3">
                        {[
                            { label: 'Full System Oversight', desc: 'All users, roles & data' },
                            { label: 'Irreversible Operations', desc: 'Delete, promote & revoke' },
                            { label: 'Audit & Surveillance', desc: 'Complete activity logs' },
                        ].map((item, i) => (
                            <div key={i} className="flex items-start gap-4 group">
                                <div className="mt-0.5 h-5 w-5 rounded-md bg-[#3F4531] border border-[#91F9E5]/20 flex items-center justify-center shrink-0 group-hover:bg-[#91F9E5]/20 transition-colors">
                                    <div className="h-1.5 w-1.5 rounded-full bg-[#5FDD9D]" />
                                </div>
                                <div>
                                    <p className="text-white/80 text-xs font-black uppercase tracking-wider">{item.label}</p>
                                    <p className="text-white/25 text-[10px] font-semibold mt-0.5">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="relative z-10 border-t border-white/5 pt-6">
                    <p className="text-white/20 text-[10px] font-bold uppercase tracking-widest">
                        RoverCare · Restricted Access · All Sessions Logged
                    </p>
                </div>
            </div>

            {/* ── Right Panel — Login Form ── */}
            <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#F2F4F0] p-8 relative overflow-hidden">

                {/* Subtle background pattern */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
                    style={{
                        backgroundImage: 'radial-gradient(circle, #3F4531 1px, transparent 1px)',
                        backgroundSize: '28px 28px'
                    }}
                />
                <div className="absolute top-[-100px] right-[-100px] w-[350px] h-[350px] rounded-full bg-[#3F4531]/5 blur-[100px] pointer-events-none" />

                <div className="w-full max-w-sm relative z-10">

                    {/* Mobile logo */}
                    <div className="flex items-center gap-2.5 mb-10 lg:hidden">
                        <div className="h-8 w-8 bg-[#0A0A0A] rounded-lg flex items-center justify-center">
                            <ShieldAlert className="w-4 h-4 text-[#91F9E5]" />
                        </div>
                        <span className="text-sm font-black text-[#0A0A0A] uppercase tracking-[0.25em]">SuperAdmin Portal</span>
                    </div>

                    {/* Header */}
                    <div className="mb-10">
                        <div className="inline-flex items-center gap-2 bg-[#3F4531]/10 border border-[#3F4531]/20 rounded-full px-4 py-1.5 mb-5">
                            <div className="h-1.5 w-1.5 rounded-full bg-[#499167]" />
                            <span className="text-[#3F4531] text-[8px] font-black uppercase tracking-[0.35em]">Restricted Portal</span>
                        </div>
                        <h1 className="text-4xl font-black text-[#0A0A0A] tracking-tight font-heading mb-2">
                            Master Entry
                        </h1>
                        <p className="text-[#3F4531]/60 font-semibold text-sm">
                            Super Administrator credentials required.
                        </p>
                    </div>

                    {/* Error Alert */}
                    {error && (
                        <div className="bg-red-50 border-2 border-red-200/80 text-red-700 px-5 py-4 rounded-2xl mb-6 flex items-start gap-3">
                            <ShieldAlert className="shrink-0 mt-0.5" size={16} />
                            <p className="text-xs font-black leading-relaxed">{error}</p>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                        {/* Email */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[9px] font-black text-[#3F4531] uppercase tracking-[0.3em] ml-1">
                                Master Identifier
                            </label>
                            <div className="relative group">
                                <Mail
                                    className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${focused === 'email' ? 'text-[#3F4531]' : 'text-[#3F4531]/30'}`}
                                    size={17}
                                />
                                <input
                                    id="superadmin-email"
                                    type="email"
                                    className="w-full pl-11 pr-4 py-4 bg-white border-2 border-[#3F4531]/15 rounded-2xl focus:outline-none focus:border-[#3F4531] focus:ring-4 focus:ring-[#3F4531]/8 transition-all font-semibold text-[#0A0A0A] text-sm placeholder-[#3F4531]/25 shadow-sm"
                                    placeholder="root@rovercare.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onFocus={() => setFocused('email')}
                                    onBlur={() => setFocused('')}
                                    required
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[9px] font-black text-[#3F4531] uppercase tracking-[0.3em] ml-1">
                                Access Key
                            </label>
                            <div className="relative group">
                                <Lock
                                    className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${focused === 'password' ? 'text-[#3F4531]' : 'text-[#3F4531]/30'}`}
                                    size={17}
                                />
                                <input
                                    id="superadmin-password"
                                    type="password"
                                    className="w-full pl-11 pr-4 py-4 bg-white border-2 border-[#3F4531]/15 rounded-2xl focus:outline-none focus:border-[#3F4531] focus:ring-4 focus:ring-[#3F4531]/8 transition-all font-semibold text-[#0A0A0A] text-sm placeholder-[#3F4531]/25 shadow-sm"
                                    placeholder="••••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onFocus={() => setFocused('password')}
                                    onBlur={() => setFocused('')}
                                    required
                                />
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            id="superadmin-submit"
                            type="submit"
                            disabled={loading}
                            className={`mt-2 py-4 w-full rounded-2xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-95 ${loading
                                ? 'bg-[#3F4531]/50 cursor-not-allowed text-white/60'
                                : 'bg-[#0A0A0A] text-white hover:bg-[#3F4531] hover:-translate-y-0.5 shadow-xl shadow-black/20'
                                }`}
                        >
                            {loading ? (
                                <span className="flex items-center gap-3">
                                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Authenticating...
                                </span>
                            ) : (
                                <>
                                    <span>Validate Authority</span>
                                    <ArrowRight size={16} />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Security warning */}
                    <div className="mt-8 p-4 bg-[#3F4531]/6 border border-[#3F4531]/12 rounded-2xl">
                        <p className="text-center text-[9px] font-black text-[#3F4531]/50 uppercase tracking-widest leading-relaxed">
                            ⚠ Unauthorized access attempts are monitored and logged.<br />
                            Super Administrator access only.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperAdminLogin;
