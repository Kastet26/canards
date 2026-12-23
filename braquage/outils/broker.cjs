const aedes=require('aedes')();const {createServer}=require('aedes-server-factory');
const s=createServer(aedes,{ws:true});s.listen(8899,()=>console.log('broker ws 8899'));
aedes.on('publish',(p,c)=>{if(c&&process.env.LOG)console.log('pub',p.topic,String(p.payload).slice(0,80))});
