import React from 'react';

export default function PropertyCardSkeleton() {
  return (
    <div className="card shadow-sm overflow-hidden" style={{ borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-light)', height: '100%' }} aria-hidden="true">
      <div className="placeholder-glow">
<<<<<<< HEAD
        <div className="placeholder w-100" style={{ height: '230px', backgroundColor: '#e2e8f0', opacity: 0.6 }}></div>
=======
        <div className="placeholder w-100" style={{ height: '240px', backgroundColor: '#e2e8f0', opacity: 0.6 }}></div>
>>>>>>> 10c0337 (UI changes and refinemant for property page)
      </div>
      <div className="card-body p-4 placeholder-glow d-flex flex-column">
        <div className="placeholder col-9 rounded mb-3" style={{ height: '1.25rem', backgroundColor: '#e2e8f0', opacity: 0.6 }}></div>
        <div className="mb-4">
          <span className="placeholder col-6 me-2 rounded" style={{ height: '0.85rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
        </div>
        
        <div className="d-flex justify-content-between align-items-center mb-4 pb-3 border-bottom">
          <span className="placeholder col-3 rounded" style={{ height: '1.2rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
          <span className="placeholder col-3 rounded" style={{ height: '1.2rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
          <span className="placeholder col-3 rounded" style={{ height: '1.2rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
        </div>
        
        <div className="mt-auto d-flex justify-content-between align-items-end">
          <div className="w-50">
             <span className="placeholder col-5 rounded d-block mb-2" style={{ height: '0.6rem', backgroundColor: '#e2e8f0', opacity: 0.6 }}></span>
             <span className="placeholder col-8 rounded d-block" style={{ height: '1.8rem', backgroundColor: '#e2e8f0', opacity: 0.6 }}></span>
          </div>
          <span className="placeholder col-3" style={{ height: '2rem', borderRadius: 'var(--radius-pill)', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
        </div>
      </div>
    </div>
  );
}
