<?php
defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', static function () {
    add_menu_page( 'c0dx: Ask AI', 'Ask AI', 'manage_options', 'ask-ai', 'c0dx_ask_ai_admin', 'dashicons-format-chat' );
} );

add_filter( 'plugin_action_links_ask-ai/ask-ai.php', static function ( $links ) {
    if ( current_user_can( 'manage_options' ) ) {
        $links = [ 'c0dx_ask_ai_settings' => '<a href="' . esc_url( admin_url( 'admin.php?page=ask-ai' ) ) .
            '">' . esc_html__( 'Settings', 'ask-ai' ) . '</a>' ] + $links;
    }
    return $links;
} );

add_action( 'admin_enqueue_scripts', static function ( $hook ) {
    if ( 'toplevel_page_ask-ai' !== $hook ) {
        return;
    }
    foreach ( [ 'widget', 'admin' ] as $part ) {
        $id = 'c0dx-ask-ai-' . $part;
        $deps = 'admin' === $part ? [ 'c0dx-ask-ai-widget' ] : [];
        wp_enqueue_style( $id, plugins_url( $part . '.css', __FILE__ ), $deps, filemtime( __DIR__ . '/' . $part . '.css' ) );
        wp_enqueue_script( $id, plugins_url( $part . '.js', __FILE__ ), $deps, filemtime( __DIR__ . '/' . $part . '.js' ), true );
    }
} );

add_action( 'wp_ajax_c0dx_ask_ai_save', 'c0dx_ask_ai_save' );

function c0dx_ask_ai_save(): void {
    if ( ! current_user_can( 'manage_options' ) || ! check_ajax_referer( 'c0dx_ask_ai_save', 'nonce', false ) ) {
        wp_send_json_error( __( 'Insufficient permissions.', 'ask-ai' ), 403 );
    }
    $raw = $_POST['widgets'] ?? '';
    $settings = is_string( $raw ) ? c0dx_ask_ai_validate( json_decode( wp_unslash( $raw ), true ) ) : null;
    if ( null === $settings ) {
        wp_send_json_error( __( 'Check the widget settings. Changes were not saved.', 'ask-ai' ), 400 );
    }
    $stored = c0dx_ask_ai_storage( $settings );
    update_option( 'c0dx_ask_ai_widgets', $stored, false );
    if ( get_option( 'c0dx_ask_ai_widgets' ) !== $stored ) {
        wp_send_json_error( __( 'Could not save settings.', 'ask-ai' ), 500 );
    }
    wp_send_json_success( $settings );
}

