"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { 
  Menu, 
  X, 
  LayoutDashboard, 
  Building2,
  Layers,
  Settings, 
  LogOut,
  ChevronRight,
  Loader2,
  Ticket,
  Users,
  Users2,
  FolderTree,
  ListTree,
  Plus,
  PlusCircle,
  HelpCircle,
  BarChart3,
  ShieldAlert,
  Compass,
} from "lucide-react";

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isAdmin = session?.user?.is_admin || session?.user?.is_superuser;
  const isDirector = session?.user?.is_director;
  const isGeneralManager = session?.user?.is_general_manager;
  const isGroupManager = session?.user?.is_group_manager;
  const isManager = session?.user?.is_manager || session?.user?.is_hod;
  const isTechnician = session?.user?.is_technician;
  const isEmployee = session?.user?.is_employee;

  const rolePrefix = isAdmin
    ? "admin"
    : isDirector
      ? "director"
      : isGeneralManager
        ? "gm"
        : isGroupManager
          ? "group-manager"
          : isTechnician
            ? "technician"
            : isManager
              ? "manager"
              : isEmployee
                ? "employee"
                : "portal";

  const roleTitle = isAdmin
    ? "System Administrator"
    : isDirector
      ? "Executive Director"
      : isGeneralManager
        ? "General Manager"
        : isGroupManager
          ? "Group Operations Manager"
          : isManager
            ? "Department Manager"
            : isTechnician
              ? "Support Technician"
              : "Staff Employee";

  const navItems = [
    { 
      name: "Dashboard", 
      href: `/${rolePrefix}/dashboard`, 
      icon: LayoutDashboard, 
      show: true 
    },
    { 
      name: "Director Executive Dashboard", 
      href: `/director/dashboard`, 
      icon: Compass, 
      show: Boolean(isAdmin || isDirector) 
    },
    { 
      name: "GM Property Dashboard", 
      href: `/gm/dashboard`, 
      icon: Building2, 
      show: Boolean(isAdmin || isGeneralManager) 
    },
    { 
      name: "Group Operations Dashboard", 
      href: `/group-manager/dashboard`, 
      icon: Users2, 
      show: Boolean(isAdmin || isGroupManager) 
    },
    { 
      name: "Organization Tickets", 
      href: `/admin/tickets`, 
      icon: Ticket, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "User Directory", 
      href: `/admin/users`, 
      icon: Users, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "Units & Branches", 
      href: `/admin/units`, 
      icon: Building2, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "Functional Groups", 
      href: `/admin/groups`, 
      icon: Users2, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "Departments", 
      href: `/admin/departments`, 
      icon: Layers, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "Service Categories", 
      href: `/admin/categories`, 
      icon: FolderTree, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "Issue Types & SLAs", 
      href: `/admin/issues`, 
      icon: ListTree, 
      show: Boolean(isAdmin) 
    },
    { 
      name: "Escalation Policies", 
      href: `/manager/escalations`, 
      icon: ShieldAlert, 
      show: Boolean(isAdmin || isManager || isDirector || isGeneralManager || isGroupManager) 
    },
    { 
      name: "Raise a Request", 
      href: `/tickets/new`, 
      icon: PlusCircle, 
      show: true 
    },
    { 
      name: "Reports & Analytics", 
      href: `/reports`, 
      icon: BarChart3, 
      show: Boolean(isAdmin || isManager || isDirector || isGeneralManager || isGroupManager) 
    },
    { 
      name: "Guides & Help Center", 
      href: `/guides`, 
      icon: HelpCircle, 
      show: true 
    },
    { 
      name: "Settings", 
      href: `/${rolePrefix}/settings`, 
      icon: Settings, 
      show: true 
    },
  ];

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-6 h-6 animate-spin text-primary-blue" />
      </div>
    );
  }

  return (
    <>
      {/* Top Navbar */}
      <nav className="sticky top-0 w-full z-40 bg-white border-b border-gray-200 py-3 pr-4 md:pr-8 pl-4 md:pl-6 shadow-sm">
        <div className="mx-auto flex justify-between items-center">
          {/* Logo */}
          <Link
            href={`/${rolePrefix}/dashboard`}
            className="flex items-center gap-3 group transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <Image
              src="/logo2.png"
              alt="Tamarind Logo"
              width={36}
              height={36}
              className="object-contain"
            />
            <div>
              <span className="text-textBold text-primary-blue text-base tracking-tight block leading-none font-semibold">
                TAMARIND
              </span>
              <span className="text-[10px] tracking-wider text-gray-500 text-textBold uppercase font-medium">
                Helpdesk Portal
              </span>
            </div>
          </Link>

          {/* User Profile & Menu Button */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm text-textBold text-gray-800 leading-none font-semibold">
                {session?.user?.first_name} {session?.user?.last_name}
              </span>
              <span className={cn(
                "text-[10px] text-textBold uppercase mt-1.5 px-2.5 py-0.5 rounded border shadow-sm font-semibold",
                isAdmin
                  ? "text-admin-purple bg-admin-purple/10 border-admin-purple/20"
                  : isDirector
                    ? "text-purple-700 bg-purple-50 border-purple-200"
                    : isGeneralManager
                      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                      : isGroupManager
                        ? "text-blue-700 bg-blue-50 border-blue-200"
                        : isManager
                          ? "text-manager-orange bg-manager-orange/10 border-manager-orange/20"
                          : isTechnician
                            ? "text-technician-green bg-technician-green/10 border-technician-green/20"
                            : "text-employee-blue bg-employee-blue/10 border-employee-blue/20"
              )}>
                {roleTitle}
              </span>
            </div>

            <Link
              href="/tickets/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-blue hover:bg-primary-blue/95 text-white rounded text-xs font-semibold transition shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Raise Request</span>
            </Link>

            <button
              onClick={() => setMenuOpen(true)}
              className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded text-gray-500 hover:text-primary-blue hover:bg-primary-blue/5 transition-all border border-gray-200 hover:border-primary-blue/30 shadow-sm group bg-white"
            >
              <Menu className="w-5 h-5 group-hover:scale-105 transition-transform" />
            </button>
          </div>
        </div>
      </nav>

      {/* Menu Backdrop */}
      <div
        className={cn(
          "fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[60] transition-opacity duration-300",
          menuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        )}
        onClick={() => setMenuOpen(false)}
      />

      {/* Side Menu Drawer */}
      <aside
        className={cn(
          "fixed right-0 top-0 h-full w-[320px] bg-white z-[70] shadow-2xl transform transition-transform duration-300 border-l border-gray-200 flex flex-col",
          menuOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2">
            <Image
              src="/logo2.png"
              alt="Logo"
              width={28}
              height={28}
              className="object-contain"
            />
            <span className="text-textBold text-primary-blue text-sm font-semibold">Menu</span>
          </div>
          <button
            onClick={() => setMenuOpen(false)}
            className="p-2 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Info Section */}
        <div className="p-4 bg-gray-50/80 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className={cn(
              "w-10 h-10 rounded flex items-center justify-center text-white text-sm font-semibold border shadow-sm shrink-0",
              isAdmin
                ? "bg-admin-purple border-admin-purple/20"
                : isDirector
                  ? "bg-purple-700 border-purple-800"
                  : isGeneralManager
                    ? "bg-emerald-600 border-emerald-700"
                    : isGroupManager
                      ? "bg-primary-blue border-blue-700"
                      : isManager
                        ? "bg-manager-orange border-manager-orange/20"
                        : isTechnician
                          ? "bg-technician-green border-technician-green/20"
                          : "bg-employee-blue border-employee-blue/20"
            )}>
              {session?.user?.first_name?.[0] || 'U'}
              {session?.user?.last_name?.[0] || ''}
            </div>
            <div className="overflow-hidden">
              <p className="text-gray-900 text-sm font-semibold truncate">
                {session?.user?.first_name} {session?.user?.last_name}
              </p>
              <p className="text-xs text-gray-500 truncate mb-1">
                {session?.user?.email}
              </p>
              <div className="flex flex-wrap gap-2">
                <div className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold uppercase",
                  isAdmin
                    ? "bg-admin-purple/10 border-admin-purple/20 text-admin-purple"
                    : isDirector
                      ? "bg-purple-50 border-purple-200 text-purple-700"
                      : isGeneralManager
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : isGroupManager
                          ? "bg-blue-50 border-blue-200 text-primary-blue"
                          : isManager
                            ? "bg-manager-orange/10 border-manager-orange/20 text-manager-orange"
                            : isTechnician
                              ? "bg-technician-green/10 border-technician-green/20 text-technician-green"
                              : "bg-employee-blue/10 border-employee-blue/20 text-employee-blue"
                )}>
                  {roleTitle}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-2 px-1">
            System Modules
          </span>
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between px-3 py-2.5 rounded text-sm transition-all group border",
                    isActive
                      ? "bg-primary-blue text-white border-primary-blue shadow-sm font-semibold"
                      : "text-gray-600 border-transparent hover:bg-gray-100 hover:text-gray-900 text-textRegular"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "w-7 h-7 rounded flex items-center justify-center transition-all",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-500 group-hover:bg-white group-hover:text-primary-blue"
                      )}
                    >
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span>{item.name}</span>
                  </div>
                  <ChevronRight
                    className={cn(
                      "w-4 h-4 transition-all",
                      isActive 
                        ? "opacity-100 translate-x-0" 
                        : "opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 text-gray-400"
                    )}
                  />
                </Link>
              );
            })}
        </div>

        {/* Footer Action */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full py-2.5 bg-primary-red/10 hover:bg-primary-red text-primary-red hover:text-white rounded text-sm font-semibold flex items-center justify-center gap-2 transition-all border border-primary-red/20 shadow-sm group"
          >
            <LogOut className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            Sign Out Securely
          </button>
        </div>
      </aside>
    </>
  );
}
