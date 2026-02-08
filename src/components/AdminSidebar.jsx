import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LayoutDashboard, Building2, FileText, LogOut, Menu, X, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const adminMenuItems = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Organizations', href: '/admin/organizations', icon: Building2 },
  { label: 'Audit Log', href: '/admin/audit', icon: FileText },
];

export function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const isActive = (href) => href && (location.pathname === href || location.pathname.startsWith(href + '/'));

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 md:hidden p-2 hover:bg-secondary rounded-lg transition-colors"
        aria-label="Toggle sidebar"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          role="presentation"
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside
        className={cn(
          'fixed top-0 left-0 h-screen w-64 bg-sidebar border-r border-sidebar-border transition-transform duration-300 z-40 overflow-y-auto md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-6 border-b border-sidebar-border">
          <Link to="/admin/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Shield className="text-white size-5" />
            </div>
            <h1 className="text-xl font-bold text-sidebar-foreground">Admin Portal</h1>
          </Link>
        </div>
        <nav className="p-4 space-y-1">
          {adminMenuItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground transition-colors',
                isActive(item.href) ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent'
              )}
            >
              <item.icon size={20} className="text-sidebar-primary shrink-0" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-sidebar-border bg-sidebar">
          <div className="flex items-center gap-3 px-4 py-2 mb-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center shrink-0 text-sidebar-foreground text-xs font-medium">
              {user?.email?.slice(0, 2)?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 truncate">
              <p className="text-sm font-medium text-sidebar-foreground truncate">{user?.email}</p>
              <p className="text-xs text-muted-foreground">Super Admin</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
          >
            <LogOut size={20} className="text-destructive shrink-0" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
