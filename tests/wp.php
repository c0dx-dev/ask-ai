<?php
function ask_ai_assert( $ok, $case ) {
    if ( ! $ok ) {
        WP_CLI::error( $case );
    }
    WP_CLI::log( "OK $case" );
}
$config = c0dx_ask_ai_settings();
$clean = c0dx_ask_ai_validate( $config );
$notice = $config;
$notice[4] = [ 'common' => [ 'hintText' => 'Site notice' ], 'styles' => [] ];
$notice[0][0]['design'] = [ 'hintDetails' => 'Details' ];
$saved_notice = c0dx_ask_ai_validate( $notice );
ask_ai_assert( $notice[4] === $saved_notice[4] && $notice[0][0]['design'] === $saved_notice[0][0]['design'] &&
    ! c0dx_ask_ai_design_valid( [ 'hintText' => [] ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'hintDetails' => str_repeat( 'x', 5000 ) ] ), 'custom notices' );
$paint = $config;
$gradient = 'linear-gradient(360deg,#123456,#ffcc0080,#11223300)';
$paint[4] = [ 'common' => [ 'menuBg' => $gradient ], 'styles' => [
    [ 'name' => 'Glass', 'values' => [ 'hover' => $gradient, 'fg' => '#ABCDEF80' ] ],
] ];
$paint[0][0]['design'] = [ 'inputBg' => $gradient, 'border' => '#11223300' ];
$saved_paint = c0dx_ask_ai_validate( $paint );
ask_ai_assert( $saved_paint && $saved_paint[4] === $paint[4] && $saved_paint[0][0]['design'] === $paint[0][0]['design'], 'palette round trip' );
ask_ai_assert( ! c0dx_ask_ai_design_valid( [ 'fg' => $gradient ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'bg' => 'linear-gradient(361deg,#123456,#654321)' ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'bg' => 'linear-gradient(0deg,#123456,url(example))' ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'bg' => $gradient . ';display:none' ] ), 'strict gradient syntax' );
$search_context = [ '[title]' => 'A & B', '[domain]' => 'example.org', '[site_url]' => 'https://example.org/' ];
ask_ai_assert( 'Find A & B on https://example.org/' === c0dx_ask_ai_prompt( 'Find [title] on [site_url]', [], $search_context ), 'search by title and site URL' );
ask_ai_assert( [ 'example.org ', ' A & B' ] === c0dx_ask_ai_parts( '[site] [question] [title]', [ 'site' => '[domain]' ], $search_context ), 'search split across visitor slot' );
foreach ( [ '[domain]', '[site_url]', '[title]', '[title] [site_name]' ] as $partial ) {
    ask_ai_assert( null === c0dx_ask_ai_prompt( $partial, [] ) && null === c0dx_ask_ai_parts( '[question]' . $partial, [] ), 'incomplete search ' . $partial );
}
ask_ai_assert( null === c0dx_ask_ai_prompt( '[domain] [title]', [], [ '[domain]' => 'example.org' ] ), 'missing title hides search' );
ask_ai_assert( ! c0dx_ask_ai_design_valid( [ 'bg' => 'url(example)' ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'font' => 'unknown' ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'size' => -2 ] ) &&
    c0dx_ask_ai_design_valid( [ 'style' => 'brand', 'names' => false, 'hover' => '#aabbaa' ] ), 'strict appearance types' );
ask_ai_assert( [ 'Title [question] ', ' example' ] === c0dx_ask_ai_parts( '[title] [question] [url]', [],
    [ '[title]' => 'Title [question]', '[url]' => 'example' ] ), 'isolate visitor slot from page values' );
ask_ai_assert( null === c0dx_ask_ai_parts( '[question][question][url]', [] ) &&
    null === c0dx_ask_ai_parts( '[question]', [] ) && null === c0dx_ask_ai_parts( '[question][excerpt]', [], [] ), 'reject invalid input templates' );
