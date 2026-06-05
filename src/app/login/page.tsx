'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, limit, query } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Film, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const DEFAULT_ADMIN_EMAIL = 'admin@deepfocus.com';
const DEFAULT_ADMIN_PASSWORD = 'admin123';

export default function LoginPage() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const { auth } = useAuth();
  const { db } = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) return;
    setLoading(true);

    try {
      // 1. Attempt Sign In
      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } catch (error: any) {
        // 2. Special Case: Auto-create first admin if no users exist
        if (email === DEFAULT_ADMIN_EMAIL && password === DEFAULT_ADMIN_PASSWORD) {
          const usersSnapshot = await getDocs(query(collection(db, 'users'), limit(1)));
          if (usersSnapshot.empty) {
            userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(userCredential.user, { displayName: 'Head Admin' });
            
            // Create Firestore profile
            await setDoc(doc(db, 'users', userCredential.user.uid), {
              userId: userCredential.user.uid,
              name: 'Head Admin',
              email: email,
              role: 'Admin',
              status: 'Active',
              createdDate: new Date().toISOString()
            });
            
            toast({
              title: "System Initialized",
              description: "First Admin account created successfully.",
            });
          } else {
            throw error;
          }
        } else {
          throw error;
        }
      }

      // 3. Fetch role and redirect
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
      const profile = userDoc.data();

      if (!profile) {
        toast({
          variant: 'destructive',
          title: 'Profile Missing',
          description: 'Auth account exists but no CRM profile found. Contact Admin.',
        });
        return;
      }

      if (profile.status === 'Inactive') {
        toast({
          variant: 'destructive',
          title: 'Access Denied',
          description: 'Your account has been disabled by an Admin.',
        });
        return;
      }

      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Background patterns for a premium look */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(50,100,255,0.05),transparent)] pointer-events-none" />
      
      <div className="w-full max-w-md space-y-8 relative z-10">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="bg-primary h-14 w-14 rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 rotate-3">
              <Film className="h-8 w-8 text-primary-foreground -rotate-3" />
            </div>
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-headline font-bold uppercase tracking-tight text-foreground">Deep Focus Production</h1>
            <p className="text-muted-foreground text-sm uppercase tracking-widest font-semibold">Production CRM</p>
          </div>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur-xl shadow-2xl">
          <CardHeader>
            <CardTitle>Login</CardTitle>
            <CardDescription>Access your secure production dashboard</CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@deepfocus.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-secondary/30 border-border/50 focus:bg-secondary/50 transition-all"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-secondary/30 border-border/50 focus:bg-secondary/50 transition-all"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full h-11 text-sm font-bold uppercase tracking-wider shadow-lg shadow-primary/20" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Sign In
              </Button>
              <p className="text-[10px] text-center text-muted-foreground uppercase font-bold tracking-tighter">
                Authorized Personnel Only
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
