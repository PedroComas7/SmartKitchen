import PropTypes from 'prop-types'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../config/api'

// Normaliza el precio del producto a número para cálculos de total.
const parsePrice = (value) => {
  const parsed = Number.parseFloat(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

export default function Cart({ cartItems, clearCart, tableId = null, returnPath = '/' }) {
  const navigate = useNavigate()

  // Calcula el total sumando cada línea del carrito.
  const total = cartItems.reduce((accumulator, item) => accumulator + parsePrice(item.price), 0)

  // Envía el pedido a backend, limpia carrito y redirige a la carta correspondiente.
  const enviarPedido = async () => {
    if (cartItems.length === 0) {
      return
    }

    try {
      const response = await apiRequest((baseUrl) =>
        axios.post(`${baseUrl}/api/orders`, {
          // El backend recibe IDs de producto para componer el pedido y cantidades.
          items: cartItems.map((item) => item.id),
          total: total,
          // Solo adjuntamos mesa cuando existe contexto de ruta /mesa/:idMesa.
          ...(tableId ? { table_id: tableId } : {}),
        })
      )

      alert(response.data.message)
      clearCart()
      navigate(returnPath)
    } catch (error) {
      console.error('Error al enviar pedido:', error)
      const apiMessage = error?.response?.data?.message
      alert(apiMessage || 'Hubo un fallo al enviar el pedido a cocina.')
    }
  }

  return (
    <main className="max-w-6xl mx-auto p-6 md:p-8">
      <h2 className="text-3xl font-extrabold text-slate-100 mb-8 tracking-tight">Tu Carrito</h2>
      {tableId && <p className="text-sm text-slate-400 mb-4">Mesa {tableId}</p>}

      {cartItems.length === 0 ? (
        <p className="text-slate-400">Tu carrito está vacío.</p>
      ) : (
        <>
          <div className="space-y-4">
            {cartItems.map((item, index) => (
              <div key={`${item.id}-${index}`} className="bg-slate-800/80 rounded-xl shadow-xl border border-slate-600 p-4 flex items-center gap-4 justify-between">
                {item.image && (
                  <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
                )}
                <div className="flex-1">
                  <h3 className="font-bold text-slate-100">{item.name}</h3>
                  <p className="text-sm text-slate-400 line-clamp-1">{item.description}</p>
                </div>
                <span className="font-bold text-orange-300 flex-shrink-0">{item.price}€</span>
              </div>
            ))}
          </div>

          <div className="mt-6 text-right">
            <p className="text-lg font-extrabold text-slate-100">Total: <span className="text-orange-300">{total.toFixed(2)}€</span></p>
          </div>
          <button
            onClick={enviarPedido}
            className="w-full bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold py-3 rounded-xl mt-6 transition-all active:scale-95"
          >
            Confirmar y Enviar a Cocina
          </button>
        </>
      )}
    </main>
  )
}

Cart.propTypes = {
  cartItems: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      name: PropTypes.string,
      description: PropTypes.string,
      price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    })
  ),
  clearCart: PropTypes.func,
  tableId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  returnPath: PropTypes.string,
}
