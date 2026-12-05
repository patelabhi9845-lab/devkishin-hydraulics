const $=s=>document.querySelector(s);const loginPanel=$('#loginPanel'),dashboard=$('#dashboard'),form=$('#productForm');
async function api(url,options={}){const r=await fetch(url,{...options,headers:{...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(options.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something went wrong');return d}
async function checkAuth(){try{await api('/api/admin/me');showDashboard()}catch{loginPanel.hidden=false;dashboard.hidden=true}}
function showDashboard(){loginPanel.hidden=true;dashboard.hidden=false;loadProducts()}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();

  const loginForm = e.currentTarget;
  $('#loginError').textContent = 'Signing in...';

  try {
    await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(
        Object.fromEntries(new FormData(loginForm))
      )
    });

    $('#loginError').textContent = '';
    showDashboard();

  } catch (err) {
    $('#loginError').textContent = err.message;
  }
});

document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));$('#productsPanel').hidden=b.dataset.tab!=='products';$('#enquiriesPanel').hidden=b.dataset.tab!=='enquiries';if(b.dataset.tab==='enquiries')loadEnquiries()}));
$('#newProduct').addEventListener('click',()=>openEditor());$('#cancelEdit').addEventListener('click',()=>{form.hidden=true;form.reset()});
function openEditor(p={}){form.reset();form.hidden=false;form.elements.id.value=p.id||'';form.elements.name.value=p.name||'';form.elements.category.value=p.category||'';form.elements.description.value=p.description||'';form.elements.image.value=p.image||'';$('#editorTitle').textContent=p.id?'EDIT PRODUCT':'ADD NEW PRODUCT';form.scrollIntoView({behavior:'smooth',block:'center'});}
async function loadProducts(){try{const products=await api('/api/products');$('#adminProducts').innerHTML=products.length?products.map(p=>`<article class="admin-item"><img src="${esc(p.image)}" alt=""><div class="info"><small>${esc(p.category)}</small><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p></div><div class="item-actions"><button data-edit="${esc(p.id)}">EDIT</button><button class="delete" data-delete="${esc(p.id)}">DELETE</button></div></article>`).join(''):'<div class="empty">No products yet. Add your first product.</div>';$('#adminProducts').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEditor(products.find(p=>p.id===b.dataset.edit)));$('#adminProducts').querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this product?')){try{await api('/api/admin/products/'+b.dataset.delete,{method:'DELETE'});loadProducts()}catch(e){alert(e.message)}}});}catch(e){$('#adminProducts').textContent=e.message}}
form.addEventListener('submit',async e=>{e.preventDefault();const btn=form.querySelector('button.primary');btn.disabled=true;$('#productError').textContent='Saving...';try{const data=Object.fromEntries(new FormData(form));delete data.imageFile;const file=$('#imageFile').files[0];if(file){const fd=new FormData();fd.append('image',file);const uploaded=await api('/api/admin/upload',{method:'POST',body:fd});data.image=uploaded.image;}const id=data.id;delete data.id;await api(id?'/api/admin/products/'+id:'/api/admin/products',{method:id?'PUT':'POST',body:JSON.stringify(data)});form.hidden=true;form.reset();$('#productError').textContent='';loadProducts()}catch(err){$('#productError').textContent=err.message}finally{btn.disabled=false}});
async function loadEnquiries(){try{const list=await api('/api/admin/enquiries');$('#enquiryList').innerHTML=list.length?list.map(x=>`<article class="admin-item"><div class="info"><small>${new Date(x.createdAt).toLocaleString()}</small><h3>${esc(x.name)} · ${esc(x.phone)}</h3><p>${esc(x.email)}<br>${esc(x.message)}</p></div><div class="item-actions"><button class="delete" data-remove="${esc(x.id)}">DELETE</button></div></article>`).join(''):'<div class="empty">No enquiries received yet.</div>';$('#enquiryList').querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this enquiry?')){await api('/api/admin/enquiries/'+b.dataset.remove,{method:'DELETE'});loadEnquiries()}})}catch(e){$('#enquiryList').textContent=e.message}}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}checkAuth();
