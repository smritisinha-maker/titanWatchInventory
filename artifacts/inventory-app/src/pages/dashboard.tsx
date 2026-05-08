import { useGetDashboardSummary, useGetStoreInventorySummary, useGetRecentActivity, useGetCategoryBreakdown, getGetDashboardSummaryQueryKey, getGetStoreInventorySummaryQueryKey, getGetRecentActivityQueryKey, getGetCategoryBreakdownQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Watch, Store, AlertTriangle, XCircle, Users, Package } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: storeSummary, isLoading: isStoreSummaryLoading } = useGetStoreInventorySummary();
  const { data: recentActivity, isLoading: isActivityLoading } = useGetRecentActivity({ limit: 10 }, { query: { queryKey: getGetRecentActivityQueryKey({ limit: 10 }) } });
  const { data: categoryBreakdown, isLoading: isCategoryLoading } = useGetCategoryBreakdown();

  if (isSummaryLoading || isStoreSummaryLoading || isActivityLoading || isCategoryLoading) {
    return <div className="text-muted-foreground uppercase tracking-widest">Loading Telemetry...</div>;
  }

  const COLORS = ['#D4AF37', '#8b7322', '#594d1b', '#3b3313']; // Gold shades

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-widest uppercase text-primary border-b border-primary/20 pb-2">Fleet Overview</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total Units" value={summary?.totalInventoryCount} icon={Package} />
        <StatCard title="Products" value={summary?.totalProducts} icon={Watch} />
        <StatCard title="Low Stock" value={summary?.lowStockProducts} icon={AlertTriangle} className="text-yellow-500 border-yellow-500/50" />
        <StatCard title="Out of Stock" value={summary?.outOfStockProducts} icon={XCircle} className="text-destructive border-destructive/50" />
        <StatCard title="Active Stores" value={summary?.totalStores} icon={Store} />
        <StatCard title="Personnel" value={summary?.totalUsers} icon={Users} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 rounded-none border-border bg-card shadow-xl">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-primary text-sm">Inventory by Location</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="uppercase text-xs tracking-wider">Store</TableHead>
                  <TableHead className="uppercase text-xs tracking-wider text-right">Total Items</TableHead>
                  <TableHead className="uppercase text-xs tracking-wider text-right">Units</TableHead>
                  <TableHead className="uppercase text-xs tracking-wider text-right">Low Stock</TableHead>
                  <TableHead className="uppercase text-xs tracking-wider text-right">OOS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {storeSummary?.map((store) => (
                  <TableRow key={store.storeId} className="border-border/50 hover:bg-muted/50">
                    <TableCell className="font-bold">{store.storeName}</TableCell>
                    <TableCell className="text-right">{store.totalItems}</TableCell>
                    <TableCell className="text-right text-primary">{store.totalQuantity}</TableCell>
                    <TableCell className={`text-right ${store.lowStockCount > 0 ? 'text-yellow-500' : ''}`}>{store.lowStockCount}</TableCell>
                    <TableCell className={`text-right ${store.outOfStockCount > 0 ? 'text-destructive font-bold' : ''}`}>{store.outOfStockCount}</TableCell>
                  </TableRow>
                ))}
                {!storeSummary?.length && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8 uppercase tracking-widest text-xs">No store data</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="rounded-none border-border bg-card shadow-xl">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-primary text-sm">Category Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="totalQuantity"
                  nameKey="category"
                  stroke="none"
                >
                  {(categoryBreakdown || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: 0 }}
                  itemStyle={{ color: '#D4AF37' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 justify-center mt-4">
              {(categoryBreakdown || []).map((cat, i) => (
                <div key={cat.category} className="flex items-center gap-1 text-xs uppercase tracking-wider">
                  <div className="w-2 h-2" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                  <span>{cat.category}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-none border-border bg-card shadow-xl">
        <CardHeader>
          <CardTitle className="uppercase tracking-widest text-primary text-sm">Recent Audit Log</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="uppercase text-xs tracking-wider">Time</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Store</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Action</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Product</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Change</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Operator</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentActivity?.map((act) => (
                <TableRow key={act.id} className="border-border/50 hover:bg-muted/50">
                  <TableCell className="text-muted-foreground whitespace-nowrap">{new Date(act.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{act.storeName}</TableCell>
                  <TableCell className="uppercase text-xs font-bold text-primary">{act.action.replace('_', ' ')}</TableCell>
                  <TableCell>{act.productName}</TableCell>
                  <TableCell className={act.quantityChanged > 0 ? "text-green-500" : "text-destructive"}>
                    {act.quantityChanged > 0 ? "+" : ""}{act.quantityChanged}
                  </TableCell>
                  <TableCell>{act.performedByName || "System"}</TableCell>
                </TableRow>
              ))}
              {!recentActivity?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8 uppercase tracking-widest text-xs">No recent activity</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, className = "" }: any) {
  return (
    <Card className={`rounded-none border-border bg-card shadow-xl ${className}`}>
      <CardContent className="p-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{title}</p>
          <h3 className="text-3xl font-bold">{value !== undefined ? value : "-"}</h3>
        </div>
        <div className="p-3 bg-muted/30 rounded-none border border-border/50">
          <Icon size={24} className="opacity-80" />
        </div>
      </CardContent>
    </Card>
  );
}
