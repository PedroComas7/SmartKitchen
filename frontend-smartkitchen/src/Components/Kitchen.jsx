import { useEffect, useState } from 'react'
import axios from 'axios'
import { apiRequest } from '../config/api'

export default function Kitchen() {
  const [orders, setOrders] = useState([])

  // Recupera las comandas pendientes desde la API de cocina.
  const fetchOrders = async () => {
    try {
      const response = await apiRequest((baseUrl) => axios.get(`${baseUrl}/api/orders`))
      setOrders(response.data ?? [])
    } catch (error) {
      console.error('Error al cargar comandas:', error)
    }
  }

  // Carga inicial y refresco periódico para mantener la pantalla de cocina actualizada.
  useEffect(() => {
    fetchOrders()
    const interval = setInterval(fetchOrders, 10000)

    return () => clearInterval(interval)
  }, [])

  // Marca una comanda como servida y vuelve a cargar la lista para reflejar el cambio.
  const markAsDone = async (orderId) => {
    try {
      await apiRequest((baseUrl) => axios.patch(`${baseUrl}/api/orders/${orderId}/status`, { status: 'served' }))
      await fetchOrders()
    } catch (error) {
      console.error('Error al actualizar estado de comanda:', error)
    }
  }

  return (
    <div className="p-8 bg-slate-800 min-h-screen text-white">
      <h1 className="text-3xl font-black mb-8 border-b border-slate-600 pb-4">👨‍🍳 COMANDAS PENDIENTES</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {orders.map(order => (
          <div key={order.id} className="bg-slate-700 border-l-8 border-orange-500 rounded-lg p-5 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <span className="text-2xl font-bold">Mesa #{order.table_id}</span>
              <span className="text-xs text-slate-400">{new Date(order.created_at).toLocaleTimeString()}</span>
            </div>
            
            <ul className="space-y-2 mb-6">
              {order.products.map((p, i) => (
                <li key={i} className="flex justify-between border-b border-slate-600 py-1">
                  <span>{p.name}</span>
                  <span className="text-orange-400 font-bold">x{p?.pivot?.quantity ?? 1}</span>
                </li>
              ))}
            </ul>

            <button 
              onClick={() => markAsDone(order.id)}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 rounded transition-colors"
            >
              MARCAR COMO SERVIDO
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}