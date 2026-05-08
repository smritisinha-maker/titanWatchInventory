import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useSignUp } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Watch } from "lucide-react";

const signupSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function Signup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const signUpMutation = useSignUp();

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = (data: SignupFormValues) => {
    signUpMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Account created", description: "You can now log in." });
        setLocation("/login");
      },
      onError: (err) => {
        toast({ 
          title: "Registration Failed", 
          description: err.message || "Could not create account", 
          variant: "destructive" 
        });
      }
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 font-mono">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4 border border-primary/20">
            <Watch size={32} />
          </div>
          <h1 className="text-4xl font-bold tracking-widest uppercase text-primary">Titan</h1>
          <p className="text-muted-foreground mt-2 text-sm uppercase tracking-wider">New Operator Registration</p>
        </div>

        <div className="bg-card border border-border p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="uppercase text-xs tracking-wider">Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" className="rounded-none border-border bg-background focus-visible:ring-primary font-sans" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="uppercase text-xs tracking-wider">Email Address</FormLabel>
                    <FormControl>
                      <Input placeholder="operator@titan.com" className="rounded-none border-border bg-background focus-visible:ring-primary font-sans" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="uppercase text-xs tracking-wider">Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" className="rounded-none border-border bg-background focus-visible:ring-primary font-sans" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full rounded-none font-bold uppercase tracking-widest text-primary-foreground"
                disabled={signUpMutation.isPending}
              >
                {signUpMutation.isPending ? "Processing..." : "Register"}
              </Button>
            </form>
          </Form>
        </div>

        <div className="text-center mt-6 text-sm text-muted-foreground">
          Already have credentials? <Link href="/login" className="text-primary hover:underline">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
