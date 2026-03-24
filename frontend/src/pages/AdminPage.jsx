import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, RefreshCw, Users, MapPin, Package, Tag, ClipboardList, Edit2, Check, X } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Separator } from "../components/ui/separator";
import { toast } from "sonner";

// ─── Users Tab ────────────────────────────────────────────────────────────────

function UsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ name: "", role: "deployment_manager", password: "" });
  const [busy, setBusy] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/users");
      setUsers(res.data);
    } catch { toast.error("Failed to load users"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.name || !form.password) { toast.error("Name and password required"); return; }
    setBusy(true);
    try {
      await api.post("/api/users", form);
      toast.success("User created");
      setAddOpen(false);
      setForm({ name: "", role: "deployment_manager", password: "" });
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setBusy(false); }
  }

  async function handleEdit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/api/users/${editUser.id}`, { name: form.name, password: form.password || undefined });
      toast.success("User updated");
      setEditUser(null);
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setBusy(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this user?")) return;
    try {
      await api.delete(`/api/users/${id}`);
      toast.success("Deleted");
      fetchUsers();
    } catch { toast.error("Failed to delete"); }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">{users.length} users</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchUsers}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          <Button size="sm" onClick={() => { setForm({ name: "", role: "deployment_manager", password: "" }); setAddOpen(true); }}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Add User
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
            <div>
              <span className="font-medium text-sm text-slate-800">{u.name}</span>
              <span className="ml-2 text-xs text-slate-400 capitalize">{u.role?.replace("_", " ")}</span>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => { setEditUser(u); setForm({ name: u.name, role: u.role, password: "" }); }}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleDelete(u.id)}
                className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add User</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <Label>Username</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Operator1" />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="deployment_manager">Deployment Manager</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Password</Label>
              <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit User</DialogTitle></DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <Label>Username</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <Label>New Password (leave blank to keep)</Label>
              <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Optional" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── BnBs Tab ─────────────────────────────────────────────────────────────────

function BnBsTab() {
  const [bnbs, setBnbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", status: "active" });
  const [busy, setBusy] = useState(false);

  const fetchBnbs = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get("/api/bnbs"); setBnbs(res.data); }
    catch { toast.error("Failed"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchBnbs(); }, [fetchBnbs]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.name) { toast.error("Name required"); return; }
    setBusy(true);
    try {
      await api.post("/api/bnbs", form);
      toast.success("BnB added");
      setForm({ name: "", status: "active" });
      fetchBnbs();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setBusy(false); }
  }

  async function handleDelete(name) {
    if (!window.confirm(`Delete ${name}?`)) return;
    try { await api.delete(`/api/bnbs/${name}`); toast.success("Deleted"); fetchBnbs(); }
    catch { toast.error("Failed"); }
  }

  return (
    <div>
      <form onSubmit={handleAdd} className="flex gap-2 mb-4">
        <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="BnB name e.g. BNB-1" className="flex-1" />
        <Button type="submit" size="sm" disabled={busy}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add
        </Button>
      </form>
      <div className="space-y-2">
        {bnbs.map((b) => (
          <div key={b.name} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span className="font-medium text-sm">{b.name}</span>
              <Badge variant={b.status === "active" ? "active" : "secondary"} className="text-xs">{b.status}</Badge>
            </div>
            <button onClick={() => handleDelete(b.name)} className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Kits Tab ─────────────────────────────────────────────────────────────────

function KitsTab() {
  const [kits, setKits] = useState([]);
  const [form, setForm] = useState({ kit_id: "" });
  const [busy, setBusy] = useState(false);

  const fetchKits = useCallback(async () => {
    try { const res = await api.get("/api/kits"); setKits(res.data); }
    catch { toast.error("Failed"); }
  }, []);

  useEffect(() => { fetchKits(); }, [fetchKits]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.kit_id) { toast.error("Kit ID required"); return; }
    setBusy(true);
    try {
      await api.post("/api/kits", form);
      toast.success("Kit added");
      setForm({ kit_id: "" });
      fetchKits();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setBusy(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete ${id}?`)) return;
    try { await api.delete(`/api/kits/${id}`); toast.success("Deleted"); fetchKits(); }
    catch { toast.error("Failed"); }
  }

  return (
    <div>
      <form onSubmit={handleAdd} className="flex gap-2 mb-4">
        <Input value={form.kit_id} onChange={(e) => setForm({ kit_id: e.target.value })} placeholder="Kit ID e.g. KIT-01" className="flex-1 font-mono" />
        <Button type="submit" size="sm" disabled={busy}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add
        </Button>
      </form>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {kits.map((k) => (
          <div key={k.kit_id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-slate-400" />
              <span className="font-mono text-sm font-medium">{k.kit_id}</span>
            </div>
            <button onClick={() => handleDelete(k.kit_id)} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Categories Tab ───────────────────────────────────────────────────────────

function CategoriesTab() {
  const [hwCats, setHwCats] = useState([]);
  const [taskCats, setTaskCats] = useState([]);
  const [activeSection, setActiveSection] = useState("hw");
  const [form, setForm] = useState({ value: "", label: "", type: "unique" });
  const [busy, setBusy] = useState(false);

  const fetchCats = useCallback(async () => {
    try {
      const [hwRes, tcRes] = await Promise.all([api.get("/api/categories"), api.get("/api/task-categories")]);
      setHwCats(hwRes.data);
      setTaskCats(tcRes.data);
    } catch { toast.error("Failed"); }
  }, []);

  useEffect(() => { fetchCats(); }, [fetchCats]);

  async function handleAddHw(e) {
    e.preventDefault();
    if (!form.value || !form.label) { toast.error("Value and label required"); return; }
    setBusy(true);
    try {
      await api.post("/api/categories", { value: form.value, label: form.label, type: form.type });
      toast.success("Category added");
      setForm({ value: "", label: "", type: "unique" });
      fetchCats();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setBusy(false); }
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!form.value || !form.label) { toast.error("Value and label required"); return; }
    setBusy(true);
    try {
      await api.post("/api/task-categories", { value: form.value, label: form.label });
      toast.success("Task category added");
      setForm({ value: "", label: "", type: "unique" });
      fetchCats();
    } catch (err) { toast.error(err.response?.data?.detail || "Failed"); }
    finally { setBusy(false); }
  }

  async function deleteHw(value) {
    try { await api.delete(`/api/categories/${value}`); toast.success("Deleted"); fetchCats(); }
    catch { toast.error("Failed"); }
  }

  async function deleteTask(value) {
    try { await api.delete(`/api/task-categories/${value}`); toast.success("Deleted"); fetchCats(); }
    catch { toast.error("Failed"); }
  }

  return (
    <div>
      <Tabs value={activeSection} onValueChange={setActiveSection}>
        <TabsList className="mb-4">
          <TabsTrigger value="hw">Hardware Categories</TabsTrigger>
          <TabsTrigger value="task">Task Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="hw">
          <form onSubmit={handleAddHw} className="flex gap-2 mb-4 flex-wrap">
            <Input value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} placeholder="value (e.g. usb_hub)" className="flex-1 min-w-32 font-mono" />
            <Input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="Label (e.g. USB Hub)" className="flex-1 min-w-32" />
            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unique">Unique</SelectItem>
                <SelectItem value="non_unique">Non-Unique</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" size="sm" disabled={busy}><Plus className="w-3.5 h-3.5 mr-1" /> Add</Button>
          </form>
          <div className="space-y-2">
            {hwCats.map((c) => (
              <div key={c.value} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{c.label}</span>
                  <span className="font-mono text-xs text-slate-400">{c.value}</span>
                  <Badge variant={c.type === "unique" ? "secondary" : "maintenance"} className="text-xs">{c.type}</Badge>
                </div>
                <button onClick={() => deleteHw(c.value)} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="task">
          <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
            <Input value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} placeholder="value (e.g. cooking)" className="flex-1 font-mono" />
            <Input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="Label (e.g. Cooking)" className="flex-1" />
            <Button type="submit" size="sm" disabled={busy}><Plus className="w-3.5 h-3.5 mr-1" /> Add</Button>
          </form>
          <div className="space-y-2">
            {taskCats.map((c) => (
              <div key={c.value} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{c.label}</span>
                  <span className="font-mono text-xs text-slate-400">{c.value}</span>
                </div>
                <button onClick={() => deleteTask(c.value)} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── Requests Tab ─────────────────────────────────────────────────────────────

function RequestsTab() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get("/api/requests"); setRequests(res.data); }
    catch { toast.error("Failed"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  async function updateStatus(id, status) {
    try {
      await api.put(`/api/requests/${id}`, null, { params: { status } });
      toast.success("Updated");
      fetchRequests();
    } catch { toast.error("Failed"); }
  }

  const statusVariants = { pending: "idle", approved: "active", fulfilled: "completed", rejected: "damaged" };

  return (
    <div>
      <div className="flex justify-between mb-4">
        <p className="text-sm text-slate-500">{requests.length} requests</p>
        <Button variant="outline" size="sm" onClick={fetchRequests}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>
      <div className="space-y-2">
        {requests.map((r) => (
          <div key={r.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200">
            <div className="flex-1">
              <span className="text-sm font-medium font-mono">{r.item}</span>
              <span className="ml-2 text-xs text-slate-400">×{r.quantity}</span>
              {r.notes && <p className="text-xs text-slate-400 mt-0.5">{r.notes}</p>}
            </div>
            <Badge variant={statusVariants[r.status] || "secondary"} className="capitalize">{r.status}</Badge>
            {r.status === "pending" && (
              <div className="flex gap-1">
                <button onClick={() => updateStatus(r.id, "approved")} className="p-1 rounded hover:bg-green-50 text-slate-400 hover:text-green-600"><Check className="w-3.5 h-3.5" /></button>
                <button onClick={() => updateStatus(r.id, "rejected")} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600"><X className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </div>
        ))}
        {requests.length === 0 && <p className="text-center text-sm text-slate-400 py-8">No requests</p>}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <div className="text-center">
          <p className="font-heading text-xl uppercase tracking-wide text-slate-500">Access Denied</p>
          <p className="text-sm text-slate-400 mt-1">Admin privileges required.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-slate-900">Admin Panel</h1>
        <p className="text-slate-500 text-sm mt-0.5">Manage users, locations, equipment, and system configuration.</p>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="mb-6">
          <TabsTrigger value="users" className="gap-1.5"><Users className="w-3.5 h-3.5" /> Users</TabsTrigger>
          <TabsTrigger value="bnbs" className="gap-1.5"><MapPin className="w-3.5 h-3.5" /> BnBs</TabsTrigger>
          <TabsTrigger value="kits" className="gap-1.5"><Package className="w-3.5 h-3.5" /> Kits</TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5"><Tag className="w-3.5 h-3.5" /> Categories</TabsTrigger>
          <TabsTrigger value="requests" className="gap-1.5"><ClipboardList className="w-3.5 h-3.5" /> Requests</TabsTrigger>
        </TabsList>

        <Card>
          <CardContent className="p-5">
            <TabsContent value="users"><UsersTab /></TabsContent>
            <TabsContent value="bnbs"><BnBsTab /></TabsContent>
            <TabsContent value="kits"><KitsTab /></TabsContent>
            <TabsContent value="categories"><CategoriesTab /></TabsContent>
            <TabsContent value="requests"><RequestsTab /></TabsContent>
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
