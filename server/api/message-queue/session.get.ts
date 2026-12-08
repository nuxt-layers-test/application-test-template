import { defineHostOperation } from '../../utils/host-error-normalisation'
import {requireMqSubject} from '../../utils/message-queue-http'
export default defineHostOperation(async event=>{
 const s=await requireMqSubject(event)
 return {tenantId:s.tenantId,role:s.role,canControl:s.role==='operator'&&s.fresh}
})