ask_ai_assert( count( $clean[0] ) === 2, 'two defaults' );
$bad = $config;
$bad[0][0]['questions'][0][1] = '[url] [unknown]';
ask_ai_assert( null === c0dx_ask_ai_validate( $bad ), 'unknown placeholder' );
$bad = $config;
$bad[0][1]['types'] = [ 'page', 'post' ];
$bad[0][1]['settings'] = $bad[0][0]['settings'];
$bad[0][0]['settings'][0] = $bad[0][1]['settings'][0] = 1;
ask_ai_assert( null === c0dx_ask_ai_validate( $bad ), 'conflicting rules' );
$id = wp_insert_post( [ 'post_title' => 'Тест 2+2', 'post_status' => 'publish', 'post_content' => 'Body' ] );
wp_set_current_user( 0 );
wp( 'p=' . $id );
the_post();
ask_ai_assert( false === strpos( apply_filters( 'the_content', 'Body' ), 'data-c0dx-ask-ai' ), 'manual by default' );
ask_ai_assert( ! $config[2] && '' === do_shortcode( '[c0dx_ask_ai]' ), 'all output off on a new site' );
$clean[2] = true;
update_option( 'c0dx_ask_ai_widgets', $clean );
$legacy = $clean;
$legacy_id = 'w-1546b6db2b619a6651170cf068186333';
$legacy[0][0]['key'] = $legacy_id;
$legacy[0][0]['name'] = 'Доставка';
update_option( 'c0dx_ask_ai_widgets', $legacy );
$read = c0dx_ask_ai_settings();
ask_ai_assert( 'dostavka' === $read[0][0]['alias'] && get_option( 'c0dx_ask_ai_widgets' ) === $legacy, 'legacy aliases without database writes' );
$short = do_shortcode( '[c0dx_ask_ai group="dostavka"]' );
ask_ai_assert( '' !== $short && $short === c0dx_ask_ai_render( $legacy_id ) && str_contains( $short, $legacy_id ), 'short and old group share internal ID' );
$read[0][0]['name'] = 'Other';
$read[0][0]['alias'] = 'injected';
$read[0][1]['name'] = 'Dostavka';
$read[0][1]['key'] = 'w-1234567890123456';
$renamed = c0dx_ask_ai_validate( $read );
ask_ai_assert( 'dostavka' === $renamed[0][0]['alias'] && 'dostavka-2' === $renamed[0][1]['alias'], 'stable alias and collision suffix' );
ask_ai_assert( c0dx_ask_ai_design_valid( [ 'launcher' => 'circle', 'inputStyle' => 'bar' ] ) &&
    ! c0dx_ask_ai_design_valid( [ 'launcher' => 'html' ] ), 'allowed launcher and input styles' );
update_option( 'c0dx_ask_ai_widgets', $clean );
$prompts = $clean;
$prompts[3] = [
    [ 'key' => 'company', 'name' => 'Company', 'value' => 'A & B' ],
    [ 'key' => 'source', 'name' => 'Source', 'value' => '[company] [title] [url]' ],
];
$prompts[0][0]['questions'] = [ [ 'Example', '[source]', 'Read [excerpt]' ] ];
update_option( 'c0dx_ask_ai_widgets', $prompts );
$before = get_option( 'c0dx_ask_ai_widgets' );
$prompts = c0dx_ask_ai_settings();
ask_ai_assert( $before === get_option( 'c0dx_ask_ai_widgets' ) &&
    [ 'alice' => [ 'enabled' => true, 'text' => 'Read [excerpt]' ] ] === $prompts[0][0]['questions'][0][2], 'read legacy Alice template without rewriting' );
