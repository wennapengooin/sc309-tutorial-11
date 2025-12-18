import React, { createContext, useContext, useEffect, useState} from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

const VITE_BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

/*
 * This provider should export a `user` context state that is 
 * set (to non-null) when:
 *     1. a hard reload happens while a user is logged in.
 *     2. the user just logged in.
 * `user` should be set to null when:
 *     1. a hard reload happens when no users are logged in.
 *     2. the user just logged out.
 */
export const AuthProvider = ({ children }) => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);

    useEffect(() => {
        // On mount, restore auth state if token exists
        const fetchUser = async () => {
            const token = localStorage.getItem('token');
        if (!token) {
            setUser(null);
            return;
        }

            try {
                const response = await fetch(`${VITE_BACKEND_URL}/user/me`, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                if (!response.ok) {
                    localStorage.removeItem('token');
                    setUser(null);
                    throw new Error("Network response was not ok");
                };
                const data = await response.json();
                setUser(data.user);

            } catch (error) {
                console.error("Error fetching user data:", error);
                
            }

        }
        fetchUser();
    }, [])

    /*
     * Logout the currently authenticated user.
     *
     * @remarks This function will always navigate to "/".
     */
    const logout = () => {
        
        localStorage.removeItem('token');
        setUser(null);
        
        navigate("/");
    };

    /**
     * Login a user with their credentials.
     *
     * @remarks Upon success, navigates to "/profile". 
     * @param {string} username - The username of the user.
     * @param {string} password - The password of the user.
     * @returns {string} - Upon failure, Returns an error message.
     */
    const login = async (username, password) => {
        
        try {
            const response = await fetch(`${VITE_BACKEND_URL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                return data.message || 'Login failed';
            }
            if (!data.token) {
                return 'No token returned from server';
            }

            // Save token
            localStorage.setItem('token', data.token);

            // Populate user state
            if (data.user) {
                setUser(data.user);
            } else {
                try {
                    const meRes = await fetch(`${VITE_BACKEND_URL}/user/me`, {
                        method: 'GET',
                        headers: { Authorization: `Bearer ${data.token}` }
                    });
                    if (meRes.ok) {
                        const meData = await meRes.json();
                        setUser(meData.user || null);
                    }
                } catch (_) {
                    // ignore; state will restore on next reload
                }
            }

            navigate('/profile');
            return '';
        } catch (_) {
            return 'Network error during login';
        }
    };

    /**
     * Registers a new user. 
     * 
     * @remarks Upon success, navigates to "/".
     * @param {Object} userData - The data of the user to register.
     * @returns {string} - Upon failure, returns an error message.
     */
    const register = async (userData) => {
        
        const { username, firstname, lastname, password } = userData;
        try {
            const response = await fetch(`${VITE_BACKEND_URL}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, firstname, lastname, password })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                return data.message || 'Registration failed';
            }
            // Expect 201 Created
            navigate('/success');
            return '';
        } catch (_) {
            return 'Network error during registration';
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, register }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
