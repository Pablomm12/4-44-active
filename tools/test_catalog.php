<?php
// Deterministic adapter checks; run with PHP 7.4+ without WordPress or network.
define('ABSPATH', __DIR__);
function add_action(...$args) {}
function add_filter(...$args) {}
function get_option($key) { return $GLOBALS['hide_stock'] ?? 'no'; }
function active444_source() { return array(array('id'=>'legacy','galeriaImagenes'=>array('imagenes/old.jpg'))); }
function wc_get_products($args) { return array_filter($GLOBALS['fixtures'], function($p){return in_array($p->get_type(),array('simple','variable'),true) && $p->get_status()==='publish';}); }
function wc_get_product($id) { return $GLOBALS['fixtures'][$id] ?? null; }
function get_post_field($key,$id) { return $GLOBALS['fixtures'][$id]->data['password'] ?? ''; }
function get_template_directory_uri() { return 'https://example.test/theme'; }
function wp_get_attachment_image_url($id,$size) { return 'https://example.test/media/'.$id.'.jpg'; }
function wc_placeholder_img_src($size) { return 'https://example.test/placeholder.jpg'; }
function sanitize_title($name) { return strtolower($name); }
function wc_attribute_label($name) { return $name; }
function is_wp_error($value) { return false; }
function wp_get_post_terms($id,$taxonomy,$args) { return array('Vestidos','Novedades'); }
function wp_strip_all_tags($text) { return strip_tags($text); }
function wc_get_price_to_display($product) { return (float)$product->get_price(); }
class AttributeFixture {
    function get_variation(){return true;}
    function get_name(){return 'Color';}
    function get_options(){return array('Negro','Blanco');}
    function is_taxonomy(){return false;}
}
class ProductFixture {
    public $data;
    function __construct($id,$data=array()) { $this->data=array_merge(array('id'=>$id,'type'=>'simple','status'=>'publish','price'=>'160000','regular_price'=>'160000','meta'=>array('_active444_catalog'=>'yes'),'catalog_visibility'=>'visible','stock_quantity'=>3,'image_id'=>10,'gallery_image_ids'=>array(11),'attributes'=>array(),'children'=>array(),'name'=>'Prenda','slug'=>'prenda','menu_order'=>0,'featured'=>false,'short_description'=>'<b>Descripción</b>','description'=>'','date_created'=>null,'sku'=>''),$data); }
    function __call($method,$args) { if (strpos($method,'get_')===0) return $this->data[substr($method,4)] ?? null; throw new Exception($method); }
    function get_meta($key){return $this->data['meta'][$key] ?? '';}
    function is_type($type){return $type===$this->data['type'];}
    function is_in_stock(){return $this->data['stock_quantity']!==0;}
    function is_purchasable(){return !$this->is_type('variation') || active444_variation_is_purchasable(true, $this);}
    function backorders_allowed(){return false;}
    function is_on_sale(){return (float)$this->data['price']<(float)$this->data['regular_price'];}
}
require __DIR__.'/../wordpress/inc/catalog.php';
function check($condition,$message) { if (!$condition) {fwrite(STDERR,'FAIL: '.$message.PHP_EOL);exit(1);} echo 'PASS: '.$message.PHP_EOL; }
$GLOBALS['fixtures']=array(
  1=>new ProductFixture(1),
  2=>new ProductFixture(2,array('meta'=>array())),
  3=>new ProductFixture(3,array('catalog_visibility'=>'hidden')),
  4=>new ProductFixture(4,array('status'=>'draft')),
  5=>new ProductFixture(5,array('meta'=>array('_active444_source'=>'legacy','_active444_catalog'=>'no'))),
  6=>new ProductFixture(6,array('password'=>'private')),
  7=>new ProductFixture(7,array('type'=>'variable','attributes'=>array(new AttributeFixture()),'children'=>array(8))),
  8=>new ProductFixture(8,array('type'=>'variation','attributes'=>array('color'=>''),'stock_quantity'=>0,'price'=>'120000')),
  9=>new ProductFixture(9,array('meta'=>array('_active444_source'=>'legacy','_active444_media_migrated'=>'yes'),'image_id'=>0,'gallery_image_ids'=>array())),
);
$items=active444_catalog();
check(array_column($items,'wooId')===array(1,7,9),'exclude demo, hidden, draft, explicit exclusion, password, variation parents');
check($items[0]['variantes'][0]['wooId']===1 && $items[0]['variantes'][0]['seleccion']===array(),'simple product purchasable with real ID and no options');
check($items[0]['descripcion']==='Descripción','description comes from WooCommerce as plain text');
check(count($items[1]['variantes'])===2 && $items[1]['variantes'][1]['seleccion']['Color']==='Blanco','wildcard variation expands exact selections');
check($items[1]['variantes'][0]['stock']===0 && $items[1]['variantes'][0]['wooId']===8,'sold out selection retains server ID but cannot buy');
check($items[1]['descuento']===25.0,'discount reflects live WooCommerce price');
check($items[2]['imagenPrincipal']==='https://example.test/placeholder.jpg','removed migrated photos never revive legacy media');
check(count($items[0]['categorias'])===2,'multiple product categories retained');
$GLOBALS['fixtures'][7]->data['stock_quantity'] = 0;
$GLOBALS['fixtures'][8]->data['parent_id'] = 7;
$GLOBALS['fixtures'][8]->data['stock_quantity'] = 3;
$items = active444_catalog();
check($items[1]['variantes'][0]['stock'] === 0, 'sold-out parent blocks stocked variations in catalog');
check(!$GLOBALS['fixtures'][8]->is_purchasable(), 'sold-out parent blocks purchase');
$GLOBALS['fixtures'][7]->data['stock_quantity'] = 3;
check($GLOBALS['fixtures'][8]->is_purchasable() && active444_catalog()[1]['variantes'][0]['stock'] === 3, 'restocking parent restores purchasable variations');
$GLOBALS['fixtures']=array();
check(active444_catalog()===array(),'empty WooCommerce catalog never falls back to historical products');
echo "Catalog adapter checks complete. Run staging acceptance separately.\n";
