'use client'

import { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  resendVerificationEmail: (email: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  testConnection: () => Promise<{ connected: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string) => {
    try {
      // Enhanced validation
      if (!email || !password) {
        return { error: new Error('Please enter both email and password') };
      }

      if (!/\S+@\S+\.\S+/.test(email)) {
        return { error: new Error('Please enter a valid email address') };
      }

      if (password.length < 6) {
        return { error: new Error('Password must be at least 6 characters long') };
      }

      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl
        }
      });

      if (error) {
        console.error('SignUp Error Details:', {
          message: error.message,
          status: error.status,
          code: error.code,
          email: email
        });
        
        let errorMessage = 'Failed to sign up';
        const errorMsg = (error.message || '').toLowerCase();
        
        // More comprehensive error matching
        if (error.code === 'user_already_exists' || 
            errorMsg.includes('already registered') || 
            errorMsg.includes('already exists') || 
            errorMsg.includes('unique constraint') ||
            errorMsg.includes('duplicate') ||
            errorMsg.includes('user already exists')) {
          errorMessage = 'This email is already registered. Please sign in instead.';
        } else if (errorMsg.includes('password') && errorMsg.includes('6')) {
          errorMessage = 'Password must be at least 6 characters long.';
        } else if (errorMsg.includes('email') && errorMsg.includes('format')) {
          errorMessage = 'Please enter a valid email address.';
        } else if (errorMsg.includes('rate limit') || errorMsg.includes('too many')) {
          errorMessage = 'Too many sign-up attempts. Please try again later.';
        } else {
          errorMessage = error.message || 'Sign up failed. Please try again.';
        }
        
        return { error: new Error(errorMessage) };
      }

      return { error: null };
    } catch (err) {
      console.error('SignUp Network Error:', err);
      return { error: new Error('Network error. Please check your connection and try again.') };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Enhanced validation
      if (!email || !password) {
        return { error: new Error('Please enter both email and password') };
      }

      if (!/\S+@\S+\.\S+/.test(email)) {
        return { error: new Error('Please enter a valid email address') };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('SignIn Error Details:', {
          message: error.message,
          status: error.status,
          code: error.code,
          email: email
        });
        
        let errorMessage = 'Failed to sign in';
        const errorMsg = (error.message || '').toLowerCase();
        
        if (error.code === 'invalid_credentials' || 
            errorMsg.includes('invalid') || 
            errorMsg.includes('credentials') ||
            errorMsg.includes('wrong')) {
          errorMessage = 'Invalid email or password. Please check your credentials and try again.';
        } else if (error.code === 'email_not_confirmed' || 
                   errorMsg.includes('email') && errorMsg.includes('confirm')) {
          errorMessage = 'Please check your email and confirm your account before signing in. Check your spam folder if you don\'t see the email.';
        } else if (error.code === 'rate_limit_exceeded' || 
                   errorMsg.includes('rate limit') || 
                   errorMsg.includes('too many')) {
          errorMessage = 'Too many sign in attempts. Please try again in a few minutes.';
        } else if (errorMsg.includes('network') || errorMsg.includes('connection')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        } else {
          errorMessage = error.message || 'Sign in failed. Please check your credentials and try again.';
        }
        
        return { error: new Error(errorMessage) };
      }

      // Check if we got a valid session
      if (!data.session) {
        return { error: new Error('Sign in failed. Please try again.') };
      }

      return { error: null };
    } catch (err) {
      console.error('SignIn Network Error:', err);
      return { error: new Error('Network error. Please check your connection and try again.') };
    }
  };



  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const resendVerificationEmail = async (email: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: redirectUrl
      }
    });

    if (error) {
      let errorMessage = 'Failed to resend verification email';
      
      if (error.message?.includes('rate limit') || error.message?.includes('too many')) {
        errorMessage = 'Too many requests. Please try again later.';
      } else {
        errorMessage = error.message || 'Failed to resend verification email. Please try again.';
      }
      
      return { error: new Error(errorMessage) };
    }

    return { error: null };
  };

  const testConnection = async () => {
    try {
      // Test basic Supabase connection
      const { data, error } = await supabase.auth.getUser();
      
      if (error) {
        console.error('Connection Test Error:', error);
        return { connected: false, error: error.message };
      }
      
      return { connected: true };
    } catch (err) {
      console.error('Connection Test Failed:', err);
      return { connected: false, error: 'Unable to connect to Supabase' };
    }
  };

  const value = {
    user,
    session,
    loading,
    signUp,
    signIn,
    resendVerificationEmail,
    signOut,
    testConnection,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}