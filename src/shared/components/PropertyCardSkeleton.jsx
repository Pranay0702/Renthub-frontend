// Suggested update for your PropertyCard.jsx
import { Link } from 'react-router-dom';

export default function PropertyCard({ property }) {
  return (
    <div className="group relative bg-white rounded-[2rem] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-2 border border-slate-100">
      {/* Image Container with Badge */}
      <div className="relative h-64 overflow-hidden">
        <img 
          src={property.imageUrl} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
          alt={property.title} 
        />
        <div className="absolute top-4 left-4 flex gap-2">
          {property.isVerified && (
            <span className="bg-white/90 backdrop-blur-md text-emerald-600 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1">
              <i className="bi bi-patch-check-fill"></i> VERIFIED
            </span>
          )}
        </div>
        <button className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white hover:text-red-500 transition-colors">
          <i className="bi bi-heart-fill"></i>
        </button>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-outfit font-bold text-lg text-slate-900 line-clamp-1">{property.title}</h3>
          <div className="flex items-center text-amber-500 font-bold">
            <i className="bi bi-star-fill me-1 text-xs"></i> 4.8
          </div>
        </div>
        
        <p className="text-slate-500 text-sm flex items-center gap-1 mb-4">
          <i className="bi bi-geo-alt-fill text-indigo-500"></i> {property.location}
        </p>

        <div className="flex items-center justify-between pt-4 border-t border-slate-50">
          <div>
            <span className="text-2xl font-black text-indigo-600">Rs. {property.price}</span>
            <span className="text-slate-400 text-xs font-medium ml-1">/ month</span>
          </div>
          <Link to={`/properties/${property.id}`} className="bg-indigo-50 text-indigo-600 p-2 rounded-xl hover:bg-indigo-600 hover:text-white transition-all">
            <i className="bi bi-arrow-right-short fs-4"></i>
          </Link>
        </div>
      </div>
    </div>
  );
}