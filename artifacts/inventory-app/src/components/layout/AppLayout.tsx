import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeProvider, useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  LayoutDashboard, 
  Watch, 
  Store, 
  Boxes, 
  Users, 
  LogOut, 
  Sun, 
  Moon,
  Menu,
  X
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Watch },
  { href: "/stores", label: "Stores", icon: Store },
  { href: "/inventory", label: "Inventory", icon: Boxes },
];

const adminItems = [
  { href: "/users", label: "Users", icon: Users },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  const allNavItems = user?.role === "admin" ? [...navItems, ...adminItems] : navItems;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row font-mono">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card">
        <div className="font-bold text-xl text-primary uppercase tracking-widest">Titan</div>
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X /> : <Menu />}
        </Button>
      </div>

      {/* Sidebar */}
      <aside className={`
        ${sidebarOpen ? "block" : "hidden"} 
        md:block
        w-full md:w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0 flex flex-col
      `}>
        <div className="p-6 border-b border-sidebar-border hidden md:block">
          <div className="font-bold text-2xl text-primary uppercase tracking-widest">Titan</div>
          <div className="text-xs text-muted-foreground mt-1">Command Center</div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {allNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div className={`
                  flex items-center gap-3 px-3 py-2 rounded-none transition-colors cursor-pointer
                  ${isActive 
                    ? "bg-primary text-primary-foreground font-bold" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  }
                `}>
                  <Icon size={18} />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border mt-auto">
          <Button 
            variant="ghost" 
            className="w-full justify-start gap-3 text-sidebar-foreground hover:text-destructive hover:bg-destructive/10 rounded-none" 
            onClick={logout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 border-b border-border bg-card flex items-center justify-between px-6 shrink-0">
          <div className="flex-1">
            {/* Title / Breadcrumb space */}
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            
            <div className="flex items-center gap-3 pl-4 border-l border-border">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-bold">{user?.name}</div>
                <div className="text-xs text-muted-foreground uppercase">{user?.role}</div>
              </div>
              <Avatar className="h-8 w-8 rounded-none border border-primary/20">
                <AvatarFallback className="bg-primary/10 text-primary rounded-none">
                  {user?.name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto bg-background p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
