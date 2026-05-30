
/* =====================================================
   CONFIGURAÇÃO — EDITE ESTAS VARIÁVEIS
   ===================================================== */
const API_URL = "https://api-tortaria-1.onrender.com/pizzas"; // <- URL da sua API
const WHATSAPP_NUMBER = "5581987271273";           // <- Número com DDI (sem + ou espaços)
/* ===================================================== */

// Emojis por categoria (opcional, pode expandir)
const EMOJIS = ["🥧"];
const getEmoji = (i) => EMOJIS[i % EMOJIS.length];

let produtos = [];
let cart = {}; // { id: quantidade }

/* ---- FETCH PRODUTOS ---- */
async function loadProducts() {
    const container = document.getElementById("products-container");
    container.innerHTML = `
      <div class="loading-grid">
        ${[1, 2, 3].map(() => '<div class="skeleton"></div>').join('')}
      </div>`;

    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        produtos = await res.json();
        renderProducts();
    } catch (err) {
        container.innerHTML = `
        <div class="error-msg">
          ⚠️ <strong>Não foi possível carregar os produtos.</strong><br/>
          Verifique se a API está rodando em <code>${API_URL}</code><br/>
          <small>Erro: ${err.message}</small><br/><br/>
          <button onclick="loadProducts()" style="
            background:var(--caramel);color:white;border:none;
            padding:8px 18px;border-radius:8px;cursor:pointer;font-weight:600">
            Tentar novamente
          </button>
        </div>`;
    }
}

function renderProducts() {
    const container = document.getElementById("products-container");
    document.getElementById("products-title").style.display = "";
    document.getElementById("products-sub").style.display = "";

    if (!produtos.length) {
        container.innerHTML = '<p style="color:#a08870;margin-top:24px">Nenhum produto disponível no momento.</p>';
        return;
    }

    container.innerHTML = `<div class="products-grid">${produtos.map((p, i) => `
        <div class="product-card" id="card-${p.id}">
          <div class="product-img">${getEmoji(i)}</div>
          <div class="product-body">
            <div class="product-name">${escHtml(p.nome)}</div>
            <div class="product-desc">${escHtml(p.descricao || "Torta artesanal feita com ingredientes selecionados.")}</div>
            <div class="product-footer">
              <div class="product-price">
                R$ ${fmtPrice(p.preco)}<br/>
                <small>por unidade</small>
              </div>
              <div id="ctrl-${p.id}">${renderCtrl(p.id)}</div>
            </div>
          </div>
        </div>`
    ).join('')
        }</div>`;
}

function renderCtrl(id) {
    const qty = cart[id] || 0;
    if (qty === 0) {
        return `<button class="add-btn" onclick="addToCart(${id})">+ Adicionar</button>`;
    }
    return `
      <div class="qty-ctrl">
        <button class="qty-btn" onclick="changeQty(${id}, -1)">−</button>
        <span class="qty-val">${qty}</span>
        <button class="qty-btn" onclick="changeQty(${id}, 1)">+</button>
      </div>`;
}

function addToCart(id) {
    cart[id] = 1;
    updateCtrl(id);
    updateBadge();
    showToast(`✅ Item adicionado ao carrinho!`);
}

function changeQty(id, delta) {
    cart[id] = (cart[id] || 0) + delta;
    if (cart[id] <= 0) delete cart[id];
    updateCtrl(id);
    updateBadge();
    if (document.getElementById("page-carrinho").classList.contains("active")) renderCart();
    if (document.getElementById("page-finalizar").classList.contains("active")) renderCheckoutSummary();
}

function updateCtrl(id) {
    const el = document.getElementById(`ctrl-${id}`);
    if (el) el.innerHTML = renderCtrl(id);
}

function updateBadge() {
    const total = Object.values(cart).reduce((s, v) => s + v, 0);
    const badge = document.getElementById("cart-badge");
    badge.textContent = total;
    badge.style.display = total > 0 ? "flex" : "none";
}

/* ---- CARRINHO ---- */
function renderCart() {
    const container = document.getElementById("cart-items-container");
    const summaryEl = document.getElementById("summary-items");
    const totalEl = document.getElementById("summary-total");
    const btn = document.getElementById("go-checkout-btn");
    const items = cartItems();

    if (!items.length) {
        container.innerHTML = `
        <div class="empty-cart">
          <div class="empty-icon">🛒</div>
          <p>Seu carrinho está vazio.</p>
          <br/>
          <button class="hero-cta" onclick="showPage('cardapio')" style="font-size:.9rem;padding:10px 20px">
            Ver cardápio
          </button>
        </div>`;
        summaryEl.innerHTML = '';
        totalEl.textContent = "R$ 0,00";
        btn.disabled = true;
        return;
    }

    container.innerHTML = items.map(({ p, qty, sub }) => `
      <div class="cart-item">
        <div class="ci-icon">${getEmoji(produtos.indexOf(p))}</div>
        <div class="ci-info">
          <div class="ci-name">${escHtml(p.nome)}</div>
          <div class="ci-unit">R$ ${fmtPrice(p.preco)} × ${qty}</div>
        </div>
        <div class="qty-ctrl" style="margin-right:8px">
          <button class="qty-btn" onclick="changeQty(${p.id}, -1); renderCart()">−</button>
          <span class="qty-val">${qty}</span>
          <button class="qty-btn" onclick="changeQty(${p.id}, 1); renderCart()">+</button>
        </div>
        <div class="ci-total">R$ ${fmtPrice(sub)}</div>
        <button class="ci-remove" onclick="removeItem(${p.id})" title="Remover">✕</button>
      </div>`
    ).join('');

    const total = items.reduce((s, { sub }) => s + sub, 0);
    summaryEl.innerHTML = items.map(({ p, qty, sub }) =>
        `<div class="summary-row"><span>${escHtml(p.nome)} ×${qty}</span><span>R$ ${fmtPrice(sub)}</span></div>`
    ).join('');
    totalEl.textContent = `R$ ${fmtPrice(total)}`;
    btn.disabled = false;
}

