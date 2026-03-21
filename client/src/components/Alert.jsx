import React from 'react';

function Alert({ type = 'success', message }) {
  if (!message) return null;
  return <div className={`alert alert-${type}`}>{message}</div>;
}

export default Alert;

