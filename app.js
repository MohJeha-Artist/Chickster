// app.js

// --- 1. CONFIGURATION ---
const RESTAURANT_PHONE = "96179366154"; // WhatsApp Number
const CURRENCY = "L.L";

let menu = [];

let cart = {}; // Store quantities by item ID
let activeCategory = 'all';
let searchQuery = '';
let heroSwiper, featuredSwiper;

// Helper to format currency numbers with full thousand notation (e.g., 1,100,000 L.L)
function formatMoney(amount) {
    if (!amount || amount === 0) return 'عند الطلب';
    return amount.toLocaleString('en-US') + ' L.L';
}

// --- 2. INITIALIZATION ---
document.addEventListener('DOMContentLoaded', async () => {
    // Init Hero Slider
    heroSwiper = new Swiper('.hero-swiper', { 
        slidesPerView: 1, 
        spaceBetween: 20, 
        loop: true, 
        autoplay: { delay: 4000, disableOnInteraction: false },
        pagination: { el: '.swiper-pagination', clickable: true }
    });

    // Fetch menu items from menu.json dynamically (with cache-busting)
    try {
        const response = await fetch(`./menu.json?t=${new Date().getTime()}`);
        if (response.ok) {
            menu = await response.json();
        }
    } catch (e) {
        console.error('Error loading menu.json:', e);
    }

    // Render Featured Slider & Initial Menu
    renderFeaturedSlider();
    renderMenu('all');

    // Category Chips Click Event Listener
    const chipsContainer = document.getElementById('category-chips');
    if (chipsContainer) {
        chipsContainer.addEventListener('click', (e) => {
            const chip = e.target.closest('.chip');
            if (!chip) return;
            
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeCategory = chip.dataset.filter;
            
            const categoryTitleEl = document.getElementById('current-category-title');
            if (categoryTitleEl) {
                const categoryNames = {
                    'all': 'جميع الأصناف',
                    'sandwiches': '🍔 ساندويشات',
                    'meals': '🍟 الوجبات والكومبو',
                    'appetizers': '🥗 المقبلات والبطاطا',
                    'drinks': '🥤 المشروبات'
                };
                categoryTitleEl.innerText = categoryNames[activeCategory] || 'قائمة الطعام';
            }
            
            renderMenu(activeCategory);
        });
    }

    // Mobile Search Bar Toggle
    const searchToggleBtn = document.getElementById('search-toggle-btn');
    const searchContainer = document.getElementById('search-container');
    if (searchToggleBtn && searchContainer) {
        searchToggleBtn.addEventListener('click', () => {
            searchContainer.classList.toggle('mobile-open');
            if (searchContainer.classList.contains('mobile-open')) {
                document.getElementById('search-input').focus();
            }
        });
    }

    // Real-time Search Filter
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            if (clearSearchBtn) {
                clearSearchBtn.style.display = searchQuery.length > 0 ? 'flex' : 'none';
            }
            renderMenu(activeCategory);
        });
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            searchQuery = '';
            clearSearchBtn.style.display = 'none';
            renderMenu(activeCategory);
        });
    }

    // Customer Info Live Receipt Update
    const nameInput = document.getElementById('customer-name');
    const addressInput = document.getElementById('customer-address');

    const notesInput = document.getElementById('customer-notes');

    if (nameInput) {
        nameInput.addEventListener('input', (e) => {
            const receiptName = document.getElementById('receipt-customer-name');
            if (receiptName) {
                receiptName.innerText = e.target.value.trim() || 'غير محدد';
            }
        });
    }

    if (addressInput) {
        addressInput.addEventListener('input', (e) => {
            const receiptLoc = document.getElementById('receipt-customer-location');
            if (receiptLoc) {
                receiptLoc.innerText = e.target.value.trim() || 'غير محدد';
            }
        });
    }

    if (notesInput) {
        notesInput.addEventListener('input', (e) => {
            const receiptNotes = document.getElementById('receipt-customer-notes');
            if (receiptNotes) {
                receiptNotes.innerText = e.target.value.trim() || 'لا يوجد';
            }
        });
    }

    // Load Cart from LocalStorage if available
    try {
        const savedCart = localStorage.getItem('cluck_co_cart');
        if (savedCart) {
            cart = JSON.parse(savedCart);
            updateCartUI();
        }
    } catch (err) {
        console.warn('LocalStorage error:', err);
    }
});

