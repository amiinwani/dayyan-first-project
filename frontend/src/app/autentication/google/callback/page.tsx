'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, MessageSquare } from 'lucide-react';

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { handleGoogleCallback } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent multiple executions
    if (hasProcessed.current) {
      return;
    }

    const processGoogleAuth = async () => {
      // Mark as processed immediately to prevent race conditions
      hasProcessed.current = true;

      const token = searchParams?.get('token');
      const error = searchParams?.get('error');

      if (error) {
        console.error('Google OAuth error:', error);
        let errorMessage = 'Google authentication failed. Please try again.';
        
        if (error === 'google_auth_failed') {
          errorMessage = 'Google authentication was cancelled or failed. Please try again.';
        } else if (error === 'auth_failed') {
          errorMessage = 'Authentication failed. Please try again.';
        }
        
        toast.error(errorMessage);
        setTimeout(() => router.push('/autentication/login'), 100);
        return;
      }

      if (!token) {
        toast.error('No authentication token received. Please try again.');
        setTimeout(() => router.push('/autentication/login'), 100);
        return;
      }

      try {
        await handleGoogleCallback(token);
        toast.success('Google authentication successful! Redirecting...');
        
        // Redirect to chat after success
        setTimeout(() => {
          router.push('/chat');
        }, 1500);
        
      } catch (error) {
        console.error('Google callback error:', error);
        let errorMessage = 'Google authentication failed. Please try again.';
        
        if (error instanceof Error) {
          errorMessage = error.message;
        }
        
        toast.error(errorMessage);
        setTimeout(() => router.push('/autentication/login'), 100);
      }
    };

    processGoogleAuth();
  }, [handleGoogleCallback, router, searchParams]); // Include all dependencies

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="mb-8">
          <MessageSquare className="w-16 h-16 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Completing Google Sign-in</h1>
          <p className="text-muted-foreground">
            Please wait while we complete your authentication...
          </p>
        </div>
        
        <div className="flex items-center justify-center space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Processing...</span>
        </div>
      </div>
    </div>
  );
}

// Loading component for Suspense fallback
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="mb-8">
          <MessageSquare className="w-16 h-16 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Loading...</h1>
          <p className="text-muted-foreground">
            Please wait...
          </p>
        </div>
        
        <div className="flex items-center justify-center space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading...</span>
        </div>
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <GoogleCallbackContent />
    </Suspense>
  );
}
