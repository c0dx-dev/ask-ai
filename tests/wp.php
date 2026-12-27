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
$dir = WP_PLUGIN_DIR . '/ask-ai/';
$site_locale = '';
$override = static function () use ( &$site_locale ) { return $site_locale; };
add_filter( 'pre_option_WPLANG', $override );
$previous_profile = get_user_meta( 1, 'locale', true );
foreach ( [
    'ru_RU' => 'ru', 'bel' => 'ru', 'be_BY' => 'ru', 'kk' => 'ru', 'kk_KZ' => 'ru',
    'kk-KZ' => 'ru', 'en_US' => 'en', 'de_DE' => 'en', 'en_KZ' => 'en', '' => 'en',
] as $site_locale => $expected ) {
    $ru = 'ru' === $expected;
    $defaults = c0dx_ask_ai_settings();
    ask_ai_assert( $expected === c0dx_ask_ai_language(), 'language ' . $site_locale );
    ask_ai_assert( ( $ru ? 'Статьи' : 'Articles' ) === $defaults[0][0]['name'], 'widget name ' . $site_locale );
    // Validation rebuilds each widget with a different associative key order.
    $validated = c0dx_ask_ai_validate( $defaults );
    ask_ai_assert( $validated && $validated == $defaults && $validated === c0dx_ask_ai_validate( $validated ),
        'valid defaults ' . $site_locale );
}

foreach ( [ 'en_US' => 'en', 'ru_RU' => 'ru' ] as $site_locale => $language ) {
    $ru = 'ru' === $language;
    $profile = $ru ? 'en_US' : 'ru_RU';
    update_user_meta( 1, 'locale', $profile );
    wp_set_current_user( 0 );
    wp_set_current_user( 1 );
    ask_ai_assert( get_user_locale() === $profile, 'opposite profile ' . $profile );
    ob_start();
    c0dx_ask_ai_admin();
    $screen = ob_get_clean();
    ask_ai_assert( str_contains( $screen, 'c0dx-ask-ai-save' )
        && str_contains( $screen, 'c0dx_ask_ai_check_updates' )
        && str_contains( $screen, $ru ? 'Проверить обновления' : 'Check for updates' )
        && str_contains( $screen, $ru ? 'Добавить виджет' : 'Add widget' ), 'settings and update controls ' . $language );
    file_put_contents( 'settings-' . $language . '.html', '<!doctype html><meta charset="UTF-8">' . $screen .
        '<script>' . file_get_contents( $dir . 'widget.js' ) . '</script>' .
        '<script>' . file_get_contents( $dir . 'admin.js' ) . '</script>' .
        '<script>' . file_get_contents( getenv( 'GITHUB_WORKSPACE' ) . '/tests/settings.js' ) . '</script>' );
}
update_user_meta( 1, 'locale', $previous_profile );

$legacy = c0dx_ask_ai_validate( $config );
$legacy[0][0]['name'] = 'Custom / Свой';
$legacy[0][0]['questions'] = [ [ 'Example', 'My question [title] [url]' ] ];
$legacy[1] = [ [ 'Алиса AI', true ], [ 'ChatGPT', false ] ];
update_option( 'c0dx_ask_ai_widgets', $legacy, false );
foreach ( [ 'kk', 'en_US' ] as $site_locale ) {
    $current = c0dx_ask_ai_settings();
    ask_ai_assert( $legacy[0] === $current[0] && $legacy === get_option( 'c0dx_ask_ai_widgets' )
        && [ [ 'alice', true ], [ 'chatgpt', false ] ] === $current[1]
        && $legacy === c0dx_ask_ai_storage( $current )
        && $current === c0dx_ask_ai_validate( $current ), 'preserve saved data ' . $site_locale );
}
delete_option( 'c0dx_ask_ai_widgets' );
remove_filter( 'pre_option_WPLANG', $override );
