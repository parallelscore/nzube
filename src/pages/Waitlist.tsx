import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Send, Search, Users, Clock, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

interface WaitlistEntry {
  id: string;
  full_name: string;
  work_email: string;
  company: string;
  role: string;
  agent_count: string;
  created_at: string;
  status: string;
  invited_at: string | null;
}

export default function Waitlist() {
  const { isAdmin } = useAuth();
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);

  const fetchEntries = async () => {
    const { data, error } = await supabase
      .from("waitlist")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setEntries(data as WaitlistEntry[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleInvite = async (id: string) => {
    setSendingId(id);
    try {
      const { data, error } = await supabase.functions.invoke("send-invite", {
        body: { waitlist_id: id },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({ title: "Invite sent", description: "The invitation email has been queued for delivery." });
      fetchEntries();
    } catch (err: any) {
      toast({
        title: "Failed to send invite",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setSendingId(null);
    }
  };

  const filtered = entries.filter(
    (e) =>
      e.full_name.toLowerCase().includes(search.toLowerCase()) ||
      e.work_email.toLowerCase().includes(search.toLowerCase()) ||
      e.company.toLowerCase().includes(search.toLowerCase())
  );

  const pendingCount = entries.filter((e) => e.status === "pending").length;
  const invitedCount = entries.filter((e) => e.status === "invited").length;

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        You don't have permission to view this page.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Waitlist</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Review submissions and send invite emails to approved applicants.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Users className="h-5 w-5 text-primary" />
            <div>
              <p className="text-2xl font-bold text-foreground">{entries.length}</p>
              <p className="text-xs text-muted-foreground">Total signups</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Clock className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-2xl font-bold text-foreground">{pendingCount}</p>
              <p className="text-xs text-muted-foreground">Pending review</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <div>
              <p className="text-2xl font-bold text-foreground">{invitedCount}</p>
              <p className="text-xs text-muted-foreground">Invited</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Submissions</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No submissions found.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Agents</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">{entry.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">{entry.work_email}</TableCell>
                    <TableCell>{entry.company}</TableCell>
                    <TableCell className="text-muted-foreground">{entry.role}</TableCell>
                    <TableCell>{entry.agent_count}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {format(new Date(entry.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      {entry.status === "invited" ? (
                        <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 border-0">
                          Invited
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-0">
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {entry.status === "pending" && (
                        <Button
                          size="sm"
                          onClick={() => handleInvite(entry.id)}
                          disabled={sendingId === entry.id}
                        >
                          <Send className="h-3.5 w-3.5 mr-1.5" />
                          {sendingId === entry.id ? "Sending..." : "Send Invite"}
                        </Button>
                      )}
                      {entry.status === "invited" && entry.invited_at && (
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(entry.invited_at), "MMM d")}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
