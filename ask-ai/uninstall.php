<?php
defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

// Each site opts in separately. Leave post content and embedded shortcodes alone.
$cleanup = static function (): void {
    $settings = get_option( 'c0dx_ask_ai_widgets' );
    if ( ! is_array( $settings ) || true !== ( $settings[5] ?? false ) ) {
        return;
    }
    delete_post_meta_by_key( '_c0dx_ask_ai_display' );
    delete_option( 'c0dx_ask_ai_widgets' );
    delete_site_transient( 'c0dx_ask_ai_update_stable_v2' );
    delete_site_transient( 'c0dx_ask_ai_update_testing_v2' );
};

if ( ! is_multisite() ) {
    $cleanup();
    return;
}

$offset = 0;
do {
    $ids = get_sites( [ 'fields' => 'ids', 'number' => 100, 'offset' => $offset, 'orderby' => 'id' ] );
    foreach ( $ids as $site_id ) {
        switch_to_blog( $site_id );
        try {
            $cleanup();
        } finally {
            restore_current_blog();
        }
    }
    $offset += count( $ids );
} while ( 100 === count( $ids ) );
