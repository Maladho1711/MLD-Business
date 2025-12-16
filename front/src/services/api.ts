import { useAuth } from '../contexts/AuthContext';

const API_URL = 'http://localhost:5000/api';

// Fonction helper pour obtenir les headers avec le token
const getHeaders = (): HeadersInit => {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

// Helper pour gérer les réponses
const handleResponse = async (response: Response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erreur serveur' }));
    throw new Error(error.message || 'Erreur serveur');
  }
  return response.json();
};

// ========== MOTOS ==========
export const motoAPI = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/motos`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_URL}/motos/${id}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/motos`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/motos/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/motos/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// ========== TRANSACTIONS ==========
export const transactionAPI = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/transactions`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_URL}/transactions/${id}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/transactions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/transactions/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/transactions/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// ========== DETTES ==========
export const debtAPI = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/debts`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_URL}/debts/${id}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/debts`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/debts/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/debts/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// ========== TONTINES ==========
export const tontineAPI = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/tontines`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_URL}/tontines/${id}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/tontines`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/tontines/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/tontines/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// ========== AUTH / PROFILE ==========
export const profileAPI = {
  update: async (data: { fullName?: string; profilePicture?: string | null }) => {
    const response = await fetch(`${API_URL}/auth/profile`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  }
};

