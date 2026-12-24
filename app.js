import { db } from './firebase.js';
import { collection, getDocs, addDoc, getDoc, setDoc, doc, serverTimestamp, onSnapshot, writeBatch } from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js';

const $ = id => document.getElementById(id);
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FALLBACK_WHATSAPP = '918673822563';
function makeTrackingCode(){const bytes=new Uint8Array(8);crypto.getRandomValues(bytes);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();}
let trackingUnsubscribe = null;
const MY_ORDERS_KEY='kayra_my_orders_v1';
function readMyOrders(){try{const v=JSON.parse(localStorage.getItem(MY_ORDERS_KEY)||'[]');return Array.isArray(v)?v.filter(x=>x&&/^[A-F0-9]{16}$/.test(x.code||'')):[]}catch{return []}}
function saveMyOrder(order){const all=readMyOrders().filter(x=>x.code!==order.code);all.unshift(order);try{localStorage.setItem(MY_ORDERS_KEY,JSON.stringify(all.slice(0,30)))}catch(e){console.warn('Could not save local order list:',e)}renderMyOrders()}
function renderMyOrders(){
 const host=$('myOrdersList');if(!host)return;const orders=readMyOrders();
 host.innerHTML=orders.length?orders.map(o=>`<article class="my-order-card"><div class="my-order-products">${(o.products||[]).map(p=>`<div class="my-order-product">${p.image?`<img src="${esc(p.image)}" alt="">`:'<div class="my-order-no-image">K</div>'}<span><b>${esc(p.name)}</b><small>Qty: ${Number(p.quantity)||1}</small></span></div>`).join('')}</div><div class="my-order-meta"><span><b>${money(o.total)}</b></span><small>${esc(o.date||'')}</small><small>Code: ${esc(o.code)}</small><button type="button" class="primary-btn" data-track-saved="${esc(o.code)}">View status →</button><button type="button" class="secondary-btn" data-cancel-saved="${esc(o.code)}">Request cancellation</button></div></article>`).join(''):'<p class="empty-state">Your saved orders will appear here after checkout on this device. Keep your tracking code safe.</p>';
 host.querySelectorAll('[data-track-saved]').forEach(b=>b.onclick=()=>{$('trackingCode').value=b.dataset.trackSaved;lookupTracking();$('trackingResult').scrollIntoView({behavior:'smooth',block:'nearest'})});
 host.querySelectorAll('[data-cancel-saved]').forEach(b=>b.onclick=()=>requestCancellation(b.dataset.cancelSaved));
}
async function requestCancellation(code){try{const ref=doc(db,'publicOrderTracking',code),snap=await getDoc(ref);if(!snap.exists()){toast('Order tracking code not found.');return;}const status=String(snap.data().status||'pending').toLowerCase();if(!['pending','accepted','processing'].includes(status)){toast('Cancellation is available only before shipping.');return;}await setDoc(doc(db,'cancellationRequests',code),{orderId:snap.data().orderId,trackingCode:code,status:'requested',reason:'Customer requested cancellation',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});toast('Cancellation request sent. Please wait for store approval.');}catch(e){console.error(e);toast('Could not send request. Please contact the store.');}}
function lookupTracking(){
  const code=$('trackingCode').value.trim().toUpperCase(),out=$('trackingResult');
  if(trackingUnsubscribe){trackingUnsubscribe();trackingUnsubscribe=null;}
  out.innerHTML='';
  if(!/^[A-F0-9]{16}$/.test(code)){out.textContent='Please enter the 16-character tracking code shared after checkout.';return;}
  out.textContent='Looking up your order…';
  const labels={pending:'Order received — Pending',accepted:'Order accepted',processing:'Preparing your order',shipped:'Order shipped',delivered:'Order delivered',cancelled:'Order cancelled',rejected:'Order rejected'};
  trackingUnsubscribe=onSnapshot(doc(db,'publicOrderTracking',code),snap=>{
    if(!snap.exists()){out.textContent='Tracking code not found. Please check the code.';return;}
    const t=snap.data(),status=String(t.status||'pending').toLowerCase();
    const items=Array.isArray(t.items)?t.items:[];
    const stages=[['pending','Order received'],['accepted','Order confirmed'],['processing','Preparing order'],['shipped','Shipped'],['delivered','Delivered']];
    const terminal=['cancelled','rejected'].includes(status),current=stages.findIndex(x=>x[0]===status);
    const progress=terminal
      ? '<div class="tracking-terminal">'+esc(labels[status]||status)+'</div>'
      : '<ol class="tracking-steps">'+stages.map((s,i)=>'<li class="'+(i<current?'done':i===current?'current':'')+'"><span class="step-dot">'+(i<current?'✓':i+1)+'</span><span>'+esc(s[1])+'</span></li>').join('')+'</ol>';
    out.innerHTML='<div class="tracking-card"><b class="tracking-status">'+esc(labels[status]||status)+'</b>'+progress+'<p><b>Order ID:</b> '+esc(t.orderId||'')+'</p><p>'+items.map(esc).join('<br>')+'</p><p><b>Total: '+money(t.total)+'</b></p>'+(['pending','accepted','processing'].includes(status)?'<button type="button" class="secondary-btn" id="requestCancelFromTracking">Request cancellation</button>':'')+'<small>Live status · Last updated: '+(t.updatedAt?.toDate?t.updatedAt.toDate().toLocaleString('en-IN'):'Just now')+'</small><p class="tracking-help">This page updates automatically when Kayra Enterprise changes your order status.</p></div>';const cancelBtn=$('requestCancelFromTracking');if(cancelBtn)cancelBtn.onclick=()=>requestCancellation(code);
  },err=>{console.error('Tracking listener failed:',err);out.textContent='Tracking is temporarily unavailable. Please contact Kayra Enterprise.';});
}

