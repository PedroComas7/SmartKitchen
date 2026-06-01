import PropTypes from 'prop-types'

// Tarjeta de producto reutilizable para mostrar información y añadir al carrito.
export default function ProductCard({ product, onAdd }) {
  return (
    <div className="glass-panel glow-hover rounded-xl overflow-hidden border border-slate-500/70 flex flex-col">
      {product.image && (
        <img src={product.image} alt={product.name} className="w-full h-24 sm:h-32 object-cover" />
      )}
      <div className="p-3 sm:p-5 flex flex-col flex-1">
        <div className="flex justify-between items-start gap-2">
          <h3 className="text-sm sm:text-lg font-bold text-slate-100 leading-tight">{product.name}</h3>
          <span className="bg-orange-500/15 text-orange-300 border border-orange-400/30 text-[10px] sm:text-xs font-semibold px-1.5 sm:px-2.5 py-0.5 rounded flex-shrink-0">
            {product.category}
          </span>
        </div>
        <p className="text-slate-400 mt-2 text-xs sm:text-sm line-clamp-2 flex-1">{product.description}</p>
        <div className="mt-3 sm:mt-4 flex items-center justify-between gap-2">
          <span className="text-base sm:text-2xl font-bold text-orange-300 leading-none">{product.price}€</span>
          <button 
            onClick={onAdd}
            className="bg-orange-500 hover:bg-orange-400 active:scale-95 text-slate-950 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all shadow-[0_0_20px_rgba(251,146,60,0.25)] neon-button"
          >
            Añadir
          </button>
        </div>
      </div>
    </div>
  )
}

ProductCard.propTypes = {
  product: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    name: PropTypes.string,
    description: PropTypes.string,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    category: PropTypes.string,
    image: PropTypes.string,
  }).isRequired,
  onAdd: PropTypes.func.isRequired,
}