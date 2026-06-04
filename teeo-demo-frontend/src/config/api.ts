// Interfaces e Tipagens Oficiais do Sistema TEEO (Porta 8005)

export interface ClientPark {
  id: string;
  name: string;
  location?: string;
  is_active: boolean;
  created_at: string;
}

export interface ClientTurbine {
  id: string;
  name: string;
  park_id: string;
  is_active: boolean;
  created_at: string;
}

export interface SensorHistoryPoint {
  date: string;
  generated: number;
  consumed: number;
  injected: number;
  stored: number;
  efficiency: number;
}

export interface AlertData {
  id: string;
  title: string;
  description: string;
  level: "critical" | "warning" | "info";
  timestamp: string;
}

export interface ApiResponseData {
  parks: ClientPark[];
  turbines: ClientTurbine[];
  alerts: AlertData[];
  sensor_history: SensorHistoryPoint[];
  error?: boolean;
}

const API_URL = "http://localhost:8005/api/demo/data";

export const api = {
  getDashboardData: async (): Promise<ApiResponseData> => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error("Erro na requisição HTTP");
      return await response.json();
    } catch (error) {
      console.error("⚠️ Erro ao conectar com o backend na porta 8005:", error);
      return { parks: [], turbines: [], alerts: [], sensor_history: [] };
    }
  },

  getParks: async (): Promise<ClientPark[]> => {
    const data = await api.getDashboardData();
    return data.parks || [];
  },
  
  getTurbines: async (): Promise<ClientTurbine[]> => {
    const data = await api.getDashboardData();
    return data.turbines || [];
  }
};
