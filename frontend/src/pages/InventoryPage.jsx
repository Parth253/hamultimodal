import { useState, useEffect, useCallback } from "react";
import {
  Package, Plus, Search, RefreshCw, Trash2, ArrowLeftRight,
  AlertTriangle, XCircle, Filter, ChevronDown, Edit2,
} from "lucide-react";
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
import { toast } from "sonner";

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    active: "active", damaged: "damaged", lost: "lost",
    maintenance: "maintenance", repair: "maintenance",
    ready_for_offload: "idle",
  };
  return <Badge variant={map[status] || "secondary"} className="capitalize">{status?.replace(/_/g, " ")}</Badge>;
}

// ─── Item Row ─────────────────────────────────────────────────────────────────

function ItemRow({ item, categories, onRefresh, onTransfer, onDamage, onEdit }) {
  const { user } = useAuth();
  const catLabel = categories.find((c) => c.value === item.category)?.label || item.category;

  return (
    <div className="flex items-center gap-3 py-3 px-4 hover:bg-slate-50 border-b border-slate-100 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm font-medium text-slate-800">{item.item_name}</span>
          <StatusBadge status={item.status} />
          <span className="text-xs text-slate-400 bg-slate-100 rounded px-1.5 py-0.5">{catLabel}</span>
        </div>
        {item.current_location && (
          <p className="text-xs text-slate-400 mt-0.5 font-mono">{item.current_location}</p>
        )}
      </div>
      {item.tracking_type === "quantity" && (
        <span className="text-sm font-mono font-medium text-slate-600">×{item.quantity}</span>
      )}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onTransfer(item)}
          className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600"
          title="Transfer"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDamage(item, "damaged")}
          className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600"
          title="Mark Damaged"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDamage(item, "lost")}
          className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"
          title="Mark Lost"
        >
          <XCircle className="w-3.5 h-3.5" />
        </button>
        {user?.role === "admin" && (
          <>
            <button
              onClick={() => onEdit(item)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              title="Edit"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Transfer Dialog ──────────────────────────────────────────────────────────

function TransferDialog({ open, onClose, item, kits, bnbs, categories, onSuccess }) {
  const [mode, setMode] = useState("individual"); // individual | quantity | kit
  const [form, setForm] = useState({ to_location: "", quantity: 1, notes: "", category: "", kit_id: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && item) {
      setMode(item.tracking_type === "quantity" ? "quantity" : "individual");
      setForm({ to_location: "", quantity: 1, notes: "", category: item.category || "", kit_id: "" });
    }
  }, [open, item]);

  const locationOptions = [
    ...kits.map((k) => ({ value: `kit:${k.kit_id}`, label: `Kit: ${k.kit_id}` })),
    ...bnbs.map((b) => ({ value: `bnb:${b.name}`, label: `BnB: ${b.name}` })),
    { value: "station:Storage", label: "Station: Storage" },
    { value: "station:Hub", label: "Station: Hub" },
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.to_location) { toast.error("Select destination"); return; }
    setBusy(true);
    try {
      if (mode === "kit") {
        await api.post("/api/events/transfer-kit", {
          kit_id: form.kit_id,
          to_location: form.to_location,
          notes: form.notes,
        });
      } else if (mode === "quantity") {
        await api.post("/api/events/transfer-quantity", {
          category: form.category,
          from_location: item.current_location,
          to_location: form.to_location,
          quantity: Number(form.quantity),
          notes: form.notes,
        });
      } else {
        await api.post("/api/events", {
          event_type: "transfer",
          item: item.item_name,
          from_location: item.current_location,
          to_location: form.to_location,
          quantity: 1,
          notes: form.notes,
        });
      }
      toast.success("Transfer recorded");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Transfer failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer Item</DialogTitle>
          {item && <p className="text-sm text-slate-500 font-mono">{item.item_name}</p>}
        </DialogHeader>
        <Tabs value={mode} onValueChange={setMode}>
          <TabsList>
            <TabsTrigger value="individual">Individual</TabsTrigger>
            <TabsTrigger value="quantity">Quantity</TabsTrigger>
            <TabsTrigger value="kit">Full Kit</TabsTrigger>
          </TabsList>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            {mode === "kit" && (
              <div>
                <Label>Kit</Label>
                <Select value={form.kit_id} onValueChange={(v) => setForm((f) => ({ ...f, kit_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select Kit" /></SelectTrigger>
                  <SelectContent>
                    {kits.map((k) => <SelectItem key={k.kit_id} value={k.kit_id}>{k.kit_id}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            {mode === "quantity" && (
              <div>
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.quantity}
                  onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                />
              </div>
            )}
            <div>
              <Label>Destination</Label>
              <Select value={form.to_location} onValueChange={(v) => setForm((f) => ({ ...f, to_location: v }))}>
                <SelectTrigger><SelectValue placeholder="Select destination" /></SelectTrigger>
                <SelectContent>
                  {locationOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Notes (optional)</Label>
              <Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Transferring…" : "Transfer"}</Button>
            </DialogFooter>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

// ─── Damage / Lost Dialog ─────────────────────────────────────────────────────

function DamageDialog({ open, onClose, item, initialStatus, onSuccess }) {
  const [form, setForm] = useState({ status: initialStatus || "damaged", quantity: 1, notes: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setForm({ status: initialStatus || "damaged", quantity: 1, notes: "" });
  }, [open, initialStatus]);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (item.tracking_type === "quantity") {
        await api.post("/api/events/damage-lost-quantity", {
          category: item.category,
          from_location: item.current_location,
          quantity: Number(form.quantity),
          status: form.status,
          notes: form.notes,
        });
      } else {
        await api.post("/api/events", {
          event_type: form.status,
          item: item.item_name,
          from_location: item.current_location,
          notes: form.notes,
        });
      }
      toast.success(`Item marked as ${form.status}`);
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
        <DialogHeader>
          <DialogTitle>Report Issue</DialogTitle>
          {item && <p className="text-sm text-slate-500 font-mono">{item.item_name}</p>}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Issue Type</Label>
            <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="damaged">Damaged</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {item?.tracking_type === "quantity" && (
            <div>
              <Label>Quantity</Label>
              <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))} />
            </div>
          )}
          <div>
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Saving…" : "Report"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Add Item Dialog ──────────────────────────────────────────────────────────

function AddItemDialog({ open, onClose, categories, kits, bnbs, onSuccess }) {
  const [form, setForm] = useState({
    item_name: "", category: "", tracking_type: "individual",
    status: "active", current_location: "", quantity: 1,
  });
  const [busy, setBusy] = useState(false);

  const locationOptions = [
    ...kits.map((k) => ({ value: `kit:${k.kit_id}`, label: `Kit: ${k.kit_id}` })),
    ...bnbs.map((b) => ({ value: `bnb:${b.name}`, label: `BnB: ${b.name}` })),
    { value: "station:Storage", label: "Station: Storage" },
    { value: "station:Hub", label: "Station: Hub" },
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.item_name || !form.category) { toast.error("Name and category required"); return; }
    setBusy(true);
    try {
      await api.post("/api/items", form);
      toast.success("Item added");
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
        <DialogHeader><DialogTitle>Add Item</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Item Name / ID</Label>
            <Input value={form.item_name} onChange={(e) => setForm((f) => ({ ...f, item_name: e.target.value }))} placeholder="e.g. SSD-001" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tracking</Label>
              <Select value={form.tracking_type} onValueChange={(v) => setForm((f) => ({ ...f, tracking_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="quantity">Quantity</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {form.tracking_type === "quantity" && (
            <div>
              <Label>Quantity</Label>
              <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))} />
            </div>
          )}
          <div>
            <Label>Location</Label>
            <Select value={form.current_location} onValueChange={(v) => setForm((f) => ({ ...f, current_location: v }))}>
              <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
              <SelectContent>
                {locationOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Adding…" : "Add Item"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [kits, setKits] = useState([]);
  const [bnbs, setBnbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [transferItem, setTransferItem] = useState(null);
  const [damageItem, setDamageItem] = useState(null);
  const [damageStatus, setDamageStatus] = useState("damaged");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsRes, catsRes, kitsRes, bnbsRes] = await Promise.all([
        api.get("/api/items"),
        api.get("/api/categories"),
        api.get("/api/kits"),
        api.get("/api/bnbs"),
      ]);
      setItems(itemsRes.data);
      setCategories(catsRes.data);
      setKits(kitsRes.data);
      setBnbs(bnbsRes.data);
    } catch {
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = items.filter((item) => {
    const matchSearch = !search || item.item_name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "all" || item.category === filterCat;
    const matchStatus = filterStatus === "all" || item.status === filterStatus;
    return matchSearch && matchCat && matchStatus;
  });

  // Group by category
  const grouped = {};
  filtered.forEach((item) => {
    const key = item.category || "other";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  });

  const statusCounts = {
    active: items.filter((i) => i.status === "active").length,
    damaged: items.filter((i) => i.status === "damaged").length,
    lost: items.filter((i) => i.status === "lost").length,
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-slate-900">Inventory</h1>
          <div className="flex gap-3 mt-1.5 text-xs">
            <span className="text-green-700 font-medium">{statusCounts.active} active</span>
            <span className="text-amber-700 font-medium">{statusCounts.damaged} damaged</span>
            <span className="text-red-700 font-medium">{statusCounts.lost} lost</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={fetchAll} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          {user?.role === "admin" && (
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4 mr-1" /> Add Item
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="damaged">Damaged</SelectItem>
            <SelectItem value="lost">Lost</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
            <SelectItem value="ready_for_offload">Ready for Offload</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />)}
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-heading text-lg uppercase tracking-wide">No Items</p>
          <p className="text-sm mt-1">No items match your current filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([cat, catItems]) => {
            const catLabel = categories.find((c) => c.value === cat)?.label || cat;
            return (
              <Card key={cat}>
                <CardHeader className="pb-0">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>{catLabel}</span>
                    <span className="text-slate-400 text-sm font-normal">{catItems.length} item{catItems.length !== 1 ? "s" : ""}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {catItems.map((item) => (
                    <ItemRow
                      key={item.item_name}
                      item={item}
                      categories={categories}
                      onRefresh={fetchAll}
                      onTransfer={setTransferItem}
                      onDamage={(item, status) => { setDamageItem(item); setDamageStatus(status); }}
                      onEdit={() => {}}
                    />
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AddItemDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        categories={categories}
        kits={kits}
        bnbs={bnbs}
        onSuccess={fetchAll}
      />
      <TransferDialog
        open={!!transferItem}
        onClose={() => setTransferItem(null)}
        item={transferItem}
        kits={kits}
        bnbs={bnbs}
        categories={categories}
        onSuccess={fetchAll}
      />
      <DamageDialog
        open={!!damageItem}
        onClose={() => setDamageItem(null)}
        item={damageItem}
        initialStatus={damageStatus}
        onSuccess={fetchAll}
      />
    </div>
  );
}