ask_ai_assert( $prompts === c0dx_ask_ai_validate( $prompts ), 'nested shared text and provider override' );
$broken = $prompts;
$broken[0][0]['questions'][0][2]['unknown'] = [ 'enabled' => true, 'text' => '[url]' ];
ask_ai_assert( null === c0dx_ask_ai_validate( $broken ), 'reject unknown service template' );
$broken = $prompts;
$broken[3][0]['value'] = '[source]';
ask_ai_assert( null === c0dx_ask_ai_validate( $broken ), 'cycle rejected' );
$broken = $prompts;
$broken[3][0]['key'] = 'url';
ask_ai_assert( null === c0dx_ask_ai_validate( $broken ), 'reserved key' );
$broken = $prompts;
unset( $broken[3][0] );
ask_ai_assert( null === c0dx_ask_ai_validate( $broken ), 'missing dependency' );
ask_ai_assert( '[url] en' === c0dx_ask_ai_prompt( '[excerpt] [lang]', [], [ '[excerpt]' => '[url]', '[lang]' => 'en' ] ), 'literal context and legacy lang' );
update_option( 'c0dx_ask_ai_widgets', $prompts );
$sample = c0dx_ask_ai_render();
ask_ai_assert( str_contains( $sample, 'chatgpt' ) && ! str_contains( $sample, 'alice' ), 'no automatic excerpt or URL fallback' );
// Keep public text inside the JSON attribute, without expanding it a second time.
get_queried_object()->post_excerpt = 'Книга "A & B" [url] + 50%';
preg_match( '/data-c0dx-ask-ai="([^"]+)"/', c0dx_ask_ai_render(), $attrs );
$view = json_decode( html_entity_decode( $attrs[1], ENT_QUOTES, 'UTF-8' ), true );
ask_ai_assert( 'Read Книга "A & B" [url] + 50%' === $view[2][0][1]['alice'], 'quoted excerpt stays literal in JSON attribute' );
foreach ( [ 'https://example.invalid/article', home_url( '/article/?tracking=demo' ) ] as $permalink ) {
    $filter_url = static fn() => $permalink;
    add_filter( 'post_link', $filter_url );
    ask_ai_assert( [] === c0dx_ask_ai_context( get_queried_object() ), 'reject external or unexpected permalink data' );
    remove_filter( 'post_link', $filter_url );
}
get_queried_object()->post_excerpt = '<b>Manual</b> [title]';
$sample = c0dx_ask_ai_render();
preg_match( '/data-c0dx-ask-ai="([^"]+)"/', $sample, $attrs );
$targets = json_decode( html_entity_decode( $attrs[1], ENT_QUOTES, 'UTF-8' ), true )[2][0][1];
ask_ai_assert( 'Read Manual [title]' === $targets['alice'] && str_contains( $targets['chatgpt'], get_permalink( $id ) ), 'service-specific public text' );
$search = $prompts;
$search[0][0]['questions'][0][2]['alice']['text'] = 'Find [title] on [site_url]';
ask_ai_assert( $search === c0dx_ask_ai_validate( $search ), 'accept search override' );
update_option( 'c0dx_ask_ai_widgets', c0dx_ask_ai_storage( $search ) );
preg_match( '/data-c0dx-ask-ai="([^"]+)"/', c0dx_ask_ai_render(), $attrs );
$found = json_decode( html_entity_decode( $attrs[1], ENT_QUOTES, 'UTF-8' ), true )[2][0][1];
ask_ai_assert( 'Find ' . wp_strip_all_tags( get_queried_object()->post_title ) . ' on ' . home_url( '/' ) === ( $found['alice'] ?? '' )
    && $found['chatgpt'] === $targets['chatgpt'], 'render Alice search without changing other targets' );
