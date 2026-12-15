import { useRef, useState } from 'react';
import API_BASE, { getMediaUrl } from '../utils/mediaUrl';
import { DISCIPLINES } from '../utils/constants';
import { categories } from './ClientFeedback';

function Stars({rating}) {
  return <span className="review-stars" role="img" aria-label={rating+' out of 5'}>
    {'★'.repeat(rating)}{'☆'.repeat(5-rating)}
  </span>;
}

function Collection({items,wide}) {
  const rail=useRef(null);
  const [start,setStart]=useState(0);
  const [end,setEnd]=useState(false);
  const count=items.length;
  const verifiedCount=items.filter(r=>r.verified).length;
  const avg=items.reduce((sum,r)=>sum+Number(r.rating),0)/count;
  function move(step) {
    const box=rail.current;
    const amount=box.children[1].offsetLeft-box.children[0].offsetLeft;
    box.scrollBy({left:step*amount,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  return <>
    <div className="review-summary">
      <div>
        <strong>{avg.toFixed(1)}</strong> / 5
        <div>Overall · {count} {count===1?'review':'reviews'}</div>
        <p className="mt-1 text-sm">{verifiedCount} verified</p>
      </div>
      <div>
        {[5,4,3,2,1].map(n=>{
          const number=items.filter(r=>Number(r.rating)===n).length;
          return <div key={n} className="review-bar" aria-label={n+' stars, '+number+' reviews'}>
            <span>{n} ★</span><span><i style={{width:100*number/count+'%'}}/></span><span>{number}</span>
          </div>;
        })}
      </div>
    </div>
    <div ref={rail} className="review-rail" tabIndex={0} aria-label="Client reviews" role="region"
      onScroll={e=>{
        const box=e.currentTarget;
        setStart(Math.round(box.scrollLeft/(box.firstElementChild.offsetWidth+16)));
        setEnd(box.scrollLeft+box.clientWidth>=box.scrollWidth-2);
      }}>
      {items.map(r=>{
        const src=r.has_photo?API_BASE+'/api/reviews/photo/'+String(r.id).slice(7):getMediaUrl(r.image_url);
        return <article key={r.id} className="review-item">
          {src && <img loading="lazy" src={src} alt={r.project} onError={e=>{e.currentTarget.hidden=true;}}/>}
          <div className="review-copy">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stars rating={Number(r.rating)}/>
              {r.created_at && <time>{new Date(r.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</time>}
            </div>
            <blockquote>“{r.text}”</blockquote>
            <strong>{r.name}</strong>
            <p>{r.project} · {DISCIPLINES[r.discipline]}</p>
            {!r.verified && <p className="mt-3 text-xs font-semibold">Staff-entered testimonial</p>}
            {Boolean(r.verified) && <>
              <span className="review-verified">✓ Verified client</span>
              <details><summary>Rating breakdown</summary>
                {categories.slice(1).map(([key,label])=><p key={key}>{label} · {r[key]}/5</p>)}
              </details>
            </>}
          </div>
        </article>;
      })}
    </div>
    {count>1 && <div className={'review-controls '+(wide && count<=3?'few':'')}>
      <button disabled={!start} onClick={()=>move(-1)} aria-label="Previous review">←</button>
      <span aria-live="polite">{start+1} of {count}</span>
      <button disabled={end} onClick={()=>move(1)} aria-label="Next review">→</button>
    </div>}
  </>;
}

export default function ReviewCarousel({reviews=[],wide=false}) {
  const [filter,setFilter]=useState('');
  const disciplines=[...new Set(reviews.map(r=>r.discipline))];
  const active=disciplines.includes(filter)?filter:'';
  const items=active?reviews.filter(r=>r.discipline===active):reviews;
  return <div className={'reviews '+(wide?'reviews-wide':'')}>
    {wide && disciplines.length>1 && <label>Filter reviews by discipline
      <select value={active} onChange={e=>setFilter(e.target.value)}>
        <option value="">All disciplines</option>
        {disciplines.map(k=><option value={k} key={k}>{DISCIPLINES[k]||k}</option>)}
      </select>
    </label>}
    {items.length ? <Collection key={items.map(r=>r.id).join(',')} items={items} wide={wide}/> :
      <p>No reviews yet for this discipline.</p>}
  </div>;
}
