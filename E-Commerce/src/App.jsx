import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Home from './pages/Home';
import Product from './pages/Product';
import Cart from './pages/Cart';

function App() {
  const [cartCount, setCartCount] = useState(null);
  const [cartLoadError, setCartLoadError] = useState(false);

  const handleCartCountChange = useCallback((count) => {
    setCartCount(count);
    setCartLoadError(false);
  }, []);

  useEffect(() => {
    fetch('/api/cart')
      .then((response) => {
        if (!response.ok) throw new Error('Could not load cart count');
        return response.json();
      })
      .then((cart) => setCartCount(cart.count))
      .catch((error) => {
        console.error(error);
        setCartLoadError(true);
      });
  }, []);

  return (
    <BrowserRouter>
      <div className="container mt-4">
        <header className="d-flex justify-content-between align-items-center mb-4">
          <Link to="/home" className="text-decoration-none">
            Shop
          </Link>
          <Link to="/cart" className="badge bg-primary text-decoration-none">
            Cart: {cartLoadError ? 'Unavailable' : cartCount === null ? '...' : cartCount}
          </Link>
        </header>
        <Routes>
          <Route path="/" element={<Signup />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route path="/home" element={<Home />} />
          <Route path="/cart" element={<Cart onCartCountChange={handleCartCountChange} />} />
          <Route
            path="/product/:id"
            element={<Product onCartCountChange={handleCartCountChange} />}
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
