import { useState, useEffect, useCallback } from "react";
import { HardDrive, Plus, RefreshCw, Database, ArrowRight, RotateCcw } from "lucide-react";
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
import { Textarea } from "../components/ui/textarea";
import { formatTime } from "../lib/utils";
import { toast } from "sonner";

function HddCard({ hdd, onReset }) {
  const usedPct = hdd.total_capacity_gb > 0
    ? Math.min(100, Math.round((hdd.used_gb / hdd.total_capacity_gb) * 100))
    : 0;
  const freePct = 100 - usedPct;
  const statusVariant = hdd.status === "available" ? "active" : hdd.status === "full" ? "damaged" : "idle";

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-slate-500" />
              <span className="font-mono font-semibold text-slate-800">{hdd.item_id}</span>
            </div>
            {hdd.name && <p className="text-xs text-slate-400 mt-0.5">{hdd.name}</p>}
          </div>
          <Badge variant={statusVariant} className="capitalize">{hdd.status}</Badge>
        </div>

        {/* Capacity bar */}
        <div className="mb-2">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>{hdd.used_gb?.toFixed(1)} GB used</span>
            <span>{hdd.total_capacity_gb?.toFixed(0)} GB total</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${usedPct > 85 ? "bg-red-500" : usedPct > 60 ? "bg-amber-500" : "bg-green-500"}`}
              style={{ width: `${usedPct}%` }}
            />
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="w-full mt-2"
          onClick={() => onReset(hdd)}
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset
        </Button>
      </CardContent>
    </Card>
  );
}

function CreateOffloadDialog({ open, onClose, hdds, ssds, onSuccess }) {
  const [form, setForm] = useState({ ssd_ids: [], hdd_id: "", transfer_size_gb: "", notes: "" });
  const [busy, setBusy] = useState(false);

  function toggleSsd(id) {
    setForm((f) => ({
      ...f,
      ssd_ids: f.ssd_ids.includes(id) ? f.ssd_ids.filter((s) => s !== id) : [...f.ssd_ids, id],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.hdd_id || form.ssd_ids.length === 0 || !form.transfer_size_gb) {
      toast.error("Select HDD, SSDs, and enter transfer size");
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/offloads", {
        ...form,
        transfer_size_gb: parseFloat(form.transfer_size_gb),
      });
      toast.success("Offload recorded");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally {
      setBusy(false);
    }
  }

  const availableHdds = hdds.filter((h) => h.status === "available");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>New Offload</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Target HDD</Label>
            <Select value={form.hdd_id} onValueChange={(v) => setForm((f) => ({ ...f, hdd_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Select HDD" /></SelectTrigger>
              <SelectContent>
                {availableHdds.map((h) => (
                  <SelectItem key={h.item_id} value={h.item_id}>
                    {h.item_id} ({h.name || ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>SSDs to Offload</Label>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {ssds.map((s) => (
                <button
                  key={s.item_name}
                  type="button"
                  onClick={() => toggleSsd(s.item_name)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border font-mono font-medium ${
                    form.ssd_ids.includes(s.item_name)
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {s.item_name}
                </button>
              ))}
            </div>
            {ssds.length === 0 && <p className="text-xs text-slate-400 mt-1">No SSDs available</p>}
          </div>
          <div>
            <Label>Transfer Size (GB)</Label>
            <Input
              type="number"
              step="0.1"
              value={form.transfer_size_gb}
              onChange={(e) => setForm((f) => ({ ...f, transfer_size_gb: e.target.value }))}
              placeholder="e.g. 250.5"
            />
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Record Offload"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddHddDialog({ open, onClose, onSuccess }) {
  const [form, setForm] = useState({ item_id: "", name: "", total_capacity_gb: 8000 });
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.item_id) { toast.error("HDD ID required"); return; }
    setBusy(true);
    try {
      await api.post("/api/hdds", form);
      toast.success("HDD added");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add HDD</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>HDD ID</Label>
            <Input value={form.item_id} onChange={(e) => setForm((f) => ({ ...f, item_id: e.target.value }))} placeholder="e.g. HDD-001" className="font-mono" />
          </div>
          <div>
            <Label>Name (optional)</Label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Descriptive name" />
          </div>
          <div>
            <Label>Total Capacity (GB)</Label>
            <Input type="number" value={form.total_capacity_gb} onChange={(e) => setForm((f) => ({ ...f, total_capacity_gb: parseFloat(e.target.value) }))} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Adding…" : "Add HDD"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function OffloadsPage() {
  const { user } = useAuth();
  const [hdds, setHdds] = useState([]);
  const [ssds, setSsds] = useState([]);
  const [offloads, setOffloads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offloadOpen, setOffloadOpen] = useState(false);
  const [addHddOpen, setAddHddOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [hddsRes, ssdsRes, offloadsRes] = await Promise.all([
        api.get("/api/hdds"),
        api.get("/api/ssds"),
        api.get("/api/offloads"),
      ]);
      setHdds(hddsRes.data);
      setSsds(ssdsRes.data);
      setOffloads(offloadsRes.data);
    } catch {
      toast.error("Failed to load offload data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleReset(hdd) {
    if (!window.confirm(`Reset ${hdd.item_id}? This marks it as emptied/returned.`)) return;
    try {
      await api.post(`/api/hdds/${hdd.item_id}/reset`, { reason: "returned_from_data_centre" });
      toast.success("HDD reset");
      fetchAll();
    } catch {
      toast.error("Failed to reset");
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-slate-900">Offloads</h1>
          <p className="text-slate-500 text-sm mt-0.5">SSD → HDD data transfer tracking</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={fetchAll} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          {user?.role === "admin" && (
            <Button variant="outline" onClick={() => setAddHddOpen(true)}>
              <Plus className="w-4 h-4 mr-1" /> HDD
            </Button>
          )}
          <Button onClick={() => setOffloadOpen(true)}>
            <ArrowRight className="w-4 h-4 mr-1" /> New Offload
          </Button>
        </div>
      </div>

      <Tabs defaultValue="hdds">
        <TabsList className="mb-4">
          <TabsTrigger value="hdds">HDDs ({hdds.length})</TabsTrigger>
          <TabsTrigger value="history">History ({offloads.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="hdds">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2].map((i) => <div key={i} className="h-40 bg-slate-100 rounded-xl animate-pulse" />)}
            </div>
          ) : hdds.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <HardDrive className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-heading text-lg uppercase tracking-wide">No HDDs</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {hdds.map((hdd) => <HddCard key={hdd.item_id} hdd={hdd} onReset={handleReset} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history">
          <div className="space-y-2">
            {offloads.map((o) => (
              <div key={o.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200">
                <Database className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-mono font-medium text-slate-700">
                      {Array.isArray(o.ssd_ids) ? o.ssd_ids.join(", ") : o.ssd_ids}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono text-slate-700">{o.hdd_id}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-400">
                    <span>{o.transfer_size_gb} GB</span>
                    <span>{formatTime(o.timestamp)}</span>
                    {o.notes && <span className="truncate">{o.notes}</span>}
                  </div>
                </div>
                <Badge variant="completed">Done</Badge>
              </div>
            ))}
            {offloads.length === 0 && (
              <p className="text-center text-sm text-slate-400 py-8">No offload history</p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <CreateOffloadDialog
        open={offloadOpen}
        onClose={() => setOffloadOpen(false)}
        hdds={hdds}
        ssds={ssds}
        onSuccess={fetchAll}
      />
      <AddHddDialog
        open={addHddOpen}
        onClose={() => setAddHddOpen(false)}
        onSuccess={fetchAll}
      />
    </div>
  );
}