$prompts[0][0]['questions'][0][2]['alice']['enabled'] = false;
$prompts[0][0]['questions'][0][2]['chatgpt'] = [ 'enabled' => true, 'text' => 'GPT [excerpt]' ];
$prompts[0][0]['questions'][0][2]['grok'] = [ 'enabled' => true, 'text' => 'Grok [url]' ];
$prompts[1] = array_reverse( $prompts[1] );
update_option( 'c0dx_ask_ai_widgets', c0dx_ask_ai_storage( $prompts ) );
ask_ai_assert( c0dx_ask_ai_settings() === $prompts, 'preserve inactive template and provider order' );
preg_match( '/data-c0dx-ask-ai="([^"]+)"/', c0dx_ask_ai_render(), $attrs );
$targets = json_decode( html_entity_decode( $attrs[1], ENT_QUOTES, 'UTF-8' ), true )[2][0][1];
ask_ai_assert( 'Grok ' . get_permalink( $id ) === $targets['grok'], 'Grok override' );
ask_ai_assert( 'GPT Manual [title]' === $targets['chatgpt'] && str_contains( $targets['alice'], get_permalink( $id ) ), 'ChatGPT override and Alice fallback' );
get_queried_object()->post_excerpt = '';
update_option( 'c0dx_ask_ai_widgets', $clean );
$custom = $clean;
$custom[4] = [ 'common' => [ 'style' => 'soft', 'radius' => 12 ], 'styles' => [] ];
$custom[0][0]['design'] = [ 'radius' => 4 ];
$custom[0][0]['input'] = [
    'mode' => 'own', 'limit' => 400, 'multi' => true, 'required' => false,
    'fallback' => 0, 'placeholder' => '<b>Ask</b>',
    'templates' => [
        'default' => [ 'enabled' => true, 'text' => '[question] [url]' ],
        'alice' => [ 'enabled' => true, 'text' => '[excerpt] [question]' ],
    ],
];
$clean_custom = c0dx_ask_ai_validate( $custom );
ask_ai_assert( 'Ask' === $clean_custom[0][0]['input']['placeholder'], 'plain placeholder' );
update_option( 'c0dx_ask_ai_widgets', c0dx_ask_ai_storage( $clean_custom ) );
preg_match( '/data-c0dx-ask-ai="([^"]+)"/', c0dx_ask_ai_render(), $attrs );
$view = json_decode( html_entity_decode( $attrs[1], ENT_QUOTES, 'UTF-8' ), true );
ask_ai_assert( [ 'chatgpt', 'grok' ] === $view[0] && [] === $view[2] && 'soft' === $view[5]['style'] && 4 === $view[5]['radius'] &&
    isset( $view[6]['parts']['grok'], $view[6]['parts']['chatgpt'], $view[6]['backup']['chatgpt'] ), 'own-only context and appearance' );
$custom[0][0]['input']['limit'] = 99999;
ask_ai_assert( null === c0dx_ask_ai_validate( $custom ), 'validate limit on server' );
update_option( 'c0dx_ask_ai_widgets', $clean );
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
register_post_type( 'portfolio', [ 'public' => true, 'label' => 'Portfolio' ] );
register_post_type( 'private_demo', [ 'public' => false ] );
$types = c0dx_ask_ai_types();
ask_ai_assert( isset( $types['portfolio'], $types['page'], $types['post'] ) &&
    ! isset( $types['private_demo'] ) && ! isset( $types['attachment'] ), 'public types' );
