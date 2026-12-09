import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { enableDurableResultStorage } from './utils/resultStorageRuntime';
import AppErrorBoundary from './components/AppErrorBoundary';
import { retireLegacyWorkers } from './utils/pageRecovery';

enableDurableResultStorage();
void retireLegacyWorkers();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>
);
window.efAppStarted = true;

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
