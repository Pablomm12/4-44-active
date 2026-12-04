"""Saved Postman v3 checks. Uses a fresh guest cart; never initiates payment."""
from pathlib import Path
import json

root=Path(__file__).resolve().parents[1]/'postman'/'collections'/'4.44-commerce'
(root/'.resources').mkdir(parents=True,exist_ok=True)
(root/'.resources'/'definition.yaml').write_text('''$kind: collection
name: 4.44 Active commerce
description: Live WooCommerce cart checks through the local preview proxy. No payment is created.
variables:
  base_url: 'http://localhost:4444/store-api'
''')
def request(name,order,path,script,body=None,token=True):
    text=f'$kind: http-request\nname: {json.dumps(name)}\norder: {order}\nmethod: {"POST" if body is not None else "GET"}\nurl: "{{{{base_url}}}}/{path}"\nsettings:\n  disableCookies: true\n'
    if token or body is not None:
        text+='headers:\n'
        if token: text+='  Cart-Token: "{{cart_token}}"\n'
        if body is not None:text+='  Content-Type: application/json\n'
    if body is not None:text+='body:\n  type: json\n  content: |-\n    '+body+'\n'
    text+='scripts:\n  - type: afterResponse\n    language: text/javascript\n    code: |-\n'+'\n'.join('      '+line for line in script.splitlines())+'\n'
    (root/f'{order:02d}-{name.lower().replace(" ","-")}.request.yaml').write_text(text)

request('Catalog mapping',10,'catalog', '''pm.test('Catalog has real products',()=>{pm.response.to.have.status(200);pm.expect(pm.response.json()).to.be.an('array').that.is.not.empty;});
const products=pm.response.json();
pm.test('Every product and variant is mapped to WooCommerce',()=>{products.forEach(p=>{pm.expect(p.wooId).to.be.above(0);p.variantes.forEach(v=>pm.expect(v.wooId).to.be.above(0));});});
const first=products[0].variantes.find(v=>v.stock>=3);const second=products[1].variantes.find(v=>v.stock>=1);
pm.collectionVariables.set('first_id',first.wooId);pm.collectionVariables.set('first_price',first.precio);pm.collectionVariables.set('second_id',second.wooId);pm.collectionVariables.set('second_price',second.precio);''',token=False)
request('Checkout configuration',20,'config', '''pm.test('Colombian departments are available',()=>{pm.response.to.have.status(200);pm.expect(Object.keys(pm.response.json().states).length).to.be.above(30);});''',token=False)
request('Fresh guest cart',30,'cart', '''pm.test('Fresh cart and COP currency',()=>{pm.response.to.have.status(200);pm.expect(pm.response.json().items).to.have.lengthOf(0);pm.expect(pm.response.json().totals.currency_code).to.eql('COP');});
pm.test('CrezcaPay is available',()=>pm.expect(pm.response.json().payment_methods).to.include('crezcapay'));
pm.test('Guest session has a cart token',()=>pm.expect(pm.response.headers.get('Cart-Token')).to.be.a('string').and.not.empty);
pm.collectionVariables.set('cart_token',pm.response.headers.get('Cart-Token'));''',token=False)
request('Reject missing token',40,'cart/add-item', '''pm.test('Mutation without a session is rejected',()=>pm.expect([401,403]).to.include(pm.response.code));''','{"id":{{first_id}},"quantity":1}',token=False)
request('Server price wins',50,'cart/add-item', '''pm.test('Valid variant is added',()=>{pm.response.to.have.status(201);pm.expect(pm.response.json().items).to.have.lengthOf(1);});
const cart=pm.response.json();pm.collectionVariables.set('first_key',cart.items[0].key);
pm.test('Client price is ignored',()=>pm.expect(Number(cart.items[0].prices.price)).to.eql(Number(pm.collectionVariables.get('first_price'))*10**cart.totals.currency_minor_unit));
pm.test('No shipping calculation for 4.44 products',()=>pm.expect(cart.needs_shipping).to.eql(false));''','{"id":{{first_id}},"quantity":1,"price":1}')
request('Reject zero quantity',60,'cart/add-item', '''pm.test('Zero quantity is rejected',()=>pm.expect([400,409]).to.include(pm.response.code));''','{"id":{{first_id}},"quantity":0}')
request('Add second product',70,'cart/add-item', '''pm.test('Distinct variants remain separate',()=>{pm.response.to.have.status(201);pm.expect(pm.response.json().items).to.have.lengthOf(2);});
const second=pm.response.json().items.find(i=>i.id===Number(pm.collectionVariables.get('second_id')));pm.collectionVariables.set('second_key',second.key);''','{"id":{{second_id}},"quantity":1}')
request('Update quantity',80,'cart/update-item', '''pm.test('Quantity and total update on server',()=>{pm.response.to.have.status(200);const cart=pm.response.json();pm.expect(cart.items.reduce((n,i)=>n+i.quantity,0)).to.eql(3);pm.expect(Number(cart.totals.total_price)).to.eql((2*Number(pm.collectionVariables.get('first_price'))+Number(pm.collectionVariables.get('second_price')))*10**cart.totals.currency_minor_unit);});''','{"key":"{{first_key}}","quantity":2}')
request('Reject negative quantity',90,'cart/update-item', '''pm.test('Negative quantity is rejected',()=>pm.expect([400,409]).to.include(pm.response.code));''','{"key":"{{first_key}}","quantity":-1}')
request('Remove first line',100,'cart/remove-item', '''pm.test('Removing a line preserves the other variant',()=>{pm.response.to.have.status(200);const cart=pm.response.json();pm.expect(cart.items).to.have.lengthOf(1);pm.expect(cart.items[0].id).to.eql(Number(pm.collectionVariables.get('second_id')));});''','{"key":"{{first_key}}"}')
request('Empty cart',110,'cart/remove-item', '''pm.test('Test cart is empty after cleanup',()=>{pm.response.to.have.status(200);pm.expect(pm.response.json().items).to.have.lengthOf(0);pm.expect(Number(pm.response.json().totals.total_price)).to.eql(0);});''','{"key":"{{second_key}}"}')
request('Reject empty checkout',120,'checkout', '''pm.test('Empty checkout does not initiate payment',()=>pm.expect([400,409]).to.include(pm.response.code));''','{"payment_method":"crezcapay","payment_data":[]}')
print(root)
