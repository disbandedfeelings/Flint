import { app } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export class LocalData {
  private readonly file = path.join(app.getPath('userData'), 'data.json');
  private queue: Promise<unknown> = Promise.resolve();
  async load(): Promise<any> { try { return JSON.parse(await fs.readFile(this.file, 'utf8')); } catch { return { chats: [], workflows: [] }; } }
  private async update(fn: (data: any) => void) { this.queue = this.queue.then(async () => { const data = await this.load(); fn(data); await fs.mkdir(path.dirname(this.file), { recursive: true }); const temp=this.file+'.tmp'; await fs.writeFile(temp,JSON.stringify(data,null,2),'utf8'); await fs.rename(temp,this.file); }); return this.queue; }
  async chats() { return (await this.load()).chats; }
  async saveMessage(conversationId:string, role:string, content:string) { if(!/^[\w-]{1,180}$/.test(conversationId)||!['user','assistant'].includes(role)||typeof content!=='string'||content.length>20000)throw new Error('Invalid conversation message'); await this.update(data=>{let chat=data.chats.find((x:any)=>x.id===conversationId);if(!chat){chat={id:conversationId,title:content.slice(0,72)||'New chat',messages:[],updatedAt:new Date().toISOString()};data.chats.unshift(chat)}chat.messages.push({role,content,createdAt:new Date().toISOString()});chat.updatedAt=new Date().toISOString();data.chats=data.chats.slice(0,50)}); }
  async deleteChat(id:string){await this.update(data=>{data.chats=data.chats.filter((x:any)=>x.id!==id)});}
  async workflows() { return (await this.load()).workflows; }
  async saveWorkflow(input:any) { if(!input||typeof input.name!=='string'||!input.name.trim()||input.name.length>100||!Array.isArray(input.prompts)||input.prompts.some((x:any)=>typeof x!=='string'||x.length>20000)||input.prompts.length>30)throw new Error('Invalid workflow');const id=typeof input.id==='string'?input.id:randomUUID();await this.update(data=>{const old=data.workflows.findIndex((x:any)=>x.id===id);const next={id,name:input.name.trim(),prompts:input.prompts,schedule:typeof input.schedule==='string'?input.schedule:'manual',enabled:input.enabled!==false,updatedAt:new Date().toISOString()};old<0?data.workflows.unshift(next):data.workflows.splice(old,1,next)});return id; }
  async workflow(id:string) { return (await this.workflows()).find((x:any)=>x.id===id); }
  async deleteWorkflow(id:string) { await this.update(data=>{data.workflows=data.workflows.filter((x:any)=>x.id!==id)}); }
}
