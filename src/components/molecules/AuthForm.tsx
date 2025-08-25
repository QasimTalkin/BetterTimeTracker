import React, { useState } from 'react';
import { Input } from '../atoms/Input';
import { Button } from '../atoms/Button';

export const AuthForm: React.FC<{ mode: 'login'|'signup'; onLogin: (identifier: string, password: string)=>Promise<void>; onSignup: (u:string,e:string,p:string)=>Promise<void>; }>
  = ({ mode, onLogin, onSignup }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      if (mode === 'login') await onLogin(identifier, password);
      else await onSignup(username, email, password);
    } catch (err: any) {
      setError(err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      {mode === 'login' ? (
        <>
          <Input placeholder="Username or Email" value={identifier} onChange={(e)=>setIdentifier(e.target.value)} required />
          <Input type="password" placeholder="Password" value={password} onChange={(e)=>setPassword(e.target.value)} required />
        </>
      ) : (
        <>
          <Input placeholder="Username" value={username} onChange={(e)=>setUsername(e.target.value)} required />
          <Input type="email" placeholder="Email" value={email} onChange={(e)=>setEmail(e.target.value)} required />
          <Input type="password" placeholder="Password" value={password} onChange={(e)=>setPassword(e.target.value)} required />
        </>
      )}
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <Button type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Login' : 'Sign up'}</Button>
    </form>
  );
};
