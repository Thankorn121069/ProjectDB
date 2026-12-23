import React, { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const initialForm = { sku: "", name: "", category: "อุปกรณ์คอมพิวเตอร์", quantity: "", price: "", location: "" };
const categories = ["อุปกรณ์คอมพิวเตอร์", "อุปกรณ์เสริม", "จอภาพ", "อุปกรณ์เครือข่าย", "ซอฟต์แวร์"];
const money = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 });

function Icon({ name, size = 20 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    edit: <><path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    laptop: <><rect x="4" y="4" width="16" height="12" rx="2" /><path d="M2 20h20l-2-4H4l-2 4Z" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    check: <path d="m5 12 4 4L19 6" />,
    alert: <><path d="M10.3 3.9 2.5 17.4A1.8 1.8 0 0 0 4 20h16a1.8 1.8 0 0 0 1.5-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 3h.01" /></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function App() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ทั้งหมด");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/products`);
      if (!response.ok) throw new Error("ไม่สามารถโหลดรายการสินค้าได้");
      setProducts(await response.json());
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบว่า Node.js API กำลังทำงานอยู่");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const shownProducts = useMemo(() => products.filter((product) => {
    const query = search.trim().toLocaleLowerCase();
    const matchesSearch = !query || [product.sku, product.name, product.category, product.location]
      .some((value) => value.toLocaleLowerCase().includes(query));
    return matchesSearch && (category === "ทั้งหมด" || product.category === category);
  }), [products, search, category]);

  const stats = useMemo(() => ({
    items: products.length,
    units: products.reduce((sum, product) => sum + product.quantity, 0),
    low: products.filter((product) => product.quantity <= 5).length,
    value: products.reduce((sum, product) => sum + product.quantity * product.price, 0)
  }), [products]);

  function openCreate() {
    setEditing(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setForm({ ...product, quantity: String(product.quantity), price: String(product.price) });
    setError("");
    setModalOpen(true);
  }

  async function saveProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/products${editing ? `/${editing.id}` : ""}`, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity), price: Number(form.price) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "บันทึกสินค้าไม่สำเร็จ");
      setModalOpen(false);
      setToast(editing ? "บันทึกการแก้ไขแล้ว" : "เพิ่มสินค้าเข้าคลังแล้ว");
      await loadProducts();
      window.setTimeout(() => setToast(""), 2800);
    } catch (saveError) {
      setError(saveError.message || "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`ต้องการลบ “${product.name}” ออกจากคลังหรือไม่?`)) return;
    setError("");
    try {
      const response = await fetch(`${API_URL}/products/${product.id}`, { method: "DELETE" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "ลบสินค้าไม่สำเร็จ");
      }
      setToast("ลบสินค้าแล้ว");
      await loadProducts();
      window.setTimeout(() => setToast(""), 2800);
    } catch (deleteError) {
      setError(deleteError.message || "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    }
  }

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Stockroom หน้าหลัก">
          <span className="brand-mark"><Icon name="box" size={23} /></span>
          <span className="brand-name">stockroom<span>.</span><small>INVENTORY SYSTEM</small></span>
        </a>
        <div className="side-label">เมนูหลัก</div>
        <nav className="side-nav">
          <a className="nav-link active" href="#inventory"><Icon name="grid" /><span>ภาพรวมคลังสินค้า</span><span className="nav-dot" /></a>
          <a className="nav-link" href="#inventory"><Icon name="box" /><span>รายการสินค้า</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Icon name="laptop" size={18} /></div>
            <strong>คลังไอทีของคุณ</strong>
            <p>จัดการอุปกรณ์คอมพิวเตอร์ได้ในที่เดียว</p>
          </div>
          <div className="profile">
            <div className="avatar">S</div>
            <div className="profile-copy"><strong>ผู้ดูแลระบบ</strong><span>คลังสินค้าหลัก</span></div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>

      <main className="main-content" id="inventory">
        <header className="topbar">
          <div className="breadcrumbs">คลังสินค้า <span>/</span> <strong>ภาพรวม</strong></div>
          <div className="topbar-right"><span className="today">{new Intl.DateTimeFormat("th-TH", { dateStyle: "long" }).format(new Date())}</span><div className="mini-avatar">S</div></div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">INVENTORY OVERVIEW</div><h1>คลังสินค้าไอที</h1><p>ภาพรวมอุปกรณ์และสินค้าทั้งหมดในคลังของคุณ</p></div>
            <button className="primary-button" onClick={openCreate}><Icon name="plus" size={18} /> เพิ่มสินค้าใหม่</button>
          </div>

          <div className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>รายการสินค้า</span><span className="stat-icon blue"><Icon name="box" /></span></div><div className="stat-value">{stats.items}<small> รายการ</small></div><div className="stat-foot"><span className="stat-indicator blue-indicator" />สินค้าทั้งหมดในระบบ</div></article>
            <article className="stat-card"><div className="stat-top"><span>จำนวนในคลัง</span><span className="stat-icon violet"><Icon name="grid" /></span></div><div className="stat-value">{stats.units.toLocaleString("th-TH")}<small> ชิ้น</small></div><div className="stat-foot"><span className="stat-indicator violet-indicator" />รวมทุกหมวดหมู่</div></article>
            <article className="stat-card"><div className="stat-top"><span>สินค้าใกล้หมด</span><span className="stat-icon orange"><Icon name="alert" /></span></div><div className="stat-value">{stats.low}<small> รายการ</small></div><div className="stat-foot"><span className="stat-indicator orange-indicator" />เหลือไม่เกิน 5 ชิ้น</div></article>
            <article className="stat-card"><div className="stat-top"><span>มูลค่าสินค้าในคลัง</span><span className="stat-icon green"><span className="currency-icon">฿</span></span></div><div className="stat-value value-small">{money.format(stats.value)}</div><div className="stat-foot"><span className="stat-indicator green-indicator" />คำนวณจากจำนวน × ราคาต่อชิ้น</div></article>
          </div>

          <section className="inventory-panel">
            <div className="panel-heading"><div><h2>รายการสินค้า</h2><p>จัดการและตรวจสอบสินค้าทั้งหมดในคลัง</p></div><span className="product-count">{shownProducts.length} รายการ</span></div>
            <div className="toolbar">
              <label className="search-box"><Icon name="search" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาชื่อสินค้า, รหัสสินค้า..." aria-label="ค้นหาสินค้า" />{search && <button className="clear-search" onClick={() => setSearch("")} aria-label="ล้างคำค้น"><Icon name="close" size={15} /></button>}</label>
              <label className="category-select"><span>{category}</span><Icon name="chevron" size={16} /><select aria-label="กรองหมวดหมู่" value={category} onChange={(event) => setCategory(event.target.value)}><option>ทั้งหมด</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            </div>

            {error && !modalOpen && <div className="inline-error"><Icon name="alert" size={18} /><span>{error}</span>{!loading && <button onClick={loadProducts}>ลองอีกครั้ง</button>}</div>}
            <div className="table-wrap">
              <table>
                <thead><tr><th>สินค้า</th><th>หมวดหมู่</th><th>จำนวนคงเหลือ</th><th>ราคาต่อชิ้น</th><th>ตำแหน่งจัดเก็บ</th><th className="action-heading">จัดการ</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan="6" className="empty-state"><div className="loading-spinner" /><span>กำลังโหลดสินค้า...</span></td></tr>
                    : shownProducts.length === 0 ? <tr><td colSpan="6" className="empty-state"><div className="empty-icon"><Icon name="box" size={23} /></div><strong>{products.length ? "ไม่พบสินค้าที่ค้นหา" : "ยังไม่มีสินค้าในคลัง"}</strong><span>{products.length ? "ลองค้นหาด้วยคำอื่น หรือเปลี่ยนตัวกรอง" : "เริ่มต้นด้วยการเพิ่มสินค้าเข้าคลังของคุณ"}</span>{!products.length && <button className="text-button" onClick={openCreate}><Icon name="plus" size={16} /> เพิ่มสินค้าแรก</button>}</td></tr>
                    : shownProducts.map((product) => <tr key={product.id}>
                      <td><div className="product-cell"><div className={`product-icon ${product.category === "จอภาพ" ? "monitor-icon" : product.category === "อุปกรณ์เครือข่าย" ? "network-icon" : ""}`}><Icon name="laptop" size={19} /></div><div className="product-copy"><strong>{product.name}</strong><span>รหัส: {product.sku}</span></div></div></td>
                      <td><span className="category-tag">{product.category}</span></td>
                      <td><span className={`stock-pill ${product.quantity === 0 ? "out" : product.quantity <= 5 ? "low" : "in"}`}><i />{product.quantity === 0 ? "หมด" : `${product.quantity} ชิ้น`}</span></td>
                      <td className="price-cell">{money.format(product.price)}</td>
                      <td><span className="location-cell"><Icon name="pin" size={15} />{product.location || "—"}</span></td>
                      <td><div className="row-actions"><button className="icon-button" onClick={() => openEdit(product)} aria-label={`แก้ไข ${product.name}`} title="แก้ไข"><Icon name="edit" size={17} /></button><button className="icon-button delete-button" onClick={() => deleteProduct(product)} aria-label={`ลบ ${product.name}`} title="ลบ"><Icon name="trash" size={17} /></button></div></td>
                    </tr>)}
                </tbody>
              </table>
            </div>
            <div className="table-footer"><span>แสดง <strong>{shownProducts.length}</strong> จาก <strong>{products.length}</strong> รายการ</span><span className="sync-status"><span />ข้อมูลล่าสุด</span></div>
          </section>
          <footer className="page-footer"><span>Stockroom Inventory</span><span>จัดการคลังสินค้าอย่างเป็นระบบ</span></footer>
        </section>
      </main>

      {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-header"><div><span className="modal-kicker">{editing ? "EDIT PRODUCT" : "NEW PRODUCT"}</span><h2 id="modal-title">{editing ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}</h2><p>{editing ? "ปรับปรุงรายละเอียดสินค้าในคลัง" : "กรอกรายละเอียดเพื่อเพิ่มสินค้าเข้าคลัง"}</p></div><button className="icon-button modal-close" onClick={() => setModalOpen(false)} aria-label="ปิด"><Icon name="close" /></button></div>
          <form onSubmit={saveProduct}>
            <div className="form-grid">
              <label>รหัสสินค้า <span>*</span><input name="sku" value={form.sku} onChange={updateField} placeholder="เช่น PC-001" required /></label>
              <label>ชื่อสินค้า <span>*</span><input name="name" value={form.name} onChange={updateField} placeholder="ชื่อรุ่นหรืออุปกรณ์" required /></label>
              <label>หมวดหมู่ <span>*</span><select name="category" value={form.category} onChange={updateField}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>จำนวนคงเหลือ <span>*</span><input name="quantity" type="number" min="0" step="1" value={form.quantity} onChange={updateField} placeholder="0" required /></label>
              <label>ราคาต่อชิ้น (บาท) <span>*</span><input name="price" type="number" min="0" step="0.01" value={form.price} onChange={updateField} placeholder="0" required /></label>
              <label>ตำแหน่งจัดเก็บ<input name="location" value={form.location} onChange={updateField} placeholder="เช่น ชั้น A-01" /></label>
            </div>
            {error && <div className="form-error"><Icon name="alert" size={17} />{error}</div>}
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>ยกเลิก</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "กำลังบันทึก..." : <><Icon name="check" size={17} />{editing ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}</>}</button></div>
          </form>
        </section>
      </div>}
      {toast && <div className="toast"><span><Icon name="check" size={16} /></span>{toast}</div>}
    </div>
  );
}

export default App;
