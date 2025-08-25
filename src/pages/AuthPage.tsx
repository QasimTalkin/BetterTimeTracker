import React, { useState } from 'react';
import { Card } from '../components/atoms/Card';
import { AuthForm } from '../components/molecules/AuthForm';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<'login'|'signup'>('login');
  const { login, signup } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6">
        <h1 className="text-2xl font-bold mb-1 text-center">TimeTracker</h1>
        <p className="text-center text-sm text-gray-500 mb-6">{mode==='login'?'Welcome back!':'Create an account'}</p>
        <AuthForm mode={mode} onLogin={login} onSignup={signup} />
        <div className="text-center text-sm mt-4">
          {mode==='login' ? (
            <button className="text-blue-600" onClick={()=>setMode('signup')}>Need an account? Sign up</button>
          ) : (
            <button className="text-blue-600" onClick={()=>setMode('login')}>Have an account? Log in</button>
          )}
        </div>
      </Card>
    </div>
  );
};
