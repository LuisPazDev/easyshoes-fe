import React,{useState,useEffect,useRef,useContext} from 'react'
import {createRoot} from 'react-dom/client'
import {CartContext} from './CartContext.jsx'
import {createEvent} from './event.mjs'

const images=IMAGES
const local=document.documentElement.dataset.lab==='true' && location.hostname==='127.0.0.1'
const api=local?'':API
const key='lp.v3.EasyShoes'
const money=c=>'$'+(c/100).toFixed(2)
let catalog=[]

async function request(path,options={}) {
 const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),18000)
 try {
   const response=await fetch(api+path,{...options,signal:ctrl.signal})
   if(!response.ok)throw Error('Request failed')
   return await response.json()
 } finally {clearTimeout(timer)}
}

const get=r=>catalog[r.id-1], line=r=>r.id+':'+r.option
function valid(c) {
 return Array.isArray(c) && c.length<=42 &&
   c.every(r=>r && Number.isInteger(r.id) && get(r)?.options.includes(r.option) &&
    Number.isInteger(r.quantity) && r.quantity>0 && r.quantity<=12) &&
   new Set(c.map(line)).size===c.length
}
function load() {
 try {
   const c=JSON.parse(localStorage.getItem(key))
   if(valid(c))return c.map(({id,option,quantity})=>({id,option,quantity}))
 }catch{}
 return []
}

function Product({item}){
 const {add}=useContext(CartContext),[option,set]=useState('')
 return <article>
   <div className={'pic '+item.img}><img src={images[item.img]} loading={item.id>3?"lazy":"eager"} decoding="async" alt={item.name+' in '+item.detail}/></div>
   <div className="line"><h3>{item.name}</h3><b>{money(item.price)}</b></div>
   <p>{item.detail}</p>
   <details className="spec"><summary>View {item.name} details</summary>
   <p>{item.category} · US sizes {item.options.join(' / ')}</p>
   <p>Choose a size to add a pair. Each size gets a separate line. The server checks your total before creating a sample receipt.</p>
   </details>
   <div className="line">
    <select aria-label={'Size for '+item.name} value={option} onChange={e=>set(e.target.value)}>
      <option disabled value="">US size</option>
      {item.options.map(x=><option key={x} value={x}>US {x}</option>)}
    </select>
    <button className="add" disabled={!option} onClick={()=>add({id:item.id,option,quantity:1})}>{option?'Add to bag ＋':'Select size'}</button>
   </div>
 </article>
}

function Receipt({receipt,close}){
 const {event,token,count}=receipt
 const [status,setStatus]=useState(receipt.status)
 useEffect(()=>{
   if(!local || status!=='pending')return
   const check=setInterval(async()=>{
     try{const r=await request('/status/'+token);setStatus(r.status)}catch{}
   },2000)
   return ()=>clearInterval(check)
 },[status,token])
 const encoded=encodeURIComponent(JSON.stringify(event,null,2))
 return <>
  <div className="stamp">✓　VERIFIED TOTAL</div>
  <h3>{count} {count===1?'pair':'pairs'} · {money(event.total_cents)}</h3>
  <p>No charge or shipment. This receipt uses synthetic data.</p>
  {local && <p role="status">Bridge delivery · {status}</p>}
  <details><summary>Order event · JSON</summary><pre>{JSON.stringify(event,null,2)}</pre></details>
  <a className="cta" href={'data:application/json;charset=utf-8,'+encoded} download={event.order_id+'.json'}>Download order JSON ↓</a>
  <button className="plain more" onClick={close}>Done</button>
 </>
}

