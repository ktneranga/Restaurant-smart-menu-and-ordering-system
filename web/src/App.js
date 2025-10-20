import { useState } from "react";

const menuItems = [
  {
    id: 1,
    name: "Margherita Pizza",
    description: "Classic pizza with tomato sauce, mozzarella, and fresh basil",
    price: 12.99,
    category: "Main Course",
    image: "🍕",
    available: true
  },
  {
    id: 2,
    name: "Caesar Salad",
    description: "Fresh romaine lettuce with Caesar dressing, croutons, and parmesan",
    price: 8.99,
    category: "Appetizer",
    image: "🥗",
    available: true
  },
  {
    id: 3,
    name: "Grilled Salmon",
    description: "Atlantic salmon grilled to perfection with lemon butter sauce",
    price: 18.99,
    category: "Main Course",
    image: "🐟",
    available: true
  },
  {
    id: 4,
    name: "Chocolate Lava Cake",
    description: "Warm chocolate cake with a molten center, served with vanilla ice cream",
    price: 7.99,
    category: "Dessert",
    image: "🍰",
    available: true
  },
  {
    id: 5,
    name: "Beef Burger",
    description: "Juicy beef patty with lettuce, tomato, cheese, and special sauce",
    price: 14.99,
    category: "Main Course",
    image: "🍔",
    available: false
  },
  {
    id: 6,
    name: "Pasta Carbonara",
    description: "Creamy pasta with bacon, eggs, and parmesan cheese",
    price: 13.99,
    category: "Main Course",
    image: "🍝",
    available: true
  },
  {
    id: 7,
    name: "Tiramisu",
    description: "Classic Italian dessert with coffee-soaked ladyfingers and mascarpone",
    price: 6.99,
    category: "Dessert",
    image: "🍮",
    available: true
  },
  {
    id: 8,
    name: "French Fries",
    description: "Crispy golden fries with a side of ketchup",
    price: 4.99,
    category: "Appetizer",
    image: "🍟",
    available: true
  }
];

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  const categories = ["All", ...new Set(menuItems.map(item => item.category))];

  const filteredItems = selectedCategory === "All" 
    ? menuItems 
    : menuItems.filter(item => item.category === selectedCategory);

  function handleAddToCart(item) {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    if (existingItem) {
      setCart(cart.map(cartItem => 
        cartItem.id === item.id 
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  }

  function handleRemoveFromCart(itemId) {
    setCart(cart.filter(item => item.id !== itemId));
  }

  function handleUpdateQuantity(itemId, newQuantity) {
    if (newQuantity === 0) {
      handleRemoveFromCart(itemId);
    } else {
      setCart(cart.map(item => 
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      ));
    }
  }

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="app">
      <Header cartCount={cart.length} onToggleCart={() => setShowCart(!showCart)} />
      
      <div className="main-content">
        <CategoryFilter 
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
        
        <MenuList 
          items={filteredItems}
          onAddToCart={handleAddToCart}
        />
      </div>

      {showCart && (
        <Cart 
          cart={cart}
          totalPrice={totalPrice}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveFromCart}
          onClose={() => setShowCart(false)}
        />
      )}
    </div>
  );
}

function Header({ cartCount, onToggleCart }) {
  return (
    <header className="header">
      <h1>🍽️ Restaurant Menu</h1>
      <button className="cart-button" onClick={onToggleCart}>
        🛒 Cart ({cartCount})
      </button>
    </header>
  );
}

function CategoryFilter({ categories, selectedCategory, onSelectCategory }) {
  return (
    <div className="category-filter">
      {categories.map(category => (
        <button
          key={category}
          className={`category-btn ${selectedCategory === category ? "active" : ""}`}
          onClick={() => onSelectCategory(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
}

function MenuList({ items, onAddToCart }) {
  return (
    <div className="menu-list">
      {items.map(item => (
        <MenuItem key={item.id} item={item} onAddToCart={onAddToCart} />
      ))}
    </div>
  );
}

function MenuItem({ item, onAddToCart }) {
  return (
    <div className={`menu-item ${!item.available ? "unavailable" : ""}`}>
      <div className="item-icon">{item.image}</div>
      <div className="item-details">
        <h3>{item.name}</h3>
        <p className="item-description">{item.description}</p>
        <div className="item-footer">
          <span className="item-price">${item.price.toFixed(2)}</span>
          {item.available ? (
            <button className="add-btn" onClick={() => onAddToCart(item)}>
              Add to Cart
            </button>
          ) : (
            <span className="unavailable-text">Sold Out</span>
          )}
        </div>
      </div>
    </div>
  );
}

function Cart({ cart, totalPrice, onUpdateQuantity, onRemoveItem, onClose }) {
  return (
    <div className="cart-overlay" onClick={onClose}>
      <div className="cart" onClick={(e) => e.stopPropagation()}>
        <div className="cart-header">
          <h2>Your Cart</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        {cart.length === 0 ? (
          <p className="empty-cart">Your cart is empty</p>
        ) : (
          <>
            <div className="cart-items">
              {cart.map(item => (
                <CartItem 
                  key={item.id}
                  item={item}
                  onUpdateQuantity={onUpdateQuantity}
                  onRemoveItem={onRemoveItem}
                />
              ))}
            </div>
            <div className="cart-footer">
              <div className="cart-total">
                <strong>Total:</strong> ${totalPrice.toFixed(2)}
              </div>
              <button className="checkout-btn">Checkout</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CartItem({ item, onUpdateQuantity, onRemoveItem }) {
  return (
    <div className="cart-item">
      <div className="cart-item-info">
        <span className="cart-item-icon">{item.image}</span>
        <div>
          <h4>{item.name}</h4>
          <span className="cart-item-price">${item.price.toFixed(2)}</span>
        </div>
      </div>
      <div className="cart-item-controls">
        <button onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}>-</button>
        <span>{item.quantity}</span>
        <button onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}>+</button>
        <button className="remove-btn" onClick={() => onRemoveItem(item.id)}>🗑️</button>
      </div>
    </div>
  );
}
