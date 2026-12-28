<?php
/**
 * Plugin Name: c0dx: Ask AI
 * Plugin URI: https://github.com/c0dx-dev/ask-ai
 * Update URI: https://github.com/c0dx-dev/ask-ai
 * Description: Lets visitors choose a preset question or ask their own about the current page in an AI service of their choice.
 * Version: 0.3.0
 * Requires at least: 6.8
 * Requires PHP: 8.0
 * Author: c0dx
 * License: GPL-3.0-only
 * Text Domain: ask-ai
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/language.php';
require_once __DIR__ . '/updater.php';
C0DX_Ask_AI_Updater::register();
require_once __DIR__ . '/prompts.php';
require_once __DIR__ . '/settings.php';
if ( is_admin() ) {
    require_once __DIR__ . '/admin.php';
}

function c0dx_ask_ai_page() {
    if ( is_admin() || ! is_singular() || is_preview() || is_feed() || is_embed() ||
        wp_doing_ajax() || wp_is_json_request() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
        return null;
    }
    $post = get_queried_object();
    if ( ! ( $post instanceof WP_Post ) || 'publish' !== $post->post_status ||
        '' !== $post->post_password || ! is_post_publicly_viewable( $post ) ) {
        return null;
    }
    foreach ( [ 'is_cart', 'is_checkout', 'is_account_page' ] as $condition ) {
        if ( function_exists( $condition ) && $condition() ) {
            return null;
        }
    }
    return $post;
}

function c0dx_ask_ai_context( WP_Post $post ): array {
    $url = get_permalink( $post );
    if ( ! $url || ! wp_is_internal_link( $url ) || ! in_array( wp_parse_url( $url, PHP_URL_SCHEME ), [ 'http', 'https' ], true ) ) {
        return [];
    }
    // Never use the visitor's request URI. Preserve plain WordPress permalinks.
    $parts = wp_parse_url( $url );
    if ( isset( $parts['user'] ) || isset( $parts['pass'] ) ) {
        return [];
    }
    if ( isset( $parts['query'] ) ) {
        parse_str( $parts['query'], $query );
        if ( array_diff( array_keys( $query ), [ 'p', 'page_id', 'post_type' ] ) ) {
            return [];
        }
    }
    return [
        '[url]' => explode( '#', $url )[0],
        '[title]' => wp_strip_all_tags( $post->post_title ),
        '[site_name]' => wp_strip_all_tags( get_bloginfo( 'name' ) ),
        '[site_url]' => home_url( '/' ),
        '[domain]' => (string) wp_parse_url( home_url(), PHP_URL_HOST ),
        // Do not generate an excerpt from content or run shortcodes and filters.
        '[excerpt]' => trim( wp_strip_all_tags( strip_shortcodes( $post->post_excerpt ) ) ),
        '[lang]' => get_bloginfo( 'language' ),
    ];
}

// Empty inherits site rules. "off" suppresses all placements, including manual calls.
function c0dx_ask_ai_override( int $post_id ): string {
    return (string) get_post_meta( $post_id, '_c0dx_ask_ai_display', true );
}

function c0dx_ask_ai_render( string $key = 'articles' ): string {
    $post = c0dx_ask_ai_page();
    if ( ! $post ) {
        return '';
    }
    $config = c0dx_ask_ai_settings();
    [ $groups, $services, $enabled, $inserts ] = $config;
    $group = array_column( $groups, null, 'key' )[ $key ] ?? array_column( $groups, null, 'alias' )[ $key ] ?? null;
    if ( ! $group || ( $group['key'] !== $key && ( $group['alias'] ?? null ) !== $key ) ) {
        return '';
    }
    $key = $group['key'];
    $override = c0dx_ask_ai_override( $post->ID );
    if ( '' !== $override && 'widget:' . $key !== $override ) {
        return '';
    }
    $names = array_column( array_filter( $services, static fn( $p ) => $p[1] ), 0 );
    if ( ! $enabled || ! $names || ! $group['active'] ) {
        return '';
    }
    $context = c0dx_ask_ai_context( $post );
    if ( ! $context ) {
        return '';
    }
    $questions = [];
    $library = array_column( $inserts, 'value', 'key' );
    $used = [];
    $input = $group['input'] ?? [];
    $mode = $input['mode'] ?? 'preset';
    $free = null;
    if ( 'preset' !== $mode ) {
        $free = array_intersect_key( $input, array_flip( [ 'mode','multi','limit','required','placeholder' ] ) );
        $free['parts'] = [];
        foreach ( $names as $id ) {
            $variant = $input['templates'][ $id ] ?? [];
            $text = ! empty( $variant['enabled'] ) ? $variant['text'] : $input['templates']['default']['text'];
            $parts = c0dx_ask_ai_parts( $text, $library, $context );
            if ( null !== $parts ) {
                $free['parts'][ $id ] = $parts;
                $used[ $id ] = true;
            }
        }
        if ( ! $free['parts'] ) {
            $free = null;
        }
    }
    foreach ( $group['questions'] as $index => $pair ) {
        $prompts = [];
        foreach ( $names as $id ) {
            $variant = $pair[2][ $id ] ?? null;
            $template = ! empty( $variant['enabled'] ) ? $variant['text'] : $pair[1];
            $prompt = c0dx_ask_ai_prompt( $template, $library, $context );
            if ( null !== $prompt ) {
                $prompts[ $id ] = $prompt;
                if ( 'own' !== $mode ) {
                    $used[ $id ] = true;
                }
                if ( $free && ! $free['required'] && $input['fallback'] === $index ) {
                    $free['backup'][ $id ] = $prompt;
                }
            }
        }
        if ( $prompts && 'own' !== $mode ) {
            $questions[] = [ $pair[0], $prompts ];
        }
    }
    if ( ! $questions && ! $free ) {
        return '';
    }
    $names = array_values( array_intersect( $names, array_keys( $used ) ) );
    $data = [ $names, $group['settings'], $questions, c0dx_ask_ai_language(), $group['heading'],
        ( $group['design'] ?? [] ) + ( $config[4]['common'] ?? [] ), $free ];
    wp_enqueue_style( 'c0dx-ask-ai', plugins_url( 'widget.css', __FILE__ ), [], filemtime( __DIR__ . '/widget.css' ) );
    wp_enqueue_script( 'c0dx-ask-ai', plugins_url( 'widget.js', __FILE__ ), [], filemtime( __DIR__ . '/widget.js' ), true );
    return sprintf(
        '<div class="c0dx-ask-ai" data-c0dx-ask-ai="%s" data-c0dx-ask-ai-key="%s"></div>',
        esc_attr( wp_json_encode( $data ) ), esc_attr( $key )
    );
}

add_shortcode( 'c0dx_ask_ai', static function ( $atts ) {
    $key = $atts['group'] ?? 'articles';
    return is_string( $key ) ? c0dx_ask_ai_render( $key ) : '';
} );

function c0dx_ask_ai_auto( bool $floating ): ?array {
    $post = c0dx_ask_ai_page();
    if ( ! $post ) {
        return null;
    }
    $override = c0dx_ask_ai_override( $post->ID );
    if ( 'off' === $override || ( '' === $override && has_shortcode( $post->post_content, 'c0dx_ask_ai' ) ) ) {
        return null;
    }
    $settings = c0dx_ask_ai_settings();
    if ( ! $settings[2] || ! isset( c0dx_ask_ai_types()[ $post->post_type ] ) ) {
        return null;
    }
    foreach ( $settings[0] as $group ) {
        $s = $group['settings'];
        if ( ! $group['active'] || $floating !== (bool) $s[3] ) {
            continue;
        }
        if ( '' !== $override ) {
            if ( 'widget:' . $group['key'] !== $override ) {
                continue;
            }
            // A manual inline widget has no automatic position. Use before content.
            $group['settings'][0] = $s[0] ?: 1;
            return $group;
        }
        if ( in_array( $s[0], [ 1, 2 ], true ) && in_array( $post->post_type, $group['types'], true ) ) {
            return $group;
        }
    }
    return null;
}

add_filter( 'the_content', static function ( $html ) {
    if ( ! in_the_loop() || ! is_main_query() || get_the_ID() !== get_queried_object_id() ||
        str_contains( $html, 'data-c0dx-ask-ai-key=' ) ) {
        return $html;
    }
    $group = c0dx_ask_ai_auto( false );
    if ( ! $group ) {
        return $html;
    }
    $block = c0dx_ask_ai_render( $group['key'] );
    return 1 === $group['settings'][0] ? $block . $html : $html . $block;
}, 20 );

add_action( 'wp_footer', static function () {
    $group = c0dx_ask_ai_auto( true );
    if ( $group ) {
        echo c0dx_ask_ai_render( $group['key'] );
    }
}, 5 );
