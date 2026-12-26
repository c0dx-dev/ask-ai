<?php
function ask_ai_assert( $ok, $case ) {
    if ( ! $ok ) {
        WP_CLI::error( $case );
    }
    WP_CLI::log( "OK $case" );
}
$config = c0dx_ask_ai_settings();
$clean = c0dx_ask_ai_validate( $config );
ask_ai_assert( count( $clean[0] ) === 2, 'two defaults' );
$bad = $config;
$bad[0][0]['questions'][0][1] = '[url] [unknown]';
ask_ai_assert( null === c0dx_ask_ai_validate( $bad ), 'unknown placeholder' );
$bad = $config;
$bad[0][1]['settings'] = $bad[0][0]['settings'];
$bad[0][0]['settings'][0] = $bad[0][1]['settings'][0] = 1;
ask_ai_assert( null === c0dx_ask_ai_validate( $bad ), 'conflicting rules' );
$id = wp_insert_post( [ 'post_title' => 'Тест 2+2', 'post_status' => 'publish', 'post_content' => 'Body' ] );
wp_set_current_user( 0 );
wp( 'p=' . $id );
the_post();
ask_ai_assert( false === strpos( apply_filters( 'the_content', 'Body' ), 'data-c0dx-ask-ai' ), 'manual by default' );
$_GET['private_token'] = 'sample-secret';
$html = do_shortcode( '[c0dx_ask_ai group="articles"]' );
ask_ai_assert( str_contains( $html, 'data-c0dx-ask-ai=' ) && ! str_contains( $html, 'sample-secret' ), 'public permalink only' );
ask_ai_assert( '' === c0dx_ask_ai_render( 'missing' ), 'unknown group' );
$clean[0][0]['settings'][0] = 1;
update_option( 'c0dx_ask_ai_widgets', $clean );
ask_ai_assert( c0dx_ask_ai_settings() === $clean, 'option round trip' );
$auto = apply_filters( 'the_content', 'Body' );
ask_ai_assert( str_starts_with( $auto, '<div class="c0dx-ask-ai"' ), 'before content' );
ask_ai_assert( 1 === substr_count( apply_filters( 'the_content', '[c0dx_ask_ai]' ), 'data-c0dx-ask-ai=' ), 'avoid duplicate' );
get_queried_object()->post_password = 'protected';
ask_ai_assert( '' === c0dx_ask_ai_render(), 'protected post' );
delete_option( 'c0dx_ask_ai_widgets' );
wp_delete_post( $id, true );
$release = [
    'tag_name' => 'v0.1.1', 'draft' => false, 'prerelease' => false, 'published_at' => '2026-01-01',
    'assets' => [ [
        'name' => 'ask-ai.zip', 'label' => 'wp=6.8;php=8.0', 'state' => 'uploaded',
        'digest' => 'sha256:' . str_repeat( 'a', 64 ),
        'browser_download_url' => 'https://github.com/c0dx-dev/ask-ai/releases/download/v0.1.1/ask-ai.zip',
    ] ],
];
ask_ai_assert( null === C0DX_Ask_AI_Updater::select( [], 'stable' ), 'no releases' );
ask_ai_assert( '0.1.1' === C0DX_Ask_AI_Updater::select( [ $release ], 'stable' )['version'], 'release asset' );
$release['assets'][0]['browser_download_url'] = 'https://example.org/ask-ai.zip';
ask_ai_assert( null === C0DX_Ask_AI_Updater::select( [ $release ], 'stable' ), 'foreign package' );

wp_set_current_user( 1 );
require_once WP_PLUGIN_DIR . '/ask-ai/admin.php';
ob_start();
c0dx_ask_ai_admin();
$screen = ob_get_clean();
ask_ai_assert( str_contains( $screen, 'c0dx-ask-ai-save' ) &&
    str_contains( $screen, 'c0dx_ask_ai_check_updates' ), 'settings and update controls' );
$dir = WP_PLUGIN_DIR . '/ask-ai/';
file_put_contents( 'settings.html', '<!doctype html><meta charset="UTF-8">' . $screen .
    '<script>' . file_get_contents( $dir . 'widget.js' ) . '</script>' .
    '<script>' . file_get_contents( $dir . 'admin.js' ) . '</script>' .
    '<script>' . file_get_contents( getenv( 'GITHUB_WORKSPACE' ) . '/tests/settings.js' ) . '</script>' );
