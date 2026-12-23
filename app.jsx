import React,{useState,useEffect,useRef,useContext} from 'react'
import {createRoot} from 'react-dom/client'
import {CartContext} from './CartContext.jsx'
const p=false,images=IMAGES,brand='EasyShoes',key='lp.v3.'+brand, bag=p?'Cart':'Bag',money=c=>'$'+(c/100).toFixed(2)
const api=API;
let catalog=[];
async function request(path,options={}) {
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),55000);
 try {
   const response=await fetch(api+path,{...options,signal:ctrl.signal});
   if(!response.ok)throw Error('Request failed');
   return await response.json();
 }finally{clearTimeout(timer)}
}
const get=r=>catalog[r.id-1],price=r=>get(r).price+(r.option==='16″'?450:0),line=r=>r.id+':'+r.option
function valid(c){return Array.isArray(c)&&c.length<=50&&c.every(r=>r&&Number.isInteger(r.id)&&get(r)?.options.includes(r.option)&&Number.isInteger(r.quantity)&&r.quantity>0&&r.quantity<=12)&&new Set(c.map(line)).size===c.length}
function load(){try{const c=JSON.parse(localStorage.getItem(key));if(valid(c))return c.map(({id,option,quantity})=>({id,option,quantity}))}catch{}return []}
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function Product({item}){
 const {add}=useContext(CartContext),[option,set]=useState(item.options.length===1?'Regular':p?'12″':'')
 const r={id:item.id,option,quantity:1}
 return <article><div className={'pic '+item.img}><img src={images[item.img]} alt={item.name}/></div>
 <div className="line"><h3>{item.name}</h3><b>{money(price(r))}</b></div><p>{item.detail}</p>
 <div className="line">{item.options.length>1&&<select aria-label={'Size for '+item.name} value={option} onChange={e=>set(e.target.value)}>{!p&&<option disabled value="">US size</option>}{item.options.map(x=><option key={x} value={x}>{p?x:'US '+x}</option>)}</select>}<button className="add" disabled={!option} onClick={()=>add(r)}>{option?'Add to '+bag.toLowerCase()+' ＋':'Select size'}</button></div></article>
}
function App(){
 const [cart,setCart]=useState(load),[cat,setCat]=useState('All'),[view,setView]=useState(''),[receipt,setReceipt]=useState(''),[q,setQ]=useState(''),[busy,setBusy]=useState(false),[error,err]=useState(''),[saved,save]=useState(true),dlg=useRef(),lock=useRef(false)
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(cart))}catch{save(false)}},[cart])
 function show(v){err('');setView(v);if(!dlg.current.open)dlg.current.showModal()}
 const count=cart.reduce((a,r)=>a+r.quantity,0),subtotal=cart.reduce((a,r)=>a+price(r)*r.quantity,0),tax=p?Math.round(subtotal*.04):0
 function adjust(r,n){setCart(c=>c.map(x=>line(x)===line(r)?{...x,quantity:n}:x).filter(x=>x.quantity>0))}
 function add(r){const old=cart.find(x=>line(x)===line(r));show('cart');if(old){if(old.quantity>=12)return err('Limit reached for this size.');adjust(old,old.quantity+1)}else setCart([...cart,r])}
 const results=catalog.filter(x=>(cat==='All'||cat===x.category)&&(x.name+' '+x.detail+' '+x.category).toLowerCase().includes(q.trim().toLowerCase()))
 async function submit(e){e.preventDefault();if(lock.current)return;const f=new FormData(e.currentTarget),table=view==='book'

 if(table&&new Date(f.get('date')+'T'+f.get('time'))<=new Date())return err('Choose a future time.')
 if(!table&&!cart.length)return
 err('');lock.current=true;setBusy(true)
 try{
   const items=cart.map(({id,option,quantity})=>({id,option,quantity}));
   const result=await request('/api/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items})});
   if(result.total!==subtotal || result.count!==count || result.currency!=='USD' || !result.simulation)throw Error();
   setReceipt(result.count+' item'+(result.count===1?'':'s')+' · '+money(result.total));
   setCart([]);show('done');
 }catch{err('Unable to verify this total. Your items are still in the bag. Refresh the catalog or try again.')}
 finally{lock.current=false;setBusy(false)}
 }
 return <CartContext.Provider value={{add}}><header><div className="wrap bar"><a href="#top" className="brand">{p?'Pizz':'Easy'}<em>{p?'App':'Shoes'}</em></a>
 <nav><a href="#catalog">{p?'Menu':'Collection'}</a>{p&&<button className="plain" onClick={()=>show('book')}>Reserve</button>}</nav>
 <button className="bag" onClick={()=>show('cart')}>{bag} <span>{count}</span></button></div></header>
 <main id="top" className="wrap"><section className="hero"><div className="copy"><small>{p?'PIZZAPP   /   THE HOUSE MENU':'EASYSHOES   /   01  —  SPORT'}</small><h1>{p?<>Pizza, straight<br/>from the oven.</>:<>Move at<br/>your pace.</>}</h1>
 <p>{p?'Choose a pizza for pickup or save a table for dinner.':'Everyday sneakers, classic leather and bold silhouettes.'}</p>
 <div className="actions"><a className="cta" href="#catalog" onClick={()=>{setCat('All');setQ('')}}>{p?'Explore menu':'Shop collection'}　↘</a>{p&&<button className="plain" onClick={()=>show('book')}>Book a table</button>}</div></div>
 <img className="heroimg" alt={p?'Fresh vegetable pizza':'Motion 01 sneakers'} src={images[p?'pizzahome':'sporthome']}/></section>
 <section id="catalog"><div className="line title"><h2>{p?'Our menu':'The collection'}</h2><input type="search" aria-label="Search" placeholder={p?'Search the menu':'Search styles or colors'} value={q} onChange={e=>setQ(e.target.value)}/></div>
 <div className="filters">{['All',...new Set(catalog.map(x=>x.category))].map(x=><button key={x} aria-pressed={cat===x} onClick={()=>setCat(x)}>{x}</button>)}</div>
 <div className="grid">{results.map(x=><Product key={x.id} item={x}/>)}</div>
 {!results.length&&<p role="status">No matches. <button className="plain" onClick={()=>{setQ('');setCat('All')}}>Clear filters</button></p>}</section>
 <footer>{brand}　 /　 Luis Paz Dev　 ·　 Interactive demo. Sample prices and products. No live transactions.</footer></main>
 <dialog onCancel={e=>{if(busy)e.preventDefault()}} ref={dlg} aria-labelledby="dialogTitle" onClose={()=>{err('');setView('')}}><div className="line"><h2 id="dialogTitle">{({cart:'Your '+bag.toLowerCase(),book:'Book a table',checkout:p?'Pickup details':'Checkout',done:'Demo order complete',reserved:'Demo reservation'})[view]}</h2><button disabled={busy} aria-label="Close" className="close" onClick={()=>dlg.current.close()}>×</button></div>
 {view==='cart'&&<>{!cart.length?<p>Your {bag.toLowerCase()} is empty.</p>:cart.map(r=><div className="item" key={line(r)}><img alt="" src={images[get(r).img]}/><div><b>{get(r).name}</b><p>{!p?'US ':''}{r.option} · {money(price(r)*r.quantity)}</p><div className="qty"><button aria-label="Decrease" onClick={()=>{err('');adjust(r,r.quantity-1)}}>−</button>{r.quantity}<button aria-label="Increase" disabled={r.quantity>=12} onClick={()=>adjust(r,r.quantity+1)}>+</button><button className="plain" onClick={()=>adjust(r,0)}>Remove</button></div></div></div>)}
 {!!cart.length&&<>{p&&<p>Sample tax (4%)　{money(tax)}</p>}<h3 className="line">Total <span>{money(subtotal+tax)}</span></h3><button className="cta" onClick={()=>show('checkout')}>Demo checkout</button></>}
 <button className="plain more" onClick={()=>dlg.current.close()}>Continue browsing</button>{!saved&&<p>Storage unavailable. Cart lasts until refresh.</p>}</>}
 {['book','checkout'].includes(view)&&<form onSubmit={submit}><p>Only item IDs, sizes and quantities go to the demo API. No purchase will be made.</p>{view==='book'?<>
 <label>Date<input name="date" required type="date" min={day()}/></label><label>Time<select name="time">{['17:00','18:00','19:00','20:00','21:00'].map(t=><option key={t}>{t}</option>)}</select></label><label>Guests<select name="guests" defaultValue="2">{[1,2,3,4,5,6].map(t=><option key={t}>{t}</option>)}</select></label></>:<p>{count} item{count===1?"":"s"} · {money(subtotal+tax)} · No charge</p>}<button disabled={busy} className="cta">{busy?'Checking total…':'Verify demo order'}</button>{view==='checkout'&&<button disabled={busy} type="button" className="plain more" onClick={()=>show('cart')}>Back to {bag.toLowerCase()}</button>}</form>}
 {['done','reserved'].includes(view)&&<><h3>{receipt}</h3><p>Total verified by the demo API. No charge or shipment.</p><button className="cta" onClick={()=>dlg.current.close()}>Done</button></>}
 {error&&<p role="alert">{error}</p>}</dialog></CartContext.Provider>
}
const root=createRoot(document.getElementById('root'));
async function boot(){
 root.render(<main className="wrap notice" role="status"><h1>EasyShoes</h1>Loading collection… The demo server may take a moment to wake up.</main>);
 try{
  const data=await request('/api/catalog');
  if(!Array.isArray(data.catalog)||data.catalog.length!==6||!data.catalog.every((x,i)=>x.id===i+1&&images[x.img]&&Array.isArray(x.options)&&Number.isInteger(x.price)))throw Error();
  catalog=data.catalog;root.render(<App/>);
 }catch{
  root.render(<main className="wrap notice"><h1>EasyShoes</h1><p role="alert">The collection is temporarily unavailable.</p><button className="cta" onClick={boot}>Retry</button></main>);
 }
}
boot();
