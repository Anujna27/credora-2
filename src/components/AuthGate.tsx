import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { Lock, LogIn, Mail, ShieldCheck, User, UserPlus } from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';

export interface AuthUser {
  uid: string;
  name: string;
  email: string;
}

interface AuthGateProps {
  onLogin: (user: AuthUser) => void;
}

export function AuthGate({ onLogin }: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    if (!isFirebaseConfigured || !auth) {
      setError(
        'Firebase is not configured yet. Add VITE_FIREBASE_* variables to .env or use the Demo Account below.'
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        onLogin({
          uid: cred.user.uid,
          name: name.trim(),
          email: cred.user.email || cleanEmail,
        });
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        onLogin({
          uid: cred.user.uid,
          name: cred.user.displayName || cleanEmail.split('@')[0],
          email: cred.user.email || cleanEmail,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError(
        'Firebase is not configured yet. Add VITE_FIREBASE_* variables to .env or use the Demo Account below.'
      );
      return;
    }
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      onLogin({
        uid: cred.user.uid,
        name: cred.user.displayName || 'Credora User',
        email: cred.user.email || '',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    const demoUser: AuthUser = {
      uid: 'demo-user',
      name: 'Aarav (Demo)',
      email: 'demo@credora.in',
    };
    localStorage.setItem('credora_demo_session', JSON.stringify(demoUser));
    onLogin(demoUser);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-sky-500 text-slate-950 font-bold text-xl">
            C
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome to Credora</h1>
          <p className="text-sm text-slate-400">
            AI Personal Finance & Indian Financial Literacy
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
            Firebase env keys not detected. Copy <code className="font-mono">.env.example</code> to{' '}
            <code className="font-mono">.env</code> to enable live Firebase Auth, or use Demo Mode.
          </div>
        )}

        <div className="grid grid-cols-2 rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'login' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'signup' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="relative">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            {mode === 'login' ? (
              <>
                <LogIn className="h-4 w-4" /> {loading ? 'Signing in...' : 'Log In'}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" /> {loading ? 'Creating account...' : 'Create Account'}
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition"
        >
          Continue with Google
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-800" />
          <span className="mx-3 text-xs text-slate-500">OR</span>
          <div className="flex-grow border-t border-slate-800" />
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          className="w-full rounded-xl border border-slate-700 bg-slate-800/70 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition flex items-center justify-center gap-2"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Continue with Demo Account
        </button>
      </div>
    </div>
  );
}
