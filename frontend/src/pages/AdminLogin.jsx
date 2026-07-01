import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

const AdminLogin = () => {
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
            // Only allow admin role
            const userData = JSON.parse(localStorage.getItem('user') || '{}');
            if (userData.role === 'admin') {
                navigate('/admin');
            } else {
                // Wrong role – log out and show error
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setError('Access denied. This portal is for admins only.');
            }
        } else {
            setError(result.message || 'Invalid email or password.');
        }
    };

    const inputClass =
        'w-full pl-11 pr-4 py-4 bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-semibold text-[#1B3D1B] text-sm placeholder-[#82B882]/60 shadow-sm';

    return (
        <div className="min-h-screen flex font-body">

            {/* ── Left Panel — Dark Green ── */}
            <div className="hidden lg:flex lg:w-1/2 bg-[#1B3D1B] flex-col justify-between p-14 relative overflow-hidden">

                {/* Background orbs */}
                <div className="absolute top-[-80px] left-[-80px] w-[360px] h-[360px] rounded-full bg-[#2D6B2D]/60 blur-[80px] pointer-events-none" />
                <div className="absolute bottom-[-60px] right-[-60px] w-[300px] h-[300px] rounded-full bg-[#82B882]/30 blur-[80px] pointer-events-none" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#2D6B2D]/20 blur-[100px] pointer-events-none" />

                {/* Back button */}
                <button
                    onClick={() => navigate('/')}
                    className="relative z-10 text-white hover:text-white/80 transition-colors text-sm font-black uppercase tracking-widest flex items-center gap-1.5 w-fit"
                >
                    ← Back
                </button>

                {/* Main copy */}
                <div className="relative z-10">
                    <p className="text-[#82B882] text-xs font-black uppercase tracking-[0.3em] mb-5">Admin Portal</p>
                    <h2 className="text-6xl font-black text-white leading-[1] tracking-tighter font-heading mb-6">
                        Command<br />
                        <span className="text-[#82B882]">starts here.</span>
                    </h2>
                    <p className="text-[#C8DCC8]/60 font-semibold text-base leading-relaxed max-w-sm">
                        Sign in to access the full mission control panel — manage reports, volunteers and operations in real time.
                    </p>

                    {/* Stats */}
                    <div className="flex gap-8 mt-12">
                        {[
                            { val: '2,400+', label: 'Rescued' },
                            { val: '300+', label: 'Volunteers' },
                            { val: '24/7', label: 'Active' },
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
                    <p className="text-[#C8DCC8]/40 text-xs font-bold italic">"Coordination is the engine of rescue." — RoverCare</p>
                </div>
            </div>

            {/* ── Right Panel — Form ── */}
            <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#F5F8F5] p-8">

                <div className="w-full max-w-sm">

                    {/* Mobile logo */}
                    <div className="flex items-center gap-2 mb-10 lg:hidden">
                        <ShieldCheck className="w-5 h-5 text-[#2D6B2D]" />
                        <span className="text-lg font-black text-[#2D6B2D] font-heading">RoverCare Admin</span>
                    </div>

                    <h1 className="text-4xl font-black text-[#1B3D1B] tracking-tight font-heading mb-1">Admin Login</h1>
                    <p className="text-[#4A8A4A] font-semibold text-sm mb-10">Enter your credentials to access the command centre.</p>

                    {error && (
                        <div className="bg-red-50 border-2 border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm font-bold">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                        {/* Email */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">Email</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={17} />
                                <input
                                    type="email"
                                    className={inputClass}
                                    placeholder="admin@rovercare.ops"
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
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={17} />
                                <input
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
                            type="submit"
                            disabled={loading}
                            className={`mt-2 py-4 w-full rounded-xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg ${loading
                                ? 'bg-[#82B882] cursor-not-allowed text-white shadow-none'
                                : 'bg-[#1B3D1B] text-white hover:bg-black hover:-translate-y-0.5 shadow-black/20'
                                }`}
                        >
                            {loading ? 'Verifying...' : <><span>Sign In</span> <ArrowRight size={16} /></>}
                        </button>
                    </form>

                    {/* Footer note */}
                    <p className="mt-8 text-center text-[10px] font-bold text-[#82B882] uppercase tracking-widest">
                        Admin access only · Unauthorized entry is logged
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;
