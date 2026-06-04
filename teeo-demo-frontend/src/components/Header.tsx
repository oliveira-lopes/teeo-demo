import type { JSX } from "react"
import { Bell, User, LogOut } from "lucide-react"
import { api } from "../config/api"

type HeaderProps = {
  onLogout?: () => void
}

export function Header({ onLogout }: HeaderProps): JSX.Element {
  const handleLogout = () => {
    api.clearToken?.()
    if (onLogout) {
      onLogout()
    } else {
      window.location.reload()
    }
  }

  return (
    <div className="w-full flex items-start justify-end py-4 px-6">
      <div className="flex items-center gap-3">
        <button 
          onClick={handleLogout}
          className="h-14 px-4 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center gap-2 text-[#2386fa] hover:text-[#1a6ed8] hover:border-[#2386fa] transition-colors duration-200"
          aria-label="Sair"
          title="Sair"
        >
          <LogOut className="w-5 h-5" strokeWidth={2} />
          <span className="text-sm font-medium">Sair</span>
        </button>

        <button 
          className="h-14 w-14 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center text-[#2386fa] hover:text-[#1a6ed8] hover:border-[#2386fa] transition-colors duration-200"
          aria-label="Notificações"
          title="Notificações"
        >
          <Bell className="w-7 h-7" strokeWidth={2} />
        </button>

        <div className="h-14 w-14 rounded-full bg-[#2386fa] flex items-center justify-center">
          <User className="w-7 h-7 text-white" strokeWidth={2} />
        </div>
      </div>
    </div>
  )
}
