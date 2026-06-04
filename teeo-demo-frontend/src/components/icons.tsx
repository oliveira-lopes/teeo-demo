import React from 'react'

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string
}

// 1. Variacao Esperada Icon (~ / Ondas)
export function VariacaoEsperadaIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className={className} fill="none" {...props}>
      <path d="M6 20C12 12 18 28 24 20C30 12 36 28 42 20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6 30C12 22 18 38 24 30C30 22 36 38 42 30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

// 2. Turbine Icon / Minhas Turbinas (Hélice / Ventilador)
export function TurbineIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="currentColor" {...props}>
      <path d="M12 2a3 3 0 0 0-3 3c0 2.2 1.4 4.1 3.3 4.8-.4.7-.8 1.5-1.1 2.4-1.9-.9-4.2-1-5.7.5-1.9 1.9-1.3 5.2.8 6.1 1.7.8 4-.2 5-2.1.4.7 1 1.4 1.7 1.9-1 1.9-1.2 4.2.2 5.7 1.9 1.9 5.2 1.3 6.1-.8.8-1.7-.2-4-2.1-5 .7-.4 1.4-1 1.9-1.7 1.9 1 4.2 1.2 5.7-.2 1.9-1.9 1.3-5.2-.8-6.1-1.7-.8-4 .2-5 2.1-.4-.7-1-1.4-1.7-1.9 1-1.9 1.2-4.2-.2-5.7A3 3 0 0 0 12 2zm0 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>
    </svg>
  )
}

// 3. ROI / Economia com Seta
export function RoiIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  )
}

// 4. Manutenção Icon (Chave de Boca)
export function ManutencaoIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  )
}

// 5. Lightning Icon (Raio / Energia)
export function LightningIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="currentColor" {...props}>
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  )
}

// 6. Inativo Icon (Triângulo de Alerta / Atenção)
export function InativoIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  )
}

// 7. Energy Stored (Bateria)
export function EnergyStoredIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="1" y="6" width="18" height="12" rx="2" ry="2" />
      <line x1="23" y1="11" x2="23" y2="13" />
    </svg>
  )
}

// 8. Energy Inject (Tomada / Conector)
export function EnergyInjectIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 12h4M2 12h4M12 2v4M12 18v4M8 8h8v8H8z" />
    </svg>
  )
}

// 9. Energy Consumed (Medidor / Relógio)
export function EnergyConsumedIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 12a9 9 0 0 1 15-6.7L12 12" />
      <circle cx="12" cy="12" r="1" />
      <path d="M12 2a10 10 0 0 1 10 10" />
    </svg>
  )
}

// 10. Economy (Gráfico de Barras Crescente)
export function EconomyIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

// 11. BoxIcon / Fallback genérico
export function BoxIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    </svg>
  )
}

// 12. Meus Parques (Ícone real carregado do arquivo)
export function MeusParquesIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  )
}

// 13. Minhas Turbinas (Ícone real carregado do arquivo)
export function MinhasTurbinasIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12.5" cy="12" r="3" />
      <path d="M12.5 9V3L15.5 5" />
      <path d="M15.1 13.5L20.3 16.5L19.3 19.5" />
      <path d="M9.9 13.5L4.7 16.5L3.7 13.5" />
    </svg>
  )
}

// 14. Users Three / Usuários Associados (Ícone real do arquivo)
export function UsersThreeIcon({ className, ...props }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

// Pseudônimos para manter compatibilidade reversa estável
export const AllParksIcon = EconomyIcon
export const CalendarIcon = BoxIcon
export const AtivoIcon = VariacaoEsperadaIcon
