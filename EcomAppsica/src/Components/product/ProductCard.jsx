import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star, Eye } from 'lucide-react';
import { CartContext } from '../../context/CartContextValue';
import { WishlistContext } from '../../context/WishlistContextValue';
import { NotificationContext } from '../../context/NotificationContextValue';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { getPublicImageUrl } from '../../utils/imageHelper';
import './ProductCard.css';

const CATEGORY_FALLBACKS = {
  electronics: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  fashion: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
  home: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80',
  'home-living': 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80',
  beauty: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
  default: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
};

const ProductCard = ({ product }) => {
  const { addToCart } = useContext(CartContext);
  const { addToWishlist, removeFromWishlist, isWishlisted } = useContext(WishlistContext);
  const { toast } = useContext(NotificationContext);
  const [adding, setAdding] = useState(false);
  const wishlisted = isWishlisted(product._id);
  const discount = getDiscountPercent(product.originalPrice, product.price);

  const catSlug = (product.category?.slug || product.category?.name || '').toLowerCase();
  const fallbackImg = CATEGORY_FALLBACKS[catSlug] || CATEGORY_FALLBACKS.default;
  const computedImg = product.images?.[0] ? getPublicImageUrl(product.images[0]) : fallbackImg;

  const [imgSrc, setImgSrc] = useState(computedImg);
  const [prevImg, setPrevImg] = useState(computedImg);

  if (prevImg !== computedImg) {
    setPrevImg(computedImg);
    setImgSrc(computedImg);
  }

  const handleAddToCart = async (e) => {
    e.preventDefault();
    setAdding(true);
    addToCart(product, 1);
    toast.success(`${product.name} added to cart!`);
    setTimeout(() => setAdding(false), 600);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    if (wishlisted) { removeFromWishlist(product._id); toast.info('Removed from wishlist'); }
    else { addToWishlist(product); toast.success('Added to wishlist!'); }
  };

  return (
    <Link to={`/product/${product._id}`} className="product-card">
      <div className="product-image-wrap">
        <img
          src={imgSrc}
          alt={product.name}
          className="product-img"
          loading="lazy"
          onError={() => {
            if (imgSrc !== fallbackImg) setImgSrc(fallbackImg);
          }}
        />
        {discount > 0 && <span className="product-discount-badge">-{discount}%</span>}
        {product.stock === 0 && <div className="product-out-stock">Out of Stock</div>}

        <div className="product-card-overlay">
          <button
            type="button"
            className={`overlay-btn wishlist-btn ${wishlisted ? 'active' : ''}`}
            onClick={handleWishlist}
            title="Wishlist"
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          <span className="overlay-btn view-btn" title="View Product">
            <Eye size={18} />
          </span>
        </div>
      </div>

      <div className="product-card-body">
        <p className="product-category">{product.category?.name || 'Category'}</p>
        <h3 className="product-name">{product.name}</h3>

        <div className="product-rating">
          <div className="stars">
            {[1,2,3,4,5].map(s => <Star key={s} size={13} fill={s <= Math.round(product.rating || 0) ? '#f59e0b' : 'none'} stroke="#f59e0b" />)}
          </div>
          <span className="rating-count">({product.reviewCount || 0})</span>
        </div>

        <div className="product-price-row">
          <span className="product-price">{formatPrice(product.price)}</span>
          {product.originalPrice > product.price && (
            <span className="product-original-price">{formatPrice(product.originalPrice)}</span>
          )}
        </div>

        <button
          className={`btn btn-primary btn-full product-add-btn ${adding ? 'adding' : ''}`}
          onClick={handleAddToCart}
          disabled={product.stock === 0 || product.isActive === false || adding}
        >
          <ShoppingCart size={16} />
          {adding
            ? 'Adding...'
            : product.isActive === false
            ? 'Unavailable'
            : product.stock === 0
            ? 'Out of Stock'
            : 'Add to Cart'}
        </button>
      </div>
    </Link>
  );
};

export default ProductCard;
