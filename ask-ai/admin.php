<?php
defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', static function () {
    add_options_page( 'c0dx: Ask AI', 'c0dx: Ask AI', 'manage_options', 'ask-ai', 'c0dx_ask_ai_admin' );
} );

add_action( 'admin_enqueue_scripts', static function ( $hook ) {
    if ( 'settings_page_ask-ai' !== $hook ) {
        return;
    }
    foreach ( [ 'widget', 'admin' ] as $part ) {
        $id = 'c0dx-ask-ai-' . $part;
        $deps = 'admin' === $part ? [ 'c0dx-ask-ai-widget' ] : [];
        wp_enqueue_style( $id, plugins_url( $part . '.css', __FILE__ ), $deps, '0.1.0' );
        wp_enqueue_script( $id, plugins_url( $part . '.js', __FILE__ ), $deps, '0.1.0-i18n', true );
    }
} );

add_action( 'admin_post_c0dx_ask_ai_save', static function () {
    if ( ! current_user_can( 'manage_options' ) ) {
        wp_die( esc_html__( 'Insufficient permissions.', 'ask-ai' ) );
    }
    check_admin_referer( 'c0dx_ask_ai_save' );
    $raw = $_POST['widgets'] ?? '';
    $settings = is_string( $raw ) ? c0dx_ask_ai_validate( json_decode( wp_unslash( $raw ), true ) ) : null;
    if ( ! $settings ) {
        wp_die( esc_html__( 'Check the widget settings. Changes were not saved.', 'ask-ai' ), '', [ 'back_link' => true ] );
    }
    $settings = c0dx_ask_ai_storage( $settings );
    update_option( 'c0dx_ask_ai_widgets', $settings, false );
    $saved = get_option( 'c0dx_ask_ai_widgets' ) === $settings;
    wp_safe_redirect( add_query_arg( [
        'page' => 'ask-ai', 'saved' => (int) $saved,
        'widget' => absint( $_POST['widget'] ?? 0 ),
    ], admin_url( 'options-general.php' ) ) );
    exit;
} );

