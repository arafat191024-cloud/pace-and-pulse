import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import PixelTracker from './components/PixelTracker'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { CatalogProvider } from './context/CatalogContext'
import { LanguageProvider } from './context/LanguageContext'
import { StoreProvider } from './context/StoreContext'
import About from './pages/About'
import Account from './pages/Account'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Faq from './pages/Faq'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import OrderSuccess from './pages/OrderSuccess'
import Policy from './pages/Policy'
import ProductDetail from './pages/ProductDetail'
import Shop from './pages/Shop'
import TrackOrder from './pages/TrackOrder'

const Admin = lazy(() => import('./pages/Admin'))

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <PixelTracker />
        <StoreProvider>
          <CatalogProvider>
            <AuthProvider>
            <CartProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="shop/:category" element={<Shop />} />
                  <Route path="product/:slug" element={<ProductDetail />} />
                  <Route path="cart" element={<Cart />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="order-success" element={<OrderSuccess />} />
                  <Route path="track-order" element={<TrackOrder />} />
                  <Route path="policy/:slug" element={<Policy />} />
                  <Route path="about" element={<About />} />
                  <Route path="faq" element={<Faq />} />
                  <Route path="account" element={<Account />} />
                  <Route
                    path="admin/*"
                    element={
                      <Suspense fallback={<p className="px-4 py-16 text-sm text-neutral-500">Loading admin…</p>}>
                        <Admin />
                      </Suspense>
                    }
                  />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </CartProvider>
            </AuthProvider>
          </CatalogProvider>
        </StoreProvider>
      </BrowserRouter>
    </LanguageProvider>
  )
}
