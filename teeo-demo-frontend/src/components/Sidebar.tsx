import type { JSX, ReactNode } from "react"
import { useEffect, useState } from "react"
import { Bell, ChevronLeft, ChevronRight, Home, Zap } from "lucide-react"
import melceLogoMini from "../assets/melce_logo_mini.png"
import melceLogo from "../assets/melce_logo.svg"
import { api } from "../config/api"
import { cn } from "../lib/utils"
import { MeusParquesIcon, UsersThreeIcon, MinhasTurbinasIcon } from "./icons.tsx"

type SidebarTab = 'dashboard' | 'alertas' | 'energia' | 'meus-parques' | 'minhas-turbinas' | 'relatorios' | 'admin'

type SidebarProps = {
  activeTab?: SidebarTab
  onGoToDashboard?: () => void
  onGoToAlertsDetails?: () => void
  onGoToEnergy?: () => void
  onGoToMyParks?: () => void
  onGoToAssociatedTurbines?: () => void
  onGoToAdminPanel?: () => void
}

type SidebarItem = {
  id: SidebarTab
  label: string
  icon: ReactNode
  onClick?: () => void
}

const SIDEBAR_STATE_STORAGE_KEY = "dashboard-sidebar-expanded"
const SIDEBAR_WIDTH_VAR = "--dashboard-sidebar-width"
const COLLAPSED_WIDTH = "4.75rem"
const EXPANDED_WIDTH = "15rem"

export function Sidebar({
  activeTab,
  onGoToDashboard,
  onGoToAlertsDetails,
  onGoToEnergy,
  onGoToMyParks,
  onGoToAssociatedTurbines,
  onGoToAdminPanel
}: SidebarProps): JSX.Element {
  const [internalActive, setInternalActive] = useState<SidebarTab>('dashboard')
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    if (typeof window === "undefined") return false
    return window.localStorage.getItem(SIDEBAR_STATE_STORAGE_KEY) === "true"
  })
  const active = activeTab ?? internalActive
  const isAdmin = api.getUserType?.() === 'admin'
  const parksLabel = isAdmin ? 'Parques Eólicos' : 'Meus Parques'
  const turbinesLabel = isAdmin ? 'Turbinas' : 'Minhas Turbinas'
  const adminLabel = isAdmin ? "Gerenciamento de Clientes" : "Admin"

  useEffect(() => {
    const width = isExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH
    document.documentElement.style.setProperty(SIDEBAR_WIDTH_VAR, width)
    window.localStorage.setItem(SIDEBAR_STATE_STORAGE_KEY, String(isExpanded))
  }, [isExpanded])

  const items: SidebarItem[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <Home className="h-5 w-5 shrink-0" strokeWidth={2.1} />,
      onClick: onGoToDashboard,
    },
    {
      id: "alertas",
      label: "Alertas",
      icon: <Bell className="h-5 w-5 shrink-0" strokeWidth={2.1} />,
      onClick: onGoToAlertsDetails,
    },
    {
      id: "energia",
      label: "Previsão de Geração",
      icon: <Zap className="h-5 w-5 shrink-0" strokeWidth={2.1} />,
      onClick: onGoToEnergy,
    },
    {
      id: "meus-parques",
      label: parksLabel,
      icon: <MeusParquesIcon className="h-5 w-5 shrink-0" />,
      onClick: onGoToMyParks,
    },
    {
      id: "minhas-turbinas",
      label: turbinesLabel,
      onClick: onGoToAssociatedTurbines,
    },
  ]

  if (isAdmin) {
    items.push({
      id: "admin",
      label: adminLabel,
      icon: <UsersThreeIcon className="h-5 w-5 shrink-0" />,
      onClick: onGoToAdminPanel,
    })
  }

  const buttonClass = (isActive: boolean) =>
    cn(
      "group flex items-center text-left transition-all duration-200",
      isExpanded
        ? "min-h-11 w-full gap-3 rounded-xl px-3 py-2.5 justify-start"
        : "h-11 w-11 justify-center rounded-xl",
      isActive
        ? "bg-[#2386fa] text-white shadow-[0_10px_24px_rgba(35,134,250,0.22)]"
        : "text-slate-600 hover:bg-[#2386fa]/12 hover:text-[#2386fa]"
    )

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-slate-200 bg-white px-3 py-3 shadow-sm transition-[width] duration-300",
        isExpanded ? "items-stretch" : "items-center"
      )}
      style={{ width: `var(${SIDEBAR_WIDTH_VAR}, ${COLLAPSED_WIDTH})` }}
    >
      <button
        type="button"
        onClick={() => setIsExpanded((current) => !current)}
        aria-label={isExpanded ? "Recolher menu lateral" : "Expandir menu lateral"}
        className="absolute -right-[18px] top-[78px] flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#2386fa] shadow-[0_10px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 hover:border-[#2386fa]/40 hover:bg-slate-50"
      >
        {isExpanded ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
      </button>

      <div className={cn("flex flex-col", isExpanded ? "px-2 pt-1" : "items-center pt-2")}>
        <div
          className={cn(
            "flex min-h-12 items-center overflow-hidden",
            isExpanded ? "gap-3" : "justify-center"
          )}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <img src={melceLogoMini} alt="Melce" className="h-full w-full" />
          </div>
          <img
            src={melceLogo}
            alt="Melce"
            className={cn(
              "origin-left transition-all duration-200",
              isExpanded ? "h-8 max-w-[156px] scale-100 opacity-100" : "h-8 max-w-0 scale-95 opacity-0"
            )}
          />
        </div>

        <div
          aria-hidden="true"
          className={cn(
            "mt-5 h-px bg-slate-200 transition-all duration-300",
            isExpanded ? "ml-1 w-[calc(100%-8px)] opacity-100" : "w-16 opacity-100"
          )}
        />
      </div>

      <nav
        className={cn(
          "flex flex-1 flex-col",
          isExpanded ? "mt-6" : "mt-5",
          isExpanded ? "items-stretch gap-2" : "items-center gap-3"
        )}
      >
        {items.map((item) => {
          const isActive = active === item.id

          return (
            <button
              key={item.id}
              type="button"
              className={buttonClass(isActive)}
              aria-label={item.label}
              title={item.label}
              onClick={() => {
                setInternalActive(item.id)
                item.onClick?.()
              }}
            >
              {item.icon}
              <span
                className={cn(
                  "overflow-hidden text-sm font-medium leading-tight transition-all duration-200",
                  isExpanded ? "max-w-[150px] opacity-100" : "max-w-0 opacity-0"
                )}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
