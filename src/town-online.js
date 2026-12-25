import { supabase, onlineConfigured } from './online.js'
window.thaiBackend = Promise.resolve((() => {
  let channel=null, activeRoom='', userId='', subscribed=false, states=new Map(), messages=[], latest={}, joining=null
  const clean=v=>typeof v==='string'?v.slice(0,140):''
  const num=(v,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):0
  const player=v=>({id:clean(v.id),name:clean(v.name).slice(0,20),avatar:num(v.avatar,0,4)|0,outfit:num(v.outfit,0,5)|0,x:num(v.x,-17,17),z:num(v.z,-11,66),height:num(v.height,0,3),face:num(v.face,-100,100),moving:!!v.moving,running:!!v.running,emote:clean(v.emote).slice(0,10),time:Date.now()})
  const receive=p=>{if(!p||!p.id||p.id===latest.id)return;const safe=player(p);states.set(safe.id,safe)}
  const receiveChat=p=>{if(!p||!p.seq||!p.player||messages.some(m=>m.seq===p.seq))return;messages.push({seq:Number(p.seq),player:clean(p.player),name:clean(p.name),original:clean(p.original),japanese:clean(p.japanese),meaning:clean(p.meaning)});if(messages.length>120)messages.shift()}
  async function connect(body){
    if(!onlineConfigured||!supabase)throw Error('Multiplayer configuration missing')
    if(channel){await supabase.removeChannel(channel);channel=null}
    states.clear();messages=[];subscribed=false;activeRoom=body.room
    let {data:{session}}=await supabase.auth.getSession()
    if(!session){const r=await supabase.auth.signInAnonymously();if(r.error)throw r.error;session=r.data.session}
    if(!session?.user?.id)throw Error('Online session unavailable')
    userId=session.user.id
    channel=supabase.channel('thai-world-v2-'+activeRoom,{config:{presence:{key:body.id},broadcast:{self:false,ack:true}}})
    channel.on('presence',{event:'sync'},()=>{const present=new Set();for(const metas of Object.values(channel.presenceState()))for(const meta of metas){if(meta.id){present.add(meta.id);receive(meta)}}for(const id of states.keys())if(!present.has(id))states.delete(id)})
      .on('broadcast',{event:'position'},({payload})=>receive(payload))
      .on('broadcast',{event:'chat'},({payload})=>receiveChat(payload))
      .on('broadcast',{event:'hello'},()=>{if(subscribed)channel.send({type:'broadcast',event:'position',payload:player(latest)})})
    await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('Room timeout')),10000);channel.subscribe(status=>{if(status==='SUBSCRIBED'){clearTimeout(timer);subscribed=true;resolve()}else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){subscribed=false;clearTimeout(timer);reject(Error('Room connection unavailable'))}})})
    const me=player(body);await channel.track(me);await channel.send({type:'broadcast',event:'hello',payload:{}})
    return {room:activeRoom}
  }
  let lastTrack=0, seq=0
  return async function(action,body){
    latest={...body}
    if(action==='join'){if(!joining)joining=connect(body).finally(()=>joining=null);return joining}
    if(action==='leave'){if(channel)await supabase.removeChannel(channel);subscribed=false;return {}}
    if(!channel||!subscribed)throw Error('Room disconnected')
    if(action==='sync'){
      const me=player(body);
      if(Date.now()-lastTrack>15000){lastTrack=Date.now();await channel.track(me)}
      await channel.send({type:'broadcast',event:'position',payload:me})
      for(const [id,p] of states)if(Date.now()-p.time>20000)states.delete(id)
      return {players:[...states.values()],messages:messages.filter(m=>m.seq>(body.after||0)).sort((a,b)=>a.seq-b.seq)}
    }
    if(action==='chat'){const m={seq:Math.max(Date.now()*1000+Math.floor(Math.random()*900),seq+1),player:body.id,name:clean(body.name),original:clean(body.original),japanese:clean(body.japanese),meaning:clean(body.meaning)};seq=m.seq;const result=await channel.send({type:'broadcast',event:'chat',payload:m});if(result!=='ok')throw Error('Chat delivery failed');receiveChat(m);return {}}
    throw Error('Unknown action')
  }
})())
