import React from 'react';

function Card({ title, subtitle, accent, children }) {
  return (
    <section className="card glass-card">
      <div className="card-header">
        <h2>{title}</h2>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
      </div>
      {accent && <span className="card-accent">{accent}</span>}
      <div className="card-body">{children}</div>
    </section>
  );
}

export default Card;