let products = [], categories = [], settings = { whatsappNumber: FALLBACK_WHATSAPP }, activeCategory = 'all';
let cart = [];
try { const saved = JSON.parse(sessionStorage.getItem('kayra_cart_v2') || '[]'); cart = Array.isArray(saved) ? saved.filter(x => x && typeof x.id === 'string' && Number.isInteger(x.qty) && x.qty > 0) : []; } catch { cart = []; }

function openModal(id){const el=$(id);if(!el)return;el.classList.add('open');history.pushState({...((history.state&&typeof history.state==='object')?history.state:{}),kayraModal:id},'',location.pathname+location.search+'#'+id);}
function closeModal(id,fromHistory=false){const el=$(id);if(!el)return;el.classList.remove('open');if(!fromHistory&&history.state?.kayraModal===id)history.back();}
function closeAllModalsFromNavigation(){document.querySelectorAll('.modal.open').forEach(m=>m.classList.remove('open'));}
window.addEventListener('popstate',closeAllModalsFromNavigation);
window.addEventListener('hashchange',()=>{if(!['#productModal','#checkoutModal'].includes(location.hash))closeAllModalsFromNavigation();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();closeModal(b.dataset.close);},true);
function toast(message){ const el=$('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2400); }
function saveCart(){ sessionStorage.setItem('kayra_cart_v2', JSON.stringify(cart)); renderCart(); }
function priceOf(p){const offer=Number(p.offerPrice||0), price=Number(p.price||0);return offer>0&&offer<price?offer:price;}
function imageOf(p){return (p.images||[]).filter(Boolean)[0] || p.image || '';}
function available(p){return p.stock!==false && Number(p.stockQty ?? 1)>0;}
function whatsappUrl(message, number=settings.whatsappNumber){const digits=String(number||FALLBACK_WHATSAPP).replace(/\D/g,'');return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;}
function productMessage(p){return `Hello Kayra Enterprise, I am interested in ${p.name}${p.sku?` (SKU: ${p.sku})`:''}. Please share availability and details.`;}

async function loadStore(){
  // Product catalogue is the core storefront dependency. Optional collections/settings
  // must not hide products if their existing Firestore rules differ.
  try{
    const pSnap=await getDocs(collection(db,'products'));
    products=pSnap.docs.map(d=>({id:d.id,...d.data()}));
  }catch(err){
    console.error('Products could not be loaded:',err);
    $('productGrid').innerHTML='<div class="empty-products">We could not load the catalogue right now. Please try again in a moment.</div>';
    $('productCount').textContent='Catalogue unavailable';
    return;
  }
  try{
    const cSnap=await getDocs(collection(db,'categories'));
    categories=cSnap.docs.map(d=>({id:d.id,...d.data()})).filter(c=>c.active!==false);
  }catch(err){console.warn('Categories unavailable; showing all products:',err);categories=[];}
  // Current Firestore rules do not allow /settings reads; use the configured fallback WhatsApp contact.
  renderCategories(); renderProducts(); renderCart();
  $('heroWhatsApp').href=whatsappUrl('Hello Kayra Enterprise, I have a question.');
  $('contactWhatsApp').href=whatsappUrl('Hello Kayra Enterprise, I would like to know more about your products.');
}
function renderCategories(){
  const chips=[{id:'all',name:'All products'},...categories];
  $('categoryRow').innerHTML=chips.map(c=>`<button class="category-chip ${activeCategory===c.id?'active':''}" data-category="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;renderCategories();renderProducts();});
}
function renderProducts(){
  const q=$('searchInput').value.trim().toLowerCase(), sort=$('sortSelect').value;
  let list=products.filter(p=>p.active!==false && (p.stock!==false) && Number(p.stockQty ?? 1)>0);
  if(activeCategory!=='all')list=list.filter(p=>p.categoryId===activeCategory||p.category===activeCategory||categories.find(c=>c.id===activeCategory)?.name===p.category);
  if(q)list=list.filter(p=>[p.name,p.category,p.description,p.sku].some(v=>String(v||'').toLowerCase().includes(q)));
  if(sort==='low')list.sort((a,b)=>priceOf(a)-priceOf(b));else if(sort==='high')list.sort((a,b)=>priceOf(b)-priceOf(a));else if(sort==='az')list.sort((a,b)=>String(a.name).localeCompare(String(b.name)));else list.sort((a,b)=>Number(!!b.featured)-Number(!!a.featured));
  $('productCount').textContent=`${list.length} product${list.length===1?'':'s'} available`;
  $('productGrid').innerHTML=list.length?list.map(p=>{const img=imageOf(p),old=Number(p.price||0),price=priceOf(p);return `<article class="product-card" data-product="${esc(p.id)}"><div class="product-image">${img?`<img loading="lazy" src="${esc(img)}" alt="${esc(p.name)}">`:'<div class="empty-state">Image coming soon</div>'}${p.isNew?'<span class="product-badge">NEW</span>':p.featured?'<span class="product-badge">FEATURED</span>':''}</div><div class="product-info"><div class="product-category">${esc(p.category||'Kayra collection')}</div><h3 class="product-name">${esc(p.name||'Product')}</h3><div class="price-line"><span class="price">${money(price)}</span>${price<old?`<span class="old-price">${money(old)}</span>`:''}</div><div class="stock-note">● In stock ${Number(p.stockQty||0)>0?`· ${Number(p.stockQty)} available`:''}</div><button class="quick-add" data-add="${esc(p.id)}">＋ Add to bag</button></div></article>`}).join(''):'<div class="empty-products">No products found. Try another category or search.</div>';
  document.querySelectorAll('[data-product]').forEach(el=>el.onclick=e=>{if(e.target.closest('[data-add]'))return;showProduct(el.dataset.product)});
  document.querySelectorAll('[data-add]').forEach(b=>b.onclick=e=>{e.stopPropagation();addToCart(b.dataset.add)});
}
function showProduct(id){
  const p=products.find(x=>x.id===id);if(!p)return;
  const images=[...new Set([...(Array.isArray(p.images)?p.images:[]),p.image].filter(Boolean))];
  const price=priceOf(p),old=Number(p.price||0);
  let activeImage=0;
  $('productDetail').innerHTML=`<div class="product-detail-grid"><div class="detail-gallery">
    <div class="detail-image">${images.length?`<img id="detailMainImage" src="${esc(images[0])}" alt="${esc(p.name)}">`:'<span>No image</span>'}</div>
    ${images.length>1?`<div class="detail-thumbnails">${images.map((src,i)=>`<button type="button" class="detail-thumb ${i===0?'active':''}" data-gallery-index="${i}" aria-label="View product photo ${i+1}"><img src="${esc(src)}" alt=""></button>`).join('')}</div><div class="detail-gallery-controls"><button type="button" id="galleryPrev" aria-label="Previous photo">← Previous</button><span id="galleryCount">1 / ${images.length}</span><button type="button" id="galleryNext" aria-label="Next photo">Next →</button></div>`:''}
    </div><div class="detail-copy"><div class="eyebrow">${esc(p.category||'KAYRA COLLECTION')}</div><h2>${esc(p.name)}</h2>${p.sku?`<div class="muted">SKU: ${esc(p.sku)}</div>`:''}<p>${esc(p.description||'Contact us for more product details and bulk order options.')}</p><div class="detail-stock">● ${available(p)?'In stock':'Currently unavailable'} ${p.stockQty?`· ${Number(p.stockQty)} pieces`:''}</div><div class="detail-price">${money(price)} ${price<old?`<small class="old-price">${money(old)}</small>`:''}</div><button class="primary-btn" id="detailAdd" ${available(p)?'':'disabled'}>Add to bag <span>＋</span></button><a class="text-link" style="display:block;margin-top:18px" target="_blank" rel="noopener" href="${whatsappUrl(productMessage(p))}">Ask about this product ↗</a></div></div>`;
  const selectImage=index=>{if(!images.length)return;activeImage=(index+images.length)%images.length;$('detailMainImage').src=images[activeImage];$('galleryCount').textContent=(activeImage+1)+' / '+images.length;document.querySelectorAll('[data-gallery-index]').forEach((b,i)=>b.classList.toggle('active',i===activeImage));};
  document.querySelectorAll('[data-gallery-index]').forEach(b=>b.onclick=()=>selectImage(Number(b.dataset.galleryIndex)));
  if(images.length>1){$('galleryPrev').onclick=()=>selectImage(activeImage-1);$('galleryNext').onclick=()=>selectImage(activeImage+1);}
  $('detailAdd').onclick=()=>{addToCart(id);closeModal('productModal')};openModal('productModal');
}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p||!available(p)){toast('This product is currently unavailable.');return;}const item=cart.find(x=>x.id===id);const qty=item?.qty||0;if(qty>=Number(p.stockQty||1)){toast('Available stock limit reached.');return;}if(item)item.qty++;else cart.push({id,qty:1});saveCart();toast('Added to your bag.');}
function changeQty(id,delta){const item=cart.find(x=>x.id===id),p=products.find(x=>x.id===id);if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x.id!==id);else if(p&&item.qty>Number(p.stockQty||1)){item.qty=Number(p.stockQty||1);toast('Available stock limit reached.');}saveCart();}
function renderCart(){const count=cart.reduce((s,x)=>s+x.qty,0),total=cart.reduce((s,x)=>{const p=products.find(p=>p.id===x.id);return s+(p?priceOf(p)*x.qty:0)},0);$('cartCount').textContent=count;$('cartSubtotal').textContent=money(total);$('checkoutTotal').textContent=money(total);$('cartItems').innerHTML=cart.length?cart.map(x=>{const p=products.find(p=>p.id===x.id);if(!p)return '';return `<div class="cart-row"><img src="${esc(imageOf(p))}" alt=""><div><b>${esc(p.name)}</b><small>${money(priceOf(p))} each</small><div class="qty-control"><button data-minus="${esc(p.id)}">−</button><span>${x.qty}</span><button data-plus="${esc(p.id)}">＋</button></div></div><b>${money(priceOf(p)*x.qty)}</b></div>`}).join(''):'<p class="empty-state">Your bag is empty. Browse the collection to add products.</p>';
  document.querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>changeQty(b.dataset.minus,-1));document.querySelectorAll('[data-plus]').forEach(b=>b.onclick=()=>changeQty(b.dataset.plus,1));}
function openCart(){ $('overlay').classList.add('show');$('cartDrawer').classList.add('open'); }
function closeCart(){ $('overlay').classList.remove('show');$('cartDrawer').classList.remove('open'); }
function openCheckout(){if(!cart.length){toast('Your bag is empty.');return;}closeCart();$('checkoutMessage').textContent='';openModal('checkoutModal');}

$('cartOpen').onclick=openCart;$('cartClose').onclick=closeCart;$('overlay').onclick=closeCart;$('checkoutOpen').onclick=openCheckout;
$('searchInput').oninput=renderProducts;$('sortSelect').onchange=renderProducts;
$('searchToggle').onclick=()=>{$('searchInput').focus();$('products').scrollIntoView({behavior:'smooth'});};
$('menuToggle').onclick=()=>document.querySelector('.site-header nav').classList.toggle('show');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)closeModal(m.id)}));
$('year').textContent=new Date().getFullYear();renderCart();

$('checkoutForm').onsubmit=async e=>{
  e.preventDefault();const formEl=e.currentTarget;if(!cart.length){toast('Your bag is empty.');return;}
  const form=new FormData(formEl),name=String(form.get('name')||'').trim(),phone=String(form.get('phone')||'').replace(/\s/g,''),address=String(form.get('address')||'').trim(),note=String(form.get('note')||'').trim();
  const digits=phone.replace(/\D/g,'');if(digits.length<10||digits.length>13){$('checkoutMessage').textContent='Please enter a valid mobile number.';return;}
  const lines=cart.map(x=>{const p=products.find(p=>p.id===x.id);return p?{productId:p.id,productName:p.name,product:p.name,sku:p.sku||'',quantity:x.qty,price:priceOf(p),lineTotal:priceOf(p)*x.qty}:null}).filter(Boolean);
  if(!lines.length){$('checkoutMessage').textContent='Your cart needs refreshing. Please add products again.';return;}
  const orderQuantity=lines.reduce((s,x)=>s+x.quantity,0);
  if(orderQuantity>100){$('checkoutMessage').textContent='One order can contain a maximum of 100 pieces. Please reduce the quantity.';return;}
  const total=lines.reduce((s,x)=>s+x.lineTotal,0),marketingConsent=$('marketingConsent')?.checked===true,btn=$('placeOrder');btn.disabled=true;btn.innerHTML='Submitting…';$('checkoutMessage').textContent='';
  try{
    const trackingCode=makeTrackingCode();
    const orderRef=doc(collection(db,'orders'));
    const order={trackingCode,customerName:name,name,phone,mobile:phone,address,note,items:lines,productName:lines.length===1?lines[0].productName:`${lines.length} products`,product:lines.length===1?lines[0].productName:'Multiple products',quantity:orderQuantity,total,amount:total,price:total,status:'pending',source:'website_v2',createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
    const batch=writeBatch(db);
    batch.set(orderRef,order);
    batch.set(doc(db,'publicOrderTracking',trackingCode),{orderId:orderRef.id,status:'pending',items:lines.map(x=>x.productName+' x '+x.quantity),total,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    await batch.commit();
    // Save promotional contact separately so a rules mismatch can never block the customer's order.
    if(marketingConsent){
      try{await addDoc(collection(db,'customers'),{name,phone,marketingConsent:true,consentAt:serverTimestamp(),source:'website_checkout',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});}
      catch(marketingErr){console.warn('Order placed, but opted-in marketing record could not be saved. Check Firestore customer create rules:',marketingErr);}
    }
    // Do not create a marketing/customer record without explicit consent.
    saveMyOrder({code:trackingCode,total,products:lines.map(x=>{const p=products.find(v=>v.id===x.productId);return {name:x.productName,quantity:x.quantity,image:p?imageOf(p):''}}),date:new Date().toLocaleString('en-IN')});
    cart=[];saveCart();formEl.reset();$('checkoutModal').classList.remove('open');
    $('trackingCode').value=trackingCode;
    $('trackingResult').innerHTML='<div class="tracking-card"><b>Order placed successfully!</b><p>Your tracking code: <strong>'+esc(trackingCode)+'</strong></p><p>Save this code. You can reopen this website and enter it under My Orders to see every status update.</p></div>';
    $('track-order').scrollIntoView({behavior:'smooth'});
    toast('Your order has been placed successfully.');
  }catch(err){console.error(err);$('checkoutMessage').textContent='Order could not be submitted. Please contact us on WhatsApp.';}
  finally{btn.disabled=false;btn.innerHTML='Place order <span>→</span>';}
};
$('trackOrderBtn').onclick=lookupTracking;const trackParam=new URLSearchParams(location.search).get('track');if(trackParam){$('trackingCode').value=trackParam;lookupTracking();}
renderMyOrders();
loadStore();
