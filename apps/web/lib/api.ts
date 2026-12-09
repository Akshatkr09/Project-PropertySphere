const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
export type ApiError = { error?: { code?: string; message?: string } };
export async function api<T>(path:string, options:RequestInit = {}):Promise<T>{
  const token = typeof window !== 'undefined' ? localStorage.getItem('ps_access') : null;
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set('Content-Type','application/json');
  if(token) headers.set('Authorization',`Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`,{...options,headers,cache:'no-store'});
  const body = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error((body as ApiError).error?.message || 'The request could not be completed.');
  return body as T;
}
export type User = {id:string;email:string;fullName:string;role:'OWNER'|'BROKER'|'TENANT'|'FACILITY_MANAGER'|'ADMIN'};
export function saveSession(data:{accessToken:string;refreshToken:string;user:User}){localStorage.setItem('ps_access',data.accessToken);localStorage.setItem('ps_refresh',data.refreshToken);localStorage.setItem('ps_user',JSON.stringify(data.user));}
export function getUser():User|null{if(typeof window==='undefined')return null;try{const v=localStorage.getItem('ps_user');return v?JSON.parse(v):null;}catch{return null;}}
export function clearSession(){if(typeof window==='undefined')return;localStorage.removeItem('ps_access');localStorage.removeItem('ps_refresh');localStorage.removeItem('ps_user');}
