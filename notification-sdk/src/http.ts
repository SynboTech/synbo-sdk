export type HttpClientConfig={baseUrl:string;timeoutMs?:number;retries?:number;getAccessToken?:()=>Promise<string|undefined>;onUnauthorized?:()=>Promise<string|undefined>};
export class HttpError extends Error{constructor(readonly code:string,message:string,readonly status?:number){super(message);this.name='HttpError'}}
const retryable=new Set([408,429,500,502,503,504]);
export async function requestJSON<T>(config:HttpClientConfig,path:string,method='GET',body?:unknown,accessToken?:string):Promise<T>{
  const retries=Math.max(0,config.retries??1);let token=accessToken??await config.getAccessToken?.();let refreshed=false;let last:unknown;
  for(let attempt=0;attempt<=retries;attempt+=1){try{
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),config.timeoutMs??15000);
    let response:Response;try{response=await fetch(`${config.baseUrl.replace(/\/+$/,'')}/${path.replace(/^\/+/,'')}`,{method,signal:controller.signal,headers:{Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)})}finally{clearTimeout(timeout)}
    if(response.status===401&&config.onUnauthorized&&!refreshed){refreshed=true;const next=await config.onUnauthorized();if(next&&next!==token){token=next;attempt-=1;continue}}
    const text=await response.text();let payload:unknown;try{payload=text?JSON.parse(text):undefined}catch{throw new HttpError('INVALID_JSON','Invalid notification response',response.status)}
    if(!response.ok){const error=(payload as {error?:{code?:string;message?:string}})?.error;throw new HttpError(error?.code||`HTTP_${response.status}`,error?.message||`Notification API ${response.status}`,response.status)}
    return payload as T;
  }catch(error){last=error;if(error instanceof HttpError&&error.status&&!retryable.has(error.status))break;if(attempt>=retries)break;await new Promise(resolve=>setTimeout(resolve,250*2**attempt))}}
  if(last instanceof HttpError)throw last;throw new HttpError('NOTIFICATION_NETWORK_ERROR',last instanceof Error?last.message:'Notification network error');
}
