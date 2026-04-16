import React from 'react';

export default function PropertyCardSkeleton() {
  return (
    <div className="card border-0 shadow-sm overflow-hidden" style={{ borderRadius: 'var(--radius-xl)' }} aria-hidden="true">
      <div className="placeholder-glow">
        <div className="placeholder w-100" style={{ height: '250px' }}></div>
      </div>
      <div className="card-body p-4 placeholder-glow">
        <h5 className="card-title placeholder col-8 mb-3"></h5>
        <div className="mb-4">
          <span className="placeholder col-5 me-2"></span>
          <span className="placeholder col-4"></span>
        </div>
        <div className="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
          <span className="placeholder col-3"></span>
          <span className="placeholder col-3"></span>
          <span className="placeholder col-3"></span>
        </div>
        <div className="d-flex justify-content-between align-items-end mt-4">
          <div className="w-50">
             <span className="placeholder col-6 d-block mb-1"></span>
             <span className="placeholder col-8 d-block" style={{ height: '1.5rem' }}></span>
          </div>
          <span className="placeholder col-3" style={{ height: '2rem', borderRadius: 'var(--radius-pill)' }}></span>
        </div>
      </div>
    </div>
  );
}