const uuid=value=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
export function chipLinkToken(value,roots){
 const text=String(value||'').trim()
 if(!text||text.length>2048)throw Error('Paste a Chip In chore-chip link.')
 if(uuid(text))return text
 let url
 try{url=new URL(text)}catch{throw Error('Paste a complete Chip In chore-chip link.')}
 const trusted=roots.some(root=>{const r=new URL(root);return url.origin===r.origin&&url.pathname===r.pathname})
 if(!trusted||url.username||url.password||url.searchParams.getAll('tag').length!==1||!uuid(url.searchParams.get('tag')||''))throw Error('This is not a valid Chip In chore-chip link.')
 return url.searchParams.get('tag')
}
