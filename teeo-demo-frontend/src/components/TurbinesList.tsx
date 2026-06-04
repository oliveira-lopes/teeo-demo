import React, { useMemo } from "react"
import { CheckCircle, XCircle, MapPin, ArrowUpRight } from "lucide-react"
import { TurbineIcon } from "./icons"
import type { ClientPark, ClientTurbine } from "../config/api"

type Item = {
  id: string
  label: string
  updated: string
  status: "Ativo" | "Inativo"
  speed: string
  park: string
}

function formatDate(value: string): string {
  if (!value) return "N/D"
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function statusBadge(status: Item["status"]): React.JSX.Element {
  if (status === "Ativo") {
    return (
      <span className="inline-flex items-center gap-2 px-2 py-1.5 text-sm rounded-full bg-emerald-100 text-[#2D2D2D] font-semibold">
        <span className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500">
          <CheckCircle className="w-4 h-4 text-white" />
        </span>
        Ativo
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-2 px-2 py-1.5 text-sm rounded-full bg-red-100 text-[#2D2D2D] font-semibold">
      <span className="flex items-center justify-center w-7 h-7 rounded-full bg-red-500">
        <XCircle className="w-4 h-4 text-white" />
      </span>
      Inativo
    </span>
  )
}

function speedBadge(speed: string): React.JSX.Element {
  return (
    <span className="inline-flex items-center gap-2 px-2 py-1.5 text-sm rounded-full bg-blue-100 text-[#2D2D2D] font-semibold">
      <span className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-500">
        <TurbineIcon className="w-5 h-5 text-white" />
      </span>
      {speed}
    </span>
  )
}

function parkBadge(park: string): React.JSX.Element {
  return (
    <span className="inline-flex items-center gap-2 px-2 py-1.5 text-sm rounded-full bg-violet-100 text-[#2D2D2D] font-semibold">
      <span className="flex items-center justify-center w-7 h-7 rounded-full bg-violet-500">
        <MapPin className="w-4 h-4 text-white" />
      </span>
      {park}
    </span>
  )
}

type TurbinesListProps = {
  turbines: ClientTurbine[]
  loading: boolean
  onOpenAssociated?: () => void
  onOpenDetails?: (id: string) => void
}

export function TurbinesList({ turbines = [], loading, onOpenAssociated, onOpenDetails }: TurbinesListProps): React.JSX.Element {
  const items: Item[] = useMemo(
    () =>
      turbines.map((turbine) => ({
        id: turbine.id,
        label: turbine.name,
        updated: `Criada em ${formatDate(turbine.created_at)}`,
        status: turbine.is_active ? "Ativo" : "Inativo",
        speed: "N/D",
        park: "Parque Demo",
      })),
    [turbines]
  )

  const handleOpenAssociated = () => {
    if (onOpenAssociated) {
      onOpenAssociated()
      return
    }
    window.location.href = "/associated-turbines"
  }

  return (
    <div className="rounded-2xl bg-white h-full min-h-[400px] sm:min-h-[500px] lg:h-[520px] flex flex-col overflow-hidden border border-slate-100 shadow-sm">
      <div className="px-4 py-3 border-b shrink-0 flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-medium text-slate-900">Visualizar turbinas</p>
          <p className="text-sm text-slate-500">Visão Geral ({items.length})</p>
        </div>
        <button
          type="button"
          onClick={handleOpenAssociated}
          className="flex mt-2 h-8 w-8 items-center justify-center rounded-lg text-[#2386fa] transition-colors duration-150 hover:bg-[#2386fa] hover:text-white"
          aria-label="Abrir turbinas associadas"
        >
          <ArrowUpRight className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-500">
            Carregando turbinas...
          </div>
        ) : items.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-500">
            Nenhuma turbina encontrada.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((it) => (
              <li key={it.id}>
                <button
                  type="button"
                  onClick={() => onOpenDetails?.(it.id)}
                  className="w-full px-4 py-3 hover:bg-[#2386fa]/10 cursor-pointer transition-colors duration-150 text-left"
                >
                  <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2">
                    <span className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-[#2386fa] bg-[#2386fa] shrink-0">
                      <TurbineIcon className="w-6 h-6 text-white" />
                    </span>
                    <div className="min-w-0 self-center">
                      <p className="text-base truncate font-semibold text-slate-900">{it.label}</p>
                      <p className="text-xs text-slate-400">{it.updated}</p>
                    </div>
                    <span className="text-[24px] text-[#2386fa]">&rsaquo;</span>
                    <div className="col-span-3 flex flex-wrap items-center gap-2 mt-2 justify-start">
                      {statusBadge(it.status)}
                      {speedBadge(it.speed)}
                      {parkBadge(it.park)}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
