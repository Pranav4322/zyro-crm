import express from 'express'
import {fileURLToPath} from 'node:url'
import {connect} from './db.js'
import {createApp} from './app.js'
if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required in production')
const app=createApp(await connect()), dist=fileURLToPath(new URL('../dist',import.meta.url))
app.use(express.static(dist)); app.get('*',(req,res)=>res.sendFile(dist+'/index.html'))
app.listen(process.env.PORT||4000,()=>console.log('ZYRO CRM on port '+(process.env.PORT||4000)))
