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
    wp_enqueue_script( 'c0dx-ask-ai-palette', plugins_url( 'palette.js', __FILE__ ), [], filemtime( __DIR__ . '/palette.js' ), true );
    foreach ( [ 'widget', 'admin' ] as $part ) {
        $id = 'c0dx-ask-ai-' . $part;
        $deps = 'admin' === $part ? [ 'c0dx-ask-ai-widget' ] : [];
        wp_enqueue_style( $id, plugins_url( $part . '.css', __FILE__ ), $deps, filemtime( __DIR__ . '/' . $part . '.css' ) );
        if ( 'admin' === $part ) {
            $deps[] = 'c0dx-ask-ai-palette';
        }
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
    $plugin = get_file_data( __DIR__ . '/ask-ai.php', [ 'version' => 'Version' ] );
    $config = [
        'settings' => c0dx_ask_ai_settings(),
        'schema' => c0dx_ask_ai_design_schema(),
        'types'    => (object) c0dx_ask_ai_types(),
        'examples' => c0dx_ask_ai_defaults()[0],
        'nonce'    => wp_create_nonce( 'c0dx_ask_ai_save' ),
        'endpoint' => admin_url( 'admin-ajax.php' ),
    ];
    ?>
    <div class="wrap c0dx-ask-ai-admin" lang="<?php echo esc_attr( c0dx_ask_ai_language() ); ?>"
        data-config="<?php echo esc_attr( wp_json_encode( $config ) ); ?>">
        <header class="c0dx-ask-ai-header">
            <div class="c0dx-ask-ai-spread">
                <h1>c0dx: Ask AI</h1>
                <span class="description">v<?php echo esc_html( $plugin['version'] ); ?></span>
            </div>
            <p class="description"><?php esc_html_e( 'Visitors can open a preset question about the current page in an AI service of their choice.', 'ask-ai' ); ?></p>
            <div class="c0dx-ask-ai-spread">
                <button type="button" class="button" id="c0dx-ask-ai-help" aria-haspopup="dialog" aria-controls="c0dx-ask-ai-guide"><?php esc_html_e( 'Description and examples', 'ask-ai' ); ?></button>
                <div>
                    <a href="https://github.com/c0dx-dev/ask-ai" target="_blank" rel="noopener noreferrer">GitHub</a>
                    <span aria-hidden="true"> · </span>
                    <a href="https://c0dx.ru/" target="_blank" rel="noopener noreferrer">c0dx.ru</a>
                </div>
            </div>
        </header>
        <div id="c0dx-ask-ai-work">
            <nav id="c0dx-ask-ai-tabs" class="nav-tab-wrapper"></nav>
            <div id="c0dx-ask-ai-designer" hidden></div>
            <div id="c0dx-ask-ai-general">
            <div class="c0dx-ask-ai-grid c0dx-ask-ai-summary">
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
            <details id="c0dx-ask-ai-library">
                <summary id="c0dx-ask-ai-library-title"></summary>
                <div id="c0dx-ask-ai-inserts"></div>
            </details>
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
            <article>
                <h2><?php esc_html_e( 'Plugin removal', 'ask-ai' ); ?></h2>
                <label><input id="c0dx-ask-ai-purge" type="checkbox" aria-describedby="c0dx-ask-ai-purge-help"> <?php esc_html_e( 'Delete all Ask AI data for this site when uninstalling the plugin', 'ask-ai' ); ?></label>
                <p class="description" id="c0dx-ask-ai-purge-help"><?php esc_html_e( 'This permanently deletes widgets, questions, inserts, styles and settings, including individual post settings. Post content and shortcodes stay intact. Deactivation always preserves your data.', 'ask-ai' ); ?></p>
            </article>
            </div>
        </div>
        <footer class="c0dx-ask-ai-line">
            <button id="c0dx-ask-ai-save" class="button button-primary" disabled><?php esc_html_e( 'Save settings', 'ask-ai' ); ?></button>
            <button id="c0dx-ask-ai-undo" class="button" disabled><?php esc_html_e( 'Discard changes', 'ask-ai' ); ?></button>
            <output role="status" id="c0dx-ask-ai-message"></output>
        </footer>
        <dialog id="c0dx-ask-ai-guide" aria-labelledby="c0dx-ask-ai-guide-title">
            <header><h2 id="c0dx-ask-ai-guide-title"><?php esc_html_e( 'Description and examples', 'ask-ai' ); ?></h2>
                <button type="button" class="button" id="c0dx-ask-ai-guide-close"><?php esc_html_e( 'Close', 'ask-ai' ); ?></button>
            </header>
            <div id="c0dx-ask-ai-guide-content"></div>
        </dialog>
        <dialog aria-labelledby="c0dx-ask-ai-title" id="c0dx-ask-ai-dialog">
            <h2 id="c0dx-ask-ai-title"></h2><p id="c0dx-ask-ai-body"></p>
            <button class="button" id="c0dx-ask-ai-close"><?php esc_html_e( 'Close', 'ask-ai' ); ?></button>
            <button class="button button-primary" id="c0dx-ask-ai-confirm"></button>
        </dialog>
    </div>
    <?php
}


