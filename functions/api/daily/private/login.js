import {owner} from '../../../../lib/daily/auth.js';
export async function onRequestGet(context){const auth=await owner(context);if(auth.error)return auth.error;return new Response(null,{status:303,headers:{Location:'/daily/','Cache-Control':'no-store'}});}
