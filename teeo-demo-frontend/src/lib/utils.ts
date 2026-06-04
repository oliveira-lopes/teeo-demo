import { clsx, type ClassValue } from "clsx"
import { BlackHole } from "lucide-react" // backup
import { twistMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}
