import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import pg from 'pg'
export function auditPool(kind='runtime'){
 if(!['runtime','migration'].includes(kind))throw Error('Invalid Audit connection role')
 const root=process.env.LOCALAPPDATA
 if(!root)throw Error('Protected Audit connection unavailable')
 let c
 try{c=JSON.parse(readFileSync(join(root,'NuxtLayers','development','owners','audit',kind+'.json'),'utf8'))}catch{throw Error('Protected Audit connection unavailable')}
 if(c.schema!=='audit'||c.user!=='nl_audit_'+kind||c.host!=='127.0.0.1'||c.port!==5432||c.database!=='nuxt_layers'||typeof c.password!=='string'||!/^[a-f0-9]{64}$/.test(c.password))throw Error('Invalid Audit connection')
 return new pg.Pool({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,max:4,connectionTimeoutMillis:5000,statement_timeout:15000})
}
