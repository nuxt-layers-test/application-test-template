import {z} from 'zod'
import {defineConfigurationSetting} from '@nuxt-layers/configuration/contracts'
import {messageQueuePolicyKeys,messageQueueSettingBounds,messageQueueConfigurationKey} from '@nuxt-layers/message-queue/server'

// Register once with the existing host catalogue. Configuration owns effective values.
export const messageQueueDeclarations=messageQueuePolicyKeys.map(key=>{
 const bound=messageQueueSettingBounds[key]
 const schema=z.number().int().min(bound.min).max(bound.max)
 return defineConfigurationSetting({key:messageQueueConfigurationKey(key),owner:'message-queue',version:1,
  schema,validate:async({value})=>schema.safeParse(value).success,default:bound.default,
  scopes:['platform','tenant'],visibility:'server',sensitivity:'organisational',risk:'high'})
})
