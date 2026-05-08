import { useState } from "react";
import {
  useListInventory,
  useAddStock,
  useUpdateStock,
  useTransferStock,
  useListInventoryHistory,
  useListStores,
  useListProducts,
  getListInventoryQueryKey,
  getListInventoryHistoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, ArrowRightLeft, AlertTriangle } from "lucide-react";

const addStockSchema = z.object({
  storeId: z.coerce.number().min(1, "Store required"),
  productId: z.coerce.number().min(1, "Product required"),
  quantity: z.coerce.number().min(1, "Quantity must be positive"),
  lowStockThreshold: z.coerce.number().min(0).default(5),
});

const transferSchema = z.object({
  productId: z.coerce.number().min(1, "Product required"),
  fromStoreId: z.coerce.number().min(1, "Source store required"),
  toStoreId: z.coerce.number().min(1, "Destination store required"),
  quantity: z.coerce.number().min(1, "Quantity must be positive"),
});

type AddStockValues = z.infer<typeof addStockSchema>;
type TransferValues = z.infer<typeof transferSchema>;

export default function Inventory() {
  const [filterStore, setFilterStore] = useState<number | undefined>();
  const [showLowStock, setShowLowStock] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const params = { storeId: filterStore, lowStock: showLowStock || undefined };
  const invQueryKey = getListInventoryQueryKey(params);
  const { data: inventory, isLoading } = useListInventory(params, { query: { queryKey: invQueryKey } });
  const { data: stores } = useListStores();
  const { data: productsData } = useListProducts({});
  const { data: history } = useListInventoryHistory({ limit: 20 }, { query: { queryKey: getListInventoryHistoryQueryKey({ limit: 20 }) } });

  const addStock = useAddStock();
  const transferStock = useTransferStock();

  const products = productsData?.products ?? [];

  const addForm = useForm<AddStockValues>({
    resolver: zodResolver(addStockSchema),
    defaultValues: { storeId: 0, productId: 0, quantity: 1, lowStockThreshold: 5 },
  });

  const transferForm = useForm<TransferValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: { productId: 0, fromStoreId: 0, toStoreId: 0, quantity: 1 },
  });

  const onAddSubmit = (values: AddStockValues) => {
    addStock.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInventoryQueryKey({}) });
        setAddOpen(false);
        addForm.reset();
        toast({ title: "Stock Added" });
      },
      onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
    });
  };

  const onTransferSubmit = (values: TransferValues) => {
    transferStock.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInventoryQueryKey({}) });
        setTransferOpen(false);
        transferForm.reset();
        toast({ title: "Stock Transferred" });
      },
      onError: (err) => toast({ title: "Transfer Failed", description: err.message, variant: "destructive" }),
    });
  };

  const getStockStatus = (item: any) => {
    if (item.quantity === 0) return "out";
    if (item.quantity <= item.lowStockThreshold) return "low";
    return "ok";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-primary/20 pb-4">
        <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">Inventory</h1>
        <div className="flex items-center gap-3">
          <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="rounded-none uppercase tracking-widest font-bold gap-2 text-xs">
                <ArrowRightLeft size={14} /> Transfer
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-none border-border bg-card sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle className="uppercase tracking-widest text-primary border-b border-border pb-2">Transfer Stock</DialogTitle>
              </DialogHeader>
              <Form {...transferForm}>
                <form onSubmit={transferForm.handleSubmit(onTransferSubmit)} className="space-y-4 pt-4">
                  <FormField control={transferForm.control} name="productId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Product</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                        <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Select product" /></SelectTrigger></FormControl>
                        <SelectContent className="rounded-none">
                          {products.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name} ({p.sku})</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={transferForm.control} name="fromStoreId" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">From Store</FormLabel>
                        <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                          <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Source" /></SelectTrigger></FormControl>
                          <SelectContent className="rounded-none">
                            {stores?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={transferForm.control} name="toStoreId" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">To Store</FormLabel>
                        <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                          <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Destination" /></SelectTrigger></FormControl>
                          <SelectContent className="rounded-none">
                            {stores?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={transferForm.control} name="quantity" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Quantity to Transfer</FormLabel>
                      <FormControl><Input type="number" {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <DialogFooter className="mt-6 border-t border-border pt-4">
                    <Button type="button" variant="outline" onClick={() => setTransferOpen(false)} className="rounded-none">Cancel</Button>
                    <Button type="submit" disabled={transferStock.isPending} className="rounded-none">Execute Transfer</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-none uppercase tracking-widest font-bold gap-2"><Plus size={16} /> Add Stock</Button>
            </DialogTrigger>
            <DialogContent className="rounded-none border-border bg-card sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle className="uppercase tracking-widest text-primary border-b border-border pb-2">Add Stock</DialogTitle>
              </DialogHeader>
              <Form {...addForm}>
                <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="space-y-4 pt-4">
                  <FormField control={addForm.control} name="storeId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Store</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                        <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Select store" /></SelectTrigger></FormControl>
                        <SelectContent className="rounded-none">
                          {stores?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={addForm.control} name="productId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Product</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                        <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Select product" /></SelectTrigger></FormControl>
                        <SelectContent className="rounded-none">
                          {products.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name} ({p.sku})</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={addForm.control} name="quantity" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Quantity</FormLabel>
                        <FormControl><Input type="number" {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={addForm.control} name="lowStockThreshold" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Low Stock Alert</FormLabel>
                        <FormControl><Input type="number" {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <DialogFooter className="mt-6 border-t border-border pt-4">
                    <Button type="button" variant="outline" onClick={() => setAddOpen(false)} className="rounded-none">Cancel</Button>
                    <Button type="submit" disabled={addStock.isPending} className="rounded-none">Add Stock</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <Select onValueChange={(v) => setFilterStore(v === "all" ? undefined : Number(v))} value={filterStore ? String(filterStore) : "all"}>
          <SelectTrigger className="rounded-none w-48 text-xs uppercase tracking-wider">
            <SelectValue placeholder="All Stores" />
          </SelectTrigger>
          <SelectContent className="rounded-none">
            <SelectItem value="all">All Stores</SelectItem>
            {stores?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button
          variant={showLowStock ? "default" : "outline"}
          size="sm"
          className="rounded-none uppercase tracking-widest text-xs gap-2"
          onClick={() => setShowLowStock(!showLowStock)}
        >
          <AlertTriangle size={12} /> Low Stock Only
        </Button>
      </div>

      {/* Inventory Table */}
      <div className="bg-card border border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="uppercase text-xs tracking-wider text-primary">Product</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">SKU</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Store</TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-right">Quantity</TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-right">Threshold</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : !inventory?.length ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground uppercase tracking-widest text-xs">No inventory data</TableCell></TableRow>
            ) : inventory.map((item) => {
              const status = getStockStatus(item);
              return (
                <TableRow key={item.id} className={`border-border/50 hover:bg-muted/50 ${status === "out" ? "bg-destructive/5" : status === "low" ? "bg-yellow-500/5" : ""}`}>
                  <TableCell className="font-bold">{item.productName}</TableCell>
                  <TableCell className="text-muted-foreground text-xs font-mono">{item.productSku}</TableCell>
                  <TableCell className="text-sm">{item.storeName}</TableCell>
                  <TableCell className="text-right font-mono font-bold">{item.quantity}</TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm">{item.lowStockThreshold}</TableCell>
                  <TableCell>
                    {status === "out" && <Badge variant="destructive" className="rounded-none uppercase text-xs">Out of Stock</Badge>}
                    {status === "low" && <Badge className="rounded-none uppercase text-xs bg-yellow-500/20 text-yellow-500 border-yellow-500/30 hover:bg-yellow-500/30">Low Stock</Badge>}
                    {status === "ok" && <Badge variant="secondary" className="rounded-none uppercase text-xs text-green-500">In Stock</Badge>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Audit Log */}
      <div>
        <h2 className="text-sm uppercase tracking-widest text-muted-foreground mb-3 font-bold">Recent Audit Log</h2>
        <div className="bg-card border border-border">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="uppercase text-xs tracking-wider">Time</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Store</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Product</TableHead>
                <TableHead className="uppercase text-xs tracking-wider text-primary">Action</TableHead>
                <TableHead className="uppercase text-xs tracking-wider text-right">Change</TableHead>
                <TableHead className="uppercase text-xs tracking-wider">Operator</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!history?.length ? (
                <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs uppercase">No activity recorded</TableCell></TableRow>
              ) : history.map((h) => (
                <TableRow key={h.id} className="border-border/50 hover:bg-muted/50">
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(h.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="text-sm">{h.storeName}</TableCell>
                  <TableCell className="text-sm">{h.productName}</TableCell>
                  <TableCell className="uppercase text-xs font-bold text-primary">{h.action.replace("_", " ")}</TableCell>
                  <TableCell className={`text-right font-mono font-bold ${h.quantityChanged > 0 ? "text-green-500" : "text-destructive"}`}>
                    {h.quantityChanged > 0 ? "+" : ""}{h.quantityChanged}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{h.performedByName ?? "System"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
