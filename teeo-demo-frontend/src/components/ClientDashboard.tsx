import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  Filler,
  Tooltip,
  Legend,
} from "chart.js"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Card, CardTitle } from "../ui/card"
import {
  LightningIcon,
  RoiIcon,
  EnergyStoredIcon,
  EnergyConsumedIcon,
  EnergyInjectIcon,
} from "./icons.tsx"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, LineController, Filler, Tooltip, Legend)

type ChartPoint = {
  label: string
  value: number
  predictedValue?: number
}

type StatUnit = "kwh" | "percent" | "watts"

type StatCardData = {
  id: "gen" | "forecast" | "cons" | "store" | "wind"
  title: string
  value: string
  metric: string
  unit: StatUnit
  getChartData: () => ChartPoint[]
}

function formatChartValue(value: number, unit: StatUnit): string {
  const formatted = value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })
  if (unit === "percent") return `${formatted}%`
  if (unit === "watts") return `${formatted} W`
  return `${formatted} kWh`
}

export function ClientDashboard(): React.JSX.Element {
  const [selectedCard, setSelectedCard] = useState<string | null>("gen")
  const [loading, setLoading] = useState(true)
  const [sensorHistory, setSensorHistory] = useState<any[]>([])
  const [isOnline, setIsOnline] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const chartRef = useRef<HTMLCanvasElement>(null)
  const chartInstanceRef = useRef<ChartJS<"line"> | null>(null)

  useEffect(() => {
    let mounted = true

    const loadData = async () => {
      try {
        const response = await fetch("http://localhost:8005/api/telemetry/history")
        const data = await response.json()

        if (!mounted) return
        
        if (data && !data.error) {
          setSensorHistory(data.sensor_history || [])
          setIsOnline(true)
          setLastUpdated(new Date())
        } else {
          setIsOnline(false)
        }
      } catch (error) {
        console.error("Erro na requisicao de telemetria:", error)
        if (mounted) setIsOnline(false)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadData()
    const interval = setInterval(loadData, 4000)

    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      if (lastUpdated) {
        const diff = Math.floor((new Date().getTime() - lastUpdated.getTime()) / 1000)
        if (diff > 12) {
          setIsOnline(false)
        }
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [lastUpdated])

  const statCards: StatCardData[] = useMemo(() => {
    const groupedByTime: Record<string, any> = {}
    const historyArray = Array.isArray(sensorHistory) ? sensorHistory : []

    historyArray.forEach((item) => {
      if (!item || !item.timestamp) return
      
      let cleanTime = String(item.timestamp).replace("T", " ").trim()
      if (cleanTime.includes(".")) {
        cleanTime = cleanTime.split(".")[0]
      }
      
      if (!groupedByTime[cleanTime]) {
        groupedByTime[cleanTime] = {
          timestamp: cleanTime,
          power_watts: 0,
          wind_speed_ms: 0,
          battery_level_percent: 0,
          energy_today_wh: 0,
          sarimax_forecast_watts: 0
        }
      }

      const parseSafe = (val: any) => {
        if (val === undefined || val === null || val === "") return null
        const parsed = parseFloat(String(val).replace(",", ".").trim())
        return isNaN(parsed) ? null : parsed
      }

      if (item.command_type === "INVERTER_DATA") {
        const pOut = parseSafe(item.p_out_watts)
        const bat = parseSafe(item.battery_soc_percent)
        const eToday = parseSafe(item.e_today_wh)

        if (pOut !== null) groupedByTime[cleanTime].power_watts = pOut
        if (bat !== null) groupedByTime[cleanTime].battery_level_percent = bat
        if (eToday !== null) groupedByTime[cleanTime].energy_today_wh = eToday
      } 
      else if (item.command_type === "SENSOR_DATA") {
        const wind = parseSafe(item.windspeed_ms)
        if (wind !== null) groupedByTime[cleanTime].wind_speed_ms = wind
      }

      // Captura a previsao real gerada pela Inteligencia Artificial vinda do banco de dados
      const forecast = parseSafe(item.sarimax_forecast_watts)
      if (forecast !== null) {
        groupedByTime[cleanTime].sarimax_forecast_watts = forecast
      }
    })

    const sortedTimeline = Object.values(groupedByTime).sort(
      (a, b) => new Date(a.timestamp.replace(/-/g, "/")).getTime() - new Date(b.timestamp.replace(/-/g, "/")).getTime()
    )

    if (sortedTimeline.length === 0) {
      sortedTimeline.push({
        timestamp: new Date().toISOString(),
        power_watts: 0,
        wind_speed_ms: 0,
        battery_level_percent: 0,
        energy_today_wh: 0,
        sarimax_forecast_watts: 0
      })
    }

    let lastKnownWind = 0
    let lastKnownBat = 0
    let lastKnownPower = 0
    let lastKnownEnergy = 0
    let lastKnownForecast = 0

    const chartPoints = sortedTimeline.map((pt) => {
      if (Number(pt.power_watts) !== 0) { lastKnownPower = pt.power_watts; }
      else { pt.power_watts = lastKnownPower; }

      if (Number(pt.wind_speed_ms) !== 0) { lastKnownWind = pt.wind_speed_ms; }
      else { pt.wind_speed_ms = lastKnownWind; }

      if (Number(pt.battery_level_percent) !== 0) { lastKnownBat = pt.battery_level_percent; }
      else { pt.battery_level_percent = lastKnownBat; }

      if (Number(pt.energy_today_wh) !== 0) { lastKnownEnergy = pt.energy_today_wh; }
      else { pt.energy_today_wh = lastKnownEnergy; }

      if (Number(pt.sarimax_forecast_watts) !== 0) { lastKnownForecast = pt.sarimax_forecast_watts; }
      else { pt.sarimax_forecast_watts = lastKnownForecast; }

      const timeParts = pt.timestamp.split(" ")
      const label = timeParts[1] ? timeParts[1].substring(0, 5) : "00:00"

      return { label, row: pt }
    })

    const lastPoint = chartPoints[chartPoints.length - 1].row

    const currentPower = lastPoint.power_watts
    const currentForecast = lastPoint.sarimax_forecast_watts
    const currentWind = lastPoint.wind_speed_ms
    const batteryLevel = lastPoint.battery_level_percent
    const accumEnergyTodayKwh = lastPoint.energy_today_wh / 1000

    return [
      {
        id: "gen" as const,
        title: "Potencia Atual",
        value: formatChartValue(currentPower, "watts"),
        metric: "Potencia Real da Turbina (Watts)",
        unit: "watts" as const,
        getChartData: () => chartPoints.map(p => ({ 
          label: p.label, 
          value: p.row.power_watts, 
          predictedValue: p.row.sarimax_forecast_watts 
        })),
      },
      {
        id: "forecast" as const,
        title: "Previsao IA SARIMAX",
        value: formatChartValue(currentForecast, "watts"),
        metric: "Predicao Inteligente de Potencia Eolica",
        unit: "watts" as const,
        getChartData: () => chartPoints.map(p => ({ label: p.label, value: p.row.sarimax_forecast_watts })),
      },
      {
        id: "cons" as const,
        title: "Energia Acumulada",
        value: `${accumEnergyTodayKwh.toFixed(2)} kWh`,
        metric: "Energia Produzida Hoje",
        unit: "kwh" as const,
        getChartData: () => chartPoints.map(p => ({ label: p.label, value: p.row.energy_today_wh / 1000 })),
      },
      {
        id: "store" as const,
        title: "Bateria do Modulo",
        value: formatChartValue(batteryLevel, "percent"),
        metric: "Nivel de Carga da Bateria Integrada",
        unit: "percent" as const,
        getChartData: () => chartPoints.map(p => ({ label: p.label, value: p.row.battery_level_percent })),
      },
      {
        id: "wind" as const,
        title: "Velocidade do Vento",
        value: `${currentWind.toFixed(1)} m/s`,
        metric: "Velocidade do Vento de Referencia",
        unit: "percent" as const,
        getChartData: () => chartPoints.map(p => ({ label: p.label, value: p.row.wind_speed_ms })),
      },
    ]
  }, [sensorHistory])

  const icons = {
    gen: <LightningIcon className="w-5 h-5 fill-[--primary-blue]" />,
    forecast: <RoiIcon className="w-5 h-5 text-[--primary-blue]" />,
    cons: <EnergyConsumedIcon className="w-5 h-5 text-[--primary-blue]" />,
    store: <EnergyStoredIcon className="w-5 h-5 text-[--primary-blue]" />,
    wind: <EnergyInjectIcon className="w-5 h-5 fill-[--primary-blue]" />,
  }

  const selectedStatCard = useMemo(() => statCards.find((card) => card.id === selectedCard) ?? null, [selectedCard, statCards])
  const chartData = useMemo(() => (selectedStatCard ? selectedStatCard.getChartData() : null), [selectedStatCard])

  useEffect(() => {
    if (!chartRef.current || !chartData || !selectedStatCard || chartData.length === 0) return
    const ctx = chartRef.current.getContext("2d")
    if (!ctx) return

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy()
    }

    const labels = chartData.map((point) => point.label)
    const values = chartData.map((point) => point.value)
    const predictedValues = chartData.map((point: any) => point.predictedValue !== undefined ? point.predictedValue : null)
    const hasPrediction = chartData.some((point: any) => point.predictedValue !== undefined)

    const canvasHeight = chartRef.current.height || 420
    const gradientReal = ctx.createLinearGradient(0, 0, 0, canvasHeight)
    gradientReal.addColorStop(0, "rgba(35, 134, 250, 0.24)")
    gradientReal.addColorStop(1, "rgba(35, 134, 250, 0.0)")

    const gradientPredict = ctx.createLinearGradient(0, 0, 0, canvasHeight)
    gradientPredict.addColorStop(0, "rgba(239, 68, 68, 0.12)")
    gradientPredict.addColorStop(1, "rgba(239, 68, 68, 0.0)")

    const activeDatasets: any[] = [
      {
        label: "Valor Real (" + selectedStatCard.title + ")",
        data: values,
        borderColor: "#2386fa",
        backgroundColor: gradientReal,
        fill: true,
        tension: 0.25,
        borderWidth: 2.5,
        pointRadius: labels.length > 40 ? 0 : 2,
        pointHoverRadius: 5,
        pointBackgroundColor: "#2386fa",
      }
    ]

    if (hasPrediction && selectedStatCard.id === "gen") {
      activeDatasets.push({
        label: "Previsao IA SARIMAX",
        data: predictedValues,
        borderColor: "rgba(239, 68, 68, 0.85)", 
        backgroundColor: gradientPredict,
        fill: true,
        tension: 0.25,
        borderWidth: 2,
        borderDash: [6, 4],
        pointRadius: labels.length > 40 ? 0 : 2,
        pointHoverRadius: 5,
        pointBackgroundColor: "rgba(239, 68, 68, 1)",
      })
    }

    chartInstanceRef.current = new ChartJS(ctx, {
      type: "line",
      data: { labels, datasets: activeDatasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: true, position: "top" },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || ""
                if (label) label += ": "
                if (context.parsed.y !== null) {
                  const suffix = selectedStatCard.id === "gen" || selectedStatCard.id === "forecast" ? " W" : ""
                  label += context.parsed.y.toLocaleString("pt-BR") + suffix
                }
                return label
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: "rgba(226, 232, 240, 0.4)" } }
        }
      }
    })
  }, [chartData, selectedStatCard])

  const handleNavigateCard = (direction: "prev" | "next") => {
    const currentIndex = statCards.findIndex((card) => card.id === selectedCard)
    const nextIndex = direction === "next" ? (currentIndex + 1) % statCards.length : (currentIndex - 1 + statCards.length) % statCards.length
    setSelectedCard(statCards[nextIndex].id)
  }

  return (
    <div className="w-full h-screen bg-[#F6F7F9] text-slate-900 overflow-hidden flex flex-col">
      <div className="flex-1 overflow-auto custom-scrollbar px-6 py-6">
        <div className="flex flex-col space-y-5 max-w-7xl mx-auto">
          
          <div className="w-full flex items-center justify-between">
            <div className="flex items-start gap-3">
              <span className="w-1.5 h-12 bg-[#2386fa] rounded-full mt-1" />
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">Dashboard de monitoramento</h1>
                <p className="text-slate-500 text-sm">Dados reais integrados a tabela PostgreSQL da VPS</p>
              </div>
            </div>

            <div className="flex items-center">
              {isOnline ? (
                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>AO VIVO</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-700 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm animate-pulse">
                  <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                  <span>DESCONECTADO</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
            {statCards.map((s) => {
              const isSelected = selectedCard === s.id
              return (
                <Card
                  key={s.id}
                  onClick={() => setSelectedCard(s.id)}
                  className={`border-2 p-4 flex flex-col justify-between min-h-[120px] cursor-pointer transition-all rounded-xl ${
                    isSelected ? "bg-[#2386fa]/10 border-[#2386fa]/80" : "bg-white border-transparent hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5">{(icons as any)[s.id]}</div>
                    <CardTitle className="text-xs font-medium text-slate-700">{s.title}</CardTitle>
                  </div>
                  <div className="text-xl xl:text-2xl font-bold text-slate-900">{loading ? "..." : s.value}</div>
                </Card>
              )
            })}
          </div>

          <div className="w-full h-[540px] rounded-xl bg-white flex flex-col overflow-hidden border border-slate-100 shadow-sm">
            <div className="flex px-6 py-4 items-center justify-between border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900">{selectedStatCard?.metric}</h3>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => handleNavigateCard("prev")} className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600"><ChevronLeft className="w-5 h-5" /></button>
                <button type="button" onClick={() => handleNavigateCard("next")} className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600"><ChevronRight className="w-5 h-5" /></button>
              </div>
            </div>
            <div className="relative p-6 flex-1 min-h-0">
              {sensorHistory.length > 0 ? (
                <canvas ref={chartRef} />
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  Sincronizando com a base de dados remota...
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}