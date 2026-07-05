# PostgreSQL / Supabase Tool Calling

**Ngày**: 2026-07-03  
**Mục tiêu**: Tool gọi PostgreSQL/Supabase để lấy dữ liệu sản phẩm, giá, tồn kho, khuyến mãi.

---

## Công nghệ

- **PostgreSQL**: Main DB (AWS RDS)
- **SQLAlchemy**: ORM cho Python
- **Supabase**: (Backup option nếu cần) Supabase Python SDK

---

## Tool Definitions

### `search_products`

- **Mục đích**: Tìm sản phẩm theo query, category, price range, brand
- **Input**: `query: str, category: Optional[str], price_min: Optional[float], price_max: Optional[float], brand: Optional[str]`
- **Output**: List `Product` objects (id, name, brand, category, price, stock, images)
- **Logic**: Query PostgreSQL `products` table, filter by params

### `get_product_details`

- **Mục đích**: Lấy chi tiết sản phẩm
- **Input**: `product_id: UUID`
- **Output**: Full `Product` object + specs, warranty, reviews
- **Logic**: Query `products` + `product_specs` tables by ID

### `check_stock`

- **Mục đích**: Kiểm tra tồn kho
- **Input**: `product_id: UUID, location: Optional[str]`
- **Output**: `stock_status: str (in_stock/out_of_stock/low_stock), quantity: int, last_updated: datetime`
- **Logic**: Query `stock_snapshots` table

### `check_price`

- **Mục đích**: Lấy giá hiện tại + khuyến mãi
- **Input**: `product_id: UUID`
- **Output**: `original_price: float, sale_price: Optional[float], active_promotions: List[Promotion], last_updated: datetime`
- **Logic**: Query `prices` + `promotions` + `promotion_products` tables

### `get_promotions`

- **Mục đích**: Lấy danh sách khuyến mãi active
- **Input**: `category: Optional[str]`
- **Output**: List `Promotion` objects
- **Logic**: Query `promotions` table where `is_active = true`

---

## Code Pattern (FastAPI + SQLAlchemy)

```python
from sqlalchemy.orm import Session
from models import Product, StockSnapshot, Price, Promotion

def search_products(db: Session, query: str, category: Optional[str] = None, price_min: Optional[float] = None, price_max: Optional[float] = None, brand: Optional[str] = None):
    q = db.query(Product).filter(Product.name.ilike(f"%{query}%") | Product.description.ilike(f"%{query}%"))
    if category: q = q.filter(Product.category == category)
    if brand: q = q.filter(Product.brand == brand)
    if price_min: q = q.filter(Product.price_sale >= price_min)
    if price_max: q = q.filter(Product.price_sale <= price_max)
    return q.all()

def get_product_details(db: Session, product_id: UUID):
    return db.query(Product).filter(Product.id == product_id).first()

def check_stock(db: Session, product_id: UUID, location: Optional[str] = None):
    return db.query(StockSnapshot).filter(StockSnapshot.product_id == product_id).order_by(StockSnapshot.observed_at.desc()).first()

def check_price(db: Session, product_id: UUID):
    latest_price = db.query(Price).filter(Price.product_id == product_id).order_by(Price.observed_at.desc()).first()
    active_promotions = db.query(Promotion).join(Promotion.products).filter(Promotion.is_active == True, Promotion.products.any(id=product_id)).all()
    return latest_price, active_promotions
```