function c0dx_ask_ai_admin(): void {
    if ( ! current_user_can( 'manage_options' ) ) {
        return;
    }
    $config = [
        'settings' => c0dx_ask_ai_settings(),
        'types'    => (object) c0dx_ask_ai_types(),
        'examples' => c0dx_ask_ai_defaults()[0],
        'nonce'    => wp_create_nonce( 'c0dx_ask_ai_save' ),
        'endpoint' => admin_url( 'admin-ajax.php' ),
    ];
    ?>
    <div class="wrap c0dx-ask-ai-admin" lang="<?php echo esc_attr( c0dx_ask_ai_language() ); ?>"
        data-config="<?php echo esc_attr( wp_json_encode( $config ) ); ?>">
        <h1>c0dx: Ask AI</h1>
        <p><?php esc_html_e( 'Visitors can open a preset question about the current page in an AI service of their choice.', 'ask-ai' ); ?></p>
        <div class="c0dx-ask-ai-line">
            <button type="button" class="button" id="c0dx-ask-ai-help"><?php esc_html_e( 'Description and examples', 'ask-ai' ); ?></button>
            <a href="https://github.com/c0dx-dev/ask-ai" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="https://c0dx.ru/" target="_blank" rel="noopener noreferrer">c0dx.ru</a>
        </div>
        <div id="c0dx-ask-ai-work">
            <div class="c0dx-ask-ai-grid">
                <article>
                    <h2><?php esc_html_e( 'Plugin status', 'ask-ai' ); ?></h2>
                    <p id="c0dx-ask-ai-state"></p>
                    <label><input id="c0dx-ask-ai-enabled" type="checkbox"> <strong><?php esc_html_e( 'Show widgets on the site', 'ask-ai' ); ?></strong></label>
                    <p class="description"><?php esc_html_e( 'Turning this off hides all widgets, including manual placements. Preview remains available.', 'ask-ai' ); ?></p>
                    <p id="c0dx-ask-ai-counts"></p>
                </article>
                <?php if ( current_user_can( 'update_plugins' ) ) : ?>
                    <article>
                        <h2><?php esc_html_e( 'Updates', 'ask-ai' ); ?></h2>
                        <?php C0DX_Ask_AI_Updater::render_status(); ?>
                        <a href="https://github.com/c0dx-dev/ask-ai/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Changelog', 'ask-ai' ); ?></a>
                    </article>
                <?php endif; ?>
            </div>
            <article>
                <h2><?php esc_html_e( 'AI services', 'ask-ai' ); ?></h2>
                <p><?php esc_html_e( 'Select services for all widgets. Row order controls the button order from left to right. Use the arrows and check the preview.', 'ask-ai' ); ?></p>
                <table class="widefat striped"><thead><tr><th><?php esc_html_e( 'Show button', 'ask-ai' ); ?></th><th><?php esc_html_e( 'What happens on click', 'ask-ai' ); ?></th><th><?php esc_html_e( 'Button order', 'ask-ai' ); ?></th></tr></thead>
                    <tbody id="c0dx-ask-ai-services"></tbody>
                </table>
            </article>
            <article>
                <div class="c0dx-ask-ai-line">
                    <h2><?php esc_html_e( 'Widgets', 'ask-ai' ); ?></h2>
                    <button class="button" id="c0dx-ask-ai-new"><?php esc_html_e( 'Add widget', 'ask-ai' ); ?></button>
                    <button class="button-link" id="c0dx-ask-ai-examples"><?php esc_html_e( 'Add both examples', 'ask-ai' ); ?></button>
                </div>
                <p><?php esc_html_e( 'A widget combines questions, appearance and placement. Select its name to edit it.', 'ask-ai' ); ?></p>
                <div id="c0dx-ask-ai-catalog"></div>
            </article>
            <div class="c0dx-ask-ai-grid" id="c0dx-ask-ai-editing">
                <article id="c0dx-ask-ai-editor"></article>
                <aside><article>
                    <div class="c0dx-ask-ai-line"><h2><?php esc_html_e( 'Widget preview', 'ask-ai' ); ?></h2>
                        <button class="button button-small" aria-pressed="true" id="c0dx-ask-ai-desktop"><?php esc_html_e( 'Desktop', 'ask-ai' ); ?></button>
                        <button class="button button-small" aria-pressed="false" id="c0dx-ask-ai-mobile"><?php esc_html_e( 'Phone', 'ask-ai' ); ?></button>
                    </div>
                    <p><?php esc_html_e( 'Preview only. No chat opens and no data is sent.', 'ask-ai' ); ?></p>
                    <div id="c0dx-ask-ai-screen"></div>
                    <p id="c0dx-ask-ai-result" role="status"></p>
                    <p id="c0dx-ask-ai-placement"></p>
                    <p class="description"><?php esc_html_e( 'Check placement in your theme, especially near menus and contact buttons.', 'ask-ai' ); ?></p>
                </article></aside>
            </div>
        </div>
        <footer class="c0dx-ask-ai-line">
            <button id="c0dx-ask-ai-save" class="button button-primary" disabled><?php esc_html_e( 'Save settings', 'ask-ai' ); ?></button>
            <button id="c0dx-ask-ai-undo" class="button" disabled><?php esc_html_e( 'Discard changes', 'ask-ai' ); ?></button>
            <output role="status" id="c0dx-ask-ai-message"></output>
        </footer>
        <dialog aria-labelledby="c0dx-ask-ai-title" id="c0dx-ask-ai-dialog">
            <h2 id="c0dx-ask-ai-title"></h2><p id="c0dx-ask-ai-body"></p>
            <button class="button" id="c0dx-ask-ai-close"><?php esc_html_e( 'Close', 'ask-ai' ); ?></button>
            <button class="button button-primary" id="c0dx-ask-ai-confirm"></button>
        </dialog>
    </div>
    <?php
}
