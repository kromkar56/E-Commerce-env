import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function Home() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetch('https://fakestoreapi.com/products')
      .then((res) => res.json())
      .then((data) => setProducts(data));
  }, []);

  return (
    <div>
      <h2 className="mb-4">Products</h2>
      <div className="row">
        {products.map((p) => (
          <div className="col-md-3 mb-4" key={p.id}>
            <div className="card h-100">
              <img
                src={p.image}
                className="card-img-top p-3"
                style={{ height: '200px', objectFit: 'contain' }}
                alt={p.title}
              />
              <div className="card-body d-flex flex-column">
                <h6 className="card-title">{p.title}</h6>
                <p className="fw-bold">${p.price}</p>
                <Link to={`/product/${p.id}`} className="btn btn-primary mt-auto">
                  View
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Home;