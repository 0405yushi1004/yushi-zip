const assert=require('node:assert/strict')
const Y=require('../docs/curation.js')
const post=(id,text='勇志簽售',timestamp='2027-01-03T15:59:00Z',extra={})=>({
 id:String(id),text,timestamp,title:text.slice(0,40),url:'https://www.threads.net/@test/post/a'+id,
 tags:[],media:[{src:'media/'+id+'.jpg'}],...extra
})
const A=post(1),B=post(2),C=post(3,'簽售','2027-01-03T16:00:00Z')
const group=(posts,state={},a={})=>Y.groupDays({posts,...a},{groups:[],edits:{},...state})
const sets=(...args)=>group(...args).groups.map(g=>g.members)
assert.deepEqual(sets([C,B,A]),[['1','2']])
assert.deepEqual(sets([A,C]),[])
const eventSets=(posts,state={})=>sets(posts,{dayMode:'event',...state})
assert.equal(Y.dayMode({}),'day')
assert.deepEqual(sets([A,post(2,'270104 機場')]),[['1','2']])
assert.deepEqual(sets([A,post(2,'270103 簽售',C.timestamp)]),[])
assert.deepEqual(sets([A,post(2,'昨天簽售',C.timestamp)]),[])
const early=post(5,'昨天的活動','2027-01-02T16:00:37Z',{tags:['260101']})
const archive={posts:[A,early,C]}
const grouped=group(archive.posts)
assert.deepEqual(grouped.groups[0].members,['5','1'])
const merged=Y.build(archive,{},grouped).find(p=>p.groupId)
assert.equal(merged.date,'2027-01-03')
assert.equal(Date.parse(merged.timestamp),Date.parse(early.timestamp))
const reordered={id:'3',members:['3','1','5'],edit:{},byPublication:true}
const manualState={groups:[reordered],edits:{5:{archiveTime:'2027-01-06T17:12'}}}
const first=Y.build(archive,{},manualState)[0]
assert.equal(first.date,'2027-01-03')
assert.equal(Date.parse(first.timestamp),Date.parse(early.timestamp))
assert.deepEqual(first.members,['3','1','5'])
assert.equal(Y.localTime(first),'2027-01-03T00:00')
reordered.edit.archiveTime='2027-01-07T00:00'
assert.equal(Y.build(archive,{},manualState)[0].date,'2027-01-07')
assert.equal(Y.build(archive,{},grouped).length,2)
console.log('PASS default by Taipei day, earliest original instant, reorder, explicit date override and midnight')
assert.deepEqual(eventSets([A,post(2,'機場')]),[])
assert.deepEqual(eventSets([A,post(2,'270103 簽售',C.timestamp)]),[['1','2']])
assert.deepEqual(eventSets([A,post(2,'昨天簽售',C.timestamp)]),[['1','2']])
assert.deepEqual(eventSets([A,post(2,'2027年1月3日簽售',C.timestamp)]),[['1','2']])
assert.deepEqual(eventSets([A,post(2,'1/3 簽售',C.timestamp)]),[['1','2']])
assert.deepEqual(eventSets([A,post(2,'這場簽售',C.timestamp,{tags:['２７０１０３']})]),[['1','2']])
assert.deepEqual(eventSets([A,post(2,'270103 簽售',C.timestamp)],{dayMode:'topic'}),[])
for(const other of ['2027-01-04 簽售','270132 簽售','270103 和 270104 簽售','台北簽售','機場和簽售','昨天跟今天簽售','2701030']){
 assert.deepEqual(eventSets([A,post(2,other)]),[])
}
assert.deepEqual(eventSets([post(1,'演唱會 D1'),post(2,'演唱會 D2')]),[])
assert.deepEqual(eventSets([post(1,'今天好帥'),post(2,'好帥')]),[])
assert.deepEqual(eventSets([A,post(2,'今天好帥')],{dayMode:'day'}),[['1','2']])
assert.deepEqual(eventSets([A,B],{dayMode:'off'}),[])
assert.deepEqual(eventSets([A,B],{edits:{1:{categoryId:'photos'},2:{categoryId:'voice'}}}),[])
console.log('PASS dates, midnight in Taipei, events, uncertain and conflicting dates, settings')
for(const x of [{hidden:true},{archiveTime:'2027-01-02T16:00'},{cover:'media/1.jpg'},{poster:'x'},{frame:{}}])assert.deepEqual(sets([A,B],{edits:{1:x}}),[])
for(const s of [{removed:{1:true}},{trash:{1:{members:['1']}}},{daySeparate:{2:true}}])assert.deepEqual(sets([A,B],s),[])
for(const x of [{dayHidden:['1']},{dayOverrides:{2:{hidden:true}}}])assert.deepEqual(sets([A,B],{},x),[])
for(const x of [{timestamp:'2026-10-10T11:00:00Z'},{timestamp:'bad'},{url:''},{reply:true},{manual:true},{directAuthor:true}])assert.deepEqual(sets([A,{...B,...x}]),[])
const manual={id:'2',members:['2','7'],edit:{title:'保留'}}
assert.deepEqual(group([A,B,post(7)],{groups:[manual]}).groups,[manual])
const archived={posts:[B,{...A,replies:[{...post(201),directAuthor:true}]}],approvedText:[post(4)]}
const state=group(archived.posts,{},archived),built=Y.build(archived,{},state)
assert.equal(built.length,1)
assert.deepEqual(built[0].parts.map(x=>x.id),['1','201','2','4'])
assert.equal(built[0].media.length,4)
assert.equal(built[0].sources.length,3)
assert.equal(built[0].autoDay,'2027-01-03')
assert.deepEqual(Y.groupDays(archived,state),state)
assert.deepEqual(Y.dayStorage(state).groups,[])
assert.deepEqual(sets([B,A,post(3)],group([A,B])),[['1','2','3']])
const pinned=group([A,B]);pinned.groups[0].edit.title='編輯後固定'
assert.deepEqual(sets([A,B,post(3)],pinned),[['1','2']])
assert.deepEqual(Y.dayStorage({...state,trash:{1:{}}}).groups[0].members,['1','2','4'])
const many=sets(Array.from({length:61},(_,i)=>post(i)))
assert.deepEqual(many.map(x=>x.length),[30,29,2]);assert.equal(new Set(many.flat()).size,61)
console.log('PASS existing edits, manual groups, opt-out, hidden, removed, replies, approved text, idempotence, 30-post limit')
async function integration(){
 const a={...archived,comments:{url:'https://example.supabase.co',key:'sb_publishable_dummy'}}
 let remote={revision:7,state:{edits:{},groups:[]}}
 global.fetch=async(url,opt)=>{
  if(opt.method==='PATCH')remote=JSON.parse(opt.body)
  return {ok:true,text:async()=>JSON.stringify([remote])}
 }
 const endpoint='/rest/v1/yushi_archive_edits?id=eq.1&revision=eq.7'
 const s=await Y.load(a)
 assert.equal(s.state.groups.length,1)
 const x=await Y.request(a,endpoint,{method:'PATCH',body:s})
 assert.equal(remote.state.groups.length,0)
 assert.equal(x[0].state.groups.length,1)
 s.state.groups[0].edit.title='站主已編輯'
 await Y.request(a,endpoint,{method:'PATCH',body:s})
 assert.equal(remote.state.groups[0].autoDay,undefined)
 assert.equal((await Y.load(a)).state.groups[0].edit.title,'站主已編輯')
 console.log('PASS simulated read, write and reload without modifying external data')
}
integration().catch(err=>{console.error(err);process.exitCode=1})
const mixed={posts:[A,B,post(4,'無法判斷'),post(5,'機場'),post(6,'不加入')]}
const auto=Y.groupDays(mixed,{dayMode:'event',edits:{},groups:[],daySeparate:{6:true}})
assert.deepEqual(Y.reviewDays(mixed,auto).map(g=>g.members),[['4','5']])
assert.deepEqual(auto.groups.map(g=>g.members),[['1','2']])
assert.deepEqual(Y.reviewDays(mixed,{...auto,dayMode:'off'}),[])
console.log('PASS same-day candidates exclude automatic groups and prior splits')

const historic={posts:[post(8,'late','2024-12-01T15:57:00Z'),post(9,'early','2024-12-01T07:00:00Z'),post(10,'next','2024-12-01T16:00:00Z')]}
const initial={groups:[],edits:{8:{categoryId:'photos',title:'edited title'},9:{categoryId:'habits'}}}
const backfill=Y.groupDays(historic,initial)
assert.deepEqual(backfill.groups.map(g=>g.members),[['9','8']])
const day=Y.build(historic,{},backfill).find(g=>g.sameDay)
assert.equal(day.date,'2024-12-01')
assert.deepEqual(day.sources.map(s=>s.published),['15:00','23:57'])
assert(Y.match(day,'edited title'))
assert(Y.inFolder(day,'photos')&&Y.inFolder(day,'habits')&&!Y.inFolder(day,'voice'))
assert.deepEqual(Y.dayStorage(backfill),initial)
assert.equal(Y.groupDays(historic,{...backfill,dayMode:'off'}).groups.length,0)
assert.equal(Y.groupDays(historic,{...backfill,daySeparate:{9:true}}).groups.length,0)
console.log('PASS historical merge, original titles, category membership, local times, undo')
