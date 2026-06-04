import React from "react"
export function Card({ children, className, onClick }: any) {
  return <div onClick={onClick} className={className}>{children}</div>
}
export function CardTitle({ children, className }: any) {
  return <h3 className={className}>{children}</h3>
}
