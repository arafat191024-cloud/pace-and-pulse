import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { CartProvider } from './context/CartContext'
import { CatalogProvider } from './context/CatalogContext'
import { LanguageProvider } from './context/LanguageContext'
import { StoreProvider } from './context/StoreContext'
import About from './pages/About'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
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
        <StoreProvider>
          <CatalogProvider>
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
          </CatalogProvider>
        </StoreProvider>
      </BrowserRouter>
    </LanguageProvider>
  )
}
