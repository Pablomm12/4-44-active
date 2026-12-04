(() => {
  const base = window.ACTIVE444?.apiBase || '/store-api/';
  const tokenKey = 'active444-cart-token-v1';
  const pendingKey = 'active444-payment-v1';
  const cartDialog = document.querySelector('#cart-dialog');
  const checkoutDialog = document.querySelector('#checkout-dialog');
  const addButton = document.querySelector('#add-to-cart');
  const checkoutButton = document.querySelector('#checkout-open');
  const payButton = document.querySelector('#pay-button');
  let cart = null, selected = null, busy = false, submitting = false;
  const getStored = key => {try{return sessionStorage.getItem(key)||'';}catch{return '';}};
  const putStored = (key,value) => {try{value?sessionStorage.setItem(key,value):sessionStorage.removeItem(key);}catch{}};
  let token = getStored(tokenKey);
  function safePaymentURL(value) {
    try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&['pay.pagos.crezcamos.com','pay.crezcapay.probamos.co','tienda3.tiendascrezcapay.com'].includes(url.hostname)?url:null;}catch{return null;}
  }
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const plain = value => {const el=document.createElement('div');el.innerHTML=value||'';return el.textContent;};
  const amount = (value,totals=cart?.totals) => new Intl.NumberFormat('es-CO',{style:'currency',currency:totals?.currency_code||'COP',maximumFractionDigits:totals?.currency_minor_unit||0}).format(Number(value||0)/10**(totals?.currency_minor_unit||0));
  function status(id,message,error=false){const el=document.querySelector(id);el.textContent=message;el.classList.toggle('is-error',error);}
  function syncScroll(){document.body.style.overflow=document.querySelector('dialog[open]')?'hidden':'';}
  function showDialog(dialog){document.querySelectorAll('dialog[open]').forEach(d=>{if(d!==dialog)d.close();});dialog.showModal();dialog.scrollTop=0;syncScroll();}
  [cartDialog,checkoutDialog].forEach(dialog=>{dialog.addEventListener('close',syncScroll);dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});});
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).close()));

  async function request(path,body) {
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),path==='checkout'?100000:30000);
    try {
      const headers={Accept:'application/json'};
      if(token)headers['Cart-Token']=token;
      if(body)headers['Content-Type']='application/json';
      let response;
      try {response=await fetch(base+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,credentials:'omit',signal:controller.signal});}
      catch(error){const failure=Error('No se pudo confirmar la respuesta de la tienda. Revisa tu conexión.');failure.uncertain=true;throw failure;}
      const fresh=response.headers.get('Cart-Token');if(fresh){token=fresh;putStored(tokenKey,token);}
      let data;try{data=await response.json();}catch{const error=Error('La tienda devolvió una respuesta que no pudimos confirmar.');error.uncertain=true;throw error;}
      if(!response.ok){const error=Error(plain(data.message)||'No pudimos completar la solicitud.');error.code=data.code;error.uncertain=response.status>=500;throw error;}
      return data;
    }finally{clearTimeout(timeout);}
  }
  function itemMarkup(item,editable) {
    const details=(item.variation||[]).map(v=>`${plain(v.attribute)}: ${plain(v.value)}`).join(' · ');
    return `<article class="cart-item"><img src="${escape(item.images?.[0]?.src||'')}" alt="${escape(plain(item.name))}" width="74" height="105"><div><h3>${escape(plain(item.name))}</h3><p>${escape(details)}</p><p class="line-price">${amount(item.totals.line_total,item.totals)}</p>${editable?`<div class="quantity-controls"><button data-cart-key="${escape(item.key)}" data-quantity="${item.quantity-1}" aria-label="Reducir cantidad de ${escape(plain(item.name))}" ${busy?'disabled':''}>−</button><span>${item.quantity}</span><button data-cart-key="${escape(item.key)}" data-quantity="${item.quantity+1}" aria-label="Aumentar cantidad de ${escape(plain(item.name))}" ${busy||item.quantity>=item.quantity_limits.maximum?'disabled':''}>+</button></div><button class="remove-item" data-cart-key="${escape(item.key)}" data-remove="true" ${busy?'disabled':''}>Quitar</button>`:`<p>Cantidad: ${item.quantity}</p>`}</div></article>`;
  }
  function renderCart() {
    const items=cart?.items||[];
    document.querySelector('#cart-count').textContent=items.reduce((n,i)=>n+i.quantity,0);
    document.querySelector('#cart-toggle').setAttribute('aria-label',`Abrir carrito, ${items.reduce((n,i)=>n+i.quantity,0)} prendas`);
    document.querySelector('#cart-items').innerHTML=items.length?items.map(i=>itemMarkup(i,true)).join(''):'<p class="cart-empty">Tu próximo movimiento empieza aquí.<br>Explora la colección y elige tus favoritos.</p>';
    document.querySelector('#checkout-items').innerHTML=items.map(i=>itemMarkup(i,false)).join('');
    document.querySelector('#cart-total').textContent=cart?amount(cart.totals.total_price):'—';
    document.querySelector('#checkout-total').textContent=cart?amount(cart.totals.total_price):'—';
    checkoutButton.disabled=!items.length||busy||!!getStored(pendingKey);
    const resume=document.querySelector('#resume-payment');
    let pending;try{pending=JSON.parse(getStored(pendingKey)||'null');}catch{pending=null;}
    const resumeURL=safePaymentURL(pending?.redirect);
    resume.hidden=!resumeURL;
    if(resumeURL)resume.href=resumeURL.href;
    checkoutButton.hidden=!!resumeURL;
    if(cart?.errors?.length)status('#cart-status',cart.errors.map(e=>plain(e.message)).join(' '),true);
  }
  async function refreshCart() {
    cart=await request('cart');renderCart();return cart;
  }
  document.addEventListener('active444:selection',e=>{
    selected=e.detail;
    const variant=selected.variant;
    addButton.disabled=busy||!variant?.wooId||variant.stock<1;
    addButton.textContent=!variant?'Selecciona tus opciones':variant.stock<1?'Agotado':!variant.wooId?'Producto aún no disponible':'Añadir al carrito';
    document.querySelector('#product-quantity').max=variant?Math.min(99,variant.stock):99;
  });
  addButton.addEventListener('click',async()=>{
    if(busy||!selected?.variant?.wooId)return;
    const variant=selected.variant;
    const quantity=Number(document.querySelector('#product-quantity').value);
    if(!Number.isInteger(quantity)||quantity<1||quantity>Math.min(99,selected.variant.stock)){status('#add-status','Selecciona una cantidad disponible.',true);return;}
    busy=true;addButton.disabled=true;addButton.textContent='Añadiendo…';
    try{if(!token)await refreshCart();cart=await request('cart/add-item',{id:variant.wooId,quantity});renderCart();status('#cart-status','Añadido a tu carrito.');showDialog(cartDialog);}
    catch(error){status('#add-status',error.message,true);}
    finally{busy=false;renderCart();addButton.disabled=!selected?.variant?.wooId||selected.variant.stock<1;addButton.textContent='Añadir al carrito';}
  });
  document.querySelector('#cart-toggle').addEventListener('click',async()=>{showDialog(cartDialog);status('#cart-status','Actualizando tu carrito…');try{await refreshCart();status('#cart-status',getStored(pendingKey)?'Hay un intento de pago pendiente de confirmación. Evita iniciar otro pago.':'');}catch(e){status('#cart-status',e.message,true);}});
  document.querySelector('#cart-items').addEventListener('click',async e=>{
    const button=e.target.closest('[data-cart-key]');if(!button||busy)return;
    busy=true;renderCart();
    try{cart=await request(button.dataset.remove||Number(button.dataset.quantity)===0?'cart/remove-item':'cart/update-item',button.dataset.remove||Number(button.dataset.quantity)===0?{key:button.dataset.cartKey}:{key:button.dataset.cartKey,quantity:Number(button.dataset.quantity)});status('#cart-status','Carrito actualizado.');}
    catch(error){status('#cart-status',error.message,true);}
    finally{busy=false;renderCart();}
  });
  checkoutButton.addEventListener('click',async()=>{
    if(busy||getStored(pendingKey))return;
    busy=true;checkoutButton.disabled=true;
    try{await refreshCart();if(!cart.items.length)throw Error('Tu carrito está vacío.');if(!cart.payment_methods?.includes('crezcapay'))throw Error('CrezcaPay no está disponible en este momento.');showDialog(checkoutDialog);status('#checkout-status','');}
    catch(error){status('#cart-status',error.message,true);}
    finally{busy=false;renderCart();}
  });
  document.querySelector('#back-to-cart').addEventListener('click',()=>showDialog(cartDialog));
  document.querySelector('#checkout-form').addEventListener('submit',async e=>{
    e.preventDefault();if(submitting||!cart?.items?.length)return;
    if(getStored(pendingKey)){status('#checkout-status','Hay un intento de pago pendiente de confirmación. No vuelvas a enviarlo.',true);return;}
    if(!e.target.reportValidity())return;
    submitting=true;payButton.disabled=true;payButton.textContent='Confirmando tu pedido…';
    const fields=Object.fromEntries(new FormData(e.target));
    const shipping={...fields};delete shipping.email;delete shipping.phone;
    let processing=false;
    try {
      const confirmedTotal=cart.totals.total_price;
      cart=await request('cart/update-customer',{billing_address:fields,shipping_address:shipping});renderCart();
      if(cart.totals.total_price!==confirmedTotal){status('#checkout-status','El total cambió. Revisa el resumen y vuelve a confirmar.',true);return;}
      if(!cart.payment_methods?.includes('crezcapay'))throw Error('CrezcaPay no está disponible para este pedido.');
      processing=true;putStored(pendingKey,JSON.stringify({state:'processing',started:Date.now()}));
      const result=await request('checkout',{billing_address:fields,shipping_address:shipping,payment_method:'crezcapay',payment_data:[],create_account:false,expected_total:confirmedTotal});
      const redirect=result.payment_result?.redirect_url;
      const target=safePaymentURL(redirect);
      if(!target){
        const error=Error('Tu pedido se envió, pero no recibimos un destino de pago válido. No repitas el pago.');error.uncertain=true;throw error;
      }
      putStored(pendingKey,JSON.stringify({state:'redirected',orderId:result.order_id,redirect:target.href}));
      status('#checkout-status','Abriendo el checkout seguro de CrezcaPay…');
      location.assign(target.href);
    } catch(error) {
      if(processing&&error.uncertain){status('#checkout-status','No recibimos confirmación del intento. Por seguridad, no vuelvas a enviarlo hasta revisar su estado en la tienda.',true);}
      else {if(processing)putStored(pendingKey,'');status('#checkout-status',error.message,true);}
    } finally {
      submitting=false;payButton.disabled=!!getStored(pendingKey);payButton.textContent='Continuar a CrezcaPay ↗';renderCart();
    }
  });
  const configRequest=window.ACTIVE444?.states?Promise.resolve(window.ACTIVE444):fetch('/store-api/config').then(r=>{if(!r.ok)throw Error();return r.json();});
  configRequest.then(config=>{document.querySelector('[name=state]').innerHTML='<option value="">Selecciona</option>'+Object.entries(config.states||{}).map(([value,label])=>`<option value="${escape(value)}">${escape(label)}</option>`).join('');}).catch(()=>status('#checkout-status','No pudimos cargar los departamentos. Recarga antes de continuar.',true));
  refreshCart().catch(()=>status('#cart-status','No pudimos conectar con la tienda. Vuelve a abrir el carrito para intentar de nuevo.',true));
})();