function App(){
 const [cart,setCart]=useState(load),[cat,setCat]=useState('All'),[view,setView]=useState('')
 const [receipt,setReceipt]=useState(null),[q,setQ]=useState(''),[sort,setSort]=useState('featured')
 const [fault,setFault]=useState('normal')
 const [busy,setBusy]=useState(false),[error,err]=useState(''),[saved,save]=useState(true)
 const dlg=useRef(),lock=useRef(false),attempt=useRef(null)

 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(cart))}catch{save(false)}},[cart])
 useEffect(()=>{if(view){dlg.current.scrollTop=0;dlg.current.querySelector('h2')?.focus()}},[view])
 function show(v){err('');setView(v);if(!dlg.current.open)dlg.current.showModal()}
 function close(){dlg.current.close()}
 function reset(){setCat('All');setQ('');setSort('featured')}
 const count=cart.reduce((a,r)=>a+r.quantity,0)
 const subtotal=cart.reduce((a,r)=>a+get(r).price*r.quantity,0)
 function adjust(r,n){err('');setCart(c=>c.map(x=>line(x)===line(r)?{...x,quantity:n}:x).filter(x=>x.quantity>0))}
 function add(r){
   const old=cart.find(x=>line(x)===line(r))
   show('cart')
   if(old){
     if(old.quantity>=12)return err('Limit reached for this size.')
     adjust(old,old.quantity+1)
   }else setCart([...cart,r])
 }
 const results=catalog.filter(x=>(cat==='All'||cat===x.category)&&(x.name+' '+x.detail+' '+x.category).toLowerCase().includes(q.trim().toLowerCase()))
 if(sort!=='featured')results.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price)

 async function submit(e){
   e.preventDefault()
   if(lock.current||!cart.length)return
   err('');lock.current=true;setBusy(true)
   try{
     const body=JSON.stringify({items:cart})
     const headers={'Content-Type':'application/json'}
     const mode=fault
     setFault('normal')
     if(mode==='offline')throw Error('offline')
     const quote=await request('/api/quote',{method:'POST',headers,body})
     if(mode==='price')quote.total=1
     if(quote.total!==subtotal)throw Error('price')
     if(quote.count!==count || quote.currency!=='USD' || quote.simulation!==true)throw Error()
     // Reuse the pending token after a lost acknowledgement, even on refresh.
     if(local && !attempt.current)try{attempt.current=JSON.parse(localStorage.getItem(key+'.pending'))}catch{}
     if(attempt.current?.body!==body)attempt.current={body,token:crypto.randomUUID()}
     const {token}=attempt.current
     let event=createEvent(token,cart,catalog),status
     if(local){
       try{localStorage.setItem(key+'.pending',JSON.stringify(attempt.current))}catch{save(false)}
       const order=await request('/api/orders',{method:'POST',headers:{...headers,'Idempotency-Key':token},body})
       if(order.event?.order_id!==event.order_id || order.event.total_cents!==subtotal ||
          order.event.currency!=='USD' || JSON.stringify(order.event.items)!==JSON.stringify(event.items))throw Error()
       event=order.event;status=order.status
       try{localStorage.setItem(key,'[]');localStorage.removeItem(key+'.pending')}catch{save(false)}
     }
     setReceipt({event,token,count,status});attempt.current=null
     setCart([]);show('done')
   }catch(e){err(e.message==='price'?'Price mismatch. No receipt created. Your items are still in the bag. Retry to verify.':e.message==='offline'?'Demo outage. Your items are still in the bag. Retry to verify.':'Unable to verify this order. Your items are still in the bag. Retry with the same items.')}
   finally{lock.current=false;setBusy(false)}
 }

 return <CartContext.Provider value={{add}}>
 <header><div className="wrap bar">
   <a href="#top" className="brand">Easy<em>Shoes</em></a>
   <nav><a href="#catalog" onClick={reset}>Collection</a>{receipt&&<button onClick={()=>show('done')}>Last receipt</button>}</nav>
   <button className="bag" onClick={()=>show('cart')}>Bag <span>{count}</span></button>
 </div></header>
 <main id="top" className="wrap">
  <section className="hero"><div className="copy">
   <small>DEMO STORE　/　NO PAYMENTS</small>
   <h1>Move at<br/>your pace.</h1>
   <p>Choose a size, add a pair and try a price mismatch at checkout. Your bag stays intact.</p>
   <div className="actions"><a className="cta" href="#catalog" onClick={reset}>Shop collection　↘</a></div>
  </div><img className="heroimg" alt="Motion 01 sneakers" src={images.sporthome}/>
  <div className="caption"><b>Motion 01</b>　{money(catalog[0].price)}</div></section>
  <section id="catalog">
   <div className="line title"><h2>The collection</h2><input type="search" aria-label="Search" placeholder="Search styles or colors" value={q} onChange={e=>setQ(e.target.value)}/></div>
   <div className="tools"><div className="filters">
    {['All',...new Set(catalog.map(x=>x.category))].map(x=><button key={x} aria-pressed={cat===x} onClick={()=>setCat(x)}>{x}</button>)}
   </div>
   <div className="sort"><span role="status">{results.length} {results.length===1?'style':'styles'}</span>
   <select aria-label="Sort by" value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Featured</option><option value="low">Price ↑</option><option value="high">Price ↓</option></select></div></div>
   <div className="grid">{results.map(x=><Product key={x.id} item={x}/>)}</div>
   {!results.length&&<p role="status">No matches. <button className="plain" onClick={reset}>Clear filters</button></p>}
  </section>
  <footer>EasyShoes　 /　 <a href="https://luispazdev.github.io/portfolio/#projects">Luis Paz Dev</a>　 ·　 {local?'Local checkout + CRM lab':'Interactive storefront demo'} · No live transactions.</footer>
 </main>
 <dialog onCancel={e=>{if(busy)e.preventDefault()}} ref={dlg} aria-labelledby="dialogTitle" onClose={()=>{err('');setView('')}}>
  <div className="line"><h2 tabIndex="-1" id="dialogTitle">{({cart:'Your bag',checkout:'Checkout',done:local?'Demo order complete':'Demo check complete'})[view]}</h2>
  <button disabled={busy} aria-label="Close" className="close" onClick={close}>×</button></div>
  {view==='cart'&&<>
    {!cart.length?<p>Your bag is empty.</p>:cart.map(r=><div className="item" key={line(r)}>
      <img alt="" src={images[get(r).img]}/><div><b>{get(r).name}</b>
      <p>US {r.option} · {money(get(r).price*r.quantity)}</p>
      <div className="qty"><button aria-label="Decrease" onClick={()=>adjust(r,r.quantity-1)}>−</button>
      {r.quantity}<button aria-label="Increase" disabled={r.quantity>=12} onClick={()=>adjust(r,r.quantity+1)}>+</button>
      <button className="plain" onClick={()=>adjust(r,0)}>Remove</button></div>
      </div></div>)}
    {!!cart.length&&<><h3 className="line">Total <span>{money(subtotal)}</span></h3><button className="cta" onClick={()=>show('checkout')}>Demo checkout</button></>}
    {receipt&&<button className="plain more" onClick={()=>show('done')}>Last receipt</button>}
    <button className="plain more" onClick={close}>Continue browsing</button>{!saved&&<p>Storage unavailable. Bag lasts until refresh.</p>}</>}
  {view==='checkout'&&<form onSubmit={submit}>
    <p>{local?'This order goes to the local synthetic CRM lab.':'Only item IDs, sizes and quantities go to the demo API. The JSON receipt is generated on this device.'}</p>
    {cart.map(r=><div className="line review" key={line(r)}><span>{get(r).name} · US {r.option} × {r.quantity}</span><b>{money(get(r).price*r.quantity)}</b></div>)}
    <h3 className="line">Total <span>{money(subtotal)}</span></h3><p>Demo only · No charge</p>
    <label className="scenario">Try a failure on the next check<select disabled={busy} value={fault} onChange={e=>setFault(e.target.value)}><option value="normal">Normal verification</option><option value="price">Simulate a different price</option><option value="offline">Simulate an outage</option></select></label>
    <button disabled={busy} className="cta">{busy?'Checking order…':'Verify demo order'}</button>
    <button disabled={busy} type="button" className="plain more" onClick={()=>show('cart')}>Back to bag</button>
  </form>}
  {view==='done'&&<Receipt receipt={receipt} close={close}/>}
  {error&&<p role="alert">{error}</p>}
 </dialog></CartContext.Provider>
}
const root=createRoot(document.getElementById('root'));
async function boot(){
 root.render(<main className="wrap notice" role="status"><h1>EasyShoes</h1><p>Checking prices and sizes… Preview only until the catalog responds.</p><div className="preview">{[['Motion 01','sporthome'],['Court 02','sportshoes'],['Derby 03','casualhome']].map(([name,img])=><div key={img}><img src={images[img]} alt=""/><b>{name}</b><p>Price pending</p></div>)}</div></main>);
 try{
  const data=await request('/api/catalog');
  if(!Array.isArray(data.catalog)||data.catalog.length!==6||!data.catalog.every((x,i)=>x.id===i+1&&images[x.img]&&Array.isArray(x.options)&&Number.isInteger(x.price)))throw Error();
  catalog=data.catalog;root.render(<App/>);
 }catch{
  root.render(<main className="wrap notice"><h1>EasyShoes</h1><p role="alert">The collection is temporarily unavailable.</p><button className="cta" onClick={boot}>Retry</button></main>);
 }
}
boot();