add_action( 'add_meta_boxes', static function ( $post_type, $post ) {
    if ( $post instanceof WP_Post && isset( c0dx_ask_ai_types()[ $post_type ] ) && current_user_can( 'edit_post', $post->ID ) ) {
        add_meta_box( 'c0dx-ask-ai-display', 'c0dx: Ask AI', 'c0dx_ask_ai_display_box', $post_type, 'side', 'high' );
    }
}, 10, 2 );

function c0dx_ask_ai_display_box( WP_Post $post ): void {
    [ $widgets, , $enabled ] = c0dx_ask_ai_settings();
    $value = c0dx_ask_ai_override( $post->ID );
    $default = __( 'Site settings', 'ask-ai' );
    $choices = [];
    foreach ( $widgets as $widget ) {
        if ( ! $widget['active'] ) {
            continue;
        }
        $position = $widget['settings'][3] ? __( 'Floating widget', 'ask-ai' )
            : ( 2 === $widget['settings'][0] ? __( 'After content', 'ask-ai' ) : __( 'Before content', 'ask-ai' ) );
        $choices[ 'widget:' . $widget['key'] ] = $widget['name'] . ' · ' . $position;
        if ( $widget['settings'][0] && in_array( $post->post_type, $widget['types'], true ) ) {
            $default .= ' · ' . $widget['name'];
        }
    }
    $options = [ '' => $default, 'off' => __( 'Hide all widgets', 'ask-ai' ) ] + $choices;
    if ( ! isset( $options[ $value ] ) ) {
        $options[ $value ] = __( 'Selected widget unavailable', 'ask-ai' );
    }
    wp_nonce_field( 'c0dx_ask_ai_display_' . $post->ID, 'c0dx_ask_ai_display_nonce', false );
    ?>
    <label for="c0dx-ask-ai-choice"><?php esc_html_e( 'Widget on this page', 'ask-ai' ); ?></label>
    <select class="widefat" id="c0dx-ask-ai-choice" name="c0dx_ask_ai_display">
        <?php foreach ( $options as $key => $title ) : ?>
            <option value="<?php echo esc_attr( $key ); ?>" <?php selected( $value, $key ); ?>><?php echo esc_html( $title ); ?></option>
        <?php endforeach; ?>
    </select>
    <p class="description"><?php esc_html_e( 'Choose a widget to replace the site rules and other manual placements here.', 'ask-ai' ); ?></p>
    <?php if ( ! $enabled ) : ?>
        <p><strong><?php esc_html_e( 'Widget display is disabled site-wide.', 'ask-ai' ); ?></strong></p>
    <?php endif;
}

add_action( 'save_post', 'c0dx_ask_ai_save_display', 10, 2 );
function c0dx_ask_ai_save_display( int $post_id, WP_Post $post ): void {
    $nonce = $_POST['c0dx_ask_ai_display_nonce'] ?? null;
    $value = $_POST['c0dx_ask_ai_display'] ?? null;
    if ( ! is_string( $nonce ) || ! is_string( $value ) ||
        ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ||
        ! current_user_can( 'edit_post', $post_id ) || ! wp_verify_nonce( wp_unslash( $nonce ), 'c0dx_ask_ai_display_' . $post_id ) ||
        ! isset( c0dx_ask_ai_types()[ $post->post_type ] ) ) {
        return;
    }
    $value = wp_unslash( $value );
    if ( '' === $value ) {
        delete_post_meta( $post_id, '_c0dx_ask_ai_display' );
        return;
    }
    if ( 'off' !== $value ) {
        $active = array_filter( c0dx_ask_ai_settings()[0], static fn( $w ) => $w['active'] );
        if ( ! str_starts_with( $value, 'widget:' ) || ! in_array( substr( $value, 7 ), array_column( $active, 'key' ), true ) ) {
            return;
        }
    }
    update_post_meta( $post_id, '_c0dx_ask_ai_display', $value );
}