$clean[0][0]['types'] = [ 'portfolio', 'post' ];
$clean[0][0]['heading'] = 'Custom heading';
ask_ai_assert( $clean === c0dx_ask_ai_validate( $clean ), 'multiple types' );
update_option( 'c0dx_ask_ai_widgets', $clean );
get_queried_object()->post_type = 'portfolio';
ask_ai_assert( 'articles' === c0dx_ask_ai_auto( false )['key'], 'automatic custom type' );
get_queried_object()->post_type = 'post';
unregister_post_type( 'portfolio' );
ask_ai_assert( $clean === c0dx_ask_ai_validate( $clean ), 'preserve temporarily unavailable type' );
$clean[0][0]['active'] = false;
update_option( 'c0dx_ask_ai_widgets', $clean );
ask_ai_assert( ! c0dx_ask_ai_auto( false ) && '' === c0dx_ask_ai_render(), 'disabled widget' );
$clean[0][0]['active'] = true;
update_option( 'c0dx_ask_ai_widgets', $clean );
require_once WP_PLUGIN_DIR . '/ask-ai/admin.php';
wp_set_current_user( 1 );
$edited = get_post( $id );
ob_start();
c0dx_ask_ai_display_box( $edited );
$box = ob_get_clean();
ask_ai_assert( str_contains( $box, 'widget:services' ) && str_contains( $box, 'c0dx_ask_ai_display_nonce' ), 'editor visibility choices' );
$_POST['c0dx_ask_ai_display'] = 'off';
$_POST['c0dx_ask_ai_display_nonce'] = 'invalid';
c0dx_ask_ai_save_display( $id, $edited );
ask_ai_assert( '' === c0dx_ask_ai_override( $id ), 'reject invalid post nonce' );
wp_set_current_user( 0 );
$_POST['c0dx_ask_ai_display_nonce'] = wp_create_nonce( 'c0dx_ask_ai_display_' . $id );
c0dx_ask_ai_save_display( $id, $edited );
ask_ai_assert( '' === c0dx_ask_ai_override( $id ), 'reject unauthorized post changes' );
wp_set_current_user( 1 );
$_POST['c0dx_ask_ai_display_nonce'] = wp_create_nonce( 'c0dx_ask_ai_display_' . $id );
c0dx_ask_ai_save_display( $id, $edited );
ask_ai_assert( ! c0dx_ask_ai_auto( false ) && '' === do_shortcode( '[c0dx_ask_ai]' ) && '' === c0dx_ask_ai_render( 'services' ), 'hide manual and automatic widgets' );
$_POST['c0dx_ask_ai_display'] = 'widget:missing';
c0dx_ask_ai_save_display( $id, $edited );
ask_ai_assert( 'off' === c0dx_ask_ai_override( $id ), 'ignore unknown widget' );
$_POST['c0dx_ask_ai_display'] = 'widget:services';
c0dx_ask_ai_save_display( $id, $edited );
ask_ai_assert( 'services' === c0dx_ask_ai_auto( false )['key'] && '' === c0dx_ask_ai_render( 'articles' )
    && str_contains( apply_filters( 'the_content', 'Body' ), 'data-c0dx-ask-ai-key="services"' ), 'select a manual widget for this post' );
$clean[2] = false;
update_option( 'c0dx_ask_ai_widgets', $clean );
ask_ai_assert( ! c0dx_ask_ai_auto( false ) && '' === c0dx_ask_ai_render( 'services' ), 'site switch overrides post' );
$clean[2] = true;
$clean[0][1]['settings'][3] = 1;
update_option( 'c0dx_ask_ai_widgets', $clean );
ask_ai_assert( ! c0dx_ask_ai_auto( false ) && 'services' === c0dx_ask_ai_auto( true )['key'], 'floating override' );
$_POST['c0dx_ask_ai_display'] = '';
c0dx_ask_ai_save_display( $id, $edited );
unset( $_POST['c0dx_ask_ai_display_nonce'], $_POST['c0dx_ask_ai_display'] );
ask_ai_assert( 'articles' === c0dx_ask_ai_auto( false )['key'] && ! metadata_exists( 'post', $id, '_c0dx_ask_ai_display' ), 'restore site rules' );
wp_set_current_user( 0 );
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