function removeItem(id) {
    delete cart[id];
    const el = document.getElementById(`ctrl-${id}`);
    if (el) el.innerHTML = renderCtrl(id);
    updateBadge();
    renderCart();
    showToast("🗑️ Item removido do carrinho");
}

/* ---- FINALIZAÇÃO ---- */
function renderCheckoutSummary() {
    const el = document.getElementById("checkout-items");
    const totalEl = document.getElementById("checkout-total");
    const items = cartItems();

    el.innerHTML = items.map(({ p, qty, sub }) => `
      <div class="oi-item">
        <span class="oi-name">${escHtml(p.nome)}</span>
        <span class="oi-qty">×${qty}</span>
        <span class="oi-val">R$ ${fmtPrice(sub)}</span>
      </div>`
    ).join('') || '<p style="color:#aaa;font-size:.9rem">Carrinho vazio.</p>';

    const total = items.reduce((s, { sub }) => s + sub, 0);
    totalEl.textContent = `R$ ${fmtPrice(total)}`;
}

function cartItems() {
    return Object.entries(cart)
        .map(([id, qty]) => {
            const p = produtos.find(x => x.id == id);
            if (!p) return null;
            return { p, qty, sub: p.preco * qty };
        })
        .filter(Boolean);
}

/* ---- ENVIO WHATSAPP ---- */
function enviarPedido() {
    const nome = document.getElementById("f-nome").value.trim();
    const tel = document.getElementById("f-tel").value.trim();
    const rua = document.getElementById("f-rua").value.trim();
    const num = document.getElementById("f-num").value.trim();
    const comp = document.getElementById("f-comp").value.trim();
    const bairro = document.getElementById("f-bairro").value.trim();
    const cidade = document.getElementById("f-cidade").value.trim();
    const cep = document.getElementById("f-cep").value.trim();
    const ref = document.getElementById("f-ref").value.trim();
    const troco = document.getElementById("f-troco").value.trim();
    const obs = document.getElementById("f-obs").value.trim();
    const pagamento = document.querySelector('input[name="pagamento"]:checked')?.value;

    if (!nome || !tel || !rua || !num || !bairro || !cidade) {
        showToast("⚠️ Preencha todos os campos obrigatórios (*)"); return;
    }
    if (!pagamento) {
        showToast("⚠️ Selecione uma forma de pagamento"); return;
    }
    const items = cartItems();
    if (!items.length) {
        showToast("⚠️ Seu carrinho está vazio"); return;
    }

    const total = items.reduce((s, { sub }) => s + sub, 0);
    const itensTexto = items.map(({ p, qty, sub }) =>
        `  • ${p.nome} ×${qty} = R$ ${fmtPrice(sub)}`
    ).join("\n");

    const enderecoCompleto = [rua, num, comp, bairro, cidade, cep].filter(Boolean).join(", ");

    let msg = `🥧 *PEDIDO — Tortaria da Vovó* 🥧\n\n`;
    msg += `👤 *Cliente:* ${nome}\n`;
    msg += `📞 *Telefone:* ${tel}\n\n`;
    msg += `🛒 *Itens do Pedido:*\n${itensTexto}\n\n`;
    msg += `💰 *Total: R$ ${fmtPrice(total)}*\n\n`;
    msg += `📍 *Endereço de Entrega:*\n  ${enderecoCompleto}\n`;
    if (ref) msg += `  📌 Referência: ${ref}\n`;
    msg += `\n💳 *Pagamento:* ${pagamento}`;
    if (troco) msg += `\n  🔄 Troco para: ${troco}`;
    if (obs) msg += `\n\n📝 *Observações:* ${obs}`;
    msg += `\n\n⏰ Pedido realizado em ${new Date().toLocaleString("pt-BR")}`;

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
    showToast("✅ Redirecionando para o WhatsApp!");
}

/* ---- NAVEGAÇÃO ---- */
function showPage(page) {
    ["cardapio", "carrinho", "finalizar"].forEach(p => {
        document.getElementById(`page-${p}`).classList.toggle("active", p === page);
        document.getElementById(`nav-${p}`).classList.toggle("active", p === page);
    });
    document.getElementById("hero-section").style.display = page === "cardapio" ? "" : "none";
    if (page === "carrinho") renderCart();
    if (page === "finalizar") renderCheckoutSummary();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---- TOAST ---- */
let toastTimer;
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ---- UTILS ---- */
const fmtPrice = (n) => Number(n).toFixed(2).replace(".", ",");
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ---- INIT ---- */
document.addEventListener("DOMContentLoaded", loadProducts);

// Controle do Menu Hambúrguer
document.addEventListener("DOMContentLoaded", () => {
    const menuToggle = document.getElementById("menu-toggle");
    const mobileMenu = document.getElementById("mobile-menu");

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener("click", () => {
            menuToggle.classList.toggle("open");
            mobileMenu.classList.toggle("open");
        });
    }
});
