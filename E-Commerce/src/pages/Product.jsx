import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

function Product({ onCartCountChange }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartError, setCartError] = useState('');

  const addToCart = async () => {
    setAddingToCart(true);
    setCartError('');

    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: Number(id) }),
      });

      const responseText = await response.text();
      let result;
      try {
        result = responseText ? JSON.parse(responseText) : null;
      } catch {
        result = null;
      }

      if (!result) {
        throw new Error('Cart API returned an empty or invalid response. Start the backend and try again.');
      }
      if (!response.ok) throw new Error(result.error || 'Could not add item to cart');
      if (!Number.isInteger(result.count)) {
        throw new Error('Cart API response did not include a valid item count.');
      }

      onCartCountChange(result.count);
    } catch (error) {
      setCartError(error instanceof Error ? error.message : 'Could not add item to cart');
    } finally {
      setAddingToCart(false);
    }
  };

  useEffect(() => {
    fetch(`https://fakestoreapi.com/products/${id}`)
      .then((res) => res.json())
      .then((data) => setProduct(data));
  }, [id]);

  if (!product) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/home" className="btn btn-outline-secondary mb-3">
        ← Back
      </Link>
      <div className="row">
        <div className="col-md-5 text-center">
          <img
            src={product.image}
            alt={product.title}
            className="img-fluid"
            style={{ maxHeight: '400px' }}
          />
        </div>
        <div className="col-md-7">
          <h3>{product.title}</h3>
          <p className="text-muted text-capitalize">{product.category}</p>
          <h4>${product.price}</h4>
          <p>{product.description}</p>
          <button
            className="btn btn-success"
            onClick={addToCart}
            disabled={addingToCart}
          >
            {addingToCart ? 'Adding...' : 'Add to Cart'}
          </button>
          {cartError && <p className="text-danger mt-2">{cartError}</p>}
        </div>
      </div>
    </div>
  );
}

export default Product;