// Exercise the registered hooks without contacting GitHub or replacing installed files.
require_once ABSPATH . 'wp-admin/includes/file.php';
$release['tag_name'] = 'v99.0.0'; // Keep the fixture newer than the installed build.
$release['assets'][0]['browser_download_url'] = 'https://github.com/c0dx-dev/ask-ai/releases/download/v99.0.0/ask-ai.zip';
$plugin_file = 'ask-ai/ask-ai.php';
$plugin_data = [ 'UpdateURI' => 'https://github.com/c0dx-dev/ask-ai', 'Version' => '0.1.0' ];
$check_update = static fn() => apply_filters( 'update_plugins_github.com', false, $plugin_data, $plugin_file, [] );
$cache_key = 'c0dx_ask_ai_update_stable_v2';
$mock_http = static function ( $pre, $args, $url ) use ( &$response, &$release ) {
    if ( 'https://api.github.com/repos/c0dx-dev/ask-ai/releases/latest' === $url ) {
        return $response;
    }
    if ( $release['assets'][0]['browser_download_url'] === $url && ! empty( $args['filename'] ) ) {
        file_put_contents( $args['filename'], 'incomplete download' );
        return [ 'response' => [ 'code' => 200 ], 'headers' => [], 'body' => '' ];
    }
    return new WP_Error( 'unexpected_request' );
};
add_filter( 'pre_http_request', $mock_http, 10, 3 );
// A stable release must supersede its betas, but never offer itself again.
$stable = $release;
$stable['tag_name'] = 'v0.3.1';
$stable['assets'][0]['browser_download_url'] = 'https://github.com/c0dx-dev/ask-ai/releases/download/v0.3.1/ask-ai.zip';
$response = [ 'response' => [ 'code' => 200 ], 'body' => wp_json_encode( $stable ) ];
delete_site_transient( $cache_key );
foreach ( [ '0.2.0', '0.3.0-beta.1', '0.3.0-beta.2', '0.3.0-beta.3', '0.3.0-beta.4', '0.3.0-beta.5', '0.3.0', '0.3.1' ] as $installed ) {
    $from = array_merge( $plugin_data, [ 'Version' => $installed ] );
    $candidate = apply_filters( 'update_plugins_github.com', false, $from, $plugin_file, [] );
    ask_ai_assert( '0.3.1' === $installed ? false === $candidate : '0.3.1' === ( $candidate['version'] ?? '' ),
        'stable update offer for ' . $installed );
}
foreach ( [
    'not_found' => [ 'response' => [ 'code' => 404 ] ],
    'error' => new WP_Error( 'offline' ),
] as $expected => $response ) {
    delete_site_transient( $cache_key );
    ask_ai_assert( false === $check_update() && $expected === C0DX_Ask_AI_Updater::status( '0.1.0' )['state'], 'update status ' . $expected );
}
foreach ( [ 'wp=99.0;php=8.0', 'wp=6.8;php=99.0', 'wp=6.8;php=8.0' ] as $requirements ) {
    delete_site_transient( $cache_key );
    $release['assets'][0]['label'] = $requirements;
    $response = [ 'response' => [ 'code' => 200 ], 'body' => wp_json_encode( $release ) ];
    $offer = $check_update();
    if ( str_contains( $requirements, '99.0' ) ) {
        ask_ai_assert( false === $offer && 'incompatible' === C0DX_Ask_AI_Updater::status( '0.1.0' )['state'], 'reject ' . $requirements );
    }
}
ask_ai_assert( '99.0.0' === $offer['version'] && 'current' === C0DX_Ask_AI_Updater::status( '99.0.0' )['state'], 'new and current versions' );
$other = [ 'slug' => 'tgnotify' ];
ask_ai_assert( $other === apply_filters( 'update_plugins_github.com', $other, [], 'tgnotify/tgnotify.php', [] ), 'preserve another plugin offer' );
$offer['new_version'] = $offer['version'];
$mock_updates = static fn() => (object) [ 'response' => [ $plugin_file => (object) $offer ] ];
add_filter( 'pre_site_transient_update_plugins', $mock_updates );
$result = apply_filters( 'upgrader_pre_download', false, $offer['package'], null, [ 'plugin' => $plugin_file ] );
remove_filter( 'pre_site_transient_update_plugins', $mock_updates );
remove_filter( 'pre_http_request', $mock_http, 10 );
delete_site_transient( $cache_key );
ask_ai_assert( is_wp_error( $result ) && 'c0dx_ask_ai_update_checksum' === $result->get_error_code(), 'reject corrupt download' );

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
    file_put_contents( 'settings-' . $language . '.html', '<!doctype html><meta charset="UTF-8">' .
        '<style>' . file_get_contents( $dir . 'widget.css' ) . file_get_contents( $dir . 'admin.css' ) . '</style>' . $screen .
        '<script>' . file_get_contents( $dir . 'widget.js' ) . '</script>' .
        '<script>' . file_get_contents( $dir . 'palette.js' ) . '</script>' .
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
        && [ [ 'alice', true ], [ 'chatgpt', false ], [ 'grok', false ] ] === $current[1]
        && array_merge( $legacy[1], [ [ 'Grok', false ] ] ) === c0dx_ask_ai_storage( $current )[1]
        && $current === c0dx_ask_ai_validate( $current ), 'preserve saved data ' . $site_locale );
}
delete_option( 'c0dx_ask_ai_widgets' );
remove_filter( 'pre_option_WPLANG', $override );