// Save cart helper
function saveCartState() {
    try {
        localStorage.setItem('cluck_co_cart', JSON.stringify(cart));
    } catch (e) {}
}

// --- 3. RENDER FEATURED SLIDER ---
function renderFeaturedSlider() {
    const wrapper = document.getElementById('featured-items-wrapper');
    if (!wrapper) return;

    const featuredItems = menu.filter(item => item.popular || item.isNew);
    wrapper.innerHTML = featuredItems.map(item => {
        const qty = cart[item.id] || 0;
        const badgeHTML = item.isNew 
            ? '<span class="featured-badge badge-new"><i class="fa-solid fa-fire"></i> جديد</span>' 
            : '<span class="featured-badge"><i class="fa-solid fa-star glowing-star"></i> الأكثر طلباً</span>';
            
        return `
            <div class="swiper-slide">
                <div class="featured-card" onclick="openProductModal(${item.id})">
                    <div class="featured-img-wrap">
                        ${badgeHTML}
                        <img src="${item.img}" alt="${item.name}" loading="lazy">
                    </div>
                    <div class="featured-info">
                        <h4 class="featured-title">${item.name}</h4>
                        <div class="featured-bottom">
                            <span class="featured-price">${formatMoney(item.price)}</span>
                            <button class="featured-add-btn" onclick="event.stopPropagation(); updateCart(${item.id}, 1)">
                                <i class="fa-solid ${qty > 0 ? 'fa-check' : 'fa-plus'}"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Init Featured Swiper
    featuredSwiper = new Swiper('.featured-swiper', {
        slidesPerView: 1.25,
        spaceBetween: 16,
        navigation: {
            nextEl: '#featured-next',
            prevEl: '#featured-prev',
        },
        breakpoints: {
            480: { slidesPerView: 1.8, spaceBetween: 16 },
            768: { slidesPerView: 2.8, spaceBetween: 20 },
            1024: { slidesPerView: 3.5, spaceBetween: 24 }
        }
    });
}

// --- 4. CORE MENU RENDERER ---
function renderMenu(filterCategory) {
    const grid = document.getElementById('menu-grid');
    if (!grid) return;

    let filtered = filterCategory === 'all' 
        ? menu 
        : menu.filter(item => item.category === filterCategory);

    // Apply Search Filter if any
    if (searchQuery) {
        filtered = filtered.filter(item => 
            item.name.toLowerCase().includes(searchQuery) || 
            item.desc.toLowerCase().includes(searchQuery)
        );
    }

    const itemCountLabel = document.getElementById('menu-item-count');
    if (itemCountLabel) {
        itemCountLabel.innerText = `${filtered.length} صنف`;
    }

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fa-solid fa-utensils"></i></div>
                <h3>لم يتم العثور على أطباق</h3>
                <p>جرب البحث بكلمات أخرى أو تصفح الأقسام المختلفة.</p>
                <button class="empty-action-btn" onclick="resetFilters()">عرض جميع الأصناف</button>
            </div>
        `;
        return;
    }

    const categoryNames = {
        'sandwiches': '🍔 الساندويشات',
        'meals': '🍟 الوجبات والكومبو',
        'appetizers': '🥗 المقبلات والبطاطا',
        'drinks': '🥤 المشروبات'
    };

    if (filterCategory === 'all' && !searchQuery) {
        // Group by category order
        const categoriesOrder = ['sandwiches', 'meals', 'appetizers', 'drinks'];
        let fullHTML = '';

        categoriesOrder.forEach((catKey, index) => {
            const catItems = menu.filter(item => item.category === catKey);
            if (catItems.length === 0) return;

            const dividerHTML = index > 0 ? `<div class="category-divider-line"></div>` : '';
            
            const cardsHTML = catItems.map(item => createProductCardHTML(item)).join('');

            fullHTML += `
                ${dividerHTML}
                <div class="category-group-header">
                    <h4>${categoryNames[catKey] || catKey}</h4>
                    <span class="category-group-count">${catItems.length} أصناف</span>
                </div>
                <div class="category-products-grid">
                    ${cardsHTML}
                </div>
            `;
        });

        grid.innerHTML = fullHTML;
    } else {
        grid.innerHTML = `<div class="category-products-grid">${filtered.map(item => createProductCardHTML(item)).join('')}</div>`;
    }
}

// Helper to generate product card HTML
function createProductCardHTML(item) {
    const qty = cart[item.id] || 0;
    const badgeHTML = item.isNew 
        ? '<div class="badge-popular badge-new"><i class="fa-solid fa-fire"></i> جديد</div>' 
        : (item.popular ? '<div class="badge-popular"><i class="fa-solid fa-star glowing-star"></i> مميز</div>' : '');
    
    return `
        <div class="product-card" onclick="openProductModal(${item.id})">
            <div class="product-img">
                ${badgeHTML}
                <img src="${item.img}" alt="${item.name}" loading="lazy">
            </div>
            <div class="product-info">
                <div>
                    <div class="product-header-row">
                        <h3 class="product-title">${item.name}</h3>
                    </div>
                    <p class="product-desc">${item.desc}</p>
                </div>
                <div class="product-bottom">
                    <span class="price">${formatMoney(item.price)}</span>
                    
                    <div onclick="event.stopPropagation()">
                        ${qty === 0 
                            ? `<button class="add-btn" aria-label="أضف للطلب" onclick="updateCart(${item.id}, 1)">
                                <i class="fa-solid fa-plus"></i> إضافة
                               </button>`
                            : `<div class="qty-controls active">
                                <button class="qty-btn" aria-label="إنقاص" onclick="updateCart(${item.id}, -1)"><i class="fa-solid fa-minus"></i></button>
                                <span class="qty-value">${qty}</span>
                                <button class="qty-btn" aria-label="زيادة" onclick="updateCart(${item.id}, 1)"><i class="fa-solid fa-plus"></i></button>
                               </div>`
                        }
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Reset filters helper
function resetFilters() {
    searchQuery = '';
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    const clearSearchBtn = document.getElementById('clear-search');
    if (clearSearchBtn) clearSearchBtn.style.display = 'none';

    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    const allChip = document.querySelector('.chip[data-filter="all"]');
    if (allChip) allChip.classList.add('active');
    activeCategory = 'all';
    
    const categoryTitleEl = document.getElementById('current-category-title');
    if (categoryTitleEl) categoryTitleEl.innerText = 'جميع الأصناف';

    renderMenu('all');
}

// Filter and scroll from hero banner CTAs
function filterAndScroll(category) {
    const chip = document.querySelector(`.chip[data-filter="${category}"]`);
    if (chip) chip.click();
    
    const menuSection = document.querySelector('.categories-wrapper');
    if (menuSection) {
        menuSection.scrollIntoView({ behavior: 'smooth' });
    }
}

// --- 5. CART & QUANTITY MANAGEMENT ---
function updateCart(id, change) {
    if (!cart[id]) cart[id] = 0;
    cart[id] += change;
    if (cart[id] <= 0) delete cart[id];
    
    saveCartState();
    updateCartUI();
    
    // Refresh current views
    renderMenu(activeCategory);
    renderFeaturedSlider();
    if (document.getElementById('cart-sheet').classList.contains('active')) {
        renderCartSheet();
    }
}

// Update the Floating Cart, Header Badge & Sheet Totals
function updateCartUI() {
    const floatingCart = document.getElementById('floating-cart');
    let totalItems = 0;
    let totalPrice = 0;

    for (const [id, qty] of Object.entries(cart)) {
        const item = menu.find(m => m.id == id);
        if (item) {
            totalItems += qty;
            totalPrice += item.price * qty;
        }
    }

    const formattedPrice = formatMoney(totalPrice);

    // Update floating & header badges
    const countBadge = document.getElementById('cart-count-badge');
    const headerCountBadge = document.getElementById('header-cart-count');
    const totalBadge = document.getElementById('cart-total-badge');
    const checkoutTotalDisplay = document.getElementById('checkout-total-display');
    const receiptSubtotal = document.getElementById('receipt-subtotal');
    const receiptTotal = document.getElementById('receipt-total');
    const cartSummaryText = document.getElementById('cart-summary-text');

    if (countBadge) countBadge.innerText = totalItems;
    if (headerCountBadge) headerCountBadge.innerText = totalItems;
    if (totalBadge) totalBadge.innerText = formattedPrice;
    if (checkoutTotalDisplay) checkoutTotalDisplay.innerText = formattedPrice;
    if (receiptSubtotal) receiptSubtotal.innerText = formattedPrice;
    if (receiptTotal) receiptTotal.innerText = formattedPrice;
    if (cartSummaryText) cartSummaryText.innerText = `${totalItems} أصناف مختارة`;

    if (totalItems > 0) {
        if (floatingCart) floatingCart.classList.add('visible');
    } else {
        if (floatingCart) floatingCart.classList.remove('visible');
    }
}

// --- 6. MODAL & BOTTOM SHEET CONTROLS ---
window.toggleCart = function(show) {
    const overlay = document.getElementById('overlay');
    const cartSheet = document.getElementById('cart-sheet');
    
    if (show) {
        closeProductModal();
        overlay.classList.add('active');
        cartSheet.classList.add('active');
        renderCartSheet();
    } else {
        cartSheet.classList.remove('active');
        overlay.classList.remove('active');
    }
}

window.closeAllModals = function() {
    toggleCart(false);
    closeProductModal();
}

// Render the items inside the Bottom Sheet (Receipt View)
window.renderCartSheet = function() {
    const container = document.getElementById('cart-items-container');
    if (!container) return;

    // Sync receipt customer info
    const nameInput = document.getElementById('customer-name');
    const addressInput = document.getElementById('customer-address');
    const notesInput = document.getElementById('customer-notes');
    const receiptName = document.getElementById('receipt-customer-name');
    const receiptLoc = document.getElementById('receipt-customer-location');
    const receiptNotes = document.getElementById('receipt-customer-notes');

    if (receiptName) receiptName.innerText = (nameInput && nameInput.value.trim()) ? nameInput.value.trim() : 'غير محدد';
    if (receiptLoc) receiptLoc.innerText = (addressInput && addressInput.value.trim()) ? addressInput.value.trim() : 'غير محدد';
    if (receiptNotes) receiptNotes.innerText = (notesInput && notesInput.value.trim()) ? notesInput.value.trim() : 'لا يوجد';

    const entries = Object.entries(cart);

    if (entries.length === 0) {
        container.innerHTML = `
            <div class="cart-empty-state">
                <i class="fa-solid fa-basket-shopping"></i>
                <p>سلتك فارغة حالياً</p>
                <button onclick="toggleCart(false)">تصفح المنيو</button>
            </div>
        `;
        return;
    }

    container.innerHTML = entries.map(([id, qty]) => {
        const item = menu.find(m => m.id == id);
        if (!item) return '';
        const itemTotal = formatMoney(item.price * qty);

        return `
            <div class="cart-item">
                <img src="${item.img}" alt="${item.name}" class="cart-item-img">
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">${formatMoney(item.price)}</div>
                    <button class="remove-item-btn" onclick="updateCart(${item.id}, -${qty})">
                        <i class="fa-solid fa-trash-can"></i> حذف
                    </button>
                </div>
                <div class="cart-item-actions">
                    <div class="qty-controls active">
                        <button class="qty-btn" onclick="updateCart(${item.id}, -1)"><i class="fa-solid fa-minus"></i></button>
                        <span class="qty-value">${qty}</span>
                        <button class="qty-btn" onclick="updateCart(${item.id}, 1)"><i class="fa-solid fa-plus"></i></button>
                    </div>
                    <div class="cart-item-subtotal">${itemTotal}</div>
                </div>
            </div>
        `;
    }).join('');
}

// --- 7. PRODUCT DETAILS MODAL ---
window.openProductModal = function(id) {
    const item = menu.find(m => m.id === id);
    if (!item) return;

    const modal = document.getElementById('product-modal');
    const overlay = document.getElementById('overlay');
    const content = document.getElementById('modal-content');
    const qty = cart[item.id] || 1;

    const badgeHTML = item.isNew 
        ? '<span class="modal-badge badge-new"><i class="fa-solid fa-fire"></i> جديد</span>' 
        : (item.popular ? '<span class="modal-badge"><i class="fa-solid fa-star glowing-star"></i> الأكثر طلباً</span>' : '');

    content.innerHTML = `
        <div class="modal-img-container">
            <img src="${item.img}" alt="${item.name}">
            ${badgeHTML}
        </div>
        <div class="modal-body">
            <div class="modal-title-row">
                <h2>${item.name}</h2>
                <div class="modal-price">${formatMoney(item.price)}</div>
            </div>
            <p class="modal-description">${item.desc}</p>

            ${item.ingredients && item.ingredients.length ? `
                <div class="modal-section">
                    <h4>المكونات</h4>
                    <div class="ingredients-list">
                        ${item.ingredients.map(ing => `<span class="ingredient-tag"><i class="fa-solid fa-circle-check"></i> ${ing}</span>`).join('')}
                    </div>
                </div>
            ` : ''}

            ${item.extras && item.extras.length ? `
                <div class="modal-section">
                    <h4>تخصيص الطلب</h4>
                    <div class="extras-list">
                        ${item.extras.map((extra, idx) => `
                            <label class="extra-option">
                                <input type="checkbox" id="extra-${idx}">
                                <span>${extra}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            <div class="modal-footer-actions">
                <div class="modal-qty-selector">
                    <button class="modal-qty-btn" onclick="adjustModalQty(-1)"><i class="fa-solid fa-minus"></i></button>
                    <span class="modal-qty-value" id="modal-qty-val">${qty}</span>
                    <button class="modal-qty-btn" onclick="adjustModalQty(1)"><i class="fa-solid fa-plus"></i></button>
                </div>
                <button class="modal-add-btn" onclick="addModalItemToCart(${item.id})">
                    <span>إضافة للطلب</span>
                    <span id="modal-add-price">${formatMoney(item.price * qty)}</span>
                </button>
            </div>
        </div>
    `;

    modal.dataset.itemId = item.id;
    modal.dataset.currentQty = qty;
    overlay.classList.add('active');
    modal.classList.add('active');
}

window.closeProductModal = function() {
    const modal = document.getElementById('product-modal');
    const overlay = document.getElementById('overlay');
    if (modal) modal.classList.remove('active');
    if (overlay && !document.getElementById('cart-sheet').classList.contains('active')) {
        overlay.classList.remove('active');
    }
}

window.adjustModalQty = function(change) {
    const modal = document.getElementById('product-modal');
    const itemId = parseInt(modal.dataset.itemId);
    const item = menu.find(m => m.id === itemId);
    let currentQty = parseInt(modal.dataset.currentQty) || 1;
    
    currentQty += change;
    if (currentQty < 1) currentQty = 1;
    
    modal.dataset.currentQty = currentQty;
    document.getElementById('modal-qty-val').innerText = currentQty;
    if (item) {
        document.getElementById('modal-add-price').innerText = formatMoney(item.price * currentQty);
    }
}

window.addModalItemToCart = function(id) {
    const modal = document.getElementById('product-modal');
    const targetQty = parseInt(modal.dataset.currentQty) || 1;
    const currentCartQty = cart[id] || 0;
    const diff = targetQty - currentCartQty;

    updateCart(id, diff !== 0 ? diff : 1);
    closeProductModal();
    toggleCart(true);
}

// --- 8. WHATSAPP CHECKOUT IN ARABIC ---
window.checkoutWhatsApp = function() {
    const nameInput = document.getElementById('customer-name');
    const addressInput = document.getElementById('customer-address');
    const notesInput = document.getElementById('customer-notes');

    const name = nameInput ? nameInput.value.trim() : '';
    const address = addressInput ? addressInput.value.trim() : '';
    const notes = notesInput ? notesInput.value.trim() : '';
    
    if (Object.keys(cart).length === 0) {
        alert("سلتك فارغة! يرجى إضافة بعض الأطباق قبل إرسال الطلب.");
        return;
    }

    if (!name) {
        alert("يرجى إدخال اسمك للطلب.");
        if (nameInput) nameInput.focus();
        return;
    }

    const divider = `――――――――――――――――――`;
    let orderText = `مرحباً! اسمي ${name}\n`;
    if (address) orderText += `الموقع: ${address}\n`;
    orderText += `${divider}\n\n`;
    orderText += `اريد أن أطلب:\n\n`;
    
    let total = 0;
    for (const [id, qty] of Object.entries(cart)) {
        const item = menu.find(m => m.id == id);
        if (item) {
            const itemPriceFormatted = item.price > 0 ? (item.price * qty).toLocaleString('en-US') + ' L.L' : 'عند الطلب';
            orderText += `•  ${item.name}\nعدد: ${qty} | المبلغ: ${itemPriceFormatted}\n\n`;
            total += item.price * qty;
        }
    }
    
    orderText += `${divider}\n\n`;
    orderText += `المجموع: ${total > 0 ? total.toLocaleString('en-US') + ' L.L' : '0 L.L'}\n`;
    if (notes) orderText += `\nالملاحظات: ${notes}\n`;
    orderText += `${divider}`;

    const waURL = `https://wa.me/${RESTAURANT_PHONE}?text=${encodeURIComponent(orderText)}`;
    window.open(waURL, '_blank');
}