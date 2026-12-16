import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from './api'
import './App.css'

const EMPTY_FORM = {
  title: '',
  slug: '',
  description: '',
  category: '',
  price: '',
  previewImageUrl: '',
  deliveryUrl: '',
}

function Icon({ name, size = 20 }) {
  const paths = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
    grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
  }

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

function formatPrice(price) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(price || 0)
}

function DesignCard({ design, onSelect, onAdd }) {
  return (
    <article className="design-card">
      <button className="design-image-button" type="button" onClick={() => onSelect(design)} aria-label={`Lihat ${design.title}`}>
        <img className="design-image" src={design.previewImageUrl} alt={`Preview ${design.title}`} loading="lazy" />
      </button>
      <div className="design-info">
        <span className="design-category">{design.category}</span>
        <button className="design-title" type="button" onClick={() => onSelect(design)}>{design.title}</button>
        <div className="design-bottom">
          <strong>{formatPrice(design.price)}</strong>
          <button className="add-button" type="button" onClick={() => onAdd(design)} aria-label={`Tambah ${design.title} ke keranjang`} title="Tambah ke troli">
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}

function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className={`modal-panel${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-heading">
          <h2>{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Tutup">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

function DesignDetailPage({ design, loading, error, onBack, onAdd, onBuy }) {
  if (loading && !design) {
    return <main className="detail-state"><div className="detail-loader" /><p>Memuat detail desain...</p></main>
  }
  if (!design) {
    return (
      <main className="detail-state">
        <span className="empty-mark">✳</span>
        <h1>Desain tidak ditemukan.</h1>
        <p>{error || 'Desain ini mungkin sudah tidak tersedia.'}</p>
        <button className="primary-button" type="button" onClick={onBack}>Kembali ke katalog</button>
      </main>
    )
  }

  return (
    <main className="detail-page">
      <button className="back-link" type="button" onClick={onBack}>← <span>Kembali ke semua desain</span></button>
      <div className="detail-page-grid">
        <div className="detail-gallery">
          <img src={design.previewImageUrl} alt={`Preview ${design.title}`} />
          <span className="detail-image-caption">DESAIN DIGITAL · EDIT DI CANVA</span>
        </div>
        <section className="detail-page-info">
          <div className="eyebrow">{design.category}</div>
          <h1>{design.title}</h1>
          <div className="detail-page-price">{formatPrice(design.price)}</div>
          <div className="detail-separator" />
          <h2>Tentang desain ini</h2>
          <p className="detail-description">{design.description}</p>
          <div className="detail-points">
            <span><Icon name="check" size={16} /> File digital, akses setelah pembayaran</span>
            <span><Icon name="check" size={16} /> Bisa diedit langsung di Canva</span>
            <span><Icon name="check" size={16} /> Bayar aman melalui Midtrans</span>
          </div>
          <button className="primary-button detail-buy-button" type="button" onClick={() => onBuy(design)}>
            Beli sekarang <Icon name="arrow" size={18} />
          </button>
          <button className="outline-button detail-cart-button" type="button" onClick={() => onAdd(design)}>
            <Icon name="bag" size={17} /> Tambahkan ke troli
          </button>
          <p className="detail-help">Ingin membeli beberapa desain? Tambahkan semuanya ke troli, lalu checkout sekaligus.</p>
        </section>
      </div>
    </main>
  )
}

function App() {
  const navigate = useNavigate()
  const { slug } = useParams()
  const [designs, setDesigns] = useState([])
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [token, setToken] = useState(() => localStorage.getItem('toko-token') || '')
  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [accountOpen, setAccountOpen] = useState(false)
  const [orders, setOrders] = useState([])
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [detailDesign, setDetailDesign] = useState(null)
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminDesigns, setAdminDesigns] = useState([])
  const [editingId, setEditingId] = useState('')
  const [designForm, setDesignForm] = useState(EMPTY_FORM)
  const [checkoutPhone, setCheckoutPhone] = useState('')
  const [busy, setBusy] = useState(false)

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ page: String(page), limit: '12' })
    if (activeCategory) params.set('category', activeCategory)
    if (search) params.set('q', search)

    try {
      const [catalog, categoryList] = await Promise.all([
        api(`/designs?${params}`),
        api('/designs/categories'),
      ])
      setDesigns((current) => page > 1 ? [...current, ...catalog.data] : catalog.data)
      setTotal(catalog.total)
      setCategories(categoryList)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [activeCategory, page, search])

  useEffect(() => {
    if (slug) return undefined
    const timer = window.setTimeout(loadCatalog, 220)
    return () => window.clearTimeout(timer)
  }, [loadCatalog, slug])

  useEffect(() => {
    if (!slug) return undefined

    let active = true
    api(`/designs/${encodeURIComponent(slug)}`)
      .then((design) => {
        if (active) setDetailDesign(design)
      })
      .catch((requestError) => {
        if (active) {
          setDetailDesign(null)
          setError(requestError.message)
        }
      })

    return () => { active = false }
  }, [slug])

  useEffect(() => {
    if (!token) return
    api('/auth/me', { token })
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('toko-token')
        setToken('')
        setUser(null)
      })
  }, [token])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 3500)
    return () => window.clearTimeout(timer)
  }, [notice])

  const cartTotal = useMemo(() => cart.reduce((sum, design) => sum + design.price, 0), [cart])

  async function refreshFirstCatalogPage() {
    const [catalog, categoryList] = await Promise.all([
      api('/designs?page=1&limit=12'),
      api('/designs/categories'),
    ])
    setDesigns(catalog.data)
    setTotal(catalog.total)
    setCategories(categoryList)
    setActiveCategory('')
    setSearch('')
    setSearchInput('')
    setPage(1)
  }

  async function submitAuth(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const formData = new FormData(event.currentTarget)
    const credentials = {
      email: formData.get('email'),
      password: formData.get('password'),
    }
    if (authMode === 'register') credentials.username = formData.get('username')

    try {
      if (authMode === 'register') await api('/auth/register', { method: 'POST', body: JSON.stringify(credentials) })
      const result = await api('/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
      localStorage.setItem('toko-token', result.token)
      setToken(result.token)
      setAuthOpen(false)
      setNotice(authMode === 'register' ? 'Akun berhasil dibuat. Selamat datang!' : 'Berhasil masuk.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  function addToCart(design) {
    setCart((current) => current.some((item) => item._id === design._id) ? current : [...current, design])
    setNotice(cart.some((item) => item._id === design._id) ? 'Desain sudah ada di keranjang.' : 'Desain ditambahkan ke keranjang.')
  }

  function openDesign(design) {
    setDetailDesign(design)
    setError('')
    navigate(`/design/${encodeURIComponent(design.slug)}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function buyDesignNow(design) {
    setCart((current) => current.some((item) => item._id === design._id) ? current : [...current, design])
    setError('')
    setCartOpen(true)
  }

  function openCatalogSection(id) {
    if (slug) navigate('/')
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 0)
  }

  function removeFromCart(id) {
    setCart((current) => current.filter((item) => item._id !== id))
  }

  async function startCheckout() {
    if (!token || !user) {
      setCartOpen(false)
      setAuthMode('login')
      setAuthOpen(true)
      setNotice('Masuk atau buat akun sebelum melanjutkan checkout.')
      return
    }
    if (!user.email) {
      setError('Akun ini belum memiliki alamat email. Silakan buat akun menggunakan email yang valid.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await api('/purchases', {
        token,
        method: 'POST',
        body: JSON.stringify({
          designIds: cart.map((design) => design._id),
          phone: checkoutPhone,
        }),
      })
      window.location.assign(result.redirectUrl)
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  async function openAccount() {
    setAccountOpen(true)
    setOrders([])
    try {
      setOrders(await api('/purchases', { token }))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function downloadDesign(orderId, designId) {
    try {
      const result = await api(`/purchases/${encodeURIComponent(orderId)}/download/${designId}`, { token })
      window.location.assign(result.url)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function openAdmin() {
    setError('')
    try {
      setAdminDesigns(await api('/admin/designs', { token }))
      setAdminOpen(true)
      setEditingId('')
      setDesignForm(EMPTY_FORM)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function editDesign(design) {
    setEditingId(design._id)
    setDesignForm({
      title: design.title,
      slug: design.slug,
      description: design.description,
      category: design.category,
      price: String(design.price),
      previewImageUrl: design.previewImageUrl,
      deliveryUrl: design.deliveryUrl,
      isActive: design.isActive,
    })
  }

  async function saveDesign(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const payload = {
      ...designForm,
      price: Number(designForm.price),
      isActive: designForm.isActive ?? true,
    }
    try {
      await api(editingId ? `/admin/designs/${editingId}` : '/admin/designs', {
        token,
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setAdminDesigns(await api('/admin/designs', { token }))
      setDesignForm(EMPTY_FORM)
      setEditingId('')
      await refreshFirstCatalogPage()
      setNotice(editingId ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function archiveDesign(design) {
    if (!window.confirm(`Sembunyikan "${design.title}" dari katalog?`)) return
    try {
      await api(`/admin/designs/${design._id}`, { token, method: 'DELETE' })
      setAdminDesigns(await api('/admin/designs', { token }))
      await refreshFirstCatalogPage()
      setNotice('Produk disembunyikan dari katalog.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function logout() {
    localStorage.removeItem('toko-token')
    setToken('')
    setUser(null)
    setAccountOpen(false)
    setAdminOpen(false)
    setNotice('Anda sudah keluar.')
  }

  return (
    <div className="store-shell">
      <div className="announcement">
        <Icon name="spark" size={16} />
        <span>Desain siap pakai, tinggal edit dan bikin karyamu.</span>
        <span className="announcement-link">DIGITAL GOODS · INSTANT ACCESS</span>
      </div>

      <header className="site-header">
        <a className="brand" href="/" onClick={(event) => { event.preventDefault(); navigate('/') }} aria-label="Ruang Reka beranda">
          <span className="brand-mark">rr<span>.</span></span>
          <span className="brand-name">ruang<span>reka</span></span>
        </a>
        <nav className="main-nav" aria-label="Navigasi utama">
          <button type="button" onClick={() => openCatalogSection('koleksi')}>Semua desain</button>
          <button type="button" onClick={() => openCatalogSection('tentang')}>Tentang</button>
        </nav>
        <div className="header-actions">
          <label className="search-field header-search-field">
            <Icon name="search" size={18} />
            <input
              value={searchInput}
              onChange={(event) => {
                const value = event.target.value
                setSearchInput(value)
                setSearch(value)
                setPage(1)
                if (slug) navigate('/')
              }}
              placeholder="Cari desain..."
              aria-label="Cari desain"
            />
            {searchInput && <button type="button" onClick={() => { setSearchInput(''); setSearch(''); setPage(1) }} aria-label="Hapus pencarian"><Icon name="close" size={16} /></button>}
          </label>
          {user?.role === 'admin' && (
            <button className="admin-shortcut" type="button" onClick={openAdmin}>Kelola produk</button>
          )}
          {user ? (
            <button className="account-button" type="button" onClick={openAccount} title="Akun dan pesanan">
              <span className="avatar">{(user.username || user.email)?.slice(0, 1).toUpperCase()}</span>
              <span className="account-name">{user.username}</span>
            </button>
          ) : (
            <button className="icon-button header-user" type="button" onClick={() => { setAuthMode('login'); setAuthOpen(true) }} aria-label="Masuk">
              <Icon name="user" />
            </button>
          )}
          <button className="cart-button" type="button" onClick={() => setCartOpen(true)} aria-label={`Troli, ${cart.length} item`}>
            <Icon name="bag" />
            <span>Troli</span>
            <b>{cart.length}</b>
          </button>
        </div>
      </header>

      {slug ? (
        <DesignDetailPage
          design={detailDesign}
          loading={Boolean(slug && detailDesign?.slug !== slug && !error)}
          error={error}
          onBack={() => navigate('/')}
          onAdd={addToCart}
          onBuy={buyDesignNow}
        />
      ) : (
        <main className="catalog-page">
          <section className="store-banner">
            <div className="banner-texture" />
            <div className="banner-mini-art">
              <span className="mini-sun" />
              <span className="mini-poster poster-left">YOUR<br />IDEA<br />HERE</span>
              <span className="mini-poster poster-right">MAKE IT<br /><b>memorable.</b></span>
            </div>
            <div className="banner-copy">
              <span className="banner-kicker">RUANG REKA · DIGITAL DESIGN SHOP</span>
              <h1>Desain keren,<br /><em>tinggal kamu edit.</em></h1>
              <p>Template Canva pilihan untuk ide-ide yang layak tampil beda.</p>
            </div>
            <span className="banner-seal">EDITABLE<br />IN CANVA ✳</span>
          </section>

          <section className="shop-profile">
            <span className="profile-logo">rr<span>.</span></span>
            <div className="profile-copy"><b>@ruangreka</b><span>Template desain digital · Instant access</span></div>
            <span className="profile-note"><Icon name="spark" size={15} /> Dibuat dengan hati</span>
          </section>

          <div className="shop-promo">
            <span className="promo-mark">✳</span>
            <span><b>Temukan desain favoritmu</b><small>Pilih satu atau kumpulkan beberapa desain ke troli.</small></span>
            <button type="button" onClick={() => setCartOpen(true)}>Lihat troli <Icon name="arrow" size={16} /></button>
          </div>

          <section className="collection-section" id="koleksi">
            <div className="section-heading">
              <div>
                <div className="eyebrow">KOLEKSI RUANG REKA</div>
                <h2>Semua <em>desain.</em></h2>
                <p>Pilih desain untuk melihat detail, harga, dan cara membeli.</p>
              </div>
            </div>

            <div className="filter-row">
              <div className="category-list">
                <button className={!activeCategory ? 'category-chip active' : 'category-chip'} type="button" onClick={() => { setActiveCategory(''); setPage(1) }}>Semua</button>
                {categories.map((category) => (
                  <button className={activeCategory === category ? 'category-chip active' : 'category-chip'} type="button" key={category} onClick={() => { setActiveCategory(category); setPage(1) }}>{category}</button>
                ))}
              </div>
              <span className="result-count">{total} desain</span>
            </div>

            {error && <div className="error-banner" role="alert"><span>{error}</span><button type="button" onClick={loadCatalog}>Coba lagi</button></div>}

            {loading ? (
              <div className="product-grid">
                {Array.from({ length: 8 }, (_, index) => <div className="skeleton-card" key={index}><div /><span /><span /></div>)}
              </div>
            ) : designs.length ? (
              <div className="product-grid">
                {designs.map((design) => <DesignCard key={design._id} design={design} onSelect={openDesign} onAdd={addToCart} />)}
              </div>
            ) : !error ? (
              <div className="empty-state"><span>✳</span><h3>Belum ada desain di sini.</h3><p>Coba kategori lain atau kembali lagi nanti.</p></div>
            ) : null}

            {total > page * 12 && <button className="outline-button load-more" type="button" onClick={() => setPage((current) => current + 1)}>Lihat desain lainnya <Icon name="arrow" size={17} /></button>}
          </section>

          <section className="about-strip" id="tentang">
            <div className="about-symbol">rr<span>.</span></div>
            <div><div className="eyebrow">A LITTLE ABOUT US</div><h2>Desain yang bikin <em>cerita jadi nyata.</em></h2></div>
            <p>Ruang Reka adalah tempat kecil untuk ide-ide besar. Kami percaya desain yang baik seharusnya terasa personal, mudah digunakan, dan bikin proses kreatif jadi menyenangkan.</p>
          </section>
        </main>
      )}

      <footer className="site-footer">
        <a className="brand footer-brand" href="/" onClick={(event) => { event.preventDefault(); navigate('/') }}><span className="brand-mark">rr<span>.</span></span><span className="brand-name">ruang<span>reka</span></span></a>
        <span>Desain yang baik dimulai dari ide yang baik. © {new Date().getFullYear()} Ruang Reka</span>
        <a href="#koleksi">Kembali ke atas ↑</a>
      </footer>

      {notice && <div className="toast" role="status"><Icon name="check" size={18} />{notice}</div>}

      {authOpen && (
        <Modal title={authMode === 'login' ? 'Senang melihatmu lagi.' : 'Mulai cerita baru.'} onClose={() => setAuthOpen(false)}>
          <p className="modal-subtitle">{authMode === 'login' ? 'Masuk untuk checkout dan melihat koleksimu.' : 'Buat akun untuk menyimpan dan membeli desain.'}</p>
          <form className="stack-form" onSubmit={submitAuth}>
            {authMode === 'register' && <label>Nama pengguna<input name="username" required minLength="3" maxLength="30" autoComplete="username" placeholder="contoh: pembeli1" /></label>}
            <label>Email<input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" /></label>
            <label>Password<input name="password" required minLength="8" type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} placeholder="Minimal 8 karakter" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button full-button" type="submit" disabled={busy}>{busy ? 'Memproses...' : authMode === 'login' ? 'Masuk' : 'Buat akun'} <Icon name="arrow" size={18} /></button>
          </form>
          <p className="switch-auth">{authMode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'} <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError('') }}>{authMode === 'login' ? 'Daftar' : 'Masuk'}</button></p>
        </Modal>
      )}

      {cartOpen && (
        <Modal title={`Keranjang kamu (${cart.length})`} onClose={() => setCartOpen(false)}>
          {cart.length ? (
            <>
              <div className="cart-items">
                {cart.map((design) => (
                  <div className="cart-item" key={design._id}>
                    <img src={design.previewImageUrl} alt="" />
                    <div><b>{design.title}</b><span>{formatPrice(design.price)}</span></div>
                    <button className="icon-button subtle-button" type="button" onClick={() => removeFromCart(design._id)} aria-label={`Hapus ${design.title}`}><Icon name="trash" size={17} /></button>
                  </div>
                ))}
              </div>
              <div className="cart-total"><span>Total</span><strong>{formatPrice(cartTotal)}</strong></div>
              <div className="stack-form checkout-fields">
                <label>Email penerima desain<input type="email" readOnly value={user?.email || ''} placeholder="Masuk untuk melihat email akun" /></label>
                <label>Nomor telepon <span className="optional">(opsional)</span><input type="tel" value={checkoutPhone} onChange={(event) => setCheckoutPhone(event.target.value)} placeholder="08xxxxxxxxxx" /></label>
              </div>
              {error && <p className="form-error">{error}</p>}
              <button className="primary-button full-button" type="button" onClick={startCheckout} disabled={busy}>{busy ? 'Menyiapkan pembayaran...' : user ? 'Lanjut ke pembayaran' : 'Masuk untuk checkout'} <Icon name="arrow" size={18} /></button>
              <p className="secure-note">Pembayaran aman diproses oleh Midtrans.</p>
            </>
          ) : (
            <div className="empty-cart"><span>♡</span><h3>Keranjangmu masih kosong.</h3><p>Temukan desain yang bikin kamu jatuh hati.</p><button className="primary-button" type="button" onClick={() => setCartOpen(false)}>Lihat koleksi</button></div>
          )}
        </Modal>
      )}

      {accountOpen && (
        <Modal title={`Hai, ${user?.username || 'teman'}!`} onClose={() => setAccountOpen(false)} wide>
          <div className="account-toolbar"><p>{user?.email} · Riwayat transaksi dan desain yang sudah kamu beli.</p><button className="outline-button" type="button" onClick={logout}><Icon name="logout" size={16} /> Keluar</button></div>
          {orders.length ? (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="order-card" key={order.orderId}>
                  <div className="order-heading"><div><span className="order-label">ORDER</span><b>{order.orderId}</b></div><span className={`status-pill status-${order.paymentStatus}`}>{order.paymentStatus}</span></div>
                  <div className="order-products">{order.items.map((item) => (
                    <div className="order-product" key={item.designId}>
                      <span>{item.title}<small>{formatPrice(item.unitPrice)}</small></span>
                      {order.paymentStatus === 'paid' && <button className="text-button" type="button" onClick={() => downloadDesign(order.orderId, item.designId)}>Ambil desain <Icon name="arrow" size={15} /></button>}
                    </div>
                  ))}</div>
                  <div className="order-total">Total <strong>{formatPrice(order.totalAmount)}</strong></div>
                </article>
              ))}
            </div>
          ) : <div className="empty-state compact-empty"><span>✳</span><h3>Belum ada transaksi.</h3><p>Desain yang kamu beli akan muncul di sini.</p></div>}
        </Modal>
      )}

      {adminOpen && (
        <Modal title="Kelola koleksi" onClose={() => setAdminOpen(false)} wide>
          <div className="admin-layout">
            <form className="stack-form admin-form" onSubmit={saveDesign}>
              <h3>{editingId ? 'Edit desain' : 'Tambah desain baru'}</h3>
              <label>Nama desain<input required value={designForm.title} onChange={(event) => setDesignForm({ ...designForm, title: event.target.value })} placeholder="Contoh: Template feed minimalis" /></label>
              <label>Slug URL<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={designForm.slug} onChange={(event) => setDesignForm({ ...designForm, slug: event.target.value })} placeholder="template-feed-minimalis" /></label>
              <label>Kategori<input required value={designForm.category} onChange={(event) => setDesignForm({ ...designForm, category: event.target.value })} placeholder="Media Sosial" /></label>
              <label>Harga (Rupiah)<input required type="number" min="1" step="1" value={designForm.price} onChange={(event) => setDesignForm({ ...designForm, price: event.target.value })} placeholder="25000" /></label>
              <label>URL gambar preview<input required type="url" value={designForm.previewImageUrl} onChange={(event) => setDesignForm({ ...designForm, previewImageUrl: event.target.value })} placeholder="https://..." /></label>
              <label>URL file / Canva<input required type="url" value={designForm.deliveryUrl} onChange={(event) => setDesignForm({ ...designForm, deliveryUrl: event.target.value })} placeholder="https://..." /></label>
              <label>Deskripsi<textarea required rows="3" value={designForm.description} onChange={(event) => setDesignForm({ ...designForm, description: event.target.value })} placeholder="Ceritakan tentang desain ini..." /></label>
              {editingId && <label className="checkbox-label"><input type="checkbox" checked={designForm.isActive !== false} onChange={(event) => setDesignForm({ ...designForm, isActive: event.target.checked })} /> Tampilkan di katalog</label>}
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="form-actions"><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Menyimpan...' : editingId ? 'Simpan perubahan' : 'Tambah produk'}</button>{editingId && <button className="outline-button" type="button" onClick={() => { setEditingId(''); setDesignForm(EMPTY_FORM) }}>Batal</button>}</div>
            </form>
            <div className="admin-products">
              <div className="admin-products-heading"><h3>Semua desain</h3><span>{adminDesigns.length} produk</span></div>
              {adminDesigns.map((design) => (
                <div className={`admin-product${design.isActive ? '' : ' inactive'}`} key={design._id}>
                  <img src={design.previewImageUrl} alt="" />
                  <div className="admin-product-copy"><b>{design.title}</b><span>{formatPrice(design.price)} · {design.category}</span><small>{design.isActive ? 'Tampil di katalog' : 'Disembunyikan'}</small></div>
                  <button className="outline-button compact-button" type="button" onClick={() => editDesign(design)}>Edit</button>
                  {design.isActive && <button className="icon-button subtle-button" type="button" onClick={() => archiveDesign(design)} aria-label={`Sembunyikan ${design.title}`}><Icon name="trash" size={16} /></button>}
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default App
