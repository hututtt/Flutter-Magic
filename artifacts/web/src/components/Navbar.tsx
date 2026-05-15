import { Link, useLocation } from "wouter";
import { Settings, History, Image as ImageIcon, Images } from "lucide-react";

export function Navbar() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "工作台", icon: ImageIcon },
    { href: "/batch", label: "批量处理", icon: Images },
    { href: "/history", label: "历史记录", icon: History },
    { href: "/settings", label: "设置", icon: Settings },
  ];

  return (
    <header className="border-b border-white/5 bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <ImageIcon className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">ClearAI</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-4">
          {navItems.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                  isActive
                    ? "bg-white/10 text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium hidden sm:inline-block">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
