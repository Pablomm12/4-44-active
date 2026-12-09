<?php
// Pruebas sin WordPress, red ni base de datos. Las condiciones de cada método las decide WooCommerce.
define('ABSPATH', __DIR__);
$hooks = array();
function add_filter($name, $callback, ...$args) { $GLOBALS['hooks'][$name] = $callback; }
function WC() { return $GLOBALS['wc']; }
function apply_filters($name, $value) { return $value; }
function remove_accents($text) { return strtr($text, array('á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','Á'=>'A','É'=>'E','Í'=>'I','Ó'=>'O','Ú'=>'U')); }
class WC_Shipping_Rate {
    public $id; public $label; public $cost; public $method_id;
    function __construct($id, $label, $cost, $taxes, $method_id, $instance_id) { $this->id=$id; $this->label=$label; $this->cost=$cost; $this->method_id=$method_id; }
    function get_method_id() { return $this->method_id; }
}
function get_woocommerce_currency() { return 'COP'; }
function wc_get_product($id) { return $id; }
function active444_is_catalog_product($product) { return $product === 10; }
class ShippingCartFixture {
    public $product = 10;
    public $package_count = 1;
    function is_empty() { return false; }
    function get_cart() { return array(array('product_id'=>$this->product)); }
    function get_shipping_packages() { return array_fill(0, $this->package_count, array('destination'=>array('country'=>'CO'))); }
}
class WC_Shipping_Zones {
    static function get_zones() { return $GLOBALS['zones']; }
}
class ShippingMethodFixture {
    public $enabled = 'yes';
    public $id = 'free_shipping';
    public $available = true;
    function is_available($package) { return $this->available; }
    function get_method_id() { return $this->id; }
}
function zone($type, $code, $method) {
    return array('zone_locations'=>array((object)array('type'=>$type,'code'=>$code)), 'shipping_methods'=>array($method));
}
function check($value, $message) {
    if (!$value) { fwrite(STDERR, 'FAIL: '.$message.PHP_EOL); exit(1); }
    echo 'PASS: '.$message.PHP_EOL;
}
require __DIR__.'/../wordpress/inc/shipping.php';
$wc = (object)array('cart'=>new ShippingCartFixture());
$national = new ShippingMethodFixture();
$local = new ShippingMethodFixture();
$foreign = new ShippingMethodFixture();
$foreign->available = false;
$zones = array(zone('state','CO:CO-SAN',$local), zone('country','CO',$national), zone('country','US',$foreign));
check(active444_free_shipping_in_colombia(), 'anuncia gratuidad cuando todas las zonas CO la ofrecen; ignora zonas extranjeras');
$local->available = false;
check(!active444_free_shipping_in_colombia(), 'no promete gratuidad si una zona colombiana no cumple el requisito nativo');
$local->available = true;
$national->enabled = 'no';
check(!active444_free_shipping_in_colombia(), 'no anuncia metodos deshabilitados');
$national->enabled = 'yes';
$zones = array(zone('state','CO:CO-SAN',$local));
check(!active444_free_shipping_in_colombia(), 'una zona departamental no garantiza toda Colombia');
$zones = array(zone('country','CO',$national));
$zones[0]['zone_locations'][] = (object)array('type'=>'postcode','code'=>'680001');
check(!active444_free_shipping_in_colombia(), 'una zona nacional limitada por codigo postal no garantiza todo el pais');
$zones = array(zone('country','CO',$national));
$wc->cart->package_count = 2;
check(!active444_free_shipping_in_colombia(), 'varios paquetes no reciben una promesa global sin validacion');
$wc->cart->package_count = 1;
$paid = new ShippingMethodFixture();
$paid->id = 'flat_rate';
$filter = $hooks['woocommerce_package_rates'];
check($filter(array('paid'=>$paid,'free'=>$national)) === array('free'=>$national), 'se elige la oferta gratuita nativa en vez de cobrar la anterior');
check($filter(array('paid'=>$paid)) === array('paid'=>$paid), 'sin opcion gratuita no altera las tarifas');
$wc->cart->product = 99;
check($filter(array('paid'=>$paid,'free'=>$national)) === array('paid'=>$paid,'free'=>$national), 'conserva el comportamiento de otros catalogos');
check(!active444_free_shipping_in_colombia(), 'otros catalogos no reciben la promesa global');
$wc->cart->product = 10;
class ResponseFixture {
    public $data;
    function __construct() { $this->data = array('items'=>array(), 'totals'=>array(), 'extensions'=>(object)array('other'=>(object)array('keep'=>true))); }
    function get_status() { return 200; }
    function get_data() { return $this->data; }
    function set_data($data) { $this->data = $data; }
}
$bga = function ($city, $state = 'CO-SAN', $country = 'CO') { return array('destination'=>array('city'=>$city,'state'=>$state,'country'=>$country)); };
$rates = $filter(array('paid'=>$paid), $bga('  BUCARAMANGA '));
check(array_keys($rates) === array('active444_free_city') && $rates['active444_free_city']->cost === 0 && $rates['active444_free_city']->method_id === 'free_shipping', 'Bucaramanga recibe envio gratis aunque cambien mayusculas o espacios');
check($filter(array('paid'=>$paid), $bga('Bucaramanga'))['active444_free_city']->label === 'Bucaramanga — envío gratis', 'la etiqueta usa el nombre normalizado del municipio');
check(array_keys($filter(array('paid'=>$paid), $bga('Bucaramanga', 'CO-ANT'))) === array('active444_free_city'), 'la regla depende solo de la ciudad, no del departamento');
check($filter(array('paid'=>$paid), $bga('Floridablanca'))['active444_free_city']->label === 'Floridablanca — envío gratis', 'Floridablanca tambien recibe envio gratis');
check($filter(array('paid'=>$paid), $bga('Giron')) === array('paid'=>$paid), 'otros municipios de Santander conservan su tarifa');
check($filter(array('paid'=>$paid), $bga('Bucaramanga', 'CO-SAN', 'US')) === array('paid'=>$paid), 'fuera de Colombia no aplica');
$wc->cart->product = 99;
check($filter(array('paid'=>$paid), $bga('Bucaramanga')) === array('paid'=>$paid), 'otros catalogos no reciben envio gratis por ciudad');
$wc->cart->product = 10;
class RequestFixture { function get_route() { return '/wc/store/v1/cart'; } }
$response = $hooks['rest_post_dispatch'](new ResponseFixture(), null, new RequestFixture());
check($response->data['extensions']['active444']['free_shipping_in_colombia'] === true, 'la respuesta del carrito expone la elegibilidad del servidor');
check($response->data['extensions']['other']->keep, 'conserva extensiones ajenas y admite un objeto de extensiones');
