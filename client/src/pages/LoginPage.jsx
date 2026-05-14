import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Input } from '../components/shared/Input';
import { Button } from '../components/shared/Button';

export const LoginPage = () => {
  const [email, setEmail] = useState('admin@axis.health');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    try {
      const result = await login(email, password);
      if (result.success) {
        navigate(from, { replace: true });
      } else {
        setError(result.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex bg-zinc-950">
      {/* Left panel - Decorative */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-zinc-900 border-r border-zinc-800">
        <div className="absolute inset-0 z-0">
          {/* Subtle animated gradient mesh effect */}
          <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full bg-amber-500/10 blur-[120px] mix-blend-screen" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-rose-500/5 blur-[100px] mix-blend-screen" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-center p-16 h-full text-zinc-100">
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-8">
            <span className="text-amber-500 font-bold text-2xl font-mono">A</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight mb-4 max-w-[15ch]">
            Axis Intelligence System
          </h1>
          <p className="text-zinc-400 text-lg max-w-[40ch] leading-relaxed">
            Hospital resource and patient flow command center. Monitor utilization, track patient journeys, and optimize operations in real-time.
          </p>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 relative">
        <div className="w-full max-w-[360px] space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="text-2xl font-semibold text-zinc-100 tracking-tight">Welcome back</h2>
            <p className="text-zinc-400 mt-2 text-sm">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@axis.health"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            
            {error && (
              <p className="text-sm text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                {error}
              </p>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          {/* Demo Credentials Section */}
          <div className="pt-6 mt-6 border-t border-zinc-800">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">Demo Credentials</p>
            <div className="space-y-2">
              <div 
                className="text-xs p-2 rounded bg-zinc-900 border border-zinc-800 cursor-pointer hover:border-amber-500/50 transition-colors"
                onClick={() => { setEmail('admin@axis.health'); setPassword('password123'); }}
              >
                <div className="flex justify-between text-zinc-300">
                  <span>admin@axis.health</span>
                  <span className="text-amber-500">Admin</span>
                </div>
              </div>
              <div 
                className="text-xs p-2 rounded bg-zinc-900 border border-zinc-800 cursor-pointer hover:border-amber-500/50 transition-colors"
                onClick={() => { setEmail('doctor@axis.health'); setPassword('password123'); }}
              >
                <div className="flex justify-between text-zinc-300">
                  <span>doctor@axis.health</span>
                  <span className="text-amber-500">Doctor</span>
                </div>
              </div>
              <div 
                className="text-xs p-2 rounded bg-zinc-900 border border-zinc-800 cursor-pointer hover:border-amber-500/50 transition-colors"
                onClick={() => { setEmail('reception@axis.health'); setPassword('password123'); }}
              >
                <div className="flex justify-between text-zinc-300">
                  <span>reception@axis.health</span>
                  <span className="text-amber-500">Receptionist</span>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-zinc-500 mt-2 text-center">Password for all accounts: <code className="font-mono bg-zinc-800 px-1 py-0.5 rounded text-zinc-300">password123</code></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
