import { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            const { data } = await axios.get('http://localhost:5000/api/auth/me', config);
            setUser(data);
            localStorage.setItem('user', JSON.stringify(data));
        } catch (e) {
            console.error("Profile sync failed - using cached intel.");
        }
    };

    useEffect(() => {
        const initAuth = async () => {
            try {
                const userInfo = JSON.parse(localStorage.getItem('user'));
                if (userInfo) {
                    setUser(userInfo);
                    // Background enrichment - don't block render
                    refreshUser();
                }
            } catch (error) {
                localStorage.removeItem('user');
            } finally {
                setLoading(false);
            }
        };
        initAuth();
    }, []);

    const login = async (email, password, portal = 'any') => {
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                },
            };

            const { data } = await axios.post('http://localhost:5000/api/auth/login', { email, password }, config);

            // Gatekeeping Check
            if (portal === 'admin' && data.role !== 'admin' && data.role !== 'superadmin') {
                return { success: false, message: 'Access Denied: Unrecognized Credentials' };
            }
            if (portal === 'volunteer' && data.role !== 'volunteer') {
                return { success: false, message: 'Access Denied: Unrecognized Credentials' };
            }

            localStorage.setItem('user', JSON.stringify(data));
            localStorage.setItem('token', data.token); // Store token separately if needed, but user obj usually has it
            setUser(data);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Login failed'
            };
        }
    };

    const register = async (name, email, password, role = 'volunteer') => {
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                },
            };

            const { data } = await axios.post('http://localhost:5000/api/auth/register', { name, email, password, role }, config);

            // Auto login after register? Or wait for approval? 
            // For now, let's say they can login immediately unless 'approved' flag blocks them.
            // The backend 'approved' default is false. 
            // If we want to blocking login for unapproved, backend login logic needs to check it.
            // Current backend login doesn't check 'approved'. Let's assume auto-login for now.

            localStorage.setItem('user', JSON.stringify(data));
            setUser(data);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Registration failed'
            };
        }
    };

    const logout = () => {
        if (user) {
            import('../socket').then(({ default: socket }) => {
                socket.emit('leave_personal', user._id);
            });
        }
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, register, loading, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};
