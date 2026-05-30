/* =====================================================
   CONFIGURAÇÃO — EDITE ESTAS VARIÁVEIS
   ===================================================== */
const API_URL         = "https://api-tortaria-1.onrender.com/pizzas";
const WHATSAPP_NUMBER = "5581987271273";
/* ===================================================== */

const EMOJIS   = ["🥧"];
const getEmoji = i => EMOJIS[i % EMOJIS.length];

let produtos = [];
let cart     = {};


/* ─────────────────────────────────────────
   CEP — ViaCEP (gratuito, sem API key)
───────────────────────────────────────── */
function mascararCep(input) {
  let v = input.value.replace(/\D/g, "").slice(0, 8);
  if (v.length > 5) v = v.slice(0, 5) + "-" + v.slice(5);
  input.value = v;
}

async function buscarCep(valor) {
  const cep = valor.replace(/\D/g, "");
  const statusEl  = document.getElementById("cep-status");
  const spinnerEl = document.getElementById("cep-spinner");

  // Limpa indicadores anteriores
  statusEl.textContent = "";
  statusEl.className   = "ml-2 normal-case tracking-normal font-normal text-[.72rem]";

  if (cep.length !== 8) return; // só busca com 8 dígitos

  // Mostra spinner
  spinnerEl.classList.remove("hidden");
  statusEl.textContent = "Buscando...";
  statusEl.className  += " text-[#a08870]";

  try {
    const res  = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await res.json();

    spinnerEl.classList.add("hidden");

    if (data.erro) {
      statusEl.textContent = "❌ CEP não encontrado";
      statusEl.className  += " text-red-500";
      limparCamposEndereco();
      return;
    }

    // Preenche os campos
    setField("f-rua",    data.logradouro);
    setField("f-bairro", data.bairro);
    setField("f-cidade", data.localidade);
    setField("f-uf",     data.uf);

    statusEl.textContent = "✅ Endereço encontrado!";
    statusEl.className  += " text-green-600";

    // Foca no campo número após preenchimento
    setTimeout(() => document.getElementById("f-num")?.focus(), 100);

  } catch (err) {
    spinnerEl.classList.add("hidden");
    statusEl.textContent = "⚠️ Erro ao buscar CEP";
    statusEl.className  += " text-orange-500";
    console.warn("[ViaCEP] Erro:", err.message);
  }
}

function setField(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  // Só preenche se o campo estiver vazio OU se vier dado do CEP
  if (value) {
    el.value = value;
    // Animação sutil para indicar preenchimento automático
    el.style.transition = "border-color .3s, background .3s";
    el.style.borderColor = "#C8823A";
    el.style.background  = "#F2E8D5";
    setTimeout(() => {
      el.style.borderColor = "";
      el.style.background  = "";
    }, 1200);
  }
}

