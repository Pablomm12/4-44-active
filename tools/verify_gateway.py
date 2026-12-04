"""Opt-in integration check: create one UNPAID test order, never follow or pay its link.

After running, cancel the reported order from the authenticated WooCommerce admin.
No tokens, customer keys, or payment links are written to disk or printed.
"""
import argparse
import json
import urllib.request
import urllib.error
from urllib.parse import urlsplit
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('--create-test-order',action='store_true')
args=parser.parse_args()
if not args.create_test_order:
    parser.error('Use --create-test-order explicitly; this creates an unpaid WooCommerce test order.')

base='http://localhost:4444/store-api/'
token=''
def request(path,body=None):
    global token
    headers={'Accept':'application/json'}
    if token:headers['Cart-Token']=token
    if body is not None:headers['Content-Type']='application/json'
    try:
        response=urllib.request.urlopen(urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=headers),timeout=100)
    except urllib.error.HTTPError as error:
        details=json.load(error)
        print(json.dumps({'failedEndpoint':path,'httpStatus':error.code,'code':details.get('code'),'message':details.get('message')},ensure_ascii=False))
        raise SystemExit(1)
    with response:
        token=response.headers.get('Cart-Token') or token
        return json.load(response)

catalog=request('catalog')
variant=next(v for v in catalog[0]['variantes'] if v['stock']>0)
request('cart')
cart=request('cart/add-item',{'id':variant['wooId'],'quantity':1})
states=request('config')['states']
state=next(code for code,name in states.items() if name=='Santander')
address={'first_name':'Prueba','last_name':'Integración 444','company':'PRUEBA TECNICA SIN ENTREGA','email':'qa-444-active@example.invalid','phone':'0000000000','address_1':'Prueba técnica sin entrega','address_2':'','city':'Bucaramanga','state':state,'postcode':'','country':'CO'}
shipping={k:v for k,v in address.items() if k not in ('email','phone')}
cart=request('cart/update-customer',{'billing_address':address,'shipping_address':shipping})
result=request('checkout',{'billing_address':address,'shipping_address':shipping,'payment_method':'crezcapay','payment_data':[],'create_account':False,'expected_total':cart['totals']['total_price'],'customer_note':'PRUEBA TECNICA DE INTEGRACION. NO ENTREGAR. NO PAGAR. CANCELAR TRAS VERIFICACION.'})
payment=result.get('payment_result',{})
host=urlsplit(payment.get('redirect_url','')).hostname
evidence={'orderId':result.get('order_id'),'status':result.get('status'),'gateway':result.get('payment_method'),'paymentStatus':payment.get('payment_status'),'redirectHost':host,'amountMinorUnits':cart['totals']['total_price'],'currency':'COP','paymentCompleted':False,'linkFollowed':False,'requiresCancellation':True}
print(json.dumps(evidence,ensure_ascii=False))
path=Path(__file__).resolve().parents[1]/'docs'/'evidencias'/'gateway-verification.json'
path.write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n')
if host not in ('pay.pagos.crezcamos.com','pay.crezcapay.probamos.co'):
    raise RuntimeError('Unexpected payment destination; inspect the reported order without retrying.')
