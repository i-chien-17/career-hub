import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import LocaleProvider, { LocaleBoundary } from './i18n/LocaleProvider.jsx'
import ToastProvider from './state/ToastProvider.jsx'
import WorkspaceProvider from './state/WorkspaceProvider.jsx'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/components.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LocaleProvider>
      <BrowserRouter>
        <ToastProvider>
          <WorkspaceProvider>
            <LocaleBoundary>
              <App />
            </LocaleBoundary>
          </WorkspaceProvider>
        </ToastProvider>
      </BrowserRouter>
    </LocaleProvider>
  </StrictMode>,
)
