import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { apiRequest } from '../config/api'
import { QRCodeSVG } from 'qrcode.react'

const emptyForm = {
  category_id: '',
  name: '',
  description: '',
  price: '',
  image: '',
  is_available: true,
}

const CATEGORY_ORDER = ['entrantes', 'comida', 'postres', 'bebidas', 'cafes', 'copas']

const normalizeCategoryName = (name) =>
  String(name ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [expandedCategories, setExpandedCategories] = useState({})

  // Muestra el nombre de la categoría seleccionada en el formulario.
  const selectedCategoryName = useMemo(() => {
    const selected = categories.find((category) => category.id === Number(form.category_id))
    return selected?.name ?? ''
  }, [categories, form.category_id])

  // Agrupa productos por categoría para renderizar acordeones por bloque.
  const productsByCategory = useMemo(() => {
    const grouped = {}
    categories.forEach((cat) => {
      grouped[cat.id] = []
    })
    products.forEach((prod) => {
      if (grouped[prod.category_id]) {
        grouped[prod.category_id].push(prod)
      }
    })
    return grouped
  }, [products, categories])

  // Ordena categorías con prioridad definida y fallback alfabético.
  const orderedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const aOrder = CATEGORY_ORDER.indexOf(normalizeCategoryName(a.name))
      const bOrder = CATEGORY_ORDER.indexOf(normalizeCategoryName(b.name))

      const normalizedAOrder = aOrder === -1 ? Number.MAX_SAFE_INTEGER : aOrder
      const normalizedBOrder = bOrder === -1 ? Number.MAX_SAFE_INTEGER : bOrder

      if (normalizedAOrder !== normalizedBOrder) {
        return normalizedAOrder - normalizedBOrder
      }

      return String(a.name ?? '').localeCompare(String(b.name ?? ''))
    })
  }, [categories])

  // Abre/cierra un bloque de categoría en el listado.
  const toggleCategory = (categoryId) => {
    setExpandedCategories((prev) => {
      const isCurrentlyExpanded = prev[categoryId] !== false

      return {
        ...prev,
        [categoryId]: !isCurrentlyExpanded,
      }
    })
  }

  // Carga productos y categorías necesarios para el panel.
  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [productsResponse, categoriesResponse] = await Promise.all([
        apiRequest((baseUrl) => axios.get(`${baseUrl}/api/admin/products`)),
        apiRequest((baseUrl) => axios.get(`${baseUrl}/api/categories`)),
      ])

      setProducts(productsResponse.data.data ?? [])
      setCategories(categoriesResponse.data.data ?? [])
    } catch (fetchError) {
      setError('No se pudieron cargar productos o categorías.')
      console.error(fetchError)
    } finally {
      setLoading(false)
    }
  }

  // Primera carga del panel al montar el componente.
  useEffect(() => {
    fetchData()
  }, [])

  // Controlador genérico para todos los campos del formulario.
  const onChange = (event) => {
    const { name, value, type, checked } = event.target

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  // Limpia el formulario y sale del modo edición.
  const resetForm = () => {
    setEditingId(null)
    setForm(emptyForm)
  }

  // Carga un producto concreto en el formulario para editarlo.
  const startEdit = (product) => {
    setEditingId(product.id)
    setForm({
      category_id: String(product.category_id),
      name: product.name ?? '',
      description: product.description ?? '',
      price: String(product.price ?? ''),
      image: product.image ?? '',
      is_available: Boolean(product.is_available),
    })
  }

  // Crea o actualiza un plato según si estamos editando o creando.
  const submitForm = async (event) => {
    event.preventDefault()

    if (!form.category_id) {
      setError('Selecciona una categoría para el producto.')
      return
    }

    const payload = {
      category_id: Number(form.category_id),
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      image: form.image.trim() || null,
      is_available: Boolean(form.is_available),
    }

    if (!payload.name || Number.isNaN(payload.price)) {
      setError('Revisa nombre y precio antes de guardar.')
      return
    }

    try {
      setSaving(true)
      setError('')

      if (editingId) {
        await apiRequest((baseUrl) => axios.put(`${baseUrl}/api/admin/products/${editingId}`, payload))
      } else {
        await apiRequest((baseUrl) => axios.post(`${baseUrl}/api/admin/products`, payload))
      }

      resetForm()
      await fetchData()
    } catch (saveError) {
      const apiMessage = saveError?.response?.data?.message
      setError(apiMessage || 'No se pudo guardar el producto.')
      console.error(saveError)
    } finally {
      setSaving(false)
    }
  }

  // Elimina un producto tras confirmación y recarga la lista.
  const removeProduct = async (productId) => {
    const confirmed = window.confirm('¿Seguro que quieres eliminar este plato?')

    if (!confirmed) {
      return
    }

    try {
      setError('')
      await apiRequest((baseUrl) => axios.delete(`${baseUrl}/api/admin/products/${productId}`))
      await fetchData()

      if (editingId === productId) {
        resetForm()
      }
    } catch (deleteError) {
      const apiMessage = deleteError?.response?.data?.message
      setError(apiMessage || 'No se pudo eliminar el producto.')
      console.error(deleteError)
    }
  }


  return (
    <main className="max-w-7xl mx-auto p-6 md:p-8 text-slate-100">
      <header className="mb-8">
        <h2 className="text-3xl font-extrabold text-slate-100">Panel de Administración</h2>
        <p className="text-slate-400 mt-2">Gestiona la carta: añade, modifica o elimina platos.</p>
      </header>

      {error && (
        <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 text-red-200 px-4 py-3">
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <article className="xl:col-span-1 bg-slate-800/80 rounded-2xl shadow-xl border border-slate-600 p-6 h-fit">
          <h3 className="text-xl font-bold text-slate-100 mb-4">{editingId ? 'Editar plato' : 'Nuevo plato'}</h3>

          <form className="space-y-4" onSubmit={submitForm}>
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1" htmlFor="category_id">
                Categoría
              </label>
              <select
                id="category_id"
                name="category_id"
                value={form.category_id}
                onChange={onChange}
                className="w-full rounded-lg border border-slate-500 bg-slate-700 text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                required
              >
                <option value="">Selecciona una categoría</option>
                {orderedCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1" htmlFor="name">
                Nombre
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={onChange}
                className="w-full rounded-lg border border-slate-500 bg-slate-700 text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="Ej: Burger Doble"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1" htmlFor="description">
                Descripción
              </label>
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={onChange}
                rows={3}
                className="w-full rounded-lg border border-slate-500 bg-slate-700 text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="Describe el plato"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1" htmlFor="price">
                Precio (€)
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={onChange}
                className="w-full rounded-lg border border-slate-500 bg-slate-700 text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="0.00"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1" htmlFor="image">
                URL de imagen (opcional)
              </label>
              <input
                id="image"
                name="image"
                type="text"
                value={form.image}
                onChange={onChange}
                className="w-full rounded-lg border border-slate-500 bg-slate-700 text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="https://..."
              />
              {form.image && (
                <div className="mt-2 p-2 bg-slate-700 rounded-lg border border-slate-600">
                  <img src={form.image} alt="Vista previa" className="w-full h-32 object-cover rounded-lg" />
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="is_available"
                checked={form.is_available}
                onChange={onChange}
                className="h-4 w-4 rounded border-slate-500 text-orange-500 focus:ring-orange-400"
              />
              <span className="text-sm font-medium text-slate-300">Disponible en carta</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-slate-950 font-semibold py-2.5 rounded-lg transition-colors"
              >
                {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear plato'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 rounded-lg border border-slate-500 text-slate-200 font-medium hover:bg-slate-700"
                >
                  Cancelar
                </button>
              )}
            </div>

            {selectedCategoryName && (
              <p className="text-xs text-slate-400">Categoría seleccionada: {selectedCategoryName}</p>
            )}
          </form>
        </article>

        <article className="xl:col-span-2 bg-slate-800/80 rounded-2xl shadow-xl border border-slate-600 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-slate-100">Productos</h3>
            <span className="text-sm text-slate-400">{products.length} platos</span>
          </div>

          {loading ? (
            <p className="text-slate-400">Cargando productos...</p>
          ) : products.length === 0 ? (
            <p className="text-slate-400">No hay productos todavía.</p>
          ) : (
            <div className="space-y-3">
              {orderedCategories.map((category) => {
                const categoryProducts = productsByCategory[category.id] || []
                const isExpanded = expandedCategories[category.id] !== false

                return (
                  <div key={category.id} className="border border-slate-600 rounded-xl overflow-hidden">
                    <button
                      onClick={() => toggleCategory(category.id)}
                      className="w-full flex items-center justify-between p-4 bg-slate-700 hover:bg-slate-600 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-lg transition-transform ${isExpanded ? 'rotate-90' : ''}`}>▶</span>
                        <span className="font-semibold text-slate-100">{category.name}</span>
                        <span className="text-xs bg-slate-600 text-slate-100 px-2 py-1 rounded-full">{categoryProducts.length}</span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-4 space-y-3 bg-slate-700/30">
                        {categoryProducts.length === 0 ? (
                          <p className="text-slate-500 text-sm">No hay platos en esta categoría</p>
                        ) : (
                          categoryProducts.map((product) => (
                            <div key={product.id} className="rounded-lg border border-slate-600 bg-slate-700/50 p-3 flex flex-col md:flex-row md:items-start md:gap-3">
                              {product.image && (
                                <div className="flex-shrink-0">
                                  <img src={product.image} alt={product.name} className="w-20 h-20 object-cover rounded-lg" />
                                </div>
                              )}
                              <div className="flex-1">
                                <p className="font-semibold text-slate-100">{product.name}</p>
                                <p className="text-sm text-orange-300">{Number(product.price).toFixed(2)}€</p>
                                {product.description && <p className="text-sm text-slate-400 mt-1 line-clamp-2">{product.description}</p>}
                              </div>

                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-xs px-2 py-1 rounded-full font-semibold whitespace-nowrap ${
                                    product.is_available ? 'bg-green-500/20 text-green-300' : 'bg-slate-600 text-slate-200'
                                  }`}
                                >
                                  {product.is_available ? 'Disponible' : 'No disponible'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => startEdit(product)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-500 text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeProduct(product.id)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-400 whitespace-nowrap"
                                >
                                  Eliminar
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </article>
      </section>

      <section className="mt-8">
        <article className="bg-slate-800/80 rounded-2xl shadow-xl border border-slate-600 p-6">
          <h3 className="text-xl font-bold text-slate-100 mb-2">QRs de Mesas</h3>
          <p className="text-slate-400 text-sm mb-6">
            Abre este panel desde <span className="font-mono text-orange-400">http://192.168.1.67:5173/admin</span> para
            que los QR apunten a la IP correcta. URL actual:{' '}
            <span className="font-mono text-slate-300">{window.location.origin}</span>
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => {
              const url = `${window.location.origin}/mesa/${num}`
              return (
                <div
                  key={num}
                  className="flex flex-col items-center bg-slate-700/40 border border-slate-600 rounded-xl p-3 gap-2"
                >
                  <span className="text-orange-400 font-bold text-sm">Mesa {num}</span>
                  <div className="bg-white p-1 rounded">
                    <QRCodeSVG value={url} size={120} />
                  </div>
                </div>
              )
            })}
          </div>
        </article>
      </section>
    </main>
  )
}
