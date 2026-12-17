import './index.css';
import { Component } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

class RootErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0d0d0f] text-[#f5f1e8] flex items-center justify-center">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-[#ff7518] text-[#0b0b0d] border-0 rounded-[3px] px-5 py-3 font-bold cursor-pointer"
          >
            Reload Portfolio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>,
);
