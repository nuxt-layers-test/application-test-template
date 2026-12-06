<script setup lang="ts">
import AuditOperator from '@nuxt-layers/audit/operator'
import type {OperatorRequest,OperatorResult} from '@nuxt-layers/audit/operator-server'
const {data:session,status}=useTestLocalSession()
const router=useRouter()
watchEffect(()=>{if(status.value==='success'&&!session.value?.actor)void router.replace('/sign-in')})
const invoke=(input:OperatorRequest)=>$fetch<OperatorResult>('/api/audit-operation',{method:'POST',body:input,retry:0,cache:'no-store'})
const sources=[{id:'application-test-template',label:'Application Test Template'}]
</script>
<template>
 <AuditOperator v-if="session?.actor" :key="session.actor" :sources="sources" purpose="acceptance" :invoke="invoke" :allow-commands="session.actor!=='reader'"/>
 <p v-else role="status">Checking authorised Audit access…</p>
</template>
