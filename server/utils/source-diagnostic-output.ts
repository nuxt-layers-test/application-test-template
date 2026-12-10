// Host-owned public diagnostic output. No Logging, storage or transport dependency.
export type DiagnosticConsumer<C>=(context:C,projection:unknown,occurredAt:string)=>Promise<unknown>
export function createSourceDiagnosticOutput<C>(){
 const consumers=new WeakMap<object,DiagnosticConsumer<C>>()
 return {
  connect(owner:object,consumer:DiagnosticConsumer<C>){
   if(consumers.has(owner))throw Error('Source diagnostic output already connected')
   consumers.set(owner,consumer)
   return ()=>{if(consumers.get(owner)===consumer)consumers.delete(owner)}
  },
  async publish(owner:object,context:C,projection:unknown,occurredAt:string){
   try{await consumers.get(owner)?.(context,projection,occurredAt)}
   catch{ /* ordinary diagnostics cannot change a source operation's outcome */ }
  },
 }
}
