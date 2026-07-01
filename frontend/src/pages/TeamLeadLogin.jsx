import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, ArrowRight, Users } from 'lucide-react';

const TeamLeadLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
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
            if (userData.role === 'team_lead' || userData.role === 'teamlead' || userData.role === 'admin') {
                navigate('/team-lead');
            } else {
                // Wrong role – clear and show error
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setError('Access denied. This portal is for Team Leaders only.');
            }
        } else {
            setError(result.message || 'Invalid email or password.');
        }
    };

    const inputClass =
        'w-full pl-11 pr-4 py-4 bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-semibold text-[#1B3D1B] text-sm placeholder-[#82B882]/60 shadow-sm';

    return (
        <div className="min-h-screen flex font-body">

            {/* ── Left Panel — Deep Forest ── */}
            <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-14 relative overflow-hidden"
                style={{ background: 'linear-gradient(145deg, #1B3D1B 0%, #14301A 60%, #0E2413 100%)' }}>

                {/* Decorative orbs */}
                <div className="absolute top-[-100px] left-[-100px] w-[400px] h-[400px] rounded-full bg-[#4A8A4A]/40 blur-[100px] pointer-events-none" />
                <div className="absolute bottom-[-80px] right-[-80px] w-[350px] h-[350px] rounded-full bg-[#2D6B2D]/30 blur-[90px] pointer-events-none" />
                <div className="absolute top-1/3 right-1/4 w-[200px] h-[200px] rounded-full bg-[#82B882]/15 blur-[60px] pointer-events-none" />

                {/* Subtle grid pattern overlay */}
                <div
                    className="absolute inset-0 opacity-[0.04] pointer-events-none"
                    style={{
                        backgroundImage:
                            'repeating-linear-gradient(0deg, #82B882 0px, #82B882 1px, transparent 1px, transparent 48px), repeating-linear-gradient(90deg, #82B882 0px, #82B882 1px, transparent 1px, transparent 48px)',
                    }}
                />

                {/* Back button */}
                <button
                    onClick={() => navigate('/')}
                    className="relative z-10 text-white/70 hover:text-white transition-colors text-sm font-black uppercase tracking-widest flex items-center gap-1.5 w-fit"
                >
                    ← Back to Home
                </button>

                {/* Main copy */}
                <div className="relative z-10">
                    {/* Badge */}
                    <div className="inline-flex items-center gap-2 bg-[#2D6B2D]/40 border border-[#82B882]/30 rounded-full px-4 py-1.5 mb-6">
                        <Users size={13} className="text-[#82B882]" />
                        <span className="text-[#82B882] text-[10px] font-black uppercase tracking-[0.3em]">Team Lead Portal</span>
                    </div>

                    <h2 className="text-6xl font-black text-white leading-[1.05] tracking-tighter font-heading mb-6">
                        Lead your<br />
                        <span className="text-[#82B882]">squad.</span>
                    </h2>
                    <p className="text-[#C8DCC8]/55 font-semibold text-base leading-relaxed max-w-sm">
                        Sign in to coordinate your rescue team — assign missions, monitor field status, and keep your squad in sync.
                    </p>

                    {/* Stats row */}
                    <div className="flex gap-8 mt-12">
                        {[
                            { val: '50+', label: 'Active Teams' },
                            { val: '300+', label: 'Volunteers' },
                            { val: '98%', label: 'Mission Rate' },
                        ].map((s, i) => (
                            <div key={i}>
                                <p className="text-2xl font-black text-white font-heading tracking-tight">{s.val}</p>
                                <p className="text-[10px] font-black text-[#82B882]/70 uppercase tracking-widest">{s.label}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom quote */}
                <div className="relative z-10 border-t border-[#82B882]/20 pt-6">
                    <p className="text-[#C8DCC8]/40 text-xs font-bold italic">"A great team is led, not pushed." — RoverCare</p>
                </div>
            </div>

            {/* ── Right Panel — Form ── */}
            <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#F5F8F5] p-8">
                <div className="w-full max-w-sm">

                    {/* Mobile header */}
                    <div className="flex items-center gap-2 mb-10 lg:hidden">
                        <Users className="w-5 h-5 text-[#2D6B2D]" />
                        <span className="text-lg font-black text-[#2D6B2D] font-heading">RoverCare Team Lead</span>
                    </div>

                    {/* Heading */}
                    <div className="mb-10">
                        <div className="inline-flex items-center gap-2 bg-[#E6F0E6] border border-[#C8DCC8] rounded-full px-3 py-1 mb-4">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#2D6B2D]" />
                            <span className="text-[9px] font-black text-[#2D6B2D] uppercase tracking-[0.3em]">Secure Access</span>
                        </div>
                        <h1 className="text-4xl font-black text-[#1B3D1B] tracking-tight font-heading mb-1">Team Lead Login</h1>
                        <p className="text-[#4A8A4A] font-semibold text-sm">Enter your credentials to access your team dashboard.</p>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="bg-red-50 border-2 border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm font-bold flex items-start gap-2">
                            <span className="mt-0.5">⚠</span>
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                        {/* Email */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">Email</label>
                            <div className="relative group">
                                <Mail
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors"
                                    size={17}
                                />
                                <input
                                    id="teamlead-email"
                                    type="email"
                                    className={inputClass}
                                    placeholder="teamlead@rovercare.ops"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">Password</label>
                            <div className="relative group">
                                <Lock
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors"
                                    size={17}
                                />
                                <input
                                    id="teamlead-password"
                                    type="password"
                                    className={inputClass}
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            id="teamlead-signin-btn"
                            type="submit"
                            disabled={loading}
                            className={`mt-2 py-4 w-full rounded-xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg ${loading
                                ? 'bg-[#82B882] cursor-not-allowed text-white shadow-none'
                                : 'bg-[#1B3D1B] text-white hover:bg-[#0E2413] hover:-translate-y-0.5 shadow-black/20'
                                }`}
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                    </svg>
                                    Verifying...
                                </span>
                            ) : (
                                <>
                                    <span>Sign In</span>
                                    <ArrowRight size={16} />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer note */}
                    <p className="mt-8 text-center text-[10px] font-bold text-[#82B882] uppercase tracking-widest">
                        Team Lead access only · Unauthorized entry is logged
                    </p>
                </div>
            </div>
        </div>
    );
};

export default TeamLeadLogin;
