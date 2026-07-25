import {requestJSON,type HttpClientConfig} from './http.js';
import type {NotificationInboxPage,NotificationInboxQuery,NotificationPreference} from './types.js';
export type NotificationSdkConfig=HttpClientConfig;
/** User-only notification client. Admin, campaign and internal event APIs are intentionally excluded. */
export class NotificationSdk{
  constructor(private readonly config:NotificationSdkConfig){}
  getInbox(query:NotificationInboxQuery={},accessToken?:string):Promise<NotificationInboxPage>{const p=new URLSearchParams();if(query.page)p.set('page',String(Math.max(1,query.page)));if(query.pageSize)p.set('pageSize',String(Math.min(100,Math.max(1,query.pageSize))));if(query.cursor)p.set('cursor',query.cursor);if(query.category)p.set('category',query.category);if(query.unread!==undefined)p.set('unread',String(query.unread));return this.request(`/notification-api/v1/inbox${p.size?`?${p}`:''}`,'GET',undefined,accessToken)}
  getUnreadCount(accessToken?:string):Promise<{count:number}>{return this.request('/notification-api/v1/unread-count','GET',undefined,accessToken)}
  markRead(id:string,accessToken?:string):Promise<{read:boolean}>{return this.request(`/notification-api/v1/notifications/${encodeURIComponent(id)}/read`,'PUT',undefined,accessToken)}
  markAllRead(accessToken?:string):Promise<{updated:number}>{return this.request('/notification-api/v1/read-all','PUT',undefined,accessToken)}
  getPreferences(accessToken?:string):Promise<{items:NotificationPreference[]}>{return this.request('/notification-api/v1/preferences','GET',undefined,accessToken)}
  savePreferences(items:NotificationPreference[],accessToken?:string):Promise<{items:NotificationPreference[]}>{return this.request('/notification-api/v1/preferences','PUT',{items},accessToken)}
  private request<T>(path:string,method:string,body?:unknown,accessToken?:string):Promise<T>{return requestJSON(this.config,path,method,body,accessToken)}
}
export const createNotificationSdk=(config:NotificationSdkConfig)=>new NotificationSdk(config);