// Simulate data saved before independent visibility and multiple post types.
unset( $legacy[2], $legacy[3] );
foreach ( $legacy[0] as &$old_widget ) {
    unset( $old_widget['types'], $old_widget['active'], $old_widget['heading'] );
}
unset( $old_widget );
$legacy[0][0]['settings'][0] = 2;
$legacy[0][1]['settings'][0] = 3;
update_option( 'c0dx_ask_ai_widgets', $legacy );
$migrated = c0dx_ask_ai_settings();
ask_ai_assert( $migrated[2] && ! $migrated[0][1]['active'] && [ 'post' ] === $migrated[0][0]['types']
    && 2 === $migrated[0][0]['settings'][0] && $legacy === get_option( 'c0dx_ask_ai_widgets' ), 'read legacy without writing' );
delete_option( 'c0dx_ask_ai_widgets' );
$links = apply_filters( 'plugin_action_links_ask-ai/ask-ai.php', [] );
ask_ai_assert( str_contains( implode( '', $links ), 'admin.php?page=ask-ai' ), 'settings link' );

// Exercise the authenticated AJAX action through the real WP JSON helpers.
add_filter( 'wp_doing_ajax', '__return_true' );
add_filter( 'wp_die_ajax_handler', static function () {
    return static function () { throw new RuntimeException( 'json_complete' ); };
} );
function ask_ai_request( $payload, $nonce ) {
    $_REQUEST['nonce'] = $nonce;
    $_POST['widgets'] = wp_slash( wp_json_encode( $payload ) );
    ob_start();
    try {
        do_action( 'wp_ajax_c0dx_ask_ai_save' );
    } catch ( RuntimeException $e ) {
        if ( 'json_complete' !== $e->getMessage() ) {
            throw $e;
        }
    }
    return json_decode( ob_get_clean(), true );
}
$nonce = wp_create_nonce( 'c0dx_ask_ai_save' );
ask_ai_assert( false === ask_ai_request( $config, 'invalid' )['success'], 'reject invalid nonce' );
wp_set_current_user( 0 );
ask_ai_assert( false === ask_ai_request( $config, wp_create_nonce( 'c0dx_ask_ai_save' ) )['success'], 'reject missing capability' );
wp_set_current_user( 1 );
ask_ai_assert( false === ask_ai_request( $bad, $nonce )['success'] && ! get_option( 'c0dx_ask_ai_widgets' ), 'reject conflict without mutation' );
ask_ai_assert( true === ask_ai_request( $migrated, $nonce )['success'] && c0dx_ask_ai_settings() == $migrated, 'save through AJAX' );
$config[0] = [];
ask_ai_assert( true === ask_ai_request( $config, $nonce )['success'] && [] === c0dx_ask_ai_settings()[0], 'delete all widgets' );
delete_option( 'c0dx_ask_ai_widgets' );

$removal = $config;
$removal[4] = [ 'common' => [], 'styles' => [] ];
$removal[5] = 'true';
ask_ai_assert( null === c0dx_ask_ai_validate( $removal ), 'reject non-boolean uninstall preference' );
foreach ( [ false, true ] as $purge ) {
    $removal[5] = $purge;
    ask_ai_assert( ask_ai_request( $removal, $nonce )['success'] && $purge === c0dx_ask_ai_settings()[5], 'save uninstall preference' );
}
delete_option( 'c0dx_ask_ai_widgets' );