function limparCamposEndereco() {
  ["f-rua", "f-bairro", "f-cidade", "f-uf"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

/* ─────────────────────────────────────────
   FETCH & DEDUPLICATION
───────────────────────────────────────── */
async function loadProducts() {
  const container = document.getElementById("products-container");

  container.innerHTML = `
    <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
      ${[1,2,3,4,5,6].map(() => `
        <div class="skeleton bg-snow rounded-2xl h-52 sm:h-64"></div>
      `).join('')}
    </div>`;

  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.json();

    // ── Deduplicação por nome (case-insensitive) ──
    const vistos     = new Set();
    const duplicados = [];
    produtos = raw.filter(p => {
      const chave = String(p.nome || "").trim().toLowerCase();
      if (vistos.has(chave)) { duplicados.push(p.nome); return false; }
      vistos.add(chave);
      return true;
    });

    if (duplicados.length) {
      console.warn(`[Tortaria] ${duplicados.length} produto(s) duplicado(s) ignorado(s): ${duplicados.join(", ")}`);
    }

    renderProducts();

  } catch (err) {
    container.innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded-2xl p-5 mt-4 text-red-700 text-sm leading-relaxed">
        ⚠️ <strong>Não foi possível carregar os produtos.</strong><br/>
        Verifique se a API está rodando em <code class="bg-black/5 px-1 py-0.5 rounded text-[.8rem] break-all">${API_URL}</code><br/>
        <small>Erro: ${err.message}</small><br/><br/>
        <button onclick="loadProducts()"
          class="mt-1 bg-caramel text-white border-none px-4 py-2 rounded-lg cursor-pointer font-semibold text-sm hover:bg-rust transition-colors">
          Tentar novamente
        </button>
      </div>`;
  }
}

function renderProducts() {
  const container = document.getElementById("products-container");
  document.getElementById("products-title").classList.remove("hidden");
  document.getElementById("products-sub").classList.remove("hidden");

  if (!produtos.length) {
    container.innerHTML = '<p class="text-[#a08870] mt-5">Nenhum produto disponível no momento.</p>';
    return;
  }

  container.innerHTML = `
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
      ${produtos.map((p, i) => `
        <div class="product-card bg-snow rounded-2xl shadow-card overflow-hidden flex flex-col" id="card-${p.id}">
          <!-- Imagem -->
          <div class="flex items-center justify-center bg-gradient-to-br from-warm to-dust"
               style="height:clamp(90px,18vw,160px); font-size:clamp(2rem,7vw,3.8rem)">
            ${getEmoji(i)}
          </div>
          <!-- Body -->
          <div class="p-3 sm:p-4 flex flex-col flex-1 gap-2">
            <!-- Nome -->
            <div class="font-display font-bold leading-snug text-espresso"
                 style="font-size:clamp(.8rem,2.8vw,1.05rem)">
              ${esc(p.nome)}
            </div>
            <!-- Descrição só aparece em telas ≥ sm -->
            <div class="text-[#7a6650] text-[.75rem] leading-snug hidden sm:block">
              ${esc(p.descricao || "Torta artesanal feita com ingredientes selecionados.")}
            </div>
            <!-- Preço -->
            <div class="text-caramel font-bold mt-auto" style="font-size:clamp(.85rem,2.8vw,1.1rem); line-height:1.2">
              R$ ${fmt(p.preco)}
              <small class="text-[#bbb] font-normal text-[.6rem] block">por unidade</small>
            </div>
            <!-- Botão em linha própria — nunca estoura -->
            <div id="ctrl-${p.id}" class="w-full">${renderCtrl(p.id)}</div>
          </div>
        </div>
      `).join('')}
    </div>`;
}

/* ─────────────────────────────────────────
   CONTROLES DE QUANTIDADE
───────────────────────────────────────── */
function renderCtrl(id) {
  const qty = cart[id] || 0;
  if (qty === 0) {
    return `<button onclick="addToCart(${id})"
      class="w-full bg-espresso text-cream border-none rounded-xl cursor-pointer font-semibold transition-colors hover:bg-caramel text-center"
      style="padding:clamp(7px,2vw,10px) 4px; font-size:clamp(.72rem,2.2vw,.85rem)">
      + Adicionar
    </button>`;
  }
  // controles centralizados na largura total do card
  return `
    <div class="flex items-center justify-between w-full">
      <button onclick="changeQty(${id},-1)"
        class="w-8 h-8 rounded-xl border-2 border-dust bg-transparent font-bold text-base flex items-center justify-center cursor-pointer hover:bg-warm hover:border-caramel transition-colors">−</button>
      <span class="font-bold text-[.9rem] text-center">${qty}</span>
      <button onclick="changeQty(${id},1)"
        class="w-8 h-8 rounded-xl border-2 border-dust bg-transparent font-bold text-base flex items-center justify-center cursor-pointer hover:bg-warm hover:border-caramel transition-colors">+</button>
    </div>`;
}

function addToCart(id) {
  cart[id] = 1;
  updateCtrl(id); updateBadge();
  showToast("✅ Item adicionado ao carrinho!");
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  updateCtrl(id); updateBadge();
  if (isActive("carrinho")) renderCart();
  if (isActive("finalizar")) renderCheckoutSummary();
}

function updateCtrl(id) {
  const el = document.getElementById(`ctrl-${id}`);
  if (el) el.innerHTML = renderCtrl(id);
}

function updateBadge() {
  const total = Object.values(cart).reduce((s, v) => s + v, 0);
  const show  = total > 0;
  ["cart-badge-desk","cart-badge-mob"].forEach(bid => {
    const el = document.getElementById(bid);
    if (!el) return;
    el.textContent = total;
    el.classList.toggle("hidden", !show);
  });
}

/* ─────────────────────────────────────────
   CARRINHO
───────────────────────────────────────── */
function renderCart() {
  const container = document.getElementById("cart-items-container");
  const summaryEl = document.getElementById("summary-items");
  const totalEl   = document.getElementById("summary-total");
  const btn       = document.getElementById("go-checkout-btn");
  const items     = cartItems();

  if (!items.length) {
    container.innerHTML = `
      <div class="text-center py-16 text-[#b8a898]">
        <div class="text-5xl mb-4">🛒</div>
        <p class="text-base">Seu carrinho está vazio.</p>
        <button onclick="showPage('cardapio')"
          class="mt-5 inline-flex items-center gap-2 bg-caramel text-white px-6 py-2.5 rounded-full font-semibold text-sm border-none cursor-pointer hover:bg-rust transition-colors">
          Ver cardápio
        </button>
      </div>`;
    summaryEl.innerHTML = '';
    totalEl.textContent = "R$ 0,00";
    btn.disabled = true;
    return;
  }

  container.innerHTML = items.map(({p, qty, sub}) => `
    <div class="cart-item bg-snow rounded-2xl shadow-card p-3.5 mb-3">
      <!-- Linha 1: ícone + nome + botão remover -->
      <div class="flex items-center gap-3 mb-3">
        <div class="w-11 h-11 bg-warm rounded-xl flex items-center justify-center text-xl shrink-0">
          ${getEmoji(produtos.indexOf(p))}
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-display font-bold text-[.95rem] leading-tight truncate">${esc(p.nome)}</div>
          <div class="text-[#a08870] text-[.72rem] mt-0.5">R$ ${fmt(p.preco)} cada</div>
        </div>
        <button onclick="removeItem(${p.id})"
          class="w-7 h-7 flex items-center justify-center rounded-lg text-[#ccc] border-none bg-transparent cursor-pointer hover:text-red-400 hover:bg-red-50 transition-colors shrink-0 text-base" title="Remover">✕</button>
      </div>
      <!-- Linha 2: controles de quantidade + subtotal -->
      <div class="flex items-center justify-between gap-2 bg-warm/50 rounded-xl px-3 py-2">
        <div class="flex items-center gap-2">
          <button onclick="changeQty(${p.id},-1); renderCart()"
            class="w-8 h-8 rounded-lg border-2 border-dust bg-white font-bold text-base flex items-center justify-center cursor-pointer hover:border-caramel hover:bg-warm transition-colors">−</button>
          <span class="font-bold text-sm w-5 text-center">${qty}</span>
          <button onclick="changeQty(${p.id},1); renderCart()"
            class="w-8 h-8 rounded-lg border-2 border-dust bg-white font-bold text-base flex items-center justify-center cursor-pointer hover:border-caramel hover:bg-warm transition-colors">+</button>
        </div>
        <div class="text-caramel font-bold text-base">R$ ${fmt(sub)}</div>
      </div>
    </div>`
  ).join('');

  const total = items.reduce((s, {sub}) => s + sub, 0);
  summaryEl.innerHTML = items.map(({p, qty, sub}) => `
    <div class="flex justify-between text-[.88rem] text-dust mb-2">
      <span>${esc(p.nome)} ×${qty}</span><span>R$ ${fmt(sub)}</span>
    </div>`
  ).join('');
  totalEl.textContent = `R$ ${fmt(total)}`;
  btn.disabled = false;
}

function removeItem(id) {
  delete cart[id];
  const el = document.getElementById(`ctrl-${id}`);
  if (el) el.innerHTML = renderCtrl(id);
  updateBadge(); renderCart();
  showToast("🗑️ Item removido do carrinho");
}

/* ─────────────────────────────────────────
   FINALIZAÇÃO
───────────────────────────────────────── */
function renderCheckoutSummary() {
  const el      = document.getElementById("checkout-items");
  const totalEl = document.getElementById("checkout-total");
  const items   = cartItems();

  el.innerHTML = items.map(({p, qty, sub}) => `
    <div class="flex justify-between text-[.87rem] text-[#6a5545]">
      <span class="flex-1">${esc(p.nome)}</span>
      <span class="text-caramel font-semibold mx-2">×${qty}</span>
      <span class="font-semibold text-espresso">R$ ${fmt(sub)}</span>
    </div>`
  ).join('') || '<p class="text-[#aaa] text-sm">Carrinho vazio.</p>';

  totalEl.textContent = `R$ ${fmt(items.reduce((s,{sub}) => s+sub, 0))}`;
}

function cartItems() {
  return Object.entries(cart)
    .map(([id, qty]) => {
      const p = produtos.find(x => x.id == id);
      return p ? {p, qty, sub: p.preco * qty} : null;
    }).filter(Boolean);
}

/* ─────────────────────────────────────────
   ENVIO WHATSAPP
───────────────────────────────────────── */
function enviarPedido() {
  const v = id => document.getElementById(id).value.trim();
  const nome   = v("f-nome"), tel    = v("f-tel"), rua    = v("f-rua"),
        num    = v("f-num"),  comp   = v("f-comp"), bairro = v("f-bairro"),
        cidade = v("f-cidade"), cep  = v("f-cep"), uf     = v("f-uf"),
        ref    = v("f-ref"),  troco  = v("f-troco"), obs   = v("f-obs");
  const pagamento = document.querySelector('input[name="pagamento"]:checked')?.value;

  if (!nome || !tel || !rua || !num || !bairro || !cidade) {
    showToast("⚠️ Preencha todos os campos obrigatórios (*)"); return;
  }
  if (!pagamento) { showToast("⚠️ Selecione uma forma de pagamento"); return; }
  const items = cartItems();
  if (!items.length) { showToast("⚠️ Seu carrinho está vazio"); return; }

  const total      = items.reduce((s, {sub}) => s + sub, 0);
  const itensTexto = items.map(({p, qty, sub}) => `  • ${p.nome} ×${qty} = R$ ${fmt(sub)}`).join("\n");
  const estado     = uf ? `${cidade}/${uf}` : cidade;
  const endereco   = [rua, num, comp, bairro, estado, `CEP: ${cep}`].filter(Boolean).join(", ");

  let msg = `🥧 *PEDIDO — Tortaria da Sil* 🥧\n\n`;
  msg += `👤 *Cliente:* ${nome}\n📞 *Telefone:* ${tel}\n\n`;
  msg += `🛒 *Itens do Pedido:*\n${itensTexto}\n\n`;
  msg += `💰 *Total: R$ ${fmt(total)}*\n\n`;
  msg += `📍 *Endereço:*\n  ${endereco}\n`;
  if (ref)   msg += `  📌 Referência: ${ref}\n`;
  msg += `\n💳 *Pagamento:* ${pagamento}`;
  if (troco) msg += `\n  🔄 Troco para: ${troco}`;
  if (obs)   msg += `\n\n📝 *Obs:* ${obs}`;
  msg += `\n\n⏰ ${new Date().toLocaleString("pt-BR")}`;

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
  showToast("✅ Redirecionando para o WhatsApp!");
}

/* ─────────────────────────────────────────
   NAVEGAÇÃO
───────────────────────────────────────── */
function showPage(page) {
  ["cardapio","carrinho","finalizar"].forEach(p => {
    document.getElementById(`page-${p}`).classList.toggle("active", p === page);

    // desktop nav
    const dn = document.getElementById(`nav-${p}`);
    if (dn) {
      dn.classList.toggle("bg-warm",   p === page);
      dn.classList.toggle("text-caramel", p === page);
      dn.classList.toggle("active",    p === page);
    }

    // bottom nav
    const bn = document.getElementById(`bnav-${p}`);
    if (bn) {
      bn.classList.toggle("text-caramel", p === page);
      bn.classList.toggle("text-[#a08870]", p !== page);
    }
  });

  document.getElementById("hero-section").style.display = page === "cardapio" ? "" : "none";

  if (page === "carrinho") renderCart();
  if (page === "finalizar") renderCheckoutSummary();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

const isActive = page => document.getElementById(`page-${page}`)?.classList.contains("active");

/* ─────────────────────────────────────────
   TOAST
───────────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ─────────────────────────────────────────
   UTILS
───────────────────────────────────────── */
const fmt = n => Number(n).toFixed(2).replace(".", ",");
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* ─────────────────────────────────────────
   INIT
───────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", loadProducts);