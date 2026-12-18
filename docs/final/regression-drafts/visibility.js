el => {
 const box = el.getBoundingClientRect()
 const style = getComputedStyle(el)
 let clip=[0,0,innerWidth,innerHeight],hidden=false
 for(let p=el;p;p=p.parentElement){
   const s=getComputedStyle(p), b=p.getBoundingClientRect()
   hidden ||= s.visibility!=='visible'||s.display==='none'||+s.opacity===0
   if(p===el) continue
   if(s.overflowX!=='visible'){clip[0]=Math.max(clip[0],b.left+p.clientLeft);clip[2]=Math.min(clip[2],b.left+p.clientLeft+p.clientWidth)}
   if(s.overflowY!=='visible'){clip[1]=Math.max(clip[1],b.top+p.clientTop);clip[3]=Math.min(clip[3],b.top+p.clientTop+p.clientHeight)}
 }
 let rects=[],blocked=0,samples=0,overlap=0
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){
   const n=walker.currentNode
   if(!n.data.trim())continue
   const range=document.createRange(); range.selectNodeContents(n)
   rects.push(...range.getClientRects())
 }
 if(el.tagName==='SELECT'||!rects.length)rects=[box]
 let clipped=false
 for(const r of rects){
   if(!r.width||!r.height)continue
   clipped ||= r.left<clip[0]-1||r.top<clip[1]-1||r.right>clip[2]+1||r.bottom>clip[3]+1
   for(const f of [.1,.5,.9])for(const g of [.25,.5,.75]){
     const x=r.x+r.width*f,y=r.y+r.height*g
     const top=document.elementFromPoint(x,y)
     samples++
     if(!top||!el.contains(top))blocked++
     if(document.elementsFromPoint(x,y).some(p=>!p.contains(el)&&!el.contains(p)&&p.closest('.modal')===el.closest('.modal')))overlap++
   }
 }
 const overflow=(el.scrollWidth>el.clientWidth+1&&el.clientWidth>0)||(el.scrollHeight>el.clientHeight+1&&el.clientHeight>0)
 return {hidden,clipped,overflow,blocked,samples,overlap,visible:!hidden&&!blocked&&!clipped&&!overflow&&!overlap&&samples>0}
}
