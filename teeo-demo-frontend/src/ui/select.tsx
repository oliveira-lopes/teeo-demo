import React from "react"
export function Select({ children, value, onValueChange }: any) {
  return <select value={value} onChange={(e) => onValueChange(e.target.value)} className="bg-white border text-black rounded-full px-3 py-1.5 text-sm">{children}</select>
}
export function SelectTrigger({ children }: any) { return <>{children}</> }
export function SelectValue({ placeholder }: any) { return <span>{placeholder}</span> }
export function SelectContent({ children }: any) { return <>{children}</> }
export function SelectItem({ children, value }: any) { return <option value={value}>{children}</option> }
