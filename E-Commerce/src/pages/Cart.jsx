import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function Cart({ onCartCountChange }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingProduct, setUpdatingProduct] = useState(null);

  const loadCart = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/cart');
      const cart = await response.json();
      if (!response.ok) throw new Error(cart.error || 'Could not load cart.');
      onCartCountChange(cart.count);
      const products = await Promise.all(
        cart.items.map(async (item) => {
          const productResponse = await fetch(`https://fakestoreapi.com/products/${item.productId}`);
          if (!productResponse.ok) throw new Error('Could not load cart product details.');
          return { ...item, product: await productResponse.json() };
        })
      );
      setItems(products);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load cart.');
    } finally {
      setLoading(false);
    }
  }, [onCartCountChange]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const changeQuantity = async (productId, change) => {
    setUpdatingProduct(productId);
    setError('');
    try {
      const response = await fetch(`/api/cart/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ change }),
      });
      const cart = await response.json();
      if (!response.ok) throw new Error(cart.error || 'Could not update cart.');
      onCartCountChange(cart.count);
      setItems((currentItems) => currentItems
        .map((item) => item.product.id === productId
          ? { ...item, quantity: item.quantity + change }
          : item)
        .filter((item) => item.quantity > 0));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update cart.');
    } finally {
      setUpdatingProduct(null);
    }
  };

  if (loading) return <p>Loading cart...</p>;

  return (
    <section>
      <h2 className="mb-4">Your cart</h2>
      {error && <p className="text-danger" role="alert">{error}</p>}
      {items.length === 0 ? (
        <p>Your cart is empty. <Link to="/home">Browse products</Link></p>
      ) : (
        <div className="list-group">
          {items.map(({ product, quantity }) => (
            <article key={product.id} className="list-group-item d-flex align-items-center gap-3">
              <img
                src={product.image}
                alt=""
                style={{ width: 72, height: 72, objectFit: 'contain' }}
              />
              <div className="flex-grow-1">
                <h3 className="h6 mb-1">{product.title}</h3>
                <p className="mb-0">${product.price}</p>
              </div>
              <div className="btn-group align-items-center" aria-label={`Quantity for ${product.title}`}>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  aria-label={`Decrease ${product.title} quantity`}
                  disabled={updatingProduct === product.id}
                  onClick={() => changeQuantity(product.id, -1)}
                >
                  -
                </button>
                <span className="px-3" aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  aria-label={`Increase ${product.title} quantity`}
                  disabled={updatingProduct === product.id}
                  onClick={() => changeQuantity(product.id, 1)}
                >
                  +
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Cart;
