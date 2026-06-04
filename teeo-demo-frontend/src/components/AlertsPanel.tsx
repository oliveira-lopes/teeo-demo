import React from "react"
import { AlertCircle, AlertTriangle, Info, ArrowUpRight } from "lucide-react"
import { BoxIcon } from "./icons.tsx"
import type { ClientAlert } from "../config/api"

type AlertsPanelProps = {
  alerts: ClientAlert[]
  onOpenDetails?: () => void
}

function alertIcon(level: "info" | "warn" | "critical") {
  const iconProps = { className: "w-5 h-5 text-white" }
  if (level === "critical") return <AlertCircle {...iconProps} />
  if (level === "warn") return <AlertTriangle {...iconProps} />
  return <Info {...iconProps} />
}

function alertColor(level: "info" | "warn" | "critical") {
  if (level === "critical") return "bg-red-600"
  if (level === "warn") return "bg-amber-500"
  return "bg-blue-500"
}

function severityToLevel(severity: ClientAlert["severity"]): "info" | "warn" | "critical" {
  if (severity === "critical") return "critical"
  if (severity === "warning") return "warn"
  return "info"
}

function formatDate(value: string): string {
  if (!value) return "N/D"
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function AlertsPanel({ alerts = [], onOpenDetails }: AlertsPanelProps): React.JSX.Element {
  return (
    <div className="rounded-2xl bg-white h-[760px] flex flex-col border border-slate-100 shadow-sm">
      <div className="px-4 py-3 border-b border-slate-200 shrink-0 flex items-center justify-between gap-3">
        <div>
          <p className="text-lg font-medium text-slate-900">Alertas e Eventos</p>
        </div>
        <button
          type="button"
          onClick={onOpenDetails}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#2386fa] transition-colors duration-150 hover:bg-[#2386fa] hover:text-white"
          aria-label="Abrir alertas e eventos detalhados"
        >
          <ArrowUpRight className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar min-h-0">
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 gap-3">
            <p className="text-sm text-slate-400 text-center">Nenhum alerta no momento</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {alerts.map((alert) => {
              const level = severityToLevel(alert.severity)
              return (
                <li
                  key={alert.id}
                  className="px-4 py-3 relative hover:bg-[#2386fa]/10 transition-colors duration-200 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0 mt-1 ${alertColor(level)}`}>
                      {alertIcon(level)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 mb-1">{alert.alert_type}</p>
                      <p className="text-xs text-slate-600 mb-1">
                        {alert.message || "Evento detectado no sistema"}
                      </p>
                      <p className="text-xs text-slate-500">{formatDate(alert.triggered_at)}</p>
                    </div>
                    <div className="flex-shrink-0 flex items-center">
                      <button
                        className="w-10 h-10 flex items-center justify-center rounded transition-colors duration-200
                                   bg-transparent text-[#2386fa] hover:bg-[#2386fa] hover:text-white"
                        aria-label="Ações do alerta"
                      >
                        <BoxIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
