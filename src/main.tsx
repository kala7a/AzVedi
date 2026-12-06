import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { keepMediaVolume } from './audio/mediaVolume'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

keepMediaVolume()

// A long press on a word or letter opened the phone's copy / share menu,
// which a child pressing and holding hits all the time. Nothing in the game
// is text anyone needs to copy, so the menu is turned off everywhere (the
// CSS in index.css stops the selection itself).
document.addEventListener('contextmenu', (e) => e.preventDefault())

// Registering this is what makes Chrome consider the site "installable"
// (its PWA check wants a service worker in addition to the manifest) —
// without it, "Add to Home Screen" never offers the no-browser-chrome
// standalone mode, it just bookmarks the page instead.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
