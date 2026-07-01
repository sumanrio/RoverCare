import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MapPin, FileText, Camera, ArrowRight, ChevronDown, CheckCircle, Layers, Shield, Lock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';
import { locationsData } from '../utils/locations';



const CustomSelect = ({ label, icon: Icon, value, onChange, options, placeholder, disabled, required, slotNum }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (val) => {
        onChange(val);
        setIsOpen(false);
    };

    return (
        <div className={`flex flex-col gap-1.5 relative transition-all duration-300 ${disabled ? 'opacity-40 grayscale pointer-events-none' : 'opacity-100'}`} ref={containerRef}>
            <label className="text-[9px] font-black text-[#4A8A4A] uppercase tracking-[0.25em] pl-1">{slotNum}. {label}</label>

            <div
                className={`relative group h-[44px] bg-white border-2 rounded-xl flex items-center cursor-pointer transition-all ${isOpen ? 'border-[#2D6B2D] ring-4 ring-[#2D6B2D]/10' : 'border-[#C8DCC8] hover:border-[#82B882]'}`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <div className="absolute left-4">
                    <Icon className={`${isOpen || value ? 'text-[#2D6B2D]' : 'text-[#82B882]'}`} size={16} />
                </div>

                <div className="pl-11 pr-10 text-xs font-bold text-[#1B3D1B] truncate">
                    {value || <span className="text-[#82B882]/60">{placeholder}</span>}
                </div>

                <div className="absolute right-4 text-[#2D6B2D]/40 group-hover:text-[#2D6B2D] transition-transform duration-300" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    <ChevronDown size={14} />
                </div>
            </div>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white border-2 border-[#C8DCC8] rounded-xl shadow-xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="max-h-[200px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#C8DCC8] scrollbar-track-transparent">
                        {options.length === 0 ? (
                            <div className="px-4 py-3 text-[10px] font-bold text-[#82B882]/60 uppercase tracking-widest italic">No options available</div>
                        ) : (
                            options.map((opt) => (
                                <div
                                    key={opt}
                                    className={`px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center gap-3 ${value === opt ? 'bg-[#2D6B2D]/10 text-[#2D6B2D] border-l-4 border-[#2D6B2D]' : 'text-[#1B3D1B] hover:bg-gray-50'}`}
                                    onClick={() => handleSelect(opt)}
                                >
                                    {opt}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const Report = () => {
    const navigate = useNavigate();
    const { lang } = useLanguage();
    const t = translations[lang];
    const [formData, setFormData] = useState({
        location: '',
        description: '',
        condition: 'injured',
        imageUrl: '',
        district: '',
        localBody: '',
        zone: '',
        ward: '',
        area: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [fileName, setFileName] = useState('');

    // Adaptive Selection Logic
    const districts = Object.keys(locationsData).sort();
    const localBodies = formData.district ? Object.keys(locationsData[formData.district]).sort() : [];
    const lbData = (formData.district && formData.localBody) ? locationsData[formData.district][formData.localBody] : null;

    const zones = lbData?.type === "Major Corporation"
        ? Object.keys(lbData.zones).sort((a, b) => {
            const numA = parseInt(a.match(/\d+/) || 0);
            const numB = parseInt(b.match(/\d+/) || 0);
            return numA - numB;
        })
        : [];

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { setMessage(t.report_file_error); return; }
        setFileName(file.name);
        setMessage('');
        const reader = new FileReader();
        reader.onloadend = () => setFormData({ ...formData, imageUrl: reader.result });
        reader.readAsDataURL(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');

        // Ensure we have nodal info for routing
        if (!formData.district || !formData.localBody) {
            setMessage('Please select a Deployment District and Command Node.');
            setLoading(false);
            return;
        }

        try {
            await axios.post('http://localhost:5000/api/complaints', formData);
            setMessage(t.report_success);
            setFormData({
                location: '', description: '', condition: 'injured', imageUrl: '',
                district: '', localBody: '', zone: '', ward: '', area: ''
            });
            setFileName('');
            setTimeout(() => navigate('/'), 3000);
        } catch {
            setMessage(t.report_error);
        } finally {
            setLoading(false);
        }
    };

    const conditions = [
        { value: 'injured', label: t.report_cond_injured },
        { value: 'infected', label: t.report_cond_infected },
        { value: 'abandoned', label: t.report_cond_abandoned },
        { value: 'other', label: t.report_cond_other },
    ];

    const selectedLabel = conditions.find(c => c.value === formData.condition)?.label;

    return (
        <div className="h-screen overflow-hidden relative font-body bg-[#F5F8F5]">

            {/* ── Background Diagonal ── */}
            <div className="hidden lg:block absolute inset-0 bg-[#1B3D1B] z-0" style={{ clipPath: 'polygon(0 0, 60% 0, 40% 100%, 0 100%)' }}>
                <div className="absolute top-[-50px] left-[-50px] w-[360px] h-[360px] rounded-full bg-[#2D6B2D]/60 blur-[80px] pointer-events-none"></div>
                <div className="absolute bottom-[-50px] left-[20%] w-[300px] h-[300px] rounded-full bg-[#82B882]/30 blur-[80px] pointer-events-none"></div>
            </div>

            <div className="lg:hidden absolute top-0 left-0 right-0 h-[40vh] bg-[#1B3D1B] z-0"></div>

            <div className="relative z-10 flex flex-col lg:flex-row h-full">

                {/* ── Left Panel ── */}
                <div className="w-full lg:w-[40%] flex flex-col justify-between pt-28 lg:pt-32 pb-8 pl-8 lg:pl-16 xl:pl-20 pr-8">
                    <div className="flex flex-col justify-center h-full -mt-10 lg:-mt-16">
                        <p className="text-[#82B882] text-xs font-black uppercase tracking-[0.35em] mb-4">Rescue Protocol</p>
                        <h1 className="text-5xl lg:text-6xl font-black text-white leading-[1.05] tracking-tighter font-heading mb-6">
                            {t.report_title}
                        </h1>
                        <p className="text-[#C8DCC8]/70 font-semibold text-sm leading-relaxed max-w-xs mb-10">
                            {t.report_sub}
                        </p>

                        <div className="space-y-4">
                            {[t.report_step1, t.report_step2, t.report_step3].map((item, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <div className="w-8 h-8 rounded-lg bg-[#82B882]/20 border border-[#82B882]/30 flex items-center justify-center shrink-0">
                                        <span className="text-[#82B882] text-sm font-black">{i + 1}</span>
                                    </div>
                                    <span className="text-[#C8DCC8]/80 text-xs font-bold uppercase tracking-widest">{item}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <img src="/assets/cartoon-walking-dog.png" alt="Walking dog" className="absolute left-[20%] bottom-[-10px] w-[350px] lg:w-[500px] h-auto opacity-100 drop-shadow-2xl pointer-events-none z-0 rotate-[-5deg]" />
                </div>

                {/* ── Right Panel — White Form ── */}
                <div className="w-full lg:w-[48%] xl:w-[50%] lg:ml-auto h-full pt-10 lg:pt-16 pb-6 px-6 lg:pl-8 xl:pl-12 lg:pr-16 xl:pr-24 flex flex-col justify-center overflow-y-auto custom-scrollbar">
                    <div className="w-full max-w-xl mx-auto flex flex-col justify-center min-h-full pb-10">

                        {message && (
                            <div className={`flex items-center gap-3 px-5 py-2.5 rounded-2xl mb-4 text-[13px] font-bold border-2 ${message.includes('Error') || message.includes('select') || message.includes('Please')
                                ? 'bg-red-50 border-red-200 text-red-600'
                                : 'bg-[#C8DCC8]/30 border-[#4A8A4A] text-[#2D6B2D]'
                                }`}>
                                {message.includes('Error') || message.includes('select') || message.includes('Please') ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">

                            {/* Progressive Selection Grid */}
                            <div className="grid grid-cols-2 gap-x-5 gap-y-4">
                                <CustomSelect
                                    label="District"
                                    icon={MapPin}
                                    value={formData.district}
                                    onChange={(val) => setFormData({ ...formData, district: val, localBody: '', zone: '', ward: '', area: '' })}
                                    options={districts}
                                    placeholder="Select District..."
                                    slotNum={1}
                                />

                                <CustomSelect
                                    label="Command Node"
                                    icon={Layers}
                                    value={formData.localBody}
                                    onChange={(val) => setFormData({ ...formData, localBody: val, zone: '', ward: '', area: '' })}
                                    options={localBodies}
                                    placeholder="Select Local Body..."
                                    disabled={!formData.district}
                                    slotNum={2}
                                />

                                <CustomSelect
                                    label="Patrol Sector"
                                    icon={Layers}
                                    value={formData.zone}
                                    onChange={(val) => setFormData({ ...formData, zone: val, ward: '' })}
                                    options={zones}
                                    placeholder={lbData?.type === "Major Corporation" ? "Select Zone..." : "N/A for this Node"}
                                    disabled={!formData.localBody || (lbData && lbData.type !== "Major Corporation")}
                                    slotNum={3}
                                />

                                <CustomSelect
                                    label={lbData?.type === "Municipality" ? "Precise Landmark" : "Ward Number"}
                                    icon={Shield}
                                    value={lbData?.type === "Municipality" ? formData.area : formData.ward}
                                    onChange={(val) => setFormData({ ...formData, [lbData?.type === "Municipality" ? 'area' : 'ward']: val })}
                                    options={
                                        lbData?.type === "Major Corporation" && formData.zone ? lbData.zones[formData.zone] :
                                            lbData?.type === "Small Corporation" ? lbData.wards :
                                                lbData?.type === "Municipality" ? lbData.landmarks : []
                                    }
                                    placeholder="Precise location..."
                                    disabled={!formData.localBody || (lbData?.type === "Major Corporation" && !formData.zone)}
                                    slotNum={4}
                                />
                            </div>

                            {/* Address detail */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[9px] font-black text-[#4A8A4A] uppercase tracking-[0.25em] pl-1">Street / Specific Address</label>
                                <div className="relative group">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors pointer-events-none" size={16} />
                                    <input
                                        type="text"
                                        name="location"
                                        value={formData.location}
                                        onChange={handleChange}
                                        required
                                        placeholder="Door number, street name..."
                                        className="w-full pl-11 pr-4 h-[44px] bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-bold text-[#1B3D1B] text-sm placeholder-[#82B882]/70 shadow-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5 relative">
                                    <label className="text-[9px] font-black text-[#4A8A4A] uppercase tracking-[0.25em] pl-1">{t.report_label_condition}</label>
                                    <button
                                        type="button"
                                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        className={`w-full h-[44px] px-4 bg-white border-2 rounded-xl flex items-center justify-between text-xs font-bold transition-all shadow-sm ${isDropdownOpen ? 'border-[#2D6B2D] ring-4 ring-[#2D6B2D]/10 text-[#1B3D1B]' : 'border-[#C8DCC8] text-[#1B3D1B] hover:border-[#2D6B2D]/40'}`}
                                    >
                                        <span>{selectedLabel}</span>
                                        <ChevronDown size={16} className={`text-[#82B882] transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isDropdownOpen && (
                                        <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white border-2 border-[#2D6B2D] rounded-xl shadow-xl z-50 overflow-hidden">
                                            {conditions.map(opt => (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => { setFormData({ ...formData, condition: opt.value }); setIsDropdownOpen(false); }}
                                                    className={`w-full text-left px-4 py-2 text-[11px] font-bold border-b border-[#C8DCC8] last:border-0 transition-colors ${formData.condition === opt.value ? 'bg-[#2D6B2D] text-white' : 'text-[#2D6B2D] hover:bg-[#F5F8F5]'}`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[9px] font-black text-[#4A8A4A] uppercase tracking-[0.25em] pl-1">{t.report_label_photo}</label>
                                    <div className="relative">
                                        <input type="file" accept="image/*" onChange={handleImageUpload} id="file-upload" className="hidden" />
                                        <label htmlFor="file-upload" className="w-full h-[44px] pl-11 pr-4 bg-white border-2 border-[#C8DCC8] rounded-xl hover:border-[#2D6B2D]/40 transition-all cursor-pointer flex items-center shadow-sm gap-2 overflow-hidden relative">
                                            <Camera className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882]" size={16} />
                                            <span className={`text-[10px] font-bold truncate mt-[1.5px] ${fileName ? 'text-[#1B3D1B]' : 'text-[#82B882]/80'}`}>
                                                {fileName || t.report_photo_placeholder}
                                            </span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-[9px] font-black text-[#4A8A4A] uppercase tracking-[0.25em] pl-1">{t.report_label_desc}</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    required
                                    rows={2}
                                    placeholder={t.report_placeholder_desc}
                                    className="w-full px-4 py-2.5 min-h-[70px] bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-bold text-[#1B3D1B] text-sm placeholder-[#82B882]/70 shadow-sm resize-none"
                                />
                            </div>

                            <div className="mt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={`w-full h-[54px] rounded-xl font-black text-sm uppercase tracking-[0.25em] flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg ${loading
                                        ? 'bg-[#82B882] text-white cursor-not-allowed shadow-none'
                                        : 'bg-[#1B3D1B] text-white hover:bg-[#2D6B2D] hover:-translate-y-0.5 shadow-[#1B3D1B]/25'
                                        }`}
                                >
                                    {loading ? "TRANSMITTING..." : <>{t.report_submit} <ArrowRight size={20} /></>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Report;
