/* TOWER FIGHT offline app shell */
'use strict';
var CACHE_NAME='tower-fight-shell-v1';
var SHELL_URLS=['./','./index.html','./manifest.json','./icon.png'];
var REMOTE_SCRIPTS=[
 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js',
 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
];
self.addEventListener('install',function(event){
 event.waitUntil((async function(){
  var cache=await caches.open(CACHE_NAME);
  await Promise.all(SHELL_URLS.map(function(url){return cache.add(url).catch(function(){return null;});}));
  await Promise.all(REMOTE_SCRIPTS.map(async function(url){
   try{var response=await fetch(url,{mode:'cors',cache:'reload'});if(response&&response.ok)await cache.put(url,response.clone());}catch(e){}
  }));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',function(event){
 event.waitUntil((async function(){
  var keys=await caches.keys();
  await Promise.all(keys.filter(function(key){return key.indexOf('tower-fight-shell-')===0&&key!==CACHE_NAME;}).map(function(key){return caches.delete(key);}));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',function(event){
 var request=event.request;
 if(request.method!=='GET')return;
 var url=new URL(request.url);
 var isAppShell=url.origin===self.location.origin;
 var isVendor=REMOTE_SCRIPTS.indexOf(request.url.split('?')[0])!==-1;
 if(!isAppShell&&!isVendor)return;
 if(isAppShell&&request.mode==='navigate'){
  event.respondWith((async function(){
   var cache=await caches.open(CACHE_NAME);
   try{
    var controller=new AbortController();
    var timer=setTimeout(function(){controller.abort();},5000);
    var response=await fetch(request,{signal:controller.signal});
    clearTimeout(timer);
    if(response&&response.ok)cache.put('./index.html',response.clone());
    return response;
   }catch(e){return (await cache.match(request))||(await cache.match('./index.html'))||Response.error();}
  })());
  return;
 }
 event.respondWith((async function(){
  var cache=await caches.open(CACHE_NAME);
  var cached=await cache.match(request);
  if(cached)return cached;
  try{
   var response=await fetch(request);
   if(response&&(response.ok||response.type==='opaque'))cache.put(request,response.clone());
   return response;
  }catch(e){return cached||Response.error();}
 })());
});
