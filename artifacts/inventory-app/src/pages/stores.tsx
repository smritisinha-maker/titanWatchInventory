import { useState } from "react";
import {
  useListStores,
  useCreateStore,
  useUpdateStore,
  useDeleteStore,
  useListUsers,
  getListStoresQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Edit2, Trash2, MapPin, Phone } from "lucide-react";

const storeSchema = z.object({
  name: z.string().min(1, "Name required"),
  location: z.string().min(1, "Location required"),
  address: z.string().min(1, "Address required"),
  contactNumber: z.string().min(1, "Contact number required"),
  managerId: z.coerce.number().nullable().optional(),
});

type StoreFormValues = z.infer<typeof storeSchema>;

export default function Stores() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stores, isLoading } = useListStores();
  const { data: usersData } = useListUsers();
  const createStore = useCreateStore();
  const updateStore = useUpdateStore();
  const deleteStore = useDeleteStore();

  const managers = usersData?.filter(u => u.role === "manager" && u.isActive) ?? [];

  const form = useForm<StoreFormValues>({
    resolver: zodResolver(storeSchema),
    defaultValues: { name: "", location: "", address: "", contactNumber: "", managerId: null },
  });

  const onSubmit = (values: StoreFormValues) => {
    const data = { ...values, managerId: values.managerId || null };
    if (editingId) {
      updateStore.mutate({ id: editingId, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStoresQueryKey() });
          setIsOpen(false);
          toast({ title: "Store Updated" });
        },
      });
    } else {
      createStore.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStoresQueryKey() });
          setIsOpen(false);
          toast({ title: "Store Created" });
        },
      });
    }
  };

  const handleEdit = (store: any) => {
    setEditingId(store.id);
    form.reset({
      name: store.name,
      location: store.location,
      address: store.address,
      contactNumber: store.contactNumber,
      managerId: store.managerId,
    });
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this store permanently?")) {
      deleteStore.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStoresQueryKey() });
          toast({ title: "Store Deleted" });
        },
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-primary/20 pb-4">
        <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">Store Locations</h1>
        <Dialog open={isOpen} onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) { setEditingId(null); form.reset({ name: "", location: "", address: "", contactNumber: "", managerId: null }); }
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-none uppercase tracking-widest font-bold gap-2"><Plus size={16} /> Add Store</Button>
          </DialogTrigger>
          <DialogContent className="rounded-none border-border bg-card sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-widest text-primary border-b border-border pb-2">
                {editingId ? "Update Store" : "Register Store"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider">Store Name</FormLabel>
                    <FormControl><Input {...field} className="rounded-none" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="location" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">City / Region</FormLabel>
                      <FormControl><Input {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="contactNumber" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Contact Number</FormLabel>
                      <FormControl><Input {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="address" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider">Full Address</FormLabel>
                    <FormControl><Input {...field} className="rounded-none" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="managerId" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider">Assigned Manager</FormLabel>
                    <Select onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))} value={field.value ? String(field.value) : "none"}>
                      <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Unassigned" /></SelectTrigger></FormControl>
                      <SelectContent className="rounded-none">
                        <SelectItem value="none">Unassigned</SelectItem>
                        {managers.map(m => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <DialogFooter className="mt-6 border-t border-border pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="rounded-none">Cancel</Button>
                  <Button type="submit" disabled={createStore.isPending || updateStore.isPending} className="rounded-none">
                    {editingId ? "Update" : "Create Store"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="uppercase text-xs tracking-wider text-primary">Store Name</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Location</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Contact</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Manager</TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : !stores?.length ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground uppercase tracking-widest text-xs">No stores registered</TableCell></TableRow>
            ) : stores.map((store) => (
              <TableRow key={store.id} className="border-border/50 hover:bg-muted/50 group">
                <TableCell className="font-bold">{store.name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <MapPin size={12} />
                    <span className="text-sm">{store.location}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Phone size={12} />
                    <span className="text-sm">{store.contactNumber}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {store.managerName ? (
                    <span className="text-sm text-primary">{store.managerName}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground uppercase">Unassigned</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" onClick={() => handleEdit(store)}>
                      <Edit2 size={14} className="text-muted-foreground hover:text-primary" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none hover:bg-destructive/20" onClick={() => handleDelete(store.id)}>
                      <Trash2 size={14} className="text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
