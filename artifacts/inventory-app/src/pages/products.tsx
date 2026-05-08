import { useState } from "react";
import { 
  useListProducts, 
  useCreateProduct, 
  useUpdateProduct, 
  useDeleteProduct,
  getListProductsQueryKey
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
import { Plus, Search, Edit2, Trash2 } from "lucide-react";

const productSchema = z.object({
  name: z.string().min(1, "Name required"),
  brand: z.string().min(1, "Brand required"),
  sku: z.string().min(1, "SKU required"),
  category: z.string().min(1, "Category required"),
  gender: z.enum(["men", "women", "unisex"]),
  price: z.coerce.number().min(0, "Price must be positive"),
  description: z.string().optional(),
  warranty: z.string().optional(),
  strapType: z.string().optional(),
  dialColor: z.string().optional(),
  imageUrl: z.string().optional()
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function Products() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryKey = getListProductsQueryKey({ search, page, limit: 50 });
  const { data, isLoading } = useListProducts({ search, page, limit: 50 }, { query: { queryKey } });
  
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "", brand: "", sku: "", category: "", gender: "unisex", price: 0
    }
  });

  const onSubmit = (values: ProductFormValues) => {
    if (editingId) {
      updateProduct.mutate({ id: editingId, data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey({}) });
          setIsAddOpen(false);
          toast({ title: "Product Updated", description: "Successfully updated product specs." });
        }
      });
    } else {
      createProduct.mutate({ data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey({}) });
          setIsAddOpen(false);
          toast({ title: "Product Added", description: "Successfully added new model to catalog." });
        }
      });
    }
  };

  const handleEdit = (product: any) => {
    setEditingId(product.id);
    form.reset({
      name: product.name,
      brand: product.brand,
      sku: product.sku,
      category: product.category,
      gender: product.gender,
      price: product.price,
      description: product.description || "",
      warranty: product.warranty || "",
      strapType: product.strapType || "",
      dialColor: product.dialColor || "",
      imageUrl: product.imageUrl || ""
    });
    setIsAddOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Permanently delete this product from the catalog?")) {
      deleteProduct.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey({}) });
          toast({ title: "Product Deleted", description: "Product removed from catalog." });
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-primary/20 pb-4">
        <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">Catalog Models</h1>
        
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="SEARCH SKU / NAME" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 rounded-none border-border bg-card uppercase tracking-wider text-xs h-10"
            />
          </div>
          
          <Dialog open={isAddOpen} onOpenChange={(open) => {
            setIsAddOpen(open);
            if (!open) {
              setEditingId(null);
              form.reset({ name: "", brand: "", sku: "", category: "", gender: "unisex", price: 0 });
            }
          }}>
            <DialogTrigger asChild>
              <Button className="rounded-none uppercase tracking-widest font-bold gap-2">
                <Plus size={16} /> Add Model
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-none border-border bg-card sm:max-w-[600px] h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="uppercase tracking-widest text-primary border-b border-border pb-2">
                  {editingId ? "Update Model Specs" : "Register New Model"}
                </DialogTitle>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="sku" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">SKU</FormLabel>
                        <FormControl><Input {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Model Name</FormLabel>
                        <FormControl><Input {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="brand" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Brand</FormLabel>
                        <FormControl><Input {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Category</FormLabel>
                        <FormControl><Input {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="gender" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Gender</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger className="rounded-none"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent className="rounded-none">
                            <SelectItem value="men">Men</SelectItem>
                            <SelectItem value="women">Women</SelectItem>
                            <SelectItem value="unisex">Unisex</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="price" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Price (USD)</FormLabel>
                        <FormControl><Input type="number" {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="dialColor" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Dial Color</FormLabel>
                        <FormControl><Input {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="strapType" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Strap</FormLabel>
                        <FormControl><Input {...field} className="rounded-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <DialogFooter className="mt-8 border-t border-border pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="rounded-none">Cancel</Button>
                    <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending} className="rounded-none">
                      {editingId ? "Update Specs" : "Commit to Catalog"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card border border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="uppercase text-xs tracking-wider text-primary">SKU</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Model</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Brand</TableHead>
              <TableHead className="uppercase text-xs tracking-wider">Category</TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-right">Price</TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : data?.products.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground uppercase tracking-widest text-xs">No models found</TableCell></TableRow>
            ) : (
              data?.products.map((product) => (
                <TableRow key={product.id} className="border-border/50 hover:bg-muted/50 group">
                  <TableCell className="font-bold text-primary">{product.sku}</TableCell>
                  <TableCell className="font-bold">{product.name}</TableCell>
                  <TableCell>{product.brand}</TableCell>
                  <TableCell className="uppercase text-xs tracking-wider text-muted-foreground">{product.category}</TableCell>
                  <TableCell className="text-right font-mono">${product.price.toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none" onClick={() => handleEdit(product)}>
                        <Edit2 size={14} className="text-muted-foreground hover:text-primary" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none hover:bg-destructive/20" onClick={() => handleDelete(product.id)}>
                        <Trash2 size={14} className="text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
