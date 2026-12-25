/* Le relais local des bancs : MQTT sur WebSocket, port 8899.  npm i aedes aedes-server-factory ; node broker.mjs */
import {Aedes} from 'aedes';import {createServer} from 'aedes-server-factory';
const aedes=await Aedes.createBroker();
createServer(aedes,{ws:true}).listen(8899,()=>console.log('relais local sur ws://127.0.0.1:8899'));
