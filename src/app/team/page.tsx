'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { CRMSidebar } from "@/components/layout/crm-sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, MoreHorizontal, Shield, User as UserIcon, Loader2, Mail, Trash2, Power } from "lucide-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUser, useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, collection, setDoc, query, orderBy, updateDoc, deleteDoc } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';

export default function TeamPage() {
  const { user, loading: authLoading } = useUser();
  const { db } = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const userDocRef = React.useMemo(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid]);

  const { data: profile, loading: profileLoading } = useDoc(userDocRef);

  const usersQuery = React.useMemo(() => {
    if (!db) return null;
    return query(collection(db, 'users'), orderBy('createdDate', 'desc'));
  }, [db]);

  const { data: teamMembers, loading: teamLoading } = useCollection(usersQuery);

  const [isAddUserOpen, setIsAddUserOpen] = React.useState(false);
  const [newUserName, setNewUserName] = React.useState('');
  const [newUserEmail, setNewUserEmail] = React.useState('');
  const [newUserRole, setNewUserRole] = React.useState<'Admin' | 'Editor'>('Editor');
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (profile?.role !== 'Admin') {
    router.push('/dashboard');
    return null;
  }

  const handleAddUser = async () => {
    if (!db || !newUserName || !newUserEmail) return;
    setSubmitting(true);
    try {
      // Create Firestore profile (the user will sign up later or use this to claim)
      // Note: In client-side only, we can't create Auth users for others easily without logging out.
      // We provision the profile and the user can 'Sign Up' with this email.
      const userId = newUserEmail.toLowerCase().replace(/[.@]/g, '_');
      await setDoc(doc(db, 'users', userId), {
        userId,
        name: newUserName,
        email: newUserEmail,
        role: newUserRole,
        status: 'Active',
        createdDate: new Date().toISOString(),
      });
      setIsAddUserOpen(false);
      setNewUserName('');
      setNewUserEmail('');
      toast({ title: 'User Provisioned', description: `${newUserName} can now sign up with ${newUserEmail}.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (member: any) => {
    if (!db) return;
    const newStatus = member.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateDoc(doc(db, 'users', member.userId || member.id), {
        status: newStatus
      });
      toast({ title: 'Status Updated', description: `${member.name} is now ${newStatus}.` });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    }
  };

  return (
    <SidebarProvider>
      <CRMSidebar role={profile.role} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 px-6 border-b border-border/50 bg-background/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <div className="h-4 w-px bg-border mx-2" />
            <h1 className="text-xl font-headline font-semibold">Team Management</h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="relative hidden md:block w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search team..." className="pl-9 h-9 bg-secondary/50 border-none" />
             </div>
             <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
               <DialogTrigger asChild>
                 <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90">
                   <Plus className="h-4 w-4" /> Add Member
                 </Button>
               </DialogTrigger>
               <DialogContent>
                 <DialogHeader>
                   <DialogTitle>Provision Team Member</DialogTitle>
                 </DialogHeader>
                 <div className="space-y-4 py-4">
                   <div className="space-y-2">
                     <Label>Full Name</Label>
                     <Input value={newUserName} onChange={e => setNewUserName(e.target.value)} placeholder="Rohan Singh" />
                   </div>
                   <div className="space-y-2">
                     <Label>Email</Label>
                     <Input value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} type="email" placeholder="rohan@deepfocus.com" />
                   </div>
                   <div className="space-y-2">
                     <Label>Role</Label>
                     <Select value={newUserRole} onValueChange={(v: any) => setNewUserRole(v)}>
                       <SelectTrigger>
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="Editor">Editor</SelectItem>
                         <SelectItem value="Admin">Admin</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>
                 </div>
                 <DialogFooter>
                   <Button variant="outline" onClick={() => setIsAddUserOpen(false)}>Cancel</Button>
                   <Button onClick={handleAddUser} disabled={submitting}>
                     {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                     Provision Profile
                   </Button>
                 </DialogFooter>
               </DialogContent>
             </Dialog>
          </div>
        </header>
        <main className="p-6">
          <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden shadow-xl">
            {teamLoading ? (
              <div className="p-12 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/20 hover:bg-secondary/20 border-border/50">
                    <TableHead className="w-[300px]">Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined On</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(teamMembers || []).map((member) => (
                    <TableRow key={member.userId || member.id} className="border-border/50 hover:bg-secondary/10 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 border-2 border-primary/20">
                            <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">
                              {member.name?.[0] || member.email?.[0]?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-bold text-sm">{member.name || 'Pending Sign-up'}</span>
                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono uppercase">
                              <Mail className="h-2 w-2" /> {member.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={
                          member.role === 'Admin' 
                            ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
                            : 'bg-primary/10 text-primary border-primary/20'
                        }>
                          {member.role === 'Admin' ? <Shield className="h-3 w-3 mr-1" /> : <UserIcon className="h-3 w-3 mr-1" />}
                          {member.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={
                          member.status === 'Active' 
                            ? 'bg-green-500/10 text-green-500 border-green-500/20' 
                            : 'bg-muted/50 text-muted-foreground border-border'
                        }>
                          <div className={`h-1.5 w-1.5 rounded-full mr-2 ${member.status === 'Active' ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`} />
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {member.createdDate ? new Date(member.createdDate).toLocaleDateString() : 'N/A'}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-card border-border/50">
                            <DropdownMenuItem onClick={() => toggleStatus(member)} className="gap-2">
                              <Power className="h-4 w-4" />
                              {member.status === 'Active' ? 'Disable' : 'Enable'}
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-2 text-destructive focus:text-destructive">
                              <Trash2 className="h-4 w-4" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(teamMembers || []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground italic">
                        No team members provisioned yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
