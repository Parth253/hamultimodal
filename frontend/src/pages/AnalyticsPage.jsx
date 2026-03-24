import { useState, useEffect, useCallback } from "react";
import { BarChart3, TrendingUp, Clock, Package, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import api from "../api/client";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { formatDuration } from "../lib/utils";
import { toast } from "sonner";

const COLORS = ["#0F172A", "#334155", "#64748B", "#94A3B8", "#CBD5E1", "#E2E8F0"];

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0],
    end: new Date().toISOString().split("T")[0],
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/analytics", {
        params: { start_date: dateRange.start, end_date: dateRange.end },
      });
      setData(res.data);
    } catch {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // API returns: daily_trend: [{date, hours}], hours_per_activity: [{activity, hours}]
  const dailyData = (data?.daily_trend || []).map((d) => ({
    date: (d.date || "").slice(5),
    hours: Math.round((d.hours || 0) * 10) / 10,
  }));

  const categoryPieData = (data?.hours_per_activity || []).slice(0, 6).map((d) => ({
    name: d.activity,
    value: Math.round((d.hours || 0) * 10) / 10,
  }));

  // Activity bar data (same source, all entries)
  const bnbBarData = (data?.hours_per_activity || []).map((d) => ({
    name: d.activity,
    hours: Math.round((d.hours || 0) * 10) / 10,
  }));

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-slate-900">Analytics</h1>
          <p className="text-slate-500 text-sm mt-0.5">Performance overview across all deployments</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange((d) => ({ ...d, start: e.target.value }))}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <span className="text-slate-400 text-sm">to</span>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange((d) => ({ ...d, end: e.target.value }))}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <Button variant="outline" size="icon" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-64 bg-slate-100 rounded-xl animate-pulse" />)}
        </div>
      ) : !data ? (
        <div className="text-center py-16 text-slate-400">
          <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-heading text-lg uppercase tracking-wide">No Data</p>
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Total Hours", value: formatDuration(data.total_hours || 0), icon: Clock },
              { label: "Collections", value: data.total_collection_records || 0, icon: Package },
              { label: "Deployments", value: data.total_deployments || 0, icon: TrendingUp },
              { label: "Activities", value: (data.hours_per_activity || []).length, icon: BarChart3 },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">{label}</p>
                      <p className="font-heading text-2xl font-bold text-slate-900">{value}</p>
                    </div>
                    <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                      <Icon className="w-5 h-5 text-slate-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            {/* Daily trend */}
            <Card>
              <CardHeader><CardTitle className="text-base">Daily Hours Trend</CardTitle></CardHeader>
              <CardContent>
                {dailyData.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">No data for this period</p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={dailyData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => [`${v}h`, "Hours"]} />
                      <Bar dataKey="hours" fill="#0F172A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Category breakdown */}
            <Card>
              <CardHeader><CardTitle className="text-base">Activity Breakdown</CardTitle></CardHeader>
              <CardContent>
                {categoryPieData.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">No data</p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={categoryPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        dataKey="value"
                      >
                        {categoryPieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => [`${v}h`]} />
                      <Legend iconSize={10} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Activity comparison */}
          <Card>
            <CardHeader><CardTitle className="text-base">Hours by Activity</CardTitle></CardHeader>
            <CardContent>
              {bnbBarData.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No data</p>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={bnbBarData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={70} />
                    <Tooltip formatter={(v) => [`${v}h`, "Hours"]} />
                    <Bar dataKey="hours" fill="#334155" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

        </>
      )}
    </div>
  );
}
