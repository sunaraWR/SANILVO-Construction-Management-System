import { useEffect, useState } from 'react';
import api from '../services/api';
import './reviews.css';

export const categories = [
  ['rating','Overall experience'], ['quality','Construction quality'],
  ['communication','Communication'], ['delivery','Timely delivery'], ['value_score','Value for money'],
];

async function compress(file) {
  if (!file?.size) return null;
  if (file.size > 10000000 || !['image/jpeg','image/webp','image/png'].includes(file.type))
    throw new Error('Choose a JPEG, PNG or WebP under 10 MB.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width*scale));
  canvas.height = Math.max(1, Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg',0.8);
}

export function ReviewForm({projectId}) {
  const [scores,setScores]=useState({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [sent,setSent]=useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const photo=await compress(form.get('photo'));
      await api.submitReview({...scores,projectId,code:form.get('code'),name:form.get('name'),
        text:form.get('text'),consent:form.has('consent'),photo});
      setSent(true);
    } catch(err) { setError(err.message); }
    finally { setBusy(false); }
  }
  if(sent) return <p role="status" className="rounded-lg bg-sanilvo-100 p-6">Thank you. Your review is awaiting approval.</p>;
  return <details className="rounded-lg bg-white p-6 text-slate-900">
    <summary className="cursor-pointer font-display text-xl font-semibold">Rate your completed project</summary>
    <p className="my-4">Use the private code from Sanilvo. One review is accepted per completed project.</p>
    <form className="space-y-4" onSubmit={submit}>
      <label className="block">Review code<input required name="code" autoComplete="off" className="input-field mt-1" /></label>
      <label className="block">Public display name<input required name="name" maxLength={80} className="input-field mt-1" /></label>
      {categories.map(([key,label])=><fieldset key={key} className="border-b border-stone-300 pb-2">
        <legend className="font-semibold">{label}</legend>
        <div className="flex items-center">
          {[1,2,3,4,5].map(n=><label key={n} className="cursor-pointer">
            <input className="peer sr-only" type="radio" required name={key} value={n}
              aria-label={n+' out of 5'} checked={scores[key]===n}
              onChange={()=>setScores({...scores,[key]:n})}/>
            <span aria-hidden className={'inline-grid h-11 w-10 place-items-center text-3xl peer-focus-visible:outline '+(scores[key]>=n?'text-amber-700':'text-slate-600')}>
              {scores[key]>=n?'★':'☆'}
            </span>
          </label>)}
          <span className="ml-1 text-sm">{scores[key]||'–'}/5</span>
        </div>
      </fieldset>)}
      <label className="block">Your feedback<textarea required rows={4} className="input-field mt-1" name="text" maxLength={2000}/></label>
      <label className="block">Project photo (optional, up to 10 MB)<input className="mt-2 block w-full" name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
      <label className="block"><input required type="checkbox" name="consent"/> I agree to publication of my display name, project title, ratings, comments and any photo I provide.</label>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button disabled={busy} className="btn-amber">{busy?'Submitting…':'Submit for review'}</button>
    </form>
  </details>;
}

export function ReviewQueue() {
  const [rows,setRows]=useState(null);
  const [error,setError]=useState('');
  const [invite,setInvite]=useState(null);
  const [busy,setBusy]=useState(false);
  const [filter,setFilter]=useState('');
  const refresh=()=>api.customerQueue().then(setRows).catch(e=>setError(e.message));
  useEffect(()=>{ refresh(); },[]);
  async function action(row,state) {
    if(!state && row.state==='invited' && !window.confirm('Replace the previous code? It will stop working.')) return;
    setBusy(true);
    setError('');
    try {
      if(state) await api.moderateCustomer(row.id,state);
      else {
        const {code}=await api.inviteCustomer(row.id);
        setInvite({id:row.id,code});
      }
      await refresh();
    } catch(e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section className="mt-4 space-y-4">
    <p>Send a code privately to the confirmed client. They can enter it on Track Your Project. Codes expire after 30 days.</p>
    <select aria-label="Review status" className="input-field max-w-xs" value={filter} onChange={e=>setFilter(e.target.value)}>
      <option value="">All completed projects</option>
      {['pending','approved','rejected','invited','uninvited'].map(s=><option key={s} value={s}>{s}</option>)}
    </select>
    {error && <p role="alert" className="text-red-300">{error}</p>}
    {!rows && !error && <p>Loading reviews…</p>}
    {rows && !rows.some(r=>!filter||(r.state||'uninvited')===filter) && <p>No matching projects.</p>}
    {rows?.filter(r=>!filter||(r.state||'uninvited')===filter).map(r=>
      <article key={r.id} className="card-compact space-y-3">
        <h3 className="font-semibold">{r.project} · {r.project_id} <span className="text-sanilvo-300">{r.state||'No invitation'}</span></h3>
        {!r.state || r.state==='invited' ? <>
          <button className="btn-secondary" disabled={busy} onClick={()=>action(r)}>{r.state?'Replace code':'Generate review code'}</button>
          {r.expires && <p>Expires {new Date(r.expires).toLocaleString()}</p>}
          {invite?.id===r.id && <p role="status">Copy now · <code className="select-all break-all text-amber-300">{invite.code}</code></p>}
        </> : <>
          <p className="break-words">{r.name} · {new Date(r.created_at).toLocaleDateString()}</p>
          <p className="break-words whitespace-pre-wrap">{r.text}</p>
          <p className="text-sm text-slate-200">{categories.map(([key,label])=>label+' '+r[key]+'/5').join(' · ')}</p>
          {r.preview && <img loading="lazy" alt="Client submission" src={'data:image/jpeg;base64,'+r.preview} className="max-h-80"/>}
          <div className="flex gap-3">
            {r.state!=='approved' && <button className="btn-primary" disabled={busy} onClick={()=>action(r,'approved')}>Approve</button>}
            {r.state!=='rejected' && <button className="btn-secondary" disabled={busy} onClick={()=>action(r,'rejected')}>{r.state==='approved'?'Unpublish':'Reject'}</button>}
          </div>
        </>}
      </article>)}
  </section>;
}
