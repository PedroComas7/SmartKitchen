import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import axios from 'axios'
import ProductCard from './Components/ProductCard'
import Cart from './Components/Cart'
import { apiRequest } from './config/api'
import { Routes, Route, Link, useLocation, useParams } from 'react-router-dom';
import Kitchen from './Components/Kitchen'
import AdminProducts from './Components/AdminProducts'

const MENU_SECTIONS = [
  { key: 'entrantes', title: 'Entrantes' },
  { key: 'comida', title: 'Comida' },
  { key: 'bebidas', title: 'Bebidas' },
  { key: 'postres', title: 'Postres' },
  { key: 'cafes', title: 'Cafés' },
  { key: 'copas', title: 'Copas' },
]

const normalizeCategory = (value) =>
  (value ?? '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

// Convierte el parámetro de ruta en un número de mesa válido o null.
const parseRouteTableId = (idMesa) => {
  const tableId = Number(idMesa)
  return Number.isNaN(tableId) ? null : tableId
}

// Decide en qué sección visual debe aparecer un producto dentro de la carta.
const getMenuSection = (product) => {
  const category = normalizeCategory(product?.category)

  if (category.includes('entrante')) {
    return 'entrantes'
  }

  if (category.includes('bebida')) {
    return 'bebidas'
  }

  if (category.includes('postre')) {
    return 'postres'
  }

  if (category.includes('cafe')) {
    return 'cafes'
  }

  if (category.includes('copa')) {
    return 'copas'
  }

  const sectionByCategoryId = {
    1: 'entrantes',
    2: 'comida',
    3: 'bebidas',
    4: 'postres',
    5: 'cafes',
    6: 'copas',
  }

  return sectionByCategoryId[Number(product?.category_id)] ?? 'comida'
}

// Renderiza la carta principal reutilizable para ruta raíz y rutas por mesa.
function CartaView({ groupedProducts, addToCart, tableId }) {
  return (
    <main className="max-w-6xl mx-auto p-6 md:p-8">
      <h2 className="text-3xl font-extrabold text-slate-100 mb-2 tracking-tight neon-title">Nuestra Carta</h2>
      {tableId && <p className="text-sm text-slate-400 mb-6">Mesa {tableId}</p>}

      <div className="space-y-10">
        {MENU_SECTIONS.map((section) => (
          <section key={section.key}>
            <h3 className="text-2xl font-black text-slate-100 mb-4">{section.title}</h3>

            {groupedProducts[section.key].length === 0 ? (
              <p className="text-slate-400">Sin platos en esta sección.</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
                {groupedProducts[section.key].map((product) => (
                  <ProductCard key={product.id} product={product} onAdd={() => addToCart(product)} />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  )
}

// Wrapper de carta para rutas con mesa (/mesa/:idMesa).
// Se encarga de sincronizar la mesa activa en el estado global.
function CartaConMesa({ groupedProducts, addToCart, setActiveTableId }) {
  const { idMesa } = useParams()
  const tableId = parseRouteTableId(idMesa)

  useEffect(() => {
    setActiveTableId(tableId)
  }, [tableId, setActiveTableId])

  return <CartaView groupedProducts={groupedProducts} addToCart={addToCart} tableId={tableId} />
}

// Wrapper del carrito para mantener el contexto de mesa en la navegación.
function CartConMesa({ cartItems, clearCart }) {
  const { idMesa } = useParams()
  const tableId = parseRouteTableId(idMesa)

  return (
    <Cart
      cartItems={cartItems}
      clearCart={clearCart}
      tableId={tableId}
      returnPath={tableId === null ? '/' : `/mesa/${tableId}`}
    />
  )
}

CartaView.propTypes = {
  groupedProducts: PropTypes.object.isRequired,
  addToCart: PropTypes.func.isRequired,
  tableId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
}

CartaConMesa.propTypes = {
  groupedProducts: PropTypes.object.isRequired,
  addToCart: PropTypes.func.isRequired,
  setActiveTableId: PropTypes.func.isRequired,
}

CartConMesa.propTypes = {
  cartItems: PropTypes.array,
  clearCart: PropTypes.func,
}

function App() {
  const location = useLocation()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTableId, setActiveTableId] = useState(null)
  const [cart, setCart] = useState([])

  // Detecta si estamos en una ruta de carta (normal o por mesa) para saber cuándo cargar productos.
  const isMenuRoute = location.pathname === '/' || /^\/mesa\/[^/]+$/.test(location.pathname)

  // Construye rutas dependientes de la mesa activa para conservar el contexto al navegar.
  const homePath = activeTableId ? `/mesa/${activeTableId}` : '/'
  const cartPath = activeTableId ? `/mesa/${activeTableId}/carrito` : '/carrito'

  // Añade un producto al carrito usando actualización funcional para evitar estados obsoletos.
  const addToCart = (product) => {
    setCart((previousCart) => [...previousCart, product])
  }

  // Vacía completamente el carrito tras confirmar un pedido.
  const clearCart = () => setCart([])

  // Agrupa productos por sección para renderizar la carta de forma ordenada.
  const groupedProducts = useMemo(() => {
    const initialGroups = MENU_SECTIONS.reduce((accumulator, section) => {
      accumulator[section.key] = []
      return accumulator
    }, {})

    products.forEach((product) => {
      const sectionKey = getMenuSection(product)
      initialGroups[sectionKey].push(product)
    })

    return initialGroups
  }, [products])

  // Carga la carta desde la API y centraliza el control de estado de carga/error de red.
  const fetchProducts = async () => {
    setLoading(true)

    try {
      const response = await apiRequest((baseUrl) => axios.get(`${baseUrl}/api/products`))
      setProducts(response.data.data ?? [])
    } catch (error) {
      console.error('Error al conectar con la API:', error)
    } finally {
      setLoading(false)
    }
  }

  // Solo pide productos cuando la vista actual corresponde a la carta.
  useEffect(() => {
    if (isMenuRoute) {
      fetchProducts()
    }
  }, [isMenuRoute])

  // Si salimos de /mesa/:id, se elimina el contexto de mesa activa.
  useEffect(() => {
    if (!location.pathname.startsWith('/mesa/')) {
      setActiveTableId(null)
    }
  }, [location.pathname])

  if (loading && isMenuRoute) {
    return (
      <div className="min-h-screen bg-slate-800 text-slate-100 flex items-center justify-center">
        <p className="text-lg">Cargando carta...</p>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-slate-800 via-slate-700 to-slate-800 font-sans text-slate-100 overflow-hidden">
      <div className="ambient-lights" />
      <div className="mobile-neon" />

      <nav className="glass-panel p-3 sm:p-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
          <Link to={homePath} className="text-2xl font-black text-orange-300 tracking-wide neon-accent text-center sm:text-left">SMARTKITCHEN</Link>

          <div className="w-full sm:w-auto flex items-center justify-center sm:justify-end gap-2 sm:gap-3">
            <Link to="/admin" className="glass-panel glow-hover p-2 rounded-lg px-3 sm:px-4 text-sm font-semibold text-slate-100 transition-colors">
              Admin
            </Link>
            <Link to="/cocina" className="glass-panel glow-hover p-2 rounded-lg px-3 sm:px-4 text-sm font-semibold text-slate-100 transition-colors">
              Cocina
            </Link>
            <Link to={cartPath} className="relative bg-orange-500/20 border border-orange-300/50 p-2 rounded-full px-3 sm:px-4 flex items-center glow-hover neon-button transition-colors">
              <span className="mr-2">🛒</span>
              <span className="font-bold text-orange-300">{cart.length}</span>
            </Link>
          </div>
        </div>
      </nav>

      <div className="relative z-[1]">
        <Routes>
          {/* Carta */}
          <Route path="/" element={<CartaView groupedProducts={groupedProducts} addToCart={addToCart} tableId={null} />} />
          <Route
            path="/mesa/:idMesa"
            element={<CartaConMesa groupedProducts={groupedProducts} addToCart={addToCart} setActiveTableId={setActiveTableId} />}
          />

          {/* Carrito */}
          <Route path="/carrito" element={<Cart cartItems={cart} clearCart={clearCart} tableId={null} returnPath="/" />} />
          <Route path="/mesa/:idMesa/carrito" element={<CartConMesa cartItems={cart} clearCart={clearCart} />} />

          {/* Paneles internos */}
          <Route path="/cocina" element={<Kitchen />} />
          <Route path="/admin" element={<AdminProducts />} />
        </Routes>
      </div>
    </div>
  )
}

export default App