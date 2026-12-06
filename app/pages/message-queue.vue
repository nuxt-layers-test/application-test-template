<script setup lang="ts">
import { MessageQueueOperations as Operations, UiButton, UiSurface } from '#components'
import type {QueryKind,QueryFilter,HistoryResult,NativeExportRequest,ExportResult} from '@nuxt-layers/message-queue/server'
useHead({title:'Message Queue'})
const {data:session,status:sessionStatus}=useTestLocalSession()
type Access={tenantId:string;role:'operator'|'reader';canControl:boolean}
const access=shallowRef<Access|null>(null)
const state=ref<'loading'|'denied'|'unavailable'|'ready'>('loading')
const applying=ref(false),confirmed=ref(false),notice=ref(''),generation=ref(0)
let request=0
async function resolveAccess(){
 const id=++request
 access.value=null;state.value='loading';notice.value='';confirmed.value=false
 if(sessionStatus.value==='pending'||sessionStatus.value==='idle')return
 if(!session.value?.actor||session.value.actor==='outsider'){state.value='denied';return}
 try{
  const value=await $fetch<Access>('/api/message-queue/session',{cache:'no-store'})
  if(id===request){access.value=value;state.value='ready'}
 }catch(e){if(id===request)state.value=[401,403].includes((e as {statusCode?:number}).statusCode??0)?'denied':'unavailable'}
}
watch([()=>session.value?.actor,sessionStatus],()=>{void resolveAccess()},{immediate:true})
onBeforeUnmount(()=>{++request})
async function load(kind:QueryKind,cursor:string|null,filter:QueryFilter={}):Promise<HistoryResult>{
 try{return await $fetch<HistoryResult>('/api/message-queue/history',{cache:'no-store',query:{kind,...(cursor?{cursor}:{}),...(filter.search?{search:filter.search}:{}),...(filter.state?{state:filter.state}:{})}})}
 catch(e){return {state:[401,403].includes((e as {statusCode?:number}).statusCode??0)?'refused':'unavailable'}}
}
async function exportData(body:NativeExportRequest):Promise<ExportResult>{
 try{return await $fetch<ExportResult>('/api/message-queue/export',{method:'POST',body})}
 catch(e){return {state:[401,403].includes((e as {statusCode?:number}).statusCode??0)?'refused':'unavailable'}}
}
async function control(body:Record<string,unknown>){
 try{return await $fetch<{state:string;auditState?:string}>('/api/message-queue/control',{method:'POST',body})}
 catch(e){return {state:[401,403].includes((e as {statusCode?:number}).statusCode??0)?'refused':'unknown'}}
}
const replay=(targetId:string,reason:string,requestId:string)=>control({action:'replay',targetId,reason,requestId})
async function applyConfiguration(){
 if(!confirmed.value||!access.value?.canControl||applying.value)return
 const id=request
 applying.value=true;notice.value='Applying verified effective Configuration…'
 try{
  const result=await $fetch<{state:string;reference?:string}>('/api/message-queue/configuration',{method:'POST',body:{confirmed:true}})
  if(id!==request)return
  if(result.state==='committed'||result.state==='already-applied'){
   notice.value=result.state==='committed'?'Configuration applied; independent Audit custody pending.':'Effective Configuration already applied.'
   confirmed.value=false;generation.value++
  }else notice.value='Configuration not confirmed. Review the effective policy and retry the same action.'
 }catch{if(id===request)notice.value='Configuration application not confirmed; check session and availability.'}
 finally{applying.value=false}
}
</script>
<template>
 <section class="space-y-step-md">
  <div v-if="state==='loading'" role="status">Checking authorised Message Queue access…</div>
  <UiSurface v-else-if="state!=='ready'" as="div" class="space-y-step-sm">
   <h1 class="text-title font-bold">Message Queue</h1>
   <p role="alert">{{ state==='denied'?'Message Queue access is denied for this identity.':'Message Queue access could not be verified.' }}</p>
   <NuxtLink v-if="!session?.actor" to="/sign-in">Sign in</NuxtLink>
  </UiSurface>
  <template v-else-if="access">
   <Operations :key="access.tenantId+'-'+generation" :load="load" :query="load" :control="access.canControl?control:undefined" :replay="access.canControl?replay:undefined" :export-data="access.canControl?exportData:undefined">
    <template #scope>
     <p class="text-caption text-pen-muted-default">Local synthetic {{ session?.actor==='admin'?'installation':'tenant' }} scope · {{ access.role }} · qualified Clock required</p>
     <p v-if="notice" role="status" class="text-body wrap-anywhere">{{ notice }}</p>
    </template>
    <template #administration>
     <UiSurface v-if="access.canControl" as="div" class="space-y-step-sm">
      <h3 class="text-heading font-semibold">Effective Configuration</h3>
      <label class="flex min-h-[44px] items-center gap-step-sm"><input v-model="confirmed" type="checkbox" :disabled="applying"> Confirm application of effective Configuration for this scope</label>
      <UiButton touch-target :disabled="!confirmed" :busy="applying" @click="applyConfiguration">Apply effective Configuration</UiButton>
     </UiSurface>
     <p v-else-if="access.role==='operator'" class="text-caption">Sign in again for protected operations.</p>
    </template>
   </Operations>
  </template>
 </section>
</template>
