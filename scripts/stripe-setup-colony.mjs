// Idempotent product catalog integration in colony's EXISTING Stripe account.
// Creates a public product / recurring price only. No customer or checkout session.
// Credential is supplied by the existing Mac mini-envstack broker.
import {writeFileSync} from 'node:fs';
const token=process.env.STRIPE_COLONY_SECRET_KEY;
const canonicalAccount='acct_1QEF71AkhAbikXo1';
if(!token)throw Error('STRIPE_COLONY_SECRET_KEY is not configured');
async function api(path,form) {
  const response=await fetch('https://api.stripe.com/v1'+path,{
    method:form?'POST':'GET',
    headers:{Authorization:'Bearer '+token,'Stripe-Version':'2026-10-28.endive',
      ...(form?{'Content-Type':'application/x-www-form-urlencoded'}:{})},
    ...(form?{body:form.toString()}:{})});
  const data=await response.json();
  if(!response.ok)throw Error('Stripe '+response.status+': '+(data.error?.code||data.error?.type||'request error'));
  return data;
}
async function paginate(path){
  const out=[];let after;
  for(let page=0;page<15;page++){
    const result=await api(path+(path.includes('?')?'&':'?')+'limit=100'+
      (after?'&starting_after='+encodeURIComponent(after):''));
    out.push(...result.data);
    if(!result.has_more)return out;
    if(!result.data.length)throw Error('Unexpected empty Stripe continuation');
    after=result.data.at(-1).id;
  }
  throw Error('Exceeded Stripe pagination bound');
}
const account=await api('/account');
if(account.id!==canonicalAccount)throw Error('This is not the colony Stripe account; no writes performed');
let product=(await paginate('/products?active=true')).find(x=>x.metadata?.slug==='pricklypair');
let productCreated=false,priceCreated=false;
if(!product){
  const form=new URLSearchParams();
  form.set('name','pricklypair');
  form.set('description','Self-hosted authorization, encrypted vault and agent permissions; $7/month');
  form.set('metadata[slug]','pricklypair');
  form.set('metadata[company]','colony.technology');
  product=await api('/products',form);
  productCreated=true;
}
if(product.metadata?.slug!=='pricklypair'||!product.active||!product.livemode)
  throw Error('Existing product does not match canonical live catalog');
let price=(await paginate('/prices?product='+encodeURIComponent(product.id)+'&active=true'))
  .find(x=>x.currency==='usd'&&x.unit_amount===700&&x.recurring?.interval==='month'&&
    x.recurring?.interval_count===1&&x.livemode);
if(!price){
  const form=new URLSearchParams();
  form.set('product',product.id);
  form.set('currency','usd');form.set('unit_amount','700');
  form.set('recurring[interval]','month');
  form.set('nickname','pricklypair $7 monthly');
  form.set('metadata[slug]','pricklypair');
  price=await api('/prices',form);
  priceCreated=true;
}
const [p1,p2]=await Promise.all([api('/products/'+product.id),api('/prices/'+price.id)]);
if(p1.metadata?.slug!=='pricklypair'||p2.product!==p1.id||!p2.active||
  p2.unit_amount!==700||p2.currency!=='usd'||p2.recurring?.interval!=='month'||
  !p2.livemode)throw Error('Stripe catalog readback failed');
const receipt={account:account.id,company:'colony.technology',product_id:product.id,
  price_id:price.id,amount_usd_monthly:7,mode:'live',productCreated,priceCreated,
  charged_customers:0,checkout_enabled:false};
writeFileSync('site-export/colony-stripe-catalog.json',JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(receipt,null,2));
