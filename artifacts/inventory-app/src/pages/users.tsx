import { useState } from "react";
import {
  useListUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  useListStores,
  getListUsersQueryKey,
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
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Edit2, Trash2 } from "lucide-react";

const createUserSchema = z.object({
  name: z.string().min(1, "Name required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "manager"]),
  assignedStoreId: z.coerce.number().nullable().optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(1, "Name required"),
  role: z.enum(["admin", "manager"]),
  isActive: z.boolean(),
  assignedStoreId: z.coerce.number().nullable().optional(),
});

type CreateUserValues = z.infer<typeof createUserSchema>;
type UpdateUserValues = z.infer<typeof updateUserSchema>;

export default function Users() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: users, isLoading } = useListUsers();
  const { data: stores } = useListStores();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const createForm = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", password: "", role: "manager", assignedStoreId: null },
  });

  const updateForm = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { name: "", role: "manager", isActive: true, assignedStoreId: null },
  });

  const onCreateSubmit = (values: CreateUserValues) => {
    createUser.mutate({ data: { ...values, assignedStoreId: values.assignedStoreId || null } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setIsOpen(false);
        createForm.reset();
        toast({ title: "User Created" });
      },
    });
  };

  const onUpdateSubmit = (values: UpdateUserValues) => {
    if (!editingId) return;
    updateUser.mutate({ id: editingId, data: { ...values, assignedStoreId: values.assignedStoreId || null } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setIsOpen(false);
        setEditingId(null);
        toast({ title: "User Updated" });
      },
    });
  };

  const handleEdit = (user: any) => {
    setEditingId(user.id);
    updateForm.reset({
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      assignedStoreId: user.assignedStoreId,
    });
    setIsOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this user permanently?")) {
      deleteUser.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          toast({ title: "User Deleted" });
        },
      });
    }
  };

  const handleClose = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setEditingId(null);
      createForm.reset();
      updateForm.reset();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-primary/20 pb-4">
        <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">Personnel</h1>
        <Dialog open={isOpen} onOpenChange={handleClose}>
          <DialogTrigger asChild>
            <Button className="rounded-none uppercase tracking-widest font-bold gap-2"><Plus size={16} /> Add User</Button>
          </DialogTrigger>
          <DialogContent className="rounded-none border-border bg-card sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-widest text-primary border-b border-border pb-2">
                {editingId ? "Update Personnel Record" : "Register Personnel"}
              </DialogTitle>
            </DialogHeader>

            {editingId ? (
              <Form {...updateForm}>
                <form onSubmit={updateForm.handleSubmit(onUpdateSubmit)} className="space-y-4 pt-4">
                  <FormField control={updateForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Full Name</FormLabel>
                      <FormControl><Input {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={updateForm.control} name="role" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Role</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger className="rounded-none"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent className="rounded-none">
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={updateForm.control} name="isActive" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Status</FormLabel>
                        <div className="flex items-center gap-2 h-10">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-xs uppercase text-muted-foreground">{field.value ? "Active" : "Inactive"}</span>
                        </div>
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={updateForm.control} name="assignedStoreId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Assigned Store</FormLabel>
                      <Select onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))} value={field.value ? String(field.value) : "none"}>
                        <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="Unassigned" /></SelectTrigger></FormControl>
                        <SelectContent className="rounded-none">
                          <SelectItem value="none">Unassigned</SelectItem>
                          {stores?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <DialogFooter className="mt-6 border-t border-border pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="rounded-none">Cancel</Button>
                    <Button type="submit" disabled={updateUser.isPending} className="rounded-none">Update</Button>
                  </DialogFooter>
                </form>
              </Form>
            ) : (
              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4 pt-4">
                  <FormField control={createForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Full Name</FormLabel>
                      <FormControl><Input {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Email Address</FormLabel>
                      <FormControl><Input type="email" {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="password" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Temporary Password</FormLabel>
                      <FormControl><Input type="password" {...field} className="rounded-none" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={createForm.control} name="role" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Role</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger className="rounded-none"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent className="rounded-none">
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={createForm.control} name="assignedStoreId" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Assigned Store</FormLabel>
                        <Select onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))} value={field.value ? String(field.value) : "none"}>
                          <FormControl><SelectTrigger className="rounded-none"><SelectValue placeholder="None" /></SelectTrigger></FormControl>
                          <SelectContent className="rounded-none">
                            <SelectItem value="none">None</SelectItem>
                            {stores?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                  </div>
                  <DialogFooter className="mt-6 border-t border-border pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="rounded-none">Cancel</Button>
                    <Button type="submit" disabled={createUser.isPending} className="rounded-none">Create User</Button>
                  </DialogFooter>
                </form>
              </Form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="uppercase text-xs tracking-wider text-primary">Name</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Email</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Role</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Status</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Store</TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : !users?.length ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground uppercase tracking-widest text-xs">No personnel found</TableCell></TableRow>
            ) : users.map((user) => (
              <TableRow key={user.id} className="border-border/50 hover:bg-muted/50 group">
                <TableCell className="font-bold">{user.name}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.role === "admin" ? "default" : "secondary"} className="rounded-none uppercase text-xs tracking-wider">
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className={`text-xs uppercase tracking-wider font-bold ${user.isActive ? "text-green-500" : "text-destructive"}`}>
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {stores?.find(s => s.id === user.assignedStoreId)?.name ?? <span className="text-xs">—</span>}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" onClick={() => handleEdit(user)}>
                      <Edit2 size={14} className="text-muted-foreground hover:text-primary" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none hover:bg-destructive/20" onClick={() => handleDelete(user.id)}>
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
