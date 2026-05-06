import React from 'react';
import ReactDOM from 'react-dom/client';
import { FrameworkApp } from './framework/ui/framework-app';

const rootElement = document.getElementById('framework-root');
if (!rootElement) {
  throw new Error('Could not find #framework-root element');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <FrameworkApp />
  </React.StrictMode>
);
