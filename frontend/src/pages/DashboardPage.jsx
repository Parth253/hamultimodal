import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, Clock, AlertTriangle, Package, RefreshCw,
  ChevronRight, Sunrise, Moon, MapPin, TrendingUp,
} from "lucide-react";
import api from "../api/client";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { formatDuration, formatTime } from "../lib/utils";
import { toast } from "sonner";

function StatCard({ label, value, sub, icon: Icon, color = "text-slate-900" }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">{label}</p>
            <p className={`font-heading text-3xl font-bold ${color}`}>{value}</p>
            {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
          </div>
          {Icon && (
            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
              <Icon className="w-5 h-5 text-slate-500" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ActiveBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
      <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
      LIVE
    </span>
  );
}

function BnBCard({ bnb }) {
  const navigate = useNavigate();
  const totalKits = Object.keys(bnb.kits || {}).length;
  const activeKits = Object.values(bnb.kits || {}).filter((k) => k.active_record).length;

  return (
    <Card className="hover:shadow-md cursor-pointer" onClick={() => navigate("/deployments")}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base">{bnb.bnb}</CardTitle>
            <div className="flex gap-1.5 mt-1.5 flex-wrap">
              {bnb.morning_managers?.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-orange-700 bg-orange-50 border border-orange-200 rounded-full px-2 py-0.5">
                  <Sunrise className="w-3 h-3" /> {bnb.morning_managers.join(", ")}
                </span>
              )}
              {bnb.night_managers?.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full px-2 py-0.5">
                  <Moon className="w-3 h-3" /> {bnb.night_managers.join(", ")}
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="font-heading text-2xl font-bold text-slate-900">
              {formatDuration(bnb.total_hours)}
            </p>
            <p className="text-xs text-slate-400">total</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Shift hours */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-orange-50 rounded-lg p-2.5 text-center border border-orange-100">
            <p className="text-xs text-orange-600 font-medium mb-0.5">Morning</p>
            <p className="font-heading font-bold text-orange-900">{formatDuration(bnb.morning_hours || 0)}</p>
          </div>
          <div className="bg-indigo-50 rounded-lg p-2.5 text-center border border-indigo-100">
            <p className="text-xs text-indigo-600 font-medium mb-0.5">Night</p>
            <p className="font-heading font-bold text-indigo-900">{formatDuration(bnb.night_hours || 0)}</p>
          </div>
        </div>

        {/* Kits */}
        {totalKits > 0 && (
          <div className="space-y-1.5">
            {Object.values(bnb.kits || {}).map((kit) => (
              <div key={kit.kit_id} className="flex items-center justify-between py-1.5 px-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2">
                  <Package className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-mono font-medium text-slate-700">{kit.kit_id}</span>
                  {kit.active_record && <ActiveBadge />}
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {formatDuration(kit.total_hours || 0)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Damage / lost */}
        {(bnb.damage_reports?.length > 0 || bnb.lost_reports?.length > 0) && (
          <div className="flex gap-2 mt-3">
            {bnb.damage_reports?.length > 0 && (
              <span className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5 font-medium">
                {bnb.damage_reports.length} damage
              </span>
            )}
            {bnb.lost_reports?.length > 0 && (
              <span className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-full px-2 py-0.5 font-medium">
                {bnb.lost_reports.length} lost
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-end mt-2 text-xs text-slate-400">
          <span>{activeKits}/{totalKits} kits active</span>
          <ChevronRight className="w-3.5 h-3.5 ml-1" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [opDate, setOpDate] = useState("");

  const fetchData = useCallback(async (targetDate) => {
    try {
      const params = targetDate ? { date: targetDate } : {};
      const res = await api.get("/api/dashboard/live", { params });
      setData(res.data);
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Get operational date from server
    api.get("/api/system/operational-date").then((res) => {
      setOpDate(res.data.operational_date);
      setDate(res.data.operational_date);
      fetchData(res.data.operational_date);
    }).catch(() => {
      const today = new Date().toISOString().split("T")[0];
      setOpDate(today);
      setDate(today);
      fetchData(today);
    });

    // Auto-refresh every 30 seconds
    const interval = setInterval(() => fetchData(date || opDate), 30000);
    return () => clearInterval(interval);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleDateChange(e) {
    setDate(e.target.value);
    fetchData(e.target.value);
  }

  const totalActive = data
    ? Object.values(data.bnb_data || {}).reduce((acc, b) => acc + (b.active_count || 0), 0)
    : 0;
  const totalDamage = data
    ? Object.values(data.bnb_data || {}).reduce((acc, b) => acc + (b.damage_reports?.length || 0), 0)
    : 0;
  const totalLost = data
    ? Object.values(data.bnb_data || {}).reduce((acc, b) => acc + (b.lost_reports?.length || 0), 0)
    : 0;
  const totalDeployments = Object.keys(data?.bnb_data || {}).length;

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-slate-900">
            Live Dashboard
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Operational date: <span className="font-mono font-medium text-slate-700">{opDate || "—"}</span>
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
            onClick={() => fetchData(date)}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard
          label="Total Hours"
          value={formatDuration(data?.total_hours || 0)}
          sub="across all BnBs"
          icon={Clock}
        />
        <StatCard
          label="Active Sessions"
          value={totalActive}
          sub="currently running"
          icon={Activity}
          color={totalActive > 0 ? "text-green-700" : "text-slate-900"}
        />
        <StatCard
          label="Deployments"
          value={totalDeployments}
          sub="BnBs today"
          icon={MapPin}
        />
        <StatCard
          label="Issues"
          value={totalDamage + totalLost}
          sub={`${totalDamage} damage · ${totalLost} lost`}
          icon={AlertTriangle}
          color={(totalDamage + totalLost) > 0 ? "text-red-700" : "text-slate-900"}
        />
      </div>

      {/* Category breakdown */}
      {data?.category_hours && Object.keys(data.category_hours).length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Activity Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(data.category_hours)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, hours]) => (
                  <div key={cat} className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <span className="text-sm font-medium capitalize text-slate-700">{cat}</span>
                    <span className="font-mono text-xs text-slate-500">{formatDuration(hours)}</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* BnB grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : totalDeployments === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <MapPin className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-heading text-lg uppercase tracking-wide">No Deployments</p>
          <p className="text-sm mt-1">No deployments scheduled for this date.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Object.values(data.bnb_data).map((bnb) => (
            <BnBCard key={bnb.bnb} bnb={bnb} />
          ))}
        </div>
      )}
    </div>
  );
}