function c0dx_ask_ai_admin(): void {
    if ( ! current_user_can( 'manage_options' ) ) {
        return;
    }
    if ( isset( $_GET['saved'] ) ) {
        if ( '1' === $_GET['saved'] ) {
            wp_admin_notice( esc_html__( 'Settings saved.', 'ask-ai' ), [ 'type' => 'success' ] );
        } else {
            wp_admin_notice( esc_html__( 'Could not save settings.', 'ask-ai' ), [ 'type' => 'error' ] );
        }
    }
    ?>
    <form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" id="c0dx-ask-ai-save">
        <?php wp_nonce_field( 'c0dx_ask_ai_save' ); ?>
        <input type="hidden" name="action" value="c0dx_ask_ai_save">
        <input type="hidden" name="widget" value="<?php echo absint( $_GET['widget'] ?? 0 ); ?>">
        <input type="hidden" name="widgets" value="<?php echo esc_attr( wp_json_encode( c0dx_ask_ai_settings() ) ); ?>">
    </form>
    <div class="wrap c0dx-ask-ai-admin" lang="<?php echo esc_attr( c0dx_ask_ai_language() ); ?>">
        <header><h1>c0dx: Ask AI</h1></header>
        <div class="c0dx-ask-ai-grid"><div>
        <article><h2><?php esc_html_e( 'Site-wide services', 'ask-ai' ); ?></h2><div id="c0dx-ask-ai-services"></div></article>
        <article><nav><label><?php esc_html_e( 'Widget', 'ask-ai' ); ?> <select id="c0dx-ask-ai-choice"></select></label><button type="button" class="button" id="c0dx-ask-ai-new"><?php esc_html_e( 'Add widget', 'ask-ai' ); ?></button></nav>
        <label><?php esc_html_e( 'Widget name in settings', 'ask-ai' ); ?><input id="c0dx-ask-ai-name" type="text"></label>
        <p><?php esc_html_e( 'Each widget has its own questions, layout and placement rules.', 'ask-ai' ); ?></p>
        <section><label><?php esc_html_e( 'Placement', 'ask-ai' ); ?><select><option><?php esc_html_e( 'Manual', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Before content', 'ask-ai' ); ?></option><option><?php esc_html_e( 'After content', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Disabled', 'ask-ai' ); ?></option></select></label>
        <label><?php esc_html_e( 'Service buttons', 'ask-ai' ); ?><select><option><?php esc_html_e( 'Icon', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Icon and name', 'ask-ai' ); ?></option></select></label>
        <label><?php esc_html_e( 'Questions', 'ask-ai' ); ?><select><option><?php esc_html_e( 'List', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Row', 'ask-ai' ); ?></option></select></label></section>
        <section><label><?php esc_html_e( 'Display', 'ask-ai' ); ?><select><option><?php esc_html_e( 'Inline', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Floating widget', 'ask-ai' ); ?></option></select></label>
        <label><?php esc_html_e( 'Show on', 'ask-ai' ); ?><select><option><?php esc_html_e( 'Posts', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Pages', 'ask-ai' ); ?></option><?php if ( post_type_exists( 'product' ) ) : ?><option><?php esc_html_e( 'Products', 'ask-ai' ); ?></option><?php else : ?><option disabled><?php esc_html_e( 'Products unavailable', 'ask-ai' ); ?></option><?php endif; ?></select></label></section>
        <section id="c0dx-ask-ai-offset"><label><?php esc_html_e( 'Screen corner', 'ask-ai' ); ?><select><option><?php esc_html_e( 'Bottom right', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Bottom left', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Top right', 'ask-ai' ); ?></option><option><?php esc_html_e( 'Top left', 'ask-ai' ); ?></option></select></label>
        <label><?php esc_html_e( 'Horizontal offset, px', 'ask-ai' ); ?> <input type="number" min="0" max="96"></label><label><?php esc_html_e( 'Vertical offset, px', 'ask-ai' ); ?> <input type="number" min="0" max="96"></label></section>
        <p id="c0dx-ask-ai-help"></p><div id="c0dx-ask-ai-snippets"><?php esc_html_e( 'Shortcode', 'ask-ai' ); ?><code></code><?php esc_html_e( 'PHP for the theme template', 'ask-ai' ); ?><code></code></div>
        <h2><?php esc_html_e( 'Preset questions', 'ask-ai' ); ?></h2>
        <div id="c0dx-ask-ai-items"></div><button type="button" class="button" id="c0dx-ask-ai-add"><?php esc_html_e( '＋ Add question', 'ask-ai' ); ?></button>
        <p><?php esc_html_e( 'Use only public data. AI services can make mistakes. Check their answers before publishing.', 'ask-ai' ); ?></p></article>
        <footer><section><button type="button" class="button button-primary"><?php esc_html_e( 'Save changes', 'ask-ai' ); ?></button><button type="button" class="button"><?php esc_html_e( 'Discard changes', 'ask-ai' ); ?></button></section><output role="status"></output></footer></div>
        <aside><article><h2><?php esc_html_e( 'Widget preview', 'ask-ai' ); ?></h2><p><?php esc_html_e( 'Sample page. Clicking a button will not open a chat.', 'ask-ai' ); ?></p><div id="c0dx-ask-ai-screen"></div><p role="status" id="c0dx-ask-ai-result"></p>
        <details><summary><?php esc_html_e( 'How to check placement', 'ask-ai' ); ?></summary><div><?php esc_html_e( 'Check the published page on a narrow screen. If the widget covers menus, contact buttons or the cookie banner, move it or use manual placement.', 'ask-ai' ); ?></div></details></article></aside></div>
        <?php C0DX_Ask_AI_Updater::render_status(); ?>
    </div>
    <?php
}
