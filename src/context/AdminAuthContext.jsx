/* eslint-disable react/prop-types */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);

const AdminAuthContext = createContext(null);

export const getDefaultAdminRoute = (adminProfile) => {
  const perms = Array.isArray(adminProfile?.permissions) ? adminProfile.permissions : [];
  if (perms.includes('*') || perms.includes('events:manage')) return '/admin/dashboard';
  if (perms.includes('saa:fines:read')) return '/admin/saa-fine';
  if (perms.includes('attendance:write')) return '/admin/attendance';
  if (perms.includes('hrd:read')) return '/admin/attendance-log';
  if (adminProfile?.isActiveMember) return '/member';
  return '/admin/change-password';
};

async function fetchAuthoritativeProfile(user) {
  const token = await user.getIdToken();
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/admin/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const err = new Error(`Authorization failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  if (!data?.user) {
    throw new Error('Malformed profile response');
  }

  return {
    email: data.user.email || user.email,
    uid: data.user.uid || user.uid,
    name: data.user.name || '',
    position: data.user.position || 'GBM',
    roles: Array.isArray(data.user.roles) ? data.user.roles : ['MEMBER'],
    assignedAvenues: Array.isArray(data.user.assignedAvenues) ? data.user.assignedAvenues : [],
    memberId: data.user.memberId || null,
    membershipStatus: data.user.membershipStatus || 'NONE',
    isActiveMember: Boolean(data.user.isActiveMember),
    permissions: Array.isArray(data.user.permissions) ? data.user.permissions : [],
  };
}

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const profile = await fetchAuthoritativeProfile(user);
          setAdmin(profile);
        } catch (e) {
          console.error('Failed to verify session with backend', e);
          if (e.status === 401 || e.status === 403) {
            await signOut(auth).catch(() => {});
          }
          setAdmin(null);
        }
      } else {
        const recoveryToken = sessionStorage.getItem('technical_recovery_token');
        if (recoveryToken) {
          try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/admin/me`, {
              headers: { Authorization: `Bearer ${recoveryToken}` },
            });
            if (res.ok) {
              const data = await res.json();
              setAdmin({
                uid: data.user.uid,
                email: data.user.email || '',
                name: data.user.name || 'Technical Recovery',
                position: data.user.position || 'GBM',
                roles: Array.isArray(data.user.roles) ? data.user.roles : ['TECHNICAL_CUSTODIAN'],
                assignedAvenues: [],
                memberId: null,
                membershipStatus: 'NONE',
                permissions: Array.isArray(data.user.permissions) ? data.user.permissions : [],
              });
            } else {
              sessionStorage.removeItem('technical_recovery_token');
              setAdmin(null);
            }
          } catch {
            setAdmin(null);
          }
        } else {
          setAdmin(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    try {
      const profile = await fetchAuthoritativeProfile(user);
      setAdmin(profile);
      return { user, profile };
    } catch (e) {
      await signOut(auth).catch(() => {});
      setAdmin(null);
      throw e;
    }
  };

  const logout = async () => {
    sessionStorage.removeItem('technical_recovery_token');
    await signOut(auth);
    setAdmin(null);
  };

  const getToken = useCallback(async () => {
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
    return sessionStorage.getItem('technical_recovery_token') || null;
  }, []);

  const hasPermission = useCallback(
    (permission) => {
      if (!admin || !permission) return false;
      const perms = Array.isArray(admin.permissions) ? admin.permissions : [];
      return perms.includes('*') || perms.includes(permission);
    },
    [admin]
  );

  return (
    <AdminAuthContext.Provider value={{ admin, login, logout, getToken, hasPermission, loading }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
