import React, { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../db/store';
import { INITIAL_USUARIOS } from '../db/initialData';
import { isTabAllowedForRole } from '../utils/rbac';
import {
  LayoutDashboard,
  PawPrint,
  CalendarDays,
  Stethoscope,
  Syringe,
  Sparkles,
  Receipt,
  Boxes,
  TrendingUp,
  BotMessageSquare,
  ShieldCheck,
  UserPlus,
  Menu,
  ChevronDown,
  UsersRound,
  KeyRound,
  X,
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'pacientes'
  | 'citas'
  | 'consultas'
  | 'vacunacion'
  | 'fichas-ia'
  | 'facturacion'
  | 'inventario'
  | 'reportes-ia'
  | 'asistente-ia'
  | 'usuarios'
  | 'auditoria';

const demoOwnerIds = INITIAL_USUARIOS.filter((user) => user.rol_nombre === 'PROPIETARIO').map((user) => user.id_usuario);

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOwnerAccountChanged: () => void;
  onChangePassword?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onOwnerAccountChanged, onChangePassword }) => {
  const { currentRole, currentUser, recentAccountIds, usuarios, vwAlertasStock, switchOwnerAccount } = useStore();
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [accountPassword, setAccountPassword] = useState('');
  const [accountError, setAccountError] = useState('');
  const otherAccounts = [...new Set([...recentAccountIds, ...demoOwnerIds])].flatMap((id) => {
    const account = usuarios.find((user) => user.id_usuario === id && user.estado === 'ACTIVO' && user.rol_nombre === 'PROPIETARIO');
    return account && account.id_usuario !== currentUser.id_usuario ? [account] : [];
  });
  const chooseAccount = (email: string) => {
    setAccountEmail(email);
    setAccountPassword('');
    setAccountError('');
  };
  const changeAccount = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accountEmail?.trim() || !accountPassword) return;
    const result = switchOwnerAccount(accountEmail, accountPassword);
    setAccountPassword('');
    if (result.success) onOwnerAccountChanged();
    else setAccountError(result.message);
  };
  // En móvil (< md) la barra lateral colapsa en un menú desplegable accesible para preservar la jerarquía del contenido
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigationItems: {
    id: ActiveTab;
    label: string;
    icon: LucideIcon;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Panel',
      icon: LayoutDashboard,
    },
    {
      id: 'pacientes',
      label: currentRole === 'PROPIETARIO' ? 'Mis mascotas' : 'Pacientes y Tutores',
      icon: PawPrint,
    },
    {
      id: 'citas',
      label: currentRole === 'PROPIETARIO' ? 'Mis citas' : 'Agenda',
      icon: CalendarDays,
    },
    {
      id: 'consultas',
      label: 'Consultas',
      icon: Stethoscope,
    },
    {
      id: 'vacunacion',
      label: 'Vacunación',
      icon: Syringe,
    },
    {
      id: 'fichas-ia',
      label: 'Fichas médicas',
      icon: Sparkles,
    },
    {
      id: 'facturacion',
      label: 'Facturación',
      icon: Receipt,
    },
    {
      id: 'inventario',
      label: 'Inventario',
      icon: Boxes,
      badge: vwAlertasStock.length > 0 ? vwAlertasStock.length : undefined,
    },
    {
      id: 'reportes-ia',
      label: 'Reportes IA',
      icon: TrendingUp,
    },
    {
      id: 'asistente-ia',
      label: 'Asistente clínico',
      icon: BotMessageSquare,
    },
    {
      id: 'usuarios',
      label: 'Usuarios internos',
      icon: UserPlus,
    },
    {
      id: 'auditoria',
      label: 'Auditoría',
      icon: ShieldCheck,
    },
  ];

  const visibleItems = navigationItems.filter((item) => isTabAllowedForRole(currentRole, item.id));

  return (
    <aside className="vetsoft-sidebar min-w-0 bg-vet-navy text-vet-ice flex flex-col px-3 py-2 md:py-[16px] border-b md:border-b-0 md:border-r border-vet-slate">
      <div className="md:hidden flex items-center justify-between gap-2 pl-2">
        <span className="text-sm font-medium">Menú</span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="vetsoft-sidebar-nav"
          aria-label={mobileMenuOpen ? 'Cerrar menú clínico' : 'Abrir menú clínico'}
          className="md:hidden shrink-0 p-1.5 rounded-lg bg-vet-navy border border-slate-600 text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
        >
          {mobileMenuOpen ? <X className="size-[16px]" /> : <Menu className="size-[16px]" />}
        </button>
      </div>

      <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
        <nav
          id="vetsoft-sidebar-nav"
          aria-label="Navegación principal del sistema"
          className={`${
            mobileMenuOpen ? 'flex' : 'hidden'
          } md:flex flex-col gap-1 mt-2 md:mt-0`}
        >
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  isActive
                    ? 'bg-vet-sidebar-surface text-white'
                    : 'bg-transparent text-slate-300 hover:bg-vet-sidebar-surface/70 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`size-[16px] shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-sm font-medium leading-tight">
                    {item.label}
                  </span>
                </div>

                {item.badge !== undefined && (
                  <span className="ml-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-vet-amber text-vet-navy shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {currentRole === 'PROPIETARIO' && (
          <details className="group mt-3 rounded-md border border-slate-700 bg-vet-slate text-slate-200">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-[12px] py-[10px] text-xs font-semibold focus-visible:outline-2 focus-visible:outline-slate-400 [&::-webkit-details-marker]:hidden">
              <UsersRound className="size-[16px] shrink-0" aria-hidden="true" />
              Cuentas
              <ChevronDown className="ml-auto size-[16px] transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-2 border-t border-slate-700 p-[8px]">
              <div className="px-2 text-xs">
                <p className="text-slate-400">Cuenta actual</p>
                <p className="break-all font-medium text-white">{currentUser.correo}</p>
              </div>
              {otherAccounts.length > 0 && (
                <ul aria-label="Cuentas recientes de este equipo" className="max-h-48 space-y-1 overflow-y-auto">
                  {otherAccounts.map((account) => (
                    <li key={account.id_usuario}>
                      <button
                        type="button"
                        onClick={() => chooseAccount(account.correo)}
                        className="w-full break-all rounded-lg px-2 py-2 text-left text-xs hover:bg-vet-navy focus-visible:outline-2 focus-visible:outline-slate-400"
                      >
                        {account.correo}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {accountEmail === null ? (
                <button
                  type="button"
                  onClick={() => chooseAccount('')}
                  className="w-full rounded-lg border border-slate-600 px-2 py-2 text-left text-xs font-semibold text-white hover:bg-vet-navy focus-visible:outline-2 focus-visible:outline-slate-400"
                >
                  Cambiar a otra cuenta
                </button>
              ) : (
                <form onSubmit={changeAccount} className="space-y-2 border-t border-slate-700 pt-2 text-xs">
                  <label className="block space-y-1">
                    Correo del propietario
                    <input type="email" autoComplete="username" required value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} className="w-full rounded-lg border border-slate-600 bg-vet-navy px-2 py-2 text-white" />
                  </label>
                  <label className="block space-y-1">
                    Contraseña
                    <input type="password" autoComplete="current-password" required value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} className="w-full rounded-lg border border-slate-600 bg-vet-navy px-2 py-2 text-white" />
                  </label>
                  {accountError && <p role="alert" className="text-red-200">{accountError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="rounded-lg bg-vet-emerald px-2.5 py-2 font-semibold text-white">Cambiar cuenta</button>
                    <button type="button" onClick={() => { setAccountEmail(null); setAccountPassword(''); setAccountError(''); }} className="rounded-lg border border-slate-600 px-2.5 py-2">Cancelar</button>
                  </div>
                </form>
              )}
            </div>
          </details>
        )}
      </div>
      {onChangePassword && (
        <div className={`${mobileMenuOpen ? 'block' : 'hidden'} shrink-0 pt-[16px] md:block`}>
          <div className="border-t border-slate-700 pt-[8px]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onChangePassword();
              }}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-vet-sidebar-surface/70 hover:text-white focus-visible:outline-2 focus-visible:outline-slate-400"
            >
              <KeyRound className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
              Cambiar contraseña
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
