<?php
if (!defined('ABSPATH')) exit;

// Los productos físicos usan el cálculo nativo de WooCommerce.
// Zonas, cobertura, impuestos y precios: WooCommerce → Ajustes → Envío.
// No crear tarifas desde el tema ni convertir productos físicos en virtuales.

function active444_shipping_catalog_cart() {
    if (!WC()->cart || WC()->cart->is_empty()) return false;
    foreach (WC()->cart->get_cart() as $item) {
        if (!active444_is_catalog_product(wc_get_product($item['product_id']))) return false;
    }
    return true;
}

// Anunciar gratuidad antes de conocer el municipio solo si todas las zonas
// que podrían cubrir Colombia ofrecen envío gratuito para el carrito actual.
function active444_free_shipping_in_colombia() {
    if (!active444_shipping_catalog_cart() || get_woocommerce_currency() !== 'COP') return false;
    $packages = WC()->cart->get_shipping_packages();
    if (count($packages) !== 1) return false;
    $package = reset($packages);
    $country_covered = false;
    foreach (WC_Shipping_Zones::get_zones() as $zone) {
        $regions = array_filter($zone['zone_locations'], function ($location) {
            return $location->type !== 'postcode';
        });
        $postcodes = count($regions) !== count($zone['zone_locations']);
        $relevant = !$regions;
        $whole_country = !$regions && !$postcodes;
        foreach ($regions as $region) {
            if (($region->type === 'country' && $region->code === 'CO') ||
                ($region->type === 'continent' && $region->code === 'SA')) {
                $relevant = true;
                if (!$postcodes) $whole_country = true;
            }
            if ($region->type === 'state' && strpos($region->code, 'CO:') === 0) $relevant = true;
        }
        if (!$relevant) continue;
        $available = false;
        foreach ($zone['shipping_methods'] as $method) {
            if ($method->enabled === 'yes' && $method->id === 'free_shipping' && $method->is_available($package)) {
                $available = true;
                break;
            }
        }
        if (!$available) return false;
        if ($whole_country) $country_covered = true;
    }
    // Sin una zona nacional no se infiere cobertura total por el nombre de las zonas.
    return $country_covered;
}

// Ciudades con envío gratis (se compara solo la ciudad, sin importar el departamento). WooCommerce no distingue ciudades en sus zonas,
// por eso solo esta lista se resuelve aquí; el resto de tarifas se administra en Ajustes → Envío.
function active444_free_shipping_cities() {
    return apply_filters('active444_free_shipping_cities', array('bucaramanga', 'floridablanca'));
}

function active444_normalize_city($city) {
    return trim(preg_replace('/\s+/', ' ', strtolower(remove_accents((string)$city))));
}

function active444_package_in_free_city($package) {
    $destination = isset($package['destination']) ? (array)$package['destination'] : array();
    if (($destination['country'] ?? '') !== 'CO') return false;
    return in_array(active444_normalize_city($destination['city'] ?? ''), active444_free_shipping_cities(), true);
}

// Envío gratis en municipios de la lista; en el resto, una tarifa gratuita nativa
// (por ejemplo, desde un importe mínimo) sustituye las tarifas de pago.
add_filter('woocommerce_package_rates', function ($rates, $package = array()) {
    if (!active444_shipping_catalog_cart()) return $rates;
    if (active444_package_in_free_city($package)) {
        $city = ucwords(active444_normalize_city($package['destination']['city']));
        return array('active444_free_city' => new WC_Shipping_Rate(
            'active444_free_city',
            sprintf('%s — envío gratis', $city),
            0,
            array(),
            'free_shipping',
            0
        ));
    }
    $free = array_filter($rates, function ($rate) {
        return $rate->get_method_id() === 'free_shipping';
    });
    return $free ?: $rates;
}, 100, 2);

add_filter('rest_post_dispatch', function ($response, $server, $request) {
    if ($response->get_status() >= 300 || !preg_match('~^/wc/store/v1/cart(?:/|$)~', $request->get_route())) return $response;
    $data = $response->get_data();
    if (!is_array($data) || !isset($data['items'], $data['totals'])) return $response;
    $extensions = (array)($data['extensions'] ?? array());
    $extensions['active444'] = (array)($extensions['active444'] ?? array());
    $extensions['active444']['free_shipping_in_colombia'] = active444_free_shipping_in_colombia();
    $data['extensions'] = $extensions;
    $response->set_data($data);
    return $response;
}, 20, 3);
