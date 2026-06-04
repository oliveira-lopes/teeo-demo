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
import { ChevronLeft, ChevronRight, Wind, Cpu, ShieldCheck, ChevronDown, WifiOff } from "lucide-react"
import { Card, CardTitle } from "../ui/card"
import {
  LightningIcon,
  RoiIcon,
  EnergyStoredIcon,
  EnergyConsumedIcon,
} from "./icons.tsx"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, LineController, Filler, Tooltip, Legend)

const COLOR_REAL    = "#2386fa"
const COLOR_SARIMAX = "#10b981"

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
  
  const [availableTurbines, setAvailableTurbines] = useState<Array<{ id: string; mac: string; name: string }>>([])
  const [selectedMac, setSelectedMac] = useState<string>("")
  
  // Estado para controlar a abertura do Dropdown customizado
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const chartRef = useRef<HTMLCanvasElement>(null)
  const chartInstanceRef = useRef<ChartJS<"line"> | null>(null)

  // Fecha o dropdown se o usuário clicar fora dele
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // 1. Efeito para carregar o catálogo de turbinas cadastradas na inicialização
  useEffect(() => {
    const fetchTurbines = async () => {
      try {
        const response = await fetch("http://localhost:8005/api/turbines")
        const data = await response.json()
        
        console.log("DADOS RECEBIDOS DA API /api/turbines:", data)

        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map((t: any) => {
            const macResolvido = t.mac_address || t.mac_address_local || t.mac || t.macAddress || "00000000000"
            const nomeResolvido = t.name || t.nome || `Turbina - ${macResolvido}`
            
            return {
              id: String(t.id || t._id || Math.random().toString()), 
              mac: macResolvido,
              name: nomeResolvido
            }
          })
          setAvailableTurbines(mapped)
          setSelectedMac(mapped[0].mac) // Pré-seleciona a primeira encontrada
        }
      } catch (err) {
        console.error("Erro ao listar turbinas cadastradas:", err)
      }
    }
    void fetchTurbines()
  }, [])

  // 2. Requisição do histórico vinculada à turbina selecionada no Dropdown
  useEffect(() => {
    if (!selectedMac) return
    let mounted = true
    const loadData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`http://localhost:8005/api/telemetry/history?mac=${selectedMac}`)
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
    return () => { mounted = false; clearInterval(interval) }
  }, [selectedMac]) 

  useEffect(() => {
    const timer = setInterval(() => {
      if (lastUpdated) {
        const diff = Math.floor((new Date().getTime() - lastUpdated.getTime()) / 1000)
        if (diff > 12) setIsOnline(false)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [lastUpdated])

  const currentTurbineName = useMemo(() => {
    return availableTurbines.find(t => t.mac === selectedMac)?.name || "Buscando Ativo..."
  }, [selectedMac, availableTurbines])

  const statCards: StatCardData[] = useMemo(() => {
    const groupedByTime: Record<string, any> = {}
    const historyArray = Array.isArray(sensorHistory) ? sensorHistory : []

    historyArray.forEach((item) => {
      if (!item || !item.timestamp) return
      let cleanTime = String(item.timestamp).replace("T", " ").trim()
      if (cleanTime.includes(".")) cleanTime = cleanTime.split(".")[0]
      if (!groupedByTime[cleanTime]) {
        groupedByTime[cleanTime] = {
          timestamp: cleanTime, power_watts: 0, wind_speed_ms: 0,
          battery_level_percent: 0, energy_today_wh: 0, sarimax_forecast_watts: 0,
        }
      }
      const parseSafe = (val: any) => {
        if (val === undefined || val === null || val === "") return null
        const parsed = parseFloat(String(val).replace(",", ".").trim())
        return isNaN(parsed) ? null : parsed
      }
      
      if (item.command_type === "INVERTER_DATA") {
        const pOut = parseSafe(item.p_out_watts || item.p_out)
        const bat  = parseSafe(item.battery_soc_percent || item.battery_soc)
        const eToday = parseSafe(item.e_today_wh || item.e_today)
        if (pOut   !== null) groupedByTime[cleanTime].power_watts           = pOut
        if (bat    !== null) groupedByTime[cleanTime].battery_level_percent = bat
        if (eToday !== null) groupedByTime[cleanTime].energy_today_wh       = eToday
      } else if (item.command_type === "SENSOR_DATA") {
        const wind = parseSafe(item.windspeed_ms || item.windspeed)
        if (wind !== null) groupedByTime[cleanTime].wind_speed_ms = wind
      }
      
      const forecast = parseSafe(item.sarimax_forecast_watts)
      if (forecast !== null) groupedByTime[cleanTime].sarimax_forecast_watts = forecast
    })

    const sortedTimeline = Object.values(groupedByTime).sort(
      (a, b) => new Date(a.timestamp.replace(/-/g, "/")).getTime() - new Date(b.timestamp.replace(/-/g, "/")).getTime()
    )
    if (sortedTimeline.length === 0) {
      sortedTimeline.push({
        timestamp: new Date().toISOString(), power_watts: 0, wind_speed_ms: 0,
        battery_level_percent: 0, energy_today_wh: 0, sarimax_forecast_watts: 0,
      })
    }

    let lastKnownWind = 0, lastKnownBat = 0, lastKnownPower = 0
    let lastKnownEnergy = 0, lastKnownForecast = 0

    const chartPoints = sortedTimeline.map((pt) => {
      if (Number(pt.power_watts) !== 0)            { lastKnownPower    = pt.power_watts }            else { pt.power_watts            = lastKnownPower }
      if (Number(pt.wind_speed_ms) !== 0)          { lastKnownWind     = pt.wind_speed_ms }          else { pt.wind_speed_ms          = lastKnownWind }
      if (Number(pt.battery_level_percent) !== 0)  { lastKnownBat      = pt.battery_level_percent }  else { pt.battery_level_percent  = lastKnownBat }
      if (Number(pt.energy_today_wh) !== 0)        { lastKnownEnergy   = pt.energy_today_wh }        else { pt.energy_today_wh        = lastKnownEnergy }
      if (Number(pt.sarimax_forecast_watts) !== 0) { lastKnownForecast = pt.sarimax_forecast_watts } else { pt.sarimax_forecast_watts = lastKnownForecast }
      const timeParts = pt.timestamp.split(" ")
      const label = timeParts[1] ? timeParts[1].substring(0, 5) : "00:00"
      return { label, row: pt }
    })

    const lastPoint          = chartPoints[chartPoints.length - 1].row
    const currentPower       = lastPoint.power_watts
    const currentForecast    = lastPoint.sarimax_forecast_watts
    const currentWind        = lastPoint.wind_speed_ms
    const batteryLevel       = lastPoint.battery_level_percent
    const accumEnergyTodayKwh = lastPoint.energy_today_wh / 1000

    return [
      {
        id: "gen" as const,
        title: "Potencia Atual",
        value: formatChartValue(currentPower, "watts"),
        metric: "Potencia Real da Turbina (Watts)",
        unit: "watts" as const,
        getChartData: () => chartPoints.map((p) => ({ label: p.label, value: p.row.power_watts, predictedValue: p.row.sarimax_forecast_watts })),
      },
      {
        id: "forecast" as const,
        title: "Previsao IA SARIMAX",
        value: formatChartValue(currentForecast, "watts"),
        metric: "Predicao Inteligente de Potencia Eolica",
        unit: "watts" as const,
        getChartData: () => chartPoints.map((p) => ({ label: p.label, value: p.row.sarimax_forecast_watts })),
      },
      {
        id: "cons" as const,
        title: "Energia Acumulada",
        value: `${accumEnergyTodayKwh.toFixed(2)} kWh`,
        metric: "Energia Produzida Hoje",
        unit: "kwh" as const,
        getChartData: () => chartPoints.map((p) => ({ label: p.label, value: p.row.energy_today_wh / 1000 })),
      },
      {
        id: "store" as const,
        title: "Bateria do Modulo",
        value: formatChartValue(batteryLevel, "percent"),
        metric: "Nivel de Carga da Bateria Integrada",
        unit: "percent" as const,
        getChartData: () => chartPoints.map((p) => ({ label: p.label, value: p.row.battery_level_percent })),
      },
      {
        id: "wind" as const,
        title: "Velocidade do Vento",
        value: `${currentWind.toFixed(1)} m/s`,
        metric: "Velocidade do Vento de Referencia",
        unit: "percent" as const,
        getChartData: () => chartPoints.map((p) => ({ label: p.label, value: p.row.wind_speed_ms })),
      },
    ]
  }, [sensorHistory])

  const icons = {
    gen:      <LightningIcon className="w-5 h-5 fill-[--primary-blue]" />,
    forecast: <RoiIcon       className="w-5 h-5 text-[#10b981]" />, 
    cons:     <EnergyConsumedIcon className="w-5 h-5 text-[--primary-blue]" />,
    store:    <EnergyStoredIcon   className="w-5 h-5 text-[--primary-blue]" />,
    wind:     <Wind className="w-5 h-5 text-[--primary-blue]" />,
  }

  const selectedStatCard = useMemo(() => statCards.find((card) => card.id === selectedCard) ?? null, [selectedCard, statCards])
  const chartData = useMemo(() => (selectedStatCard ? selectedStatCard.getChartData() : null), [selectedStatCard])

  useEffect(() => {
    // Destrói o gráfico se o sistema cair ou não houver dados, garantindo que a tela limpe
    if (!isOnline || !chartRef.current || !chartData || !selectedStatCard || chartData.length === 0) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy()
        chartInstanceRef.current = null
      }
      return
    }
    const ctx = chartRef.current.getContext("2d")
    if (!ctx) return
    if (chartInstanceRef.current) chartInstanceRef.current.destroy()

    const labels         = chartData.map((p) => p.label)
    const values         = chartData.map((p) => p.value)
    const predictedValues = chartData.map((p: any) => p.predictedValue !== undefined ? p.predictedValue : null)
    const hasPrediction = chartData.some((p: any) => p.predictedValue !== undefined)
    const canvasHeight  = chartRef.current.height || 420

    const gradientReal = ctx.createLinearGradient(0, 0, 0, canvasHeight)
    gradientReal.addColorStop(0,   "rgba(35, 134, 250, 0.42)")
    gradientReal.addColorStop(0.6, "rgba(35, 134, 250, 0.12)")
    gradientReal.addColorStop(1,   "rgba(35, 134, 250, 0.01)")

    const gradientSarimax = ctx.createLinearGradient(0, 0, 0, canvasHeight)
    gradientSarimax.addColorStop(0,   "rgba(16, 185, 129, 0.38)")
    gradientSarimax.addColorStop(0.6, "rgba(16, 185, 129, 0.10)")
    gradientSarimax.addColorStop(1,   "rgba(16, 185, 129, 0.01)")

    const isForecastActive = selectedStatCard.id === "forecast"
    const currentLineColor = isForecastActive ? COLOR_SARIMAX : COLOR_REAL
    const currentFillGradient = isForecastActive ? gradientSarimax : gradientReal

    const activeDatasets: any[] = [
      {
        label: "Valor Real (" + selectedStatCard.title + ")",
        data: values,
        borderColor: currentLineColor,
        backgroundColor: currentFillGradient,
        fill: true,
        tension: 0.28,
        borderWidth: 2.5,
        pointRadius: labels.length > 40 ? 0 : 2.5,
        pointHoverRadius: 6,
        pointBackgroundColor: currentLineColor,
      },
    ]

    if (hasPrediction && selectedStatCard.id === "gen") {
      activeDatasets.push({
        label: "Previsao IA SARIMAX",
        data: predictedValues,
        borderColor: COLOR_SARIMAX,
        backgroundColor: gradientSarimax,
        fill: true,
        tension: 0.28,
        borderWidth: 2,
        borderDash: [6, 4],
        pointRadius: labels.length > 40 ? 0 : 2.5,
        pointHoverRadius: 6,
        pointBackgroundColor: COLOR_SARIMAX,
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
          legend: { display: true, position: "top", labels: { usePointStyle: true, pointStyle: "circle", padding: 16, color: "#475569", font: { size: 12 } } },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)", padding: 12, cornerRadius: 8,
            callbacks: {
              label: function (context: any) {
                let label = context.dataset.label || ""
                if (label) label += ": "
                if (context.parsed.y !== null) {
                  const suffix = selectedStatCard.id === "gen" || selectedStatCard.id === "forecast" ? " W" : ""
                  label += context.parsed.y.toLocaleString("pt-BR") + suffix
                }
                return label
              },
            },
          },
        },
        scales: { x: { grid: { display: false } }, y: { grid: { color: "rgba(226, 232, 240, 0.4)" } } },
      },
    } as any)
  }, [chartData, selectedStatCard, isOnline])

  const handleNavigateCard = (direction: "prev" | "next") => {
    const currentIndex = statCards.findIndex((card) => card.id === selectedCard)
    const nextIndex = direction === "next" ? (currentIndex + 1) % statCards.length : (currentIndex - 1 + statCards.length) % statCards.length
    setSelectedCard(statCards[nextIndex].id)
  }

  return (
    <div className="w-full h-screen bg-[#F6F7F9] text-slate-900 overflow-hidden flex flex-col">
      <div className="flex-1 overflow-auto custom-scrollbar px-6 py-6">
        <div className="flex flex-col space-y-5 max-w-7xl mx-auto">

          {/* Cabeçalho Interativo com Seletor de Ativos Totalmente Customizado */}
          <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-start gap-3.5">
              <span className={`w-1.5 h-12 rounded-full mt-0.5 transition-colors ${isOnline ? 'bg-[#2386fa]' : 'bg-rose-500 animate-pulse'}`} />
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Dashboard de Monitoramento em Tempo Real
                </h1>
                
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-1.5 text-xs text-slate-500">
                  <span className="font-medium text-slate-400">Ativo Selecionado:</span>
                  
                  {/* Dropdown 100% customizado com estado do React */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      disabled={!isOnline}
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className={`flex items-center border px-3 py-1.5 rounded-xl font-bold transition-all text-[12px] min-w-[180px] justify-between group ${
                        isOnline 
                          ? 'bg-indigo-50/70 border-indigo-100 text-indigo-700 hover:bg-indigo-100/70 hover:border-indigo-200 shadow-sm cursor-pointer' 
                          : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                      }`}
                    >
                      <div className="flex items-center">
                        <Cpu className={`w-3.5 h-3.5 mr-2 group-hover:scale-110 transition-transform ${isOnline ? 'text-indigo-500' : 'text-slate-400'}`} />
                        <span>{isOnline ? currentTurbineName : "Buscando Servidor..."}</span>
                      </div>
                      {isOnline && <ChevronDown className={`w-3 h-3 text-indigo-500 ml-2 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />}
                    </button>

                    {/* Menu Flutuante Moderno (Lista aberta) */}
                    {isDropdownOpen && isOnline && (
                      <div className="absolute left-0 mt-1.5 w-full bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-1 animate-in fade-in slide-in-from-top-1 duration-150 overflow-hidden">
                        {availableTurbines.map((turbine) => {
                          const isSelected = turbine.mac === selectedMac
                          return (
                            <button
                              key={turbine.id}
                              type="button"
                              onClick={() => {
                                setSelectedMac(turbine.mac)
                                setIsDropdownOpen(false)
                              }}
                              className={`w-full text-left px-3 py-2 text-[12px] font-semibold transition-colors flex flex-col gap-0.5 ${
                                isSelected 
                                  ? "bg-indigo-50 text-indigo-700" 
                                  : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                              }`}
                            >
                              <span>{turbine.name}</span>
                              <span className={`text-[9px] font-mono ${isSelected ? 'text-indigo-400' : 'text-slate-400'}`}>
                                MAC: {turbine.mac}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Badge de Destaque Tecnológico Dinâmico */}
                  {isOnline ? (
                    <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100/70 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-emerald-700 shadow-sm">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="font-mono tracking-wider">MAC ATIVO: {selectedMac || "Buscando..."}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200/70 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-amber-700 shadow-sm animate-pulse">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                      <span className="font-mono tracking-wider">STATUS: LOCALIZANDO ATIVO...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Status Operacional Inteligente */}
            <div className="flex items-center shrink-0 self-end md:self-center">
              {isOnline ? (
                <div className="flex items-center gap-2 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-700 px-4 py-2 rounded-2xl text-xs font-bold shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span className="tracking-wider">SISTEMA ONLINE</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 text-rose-700 px-4 py-2 rounded-2xl text-xs font-bold shadow-sm animate-pulse">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                  <span className="tracking-wider">SEM SINAL</span>
                </div>
              )}
            </div>
          </div>

          {/* Cards de métricas com Interrupção de Valores Dinâmica */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
            {statCards.map((s) => {
              const isSelected = selectedCard === s.id
              const borderSelectionClass = s.id === "forecast" ? "bg-emerald-500/10 border-emerald-500/80" : "bg-[#2386fa]/10 border-[#2386fa]/80"
              return (
                <Card
                  key={s.id}
                  onClick={() => isOnline && setSelectedCard(s.id)}
                  className={`border-2 p-4 flex flex-col justify-between min-h-[120px] rounded-xl transition-all ${
                    !isOnline 
                      ? "bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed"
                      : isSelected ? borderSelectionClass : "bg-white border-transparent hover:bg-slate-50 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5 flex items-center justify-center">{(icons as any)[s.id]}</div>
                    <CardTitle className="text-xs font-medium text-slate-700">{s.title}</CardTitle>
                  </div>
                  <div className={`text-xl xl:text-2xl font-bold ${!isOnline ? "text-slate-400 tracking-wider text-sm font-mono" : "text-slate-900"}`}>
                    {loading ? "..." : (isOnline ? s.value : "---")}
                  </div>
                </Card>
              )
            })}
          </div>

          {/* Painel do gráfico com tratamento condicional de sinal */}
          <div className="w-full h-[540px] rounded-xl bg-white flex flex-col overflow-hidden border border-slate-100 shadow-sm">
            <div className="flex px-6 py-4 items-center justify-between border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900">
                {selectedStatCard?.metric} — <span className="text-slate-500 font-normal text-base">{currentTurbineName}</span>
              </h3>
              <div className="flex items-center gap-1">
                <button type="button" disabled={!isOnline} onClick={() => handleNavigateCard("prev")} className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button type="button" disabled={!isOnline} onClick={() => handleNavigateCard("next")} className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="relative p-6 flex-1 min-h-0 bg-slate-50/30">
              {isOnline && sensorHistory.length > 0 ? (
                <canvas ref={chartRef} />
              ) : !isOnline ? (
                /* Estado Vazio Elegante quando Sem Sinal */
                <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm gap-3 animate-in fade-in duration-300">
                  <div className="p-4 bg-rose-50 border border-rose-100 text-rose-500 rounded-2xl shadow-sm animate-bounce">
                    <WifiOff className="w-6 h-6" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-slate-700 text-base">Leitura Interrompida</p>
                    <p className="text-slate-400 text-xs mt-1 max-w-[280px] mx-auto leading-relaxed">
                      O gráfico foi suspenso temporariamente devido à perda de conexão com a API.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  Aguardando telemetria ativa para esta turbina...
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}