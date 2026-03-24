import { useState, useEffect, useCallback } from "react";
import {
  CalendarDays, Plus, ChevronRight, Package, Play, Pause, Square,
  CheckCircle, AlertTriangle, Camera, ArrowLeftRight, Sunrise, Moon,
  RefreshCw, Trash2, ClipboardCheck, Users, X,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { Separator } from "../components/ui/separator";
import { formatTime, formatDuration } from "../lib/utils";
import { toast } from "sonner";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ShiftBadge({ shift }) {
  return shift === "morning" ? (
    <Badge variant="morning" className="gap-1"><Sunrise className="w-3 h-3" /> Morning</Badge>
  ) : (
    <Badge variant="night" className="gap-1"><Moon className="w-3 h-3" /> Night</Badge>
  );
}

function StatusBadge({ status }) {
  const map = { active: "active", paused: "paused", completed: "completed" };
  return <Badge variant={map[status] || "secondary"} className="capitalize">{status}</Badge>;
}

// ─── Collection Card ──────────────────────────────────────────────────────────

function CollectionCard({ record, onRefresh }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  async function action(fn) {
    setBusy(true);
    try {
      await fn();
      onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Action failed");
    } finally {
      setBusy(false);
    }
  }

  const elapsed = record.status === "active"
    ? (() => {
        const start = new Date(record.start_time);
        const paused = (record.total_paused_seconds || 0) * 1000;
        const activeMs = Date.now() - start - paused;
        return Math.max(0, activeMs / 3600000);
      })()
    : record.total_duration_hours || 0;

  return (
    <div className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-lg border border-slate-100">
      <div className="flex items-center gap-2 min-w-0">
        <StatusBadge status={record.status} />
        <span className="text-xs font-mono text-slate-600 truncate">{record.activity_type}</span>
        <span className="text-xs text-slate-400">by {record.user_name}</span>
      </div>
      <div className="flex items-center gap-1.5 ml-2 flex-shrink-0">
        <span className="text-xs font-mono font-medium text-slate-700">{formatDuration(elapsed)}</span>
        {record.status === "active" && (
          <button
            onClick={() => action(() => api.post(`/api/shifts/${record.id}/pause`))}
            disabled={busy}
            className="p-1 rounded hover:bg-amber-100 text-amber-600"
            title="Pause"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        )}
        {record.status === "paused" && (
          <button
            onClick={() => action(() => api.post(`/api/shifts/${record.id}/resume`))}
            disabled={busy}
            className="p-1 rounded hover:bg-green-100 text-green-600"
            title="Resume"
          >
            <Play className="w-3.5 h-3.5" />
          </button>
        )}
        {(record.status === "active" || record.status === "paused") && (
          <button
            onClick={() => action(() => api.post(`/api/shifts/${record.id}/stop`))}
            disabled={busy}
            className="p-1 rounded hover:bg-red-100 text-red-600"
            title="Stop"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        )}
        {user?.role === "admin" && (
          <button
            onClick={() => action(() => api.delete(`/api/shifts/${record.id}`))}
            disabled={busy}
            className="p-1 rounded hover:bg-slate-200 text-slate-400"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Start Collection Dialog ──────────────────────────────────────────────────

function StartCollectionDialog({ open, onClose, deployment, kit, shift, onSuccess, taskCategories }) {
  const [form, setForm] = useState({ ssd_used: "", activity_type: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setForm({ ssd_used: "", activity_type: "" });
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.ssd_used || !form.activity_type) {
      toast.error("All fields required");
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/shifts/start", {
        deployment_id: deployment.id,
        kit,
        shift,
        ssd_used: form.ssd_used,
        activity_type: form.activity_type,
      });
      toast.success("Collection started");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to start collection");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start Collection</DialogTitle>
          <p className="text-sm text-slate-500">
            Kit: <span className="font-mono font-medium text-slate-700">{kit}</span> ·{" "}
            <ShiftBadge shift={shift} />
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>SSD Used</Label>
            <Input
              placeholder="e.g. SSD-001"
              value={form.ssd_used}
              onChange={(e) => setForm((f) => ({ ...f, ssd_used: e.target.value }))}
            />
          </div>
          <div>
            <Label>Activity Type</Label>
            <Select value={form.activity_type} onValueChange={(v) => setForm((f) => ({ ...f, activity_type: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select activity" />
              </SelectTrigger>
              <SelectContent>
                {taskCategories.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy} variant="success">
              {busy ? "Starting…" : "Start Collection"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Hardware Check Dialog ────────────────────────────────────────────────────

function HardwareCheckDialog({ open, onClose, deployment, kit, shift, onSuccess }) {
  const [form, setForm] = useState({ notes: "" });
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/api/hardware-checks", {
        deployment_id: deployment.id,
        kit,
        shift_type: shift,
        notes: form.notes,
      });
      toast.success("Hardware check submitted");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to submit hardware check");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hardware Check</DialogTitle>
          <p className="text-sm text-slate-500">
            Kit: <span className="font-mono font-medium">{kit}</span> · <ShiftBadge shift={shift} />
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
            Confirm all hardware components are operational for this kit and shift.
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Any issues or observations..."
              value={form.notes}
              onChange={(e) => setForm({ notes: e.target.value })}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Submit Check"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Kit Panel ────────────────────────────────────────────────────────────────

function KitPanel({ kit, deployment, shiftType, shiftRecords, hardwareChecks, onRefresh, taskCategories }) {
  const { user } = useAuth();
  const [startOpen, setStartOpen] = useState(false);
  const [hwOpen, setHwOpen] = useState(false);

  const kitRecords = shiftRecords.filter((r) => r.kit === kit && r.shift === shiftType);
  const hwCheck = hardwareChecks.find((h) => h.kit === kit && h.shift_type === shiftType);
  const hasActive = kitRecords.some((r) => r.status === "active" || r.status === "paused");

  const canStart = !hasActive;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-slate-400" />
          <span className="font-mono font-semibold text-slate-800">{kit}</span>
          {hwCheck && (
            <span title="Hardware check done" className="text-green-600">
              <CheckCircle className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          <Button
            size="icon-sm"
            variant="outline"
            title="Hardware Check"
            onClick={() => setHwOpen(true)}
          >
            <Camera className="w-3.5 h-3.5" />
          </Button>
          {canStart && (
            <Button
              size="icon-sm"
              variant="success"
              title="Start Collection"
              onClick={() => setStartOpen(true)}
            >
              <Play className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {kitRecords.length > 0 && (
        <div className="space-y-1.5">
          {kitRecords.map((rec) => (
            <CollectionCard key={rec.id} record={rec} onRefresh={onRefresh} />
          ))}
        </div>
      )}

      <StartCollectionDialog
        open={startOpen}
        onClose={() => setStartOpen(false)}
        deployment={deployment}
        kit={kit}
        shift={shiftType}
        onSuccess={onRefresh}
        taskCategories={taskCategories}
      />
      <HardwareCheckDialog
        open={hwOpen}
        onClose={() => setHwOpen(false)}
        deployment={deployment}
        kit={kit}
        shift={shiftType}
        onSuccess={onRefresh}
      />
    </div>
  );
}

// ─── Deployment Card ──────────────────────────────────────────────────────────

function DeploymentCard({ deployment, shiftRecords, hardwareChecks, users, onRefresh, onDelete, taskCategories }) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [shiftTab, setShiftTab] = useState("morning");

  const morningMgrs = (deployment.morning_managers || [])
    .map((id) => users.find((u) => u.id === id)?.name || id);
  const nightMgrs = (deployment.night_managers || [])
    .map((id) => users.find((u) => u.id === id)?.name || id);

  const morningRecords = shiftRecords.filter((r) => r.shift === "morning");
  const nightRecords = shiftRecords.filter((r) => r.shift === "night");
  const totalHours = shiftRecords
    .filter((r) => r.status === "completed")
    .reduce((acc, r) => acc + (r.total_duration_hours || 0), 0);

  return (
    <Card>
      <CardHeader className="cursor-pointer" onClick={() => setExpanded((v) => !v)}>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{deployment.bnb}</CardTitle>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {morningMgrs.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-orange-700 bg-orange-50 border border-orange-100 rounded-full px-2 py-0.5">
                  <Sunrise className="w-3 h-3" /> {morningMgrs.join(", ")}
                </span>
              )}
              {nightMgrs.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full px-2 py-0.5">
                  <Moon className="w-3 h-3" /> {nightMgrs.join(", ")}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="font-heading text-xl font-bold text-slate-900">{formatDuration(totalHours)}</p>
              <p className="text-xs text-slate-400">{(deployment.assigned_kits || []).length} kits</p>
            </div>
            <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${expanded ? "rotate-90" : ""}`} />
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          <Separator className="mb-4" />
          <Tabs value={shiftTab} onValueChange={setShiftTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="morning" className="gap-1.5">
                <Sunrise className="w-3.5 h-3.5" /> Morning
                <span className="ml-1 text-xs text-slate-400">({morningRecords.length})</span>
              </TabsTrigger>
              <TabsTrigger value="night" className="gap-1.5">
                <Moon className="w-3.5 h-3.5" /> Night
                <span className="ml-1 text-xs text-slate-400">({nightRecords.length})</span>
              </TabsTrigger>
            </TabsList>

            {["morning", "night"].map((shift) => (
              <TabsContent key={shift} value={shift}>
                {(deployment.assigned_kits || []).length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No kits assigned</p>
                ) : (
                  <div className="space-y-3">
                    {(deployment.assigned_kits || []).map((kit) => (
                      <KitPanel
                        key={kit}
                        kit={kit}
                        deployment={deployment}
                        shiftType={shift}
                        shiftRecords={shiftRecords}
                        hardwareChecks={hardwareChecks}
                        onRefresh={onRefresh}
                        taskCategories={taskCategories}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>

          {user?.role === "admin" && (
            <div className="flex justify-end mt-4">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => onDelete(deployment.id)}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

// ─── Create Deployment Dialog ─────────────────────────────────────────────────

function CreateDeploymentDialog({ open, onClose, users, bnbs, kits, onSuccess }) {
  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    bnb: "",
    morning_managers: [],
    night_managers: [],
    assigned_kits: [],
  });
  const [busy, setBusy] = useState(false);

  function toggle(field, value) {
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value)
        ? f[field].filter((v) => v !== value)
        : [...f[field], value],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.bnb) { toast.error("Select a BnB"); return; }
    setBusy(true);
    try {
      await api.post("/api/deployments", form);
      toast.success("Deployment created");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally {
      setBusy(false);
    }
  }

  const managers = users.filter((u) => u.role === "deployment_manager" || u.role === "admin");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New Deployment</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <Label>BnB Location</Label>
              <Select value={form.bnb} onValueChange={(v) => setForm((f) => ({ ...f, bnb: v }))}>
                <SelectTrigger><SelectValue placeholder="Select BnB" /></SelectTrigger>
                <SelectContent>
                  {bnbs.map((b) => <SelectItem key={b.name} value={b.name}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="flex items-center gap-1"><Sunrise className="w-3.5 h-3.5 text-orange-500" /> Morning Managers</Label>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {managers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggle("morning_managers", u.id)}
                  className={`text-xs px-2.5 py-1 rounded-full border font-medium ${
                    form.morning_managers.includes(u.id)
                      ? "bg-orange-100 text-orange-800 border-orange-300"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {u.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="flex items-center gap-1"><Moon className="w-3.5 h-3.5 text-indigo-500" /> Night Managers</Label>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {managers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggle("night_managers", u.id)}
                  className={`text-xs px-2.5 py-1 rounded-full border font-medium ${
                    form.night_managers.includes(u.id)
                      ? "bg-indigo-100 text-indigo-800 border-indigo-300"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {u.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Assigned Kits</Label>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {kits.map((k) => (
                <button
                  key={k.kit_id}
                  type="button"
                  onClick={() => toggle("assigned_kits", k.kit_id)}
                  className={`text-xs px-2.5 py-1 rounded-full border font-mono font-medium ${
                    form.assigned_kits.includes(k.kit_id)
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {k.kit_id}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create Deployment"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DeploymentsPage() {
  const { user } = useAuth();
  const [deployments, setDeployments] = useState([]);
  const [shiftRecords, setShiftRecords] = useState([]);
  const [hardwareChecks, setHardwareChecks] = useState([]);
  const [users, setUsers] = useState([]);
  const [bnbs, setBnbs] = useState([]);
  const [kits, setKits] = useState([]);
  const [taskCategories, setTaskCategories] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const fetchAll = useCallback(async (targetDate) => {
    setLoading(true);
    try {
      const [depsRes, usersRes, bnbsRes, kitsRes, catsRes] = await Promise.all([
        api.get("/api/deployments", { params: { date: targetDate } }),
        api.get("/api/users"),
        api.get("/api/bnbs"),
        api.get("/api/kits"),
        api.get("/api/task-categories"),
      ]);
      const deps = depsRes.data;
      setDeployments(deps);
      setUsers(usersRes.data);
      setBnbs(bnbsRes.data);
      setKits(kitsRes.data);
      setTaskCategories(catsRes.data);

      // Fetch shift records and hardware checks for all deployments
      if (deps.length > 0) {
        const depIds = deps.map((d) => d.id);
        const [shiftsRes, hwRes] = await Promise.all([
          Promise.all(depIds.map((id) => api.get(`/api/shifts/by-deployment/${id}`))),
          api.get("/api/hardware-checks", { params: { date: targetDate, limit: 200 } }),
        ]);
        // shifts/by-deployment returns {kit: {records: [...], active_record}} keyed dict
        const allRecords = shiftsRes.flatMap((r) => {
          const kitData = r.data;
          if (Array.isArray(kitData)) return kitData;
          // Extract all records from all kits
          return Object.values(kitData || {}).flatMap((k) => k.records || []);
        });
        setShiftRecords(allRecords);
        setHardwareChecks(hwRes.data?.checks || hwRes.data || []);
      } else {
        setShiftRecords([]);
        setHardwareChecks([]);
      }
    } catch {
      toast.error("Failed to load deployments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Use server operational date
    api.get("/api/system/operational-date").then((res) => {
      setDate(res.data.operational_date);
      fetchAll(res.data.operational_date);
    }).catch(() => fetchAll(date));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDelete(deploymentId) {
    if (!window.confirm("Delete this deployment?")) return;
    try {
      await api.delete(`/api/deployments/${deploymentId}`);
      toast.success("Deployment deleted");
      fetchAll(date);
    } catch {
      toast.error("Failed to delete");
    }
  }

  function handleDateChange(e) {
    setDate(e.target.value);
    fetchAll(e.target.value);
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-slate-900">
            Deployments
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {deployments.length} deployment{deployments.length !== 1 ? "s" : ""} on{" "}
            <span className="font-mono font-medium text-slate-700">{date}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={handleDateChange}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={() => fetchAll(date)}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          {user?.role === "admin" && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-1" /> New
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => <div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse" />)}
        </div>
      ) : deployments.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-heading text-lg uppercase tracking-wide">No Deployments</p>
          <p className="text-sm mt-1">No deployments scheduled for this date.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {deployments.map((dep) => (
            <DeploymentCard
              key={dep.id}
              deployment={dep}
              shiftRecords={shiftRecords.filter((r) => r.deployment_id === dep.id)}
              hardwareChecks={hardwareChecks.filter((h) => h.deployment_id === dep.id)}
              users={users}
              onRefresh={() => fetchAll(date)}
              onDelete={handleDelete}
              taskCategories={taskCategories}
            />
          ))}
        </div>
      )}

      <CreateDeploymentDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        users={users}
        bnbs={bnbs}
        kits={kits}
        onSuccess={() => fetchAll(date)}
      />
    </div>
  );
}
